"""URL Clipper lokal: unduh media langsung yang sah, lalu analisis lokal.

Keamanan unduhan adalah bagian utama fitur ini:
- hanya URL http/https menuju file video langsung;
- platform sosial/streaming tidak di-scrape dan tidak memakai yt-dlp;
- kredensial di URL, localhost, alamat private/link-local/metadata, dan
  port nonstandar ditolak;
- semua alamat hasil DNS harus publik, lalu koneksi dibuka ke alamat IP
  yang sudah divalidasi (mengurangi risiko DNS rebinding/TOCTOU), dengan
  verifikasi sertifikat memakai nama host asli;
- redirect divalidasi ulang satu per satu;
- ukuran, waktu, content-type, durasi, dan masa simpan dibatasi.

URL lengkap tidak disimpan di database. File sumber hanya sementara di
folder data lokal dan terikat pemilik akun bila autentikasi aktif.
"""
from __future__ import annotations

import http.client
import ipaddress
import json
import re
import socket
import ssl
import threading
import time
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

from . import clipper, db, media, transcription
from .config import settings

DIRECT_VIDEO_EXT = {".mp4", ".webm", ".mov", ".m4v"}
CONTENT_TYPES = {
    ".mp4": {"video/mp4", "application/mp4"},
    ".webm": {"video/webm"},
    ".mov": {"video/quicktime"},
    ".m4v": {"video/x-m4v", "video/mp4"},
}
PLATFORM_SUFFIXES = (
    "youtube.com", "youtu.be", "youtube-nocookie.com", "tiktok.com",
    "instagram.com", "facebook.com", "fb.watch", "x.com", "twitter.com",
    "twitch.tv", "vimeo.com", "dailymotion.com", "dai.ly",
)
MAX_REDIRECTS = 3
MAX_DURATION_SECONDS = 2 * 60 * 60
JOB_TTL_HOURS = 24


class UrlClipperError(ValueError):
    """Kesalahan yang aman ditampilkan apa adanya ke pengguna."""

    def __init__(self, message: str, code: str = "invalid_url",
                 status_code: int = 422):
        super().__init__(message)
        self.code = code
        self.status_code = status_code


def _host_matches(host: str, suffix: str) -> bool:
    return host == suffix or host.endswith("." + suffix)


def validate_direct_video_url(url: str) -> dict:
    """Validasi bentuk URL sebelum DNS/jaringan disentuh."""
    raw = (url or "").strip()
    if not raw or len(raw) > 2048 or any(ord(ch) <= 32 for ch in raw):
        raise UrlClipperError(
            "Tautan videonya belum valid. Tempel satu tautan file video "
            "langsung yang berakhiran .mp4, .webm, .mov, atau .m4v ya.")
    try:
        parsed = urlsplit(raw)
        port = parsed.port
    except ValueError:
        raise UrlClipperError(
            "Tautan videonya belum valid. Periksa lagi alamat dan port-nya ya.")
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise UrlClipperError(
            "Tautan harus diawali http:// atau https:// dan menuju file "
            "video langsung (.mp4, .webm, .mov, atau .m4v).")
    if parsed.username or parsed.password:
        raise UrlClipperError(
            "Tautan yang memuat nama pengguna atau kata sandi tidak "
            "diterima. Gunakan tautan file langsung tanpa kredensial, "
            "atau unggah file yang kamu berhak gunakan.")
    host = parsed.hostname.rstrip(".").lower()
    if host in ("localhost",) or host.endswith((".localhost", ".local", ".internal")):
        raise UrlClipperError(
            "Alamat lokal/internal tidak boleh diunduh aplikasi. Gunakan "
            "tautan file video publik yang kamu berhak pakai, atau unggah "
            "filenya langsung.", code="blocked_address")
    if any(_host_matches(host, suffix) for suffix in PLATFORM_SUFFIXES):
        raise UrlClipperError(
            "Tautan halaman YouTube/TikTok/Instagram dan platform sejenis "
            "belum didukung. Kami tidak mengambil video dari platform "
            "tanpa jalur izin yang jelas. Gunakan tautan file video "
            "langsung yang kamu miliki haknya, atau unggah file videonya.",
            code="unsupported_platform")
    default_port = 443 if parsed.scheme == "https" else 80
    if port is not None and port != default_port:
        raise UrlClipperError(
            "Port khusus pada tautan tidak diterima demi keamanan. "
            "Gunakan tautan file video langsung biasa, atau unggah filenya.",
            code="blocked_port")
    ext = Path(unquote(parsed.path)).suffix.lower()
    if ext not in DIRECT_VIDEO_EXT:
        raise UrlClipperError(
            "Tautan ini belum menunjuk file video langsung. Yang didukung "
            "saat ini tautan berakhiran .mp4, .webm, .mov, atau .m4v. "
            "Tautan halaman platform belum didukung; kamu juga bisa "
            "mengunggah file yang kamu berhak gunakan.",
            code="unsupported_url")
    try:
        host_ascii = host.encode("idna").decode("ascii")
    except UnicodeError:
        raise UrlClipperError("Nama alamat pada tautan tidak valid.")
    return {
        "url": raw, "scheme": parsed.scheme, "host": host,
        "host_ascii": host_ascii, "port": default_port, "ext": ext,
        "path": parsed.path or "/", "query": parsed.query,
    }


def resolve_public_ips(host_ascii: str, port: int, resolver=None) -> list[str]:
    """Resolve host dan tolak bila ada alamat non-publik di hasilnya."""
    resolver = resolver or socket.getaddrinfo
    try:
        literal = ipaddress.ip_address(host_ascii)
    except ValueError:
        literal = None
    if literal is not None:
        addresses = [str(literal)]
    else:
        try:
            infos = resolver(host_ascii, port, type=socket.SOCK_STREAM)
        except OSError:
            raise UrlClipperError(
                "Alamat video tidak bisa ditemukan. Periksa tautannya, "
                "lalu coba lagi.", code="dns_failed", status_code=502)
        addresses = []
        for info in infos:
            sockaddr = info[4]
            if sockaddr and sockaddr[0] not in addresses:
                addresses.append(str(sockaddr[0]))
    if not addresses:
        raise UrlClipperError(
            "Alamat video tidak bisa ditemukan. Periksa tautannya, lalu "
            "coba lagi.", code="dns_failed", status_code=502)
    for address in addresses:
        try:
            ip = ipaddress.ip_address(address)
        except ValueError:
            raise UrlClipperError(
                "Alamat video tidak valid, jadi unduhan dihentikan demi "
                "keamanan.", code="blocked_address")
        # is_global menolak private, loopback, link-local (termasuk
        # metadata 169.254.169.254), multicast, reserved, dan CGNAT.
        if not ip.is_global:
            raise UrlClipperError(
                "Alamat video mengarah ke jaringan lokal/internal, jadi "
                "unduhan dihentikan demi keamanan. Gunakan tautan file "
                "publik yang kamu berhak pakai atau unggah filenya.",
                code="blocked_address")
    return addresses


def _connect_validated(ip: str, port: int, host_ascii: str, scheme: str,
                       timeout: float):
    raw_sock = socket.create_connection((ip, port), timeout=timeout)
    raw_sock.settimeout(timeout)
    if scheme != "https":
        return raw_sock
    context = ssl.create_default_context()
    # Koneksi ke IP tervalidasi, tetapi SNI + sertifikat tetap untuk host asli.
    return context.wrap_socket(raw_sock, server_hostname=host_ascii)


def _request_once(info: dict, deadline: float, resolver=None, connector=None):
    addresses = resolve_public_ips(info["host_ascii"], info["port"], resolver)
    connector = connector or _connect_validated
    last_error: Exception | None = None
    for ip in addresses:
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            break
        sock = None
        try:
            sock = connector(ip, info["port"], info["host_ascii"],
                             info["scheme"], min(15.0, remaining))
            sock.settimeout(max(min(30.0, deadline - time.monotonic()), 0.1))
            path = info["path"] + (f"?{info['query']}" if info["query"] else "")
            host_header = info["host_ascii"]
            if ":" in host_header and not host_header.startswith("["):
                host_header = f"[{host_header}]"
            request = (
                f"GET {path} HTTP/1.1\r\n"
                f"Host: {host_header}\r\n"
                "User-Agent: AI-Creative-Ecosystem-URL-Clipper/1.0\r\n"
                "Accept: video/mp4,video/webm,video/quicktime,video/x-m4v\r\n"
                "Accept-Encoding: identity\r\n"
                "Connection: close\r\n\r\n"
            ).encode("ascii", "strict")
            sock.sendall(request)
            response = http.client.HTTPResponse(sock)
            response.begin()
            return sock, response
        except Exception as exc:  # coba alamat publik berikutnya
            last_error = exc
            if sock is not None:
                try:
                    sock.close()
                except Exception:
                    pass
    raise UrlClipperError(
        "Video dari tautan itu belum bisa diunduh. Pastikan tautannya "
        "publik, file-nya ada, dan kamu berhak memakainya, lalu coba lagi.",
        code="download_failed", status_code=502) from last_error


def download_direct_video(url: str, destination_dir: Path | None = None, *,
                          max_bytes: int | None = None,
                          timeout_seconds: float = 180.0,
                          resolver=None, connector=None) -> tuple[Path, dict]:
    """Unduh satu file video langsung dengan pagar SSRF dan batas ukuran."""
    destination_dir = destination_dir or settings.uploads_dir
    destination_dir.mkdir(parents=True, exist_ok=True)
    max_bytes = max_bytes or min(settings.max_upload_mb, 200) * 1024 * 1024
    deadline = time.monotonic() + timeout_seconds
    current_url = url
    for redirect_count in range(MAX_REDIRECTS + 1):
        info = validate_direct_video_url(current_url)
        sock, response = _request_once(info, deadline, resolver, connector)
        try:
            status = int(response.status)
            if status in (301, 302, 303, 307, 308):
                location = response.getheader("Location") or ""
                if not location or redirect_count >= MAX_REDIRECTS:
                    raise UrlClipperError(
                        "Tautan video mengalihkan terlalu banyak kali, jadi "
                        "unduhan dihentikan. Gunakan tautan file langsung "
                        "atau unggah filenya.", code="too_many_redirects")
                current_url = urljoin(current_url, location)
                continue
            if status != 200:
                raise UrlClipperError(
                    "Server video menolak unduhan ini. Pastikan tautannya "
                    "publik dan kamu berhak memakai videonya, atau unggah "
                    "file-nya langsung.", code="download_failed",
                    status_code=502)
            encoding = (response.getheader("Content-Encoding") or "identity").lower()
            if encoding not in ("", "identity"):
                raise UrlClipperError(
                    "Format kiriman video dari server ini belum didukung. "
                    "Gunakan tautan file video langsung lain atau unggah filenya.",
                    code="unsupported_encoding", status_code=502)
            content_type = (response.getheader("Content-Type") or "")
            content_type = content_type.split(";", 1)[0].strip().lower()
            allowed = CONTENT_TYPES[info["ext"]] | {"application/octet-stream"}
            if content_type and content_type not in allowed:
                raise UrlClipperError(
                    "Tautan itu tidak mengirim file video yang didukung. "
                    "Gunakan tautan langsung .mp4, .webm, .mov, atau .m4v, "
                    "atau unggah file yang kamu berhak gunakan.",
                    code="unsupported_content_type")
            length_header = response.getheader("Content-Length")
            if length_header:
                try:
                    declared = int(length_header)
                except ValueError:
                    declared = -1
                if declared < 0 or declared > max_bytes:
                    raise UrlClipperError(
                        f"Video melebihi batas {max_bytes // (1024 * 1024)} MB "
                        "untuk Clipper dari URL. Potong/kompres dulu atau "
                        "unggah lewat Media Lab bila ukurannya sesuai.",
                        code="too_large", status_code=413)
            final_path = destination_dir / f"{uuid.uuid4().hex}{info['ext']}"
            part_path = final_path.with_suffix(final_path.suffix + ".part")
            total = 0
            try:
                with part_path.open("wb") as out:
                    while True:
                        if time.monotonic() > deadline:
                            raise UrlClipperError(
                                "Unduhan video terlalu lama, jadi dihentikan. "
                                "Coba tautan yang lebih cepat atau unggah filenya.",
                                code="download_timeout", status_code=504)
                        chunk = response.read(64 * 1024)
                        if not chunk:
                            break
                        total += len(chunk)
                        if total > max_bytes:
                            raise UrlClipperError(
                                f"Video melebihi batas {max_bytes // (1024 * 1024)} MB "
                                "untuk Clipper dari URL. Potong/kompres dulu "
                                "atau unggah lewat Media Lab bila sesuai.",
                                code="too_large", status_code=413)
                        out.write(chunk)
                if total == 0:
                    raise UrlClipperError(
                        "File video dari tautan itu kosong. Periksa tautannya "
                        "atau unggah file yang kamu berhak gunakan.",
                        code="empty_file", status_code=502)
                part_path.replace(final_path)
            except BaseException:
                part_path.unlink(missing_ok=True)
                final_path.unlink(missing_ok=True)
                raise
            return final_path, {
                "source_host": info["host"],
                "source_name": _safe_source_name(info["path"], info["ext"]),
                "size_bytes": total,
                "content_type": content_type or "application/octet-stream",
                "redirects": redirect_count,
            }
        finally:
            try:
                response.close()
            except Exception:
                pass
            try:
                sock.close()
            except Exception:
                pass
    raise UrlClipperError("Unduhan video gagal. Coba lagi ya.",
                          code="download_failed", status_code=502)


def _safe_source_name(path: str, ext: str) -> str:
    name = Path(unquote(path)).name
    name = re.sub(r"[^A-Za-z0-9._-]+", "-", name).strip(".-_")
    if not name or not name.lower().endswith(ext):
        name = f"video-dari-url{ext}"
    return name[:100]


def cleanup_expired_jobs() -> int:
    now = datetime.now(timezone.utc).isoformat()
    removed = 0
    with db.connect() as conn:
        rows = conn.execute(
            "SELECT id, source_path FROM url_clip_jobs WHERE expires_at <= ?",
            (now,)).fetchall()
        for row in rows:
            if row["source_path"]:
                Path(row["source_path"]).unlink(missing_ok=True)
            conn.execute("DELETE FROM url_clip_jobs WHERE id=?", (row["id"],))
            removed += 1
    return removed


def _public_job(row) -> dict:
    metadata = json.loads(row["metadata_json"] or "{}")
    suggestions = json.loads(row["suggestions_json"] or "[]")
    status = row["status"]
    return {
        "id": row["id"], "status": status,
        # stage mirrors status so the UI can poll one field; both are
        # the real stage stored by the worker, never a fake timer.
        "stage": row["stage"] or status,
        "error_message": row["error_message"] or "",
        "error_code": row["error_code"] or "",
        "source_host": row["source_host"], "source_name": row["source_name"],
        "duration_seconds": row["duration_seconds"],
        "size_bytes": row["size_bytes"],
        "transcript_status": row["transcript_status"],
        "transcript_language": row["transcript_language"],
        "method": row["method"],
        "score_note": ("Skor potensi adalah perkiraan aturan tetap untuk "
                       "membantu memilih, bukan jaminan viral."),
        "metadata": metadata, "suggestions": suggestions,
        "created_at": row["created_at"], "expires_at": row["expires_at"],
    }


def _validate_request(url: str, rights_confirmed: bool,
                      language: str) -> dict:
    """Synchronous checks before a job exists: edition, rights,
    language, URL shape, and the FFmpeg/ffprobe preflight.  The
    preflight runs here — before any job row or download — so a
    machine without FFmpeg never downloads a video it cannot probe
    or cut.  Whisper is deliberately NOT required: transcription is
    optional and its absence only means suggestions come from
    silence/scene timing (readiness is visible via /api/readiness).
    Network/download failures happen in the background stage and are
    stored on the job instead."""
    if settings.is_public:
        raise UrlClipperError(
            "Clipper dari URL belum dibuka di edisi publik karena worker "
            "media publik belum aman. Untuk sekarang fitur ini hanya di "
            "edisi lokal.", code="public_unavailable", status_code=403)
    if not rights_confirmed:
        raise UrlClipperError(
            "Konfirmasi dulu bahwa video ini milikmu atau kamu punya izin "
            "memakainya. Aplikasi tidak memeriksa kepemilikan hak cipta "
            "untukmu.", code="rights_required")
    if language not in ("", "id", "en"):
        raise UrlClipperError(
            "Bahasa transkripsi hanya tersedia: deteksi otomatis, Bahasa "
            "Indonesia, atau English.")
    info = validate_direct_video_url(url)
    if not media.ffmpeg_available():
        raise UrlClipperError(
            "Pengolah video (FFmpeg) belum terpasang di komputer ini, "
            "jadi videonya belum diunduh. Klik dua kali file "
            "pasang-media.bat di folder aplikasi untuk memasangnya "
            "sekali klik, tunggu sampai selesai, lalu nyalakan ulang "
            "aplikasinya dan coba lagi. Komputer tidak perlu "
            "direstart.", code="ffmpeg_missing", status_code=503)
    return info


def _insert_job(info: dict, owner_id: str | None) -> str:
    cleanup_expired_jobs()
    job_id = uuid.uuid4().hex
    created = datetime.now(timezone.utc)
    expires = created + timedelta(hours=JOB_TTL_HOURS)
    with db.connect() as conn:
        conn.execute(
            "INSERT INTO url_clip_jobs (id, owner_id, source_host, "
            "source_name, source_path, status, stage, error_message, "
            "error_code, duration_seconds, size_bytes, "
            "transcript_status, transcript_language, method, "
            "metadata_json, suggestions_json, segments_json, created_at, "
            "expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (job_id, owner_id, info["host"],
             _safe_source_name(info["path"], info["ext"]), "",
             "queued", "queued", "", "", 0, 0, "pending", "", "",
             "{}", "[]", "[]", created.isoformat(), expires.isoformat()))
    return job_id


def _update_job(job_id: str, **fields) -> bool:
    """Update stored stage/result; False when the job was deleted
    while the worker was running (worker must then clean up)."""
    assignments = ", ".join(f"{name}=?" for name in fields)
    with db.connect() as conn:
        cur = conn.execute(
            f"UPDATE url_clip_jobs SET {assignments} WHERE id=?",
            [*fields.values(), job_id])
        return cur.rowcount > 0


def _set_stage(job_id: str, stage: str) -> bool:
    return _update_job(job_id, status=stage, stage=stage)


class _JobDeleted(Exception):
    pass


def _run_job(job_id: str, url: str, language: str) -> None:
    """Background stages.  The full URL lives only in this thread's
    memory; it is never stored.  Every failure lands on the job as
    status/stage 'failed' plus a plain-language error_message, and
    the temporary source file is removed."""
    path: Path | None = None
    try:
        if not _set_stage(job_id, "downloading"):
            raise _JobDeleted
        path, download = download_direct_video(url)
        if not _set_stage(job_id, "checking"):
            raise _JobDeleted
        info = media.probe(path)
        duration = float(info.get("duration_seconds") or 0)
        if duration <= 0 or duration > MAX_DURATION_SECONDS:
            raise UrlClipperError(
                "Durasi video harus lebih dari 0 dan maksimal 2 jam untuk "
                "Clipper dari URL. Potong dulu videonya bila lebih panjang.",
                code="duration_limit", status_code=413)
        if not any(s.get("type") == "video" for s in info.get("streams", [])):
            raise UrlClipperError(
                "File dari tautan itu tidak terbaca sebagai video. Gunakan "
                "tautan file video langsung atau unggah filenya.",
                code="not_video")
        try:
            silence = media.detect_silence(path)
        except Exception:
            silence = []
        try:
            scenes = media.detect_scenes(path)
        except Exception:
            scenes = []
        if not _set_stage(job_id, "transcribing"):
            raise _JobDeleted
        segments: list[dict] = []
        transcript_status = "unavailable"
        transcript_language = ""
        transcript_note = ""
        try:
            result = transcription.transcribe(path, language=language)
            segments = result.get("segments", [])
            transcript_language = str(result.get("language") or "")
            transcript_status = "ready" if segments else "empty"
        except transcription.TranscriptionUnavailable as exc:
            transcript_note = str(exc)
        except Exception:
            transcript_note = (
                "Transkripsi lokal gagal untuk video ini; usulan dibuat "
                "dari jeda/adegan saja dan isi ucapan belum dinilai.")
        if not _set_stage(job_id, "scoring"):
            raise _JobDeleted
        if segments:
            suggestions = clipper.suggest_clips(
                segments, silence=silence, scenes=scenes,
                min_seconds=15, max_seconds=60, target_seconds=40, count=5)
            method = "transcript-rule-based"
        else:
            suggestions = clipper.suggest_clips_without_transcript(
                duration, silence=silence, scenes=scenes,
                min_seconds=15, max_seconds=60, target_seconds=40, count=5)
            method = "timing-rule-based-no-transcript"
        for suggestion in suggestions:
            suggestion["srt"] = (
                clipper.clip_srt(segments, suggestion["start"],
                                 suggestion["end"]) if segments else "")
            suggestion["has_captions"] = bool(suggestion["srt"].strip())
        metadata = {
            "format": info.get("format"), "streams": info.get("streams", []),
            "content_type": download["content_type"],
            "redirects": download["redirects"],
            "transcript_note": transcript_note,
            "retention_hours": JOB_TTL_HOURS,
        }
        expires = datetime.now(timezone.utc) + timedelta(hours=JOB_TTL_HOURS)
        updated = _update_job(
            job_id, status="ready", stage="ready", error_message="",
            error_code="", source_host=download["source_host"],
            source_name=download["source_name"], source_path=str(path),
            duration_seconds=duration, size_bytes=download["size_bytes"],
            transcript_status=transcript_status,
            transcript_language=transcript_language, method=method,
            metadata_json=json.dumps(metadata, ensure_ascii=False),
            suggestions_json=json.dumps(suggestions, ensure_ascii=False),
            segments_json=json.dumps(segments, ensure_ascii=False),
            expires_at=expires.isoformat())
        if not updated:
            raise _JobDeleted
        path = None  # kept for rendering until expiry/delete
    except _JobDeleted:
        if path is not None:
            path.unlink(missing_ok=True)
    except UrlClipperError as exc:
        if path is not None:
            path.unlink(missing_ok=True)
        _update_job(job_id, status="failed", stage="failed",
                    error_message=str(exc), error_code=exc.code,
                    source_path="", suggestions_json="[]")
    except media.MediaError as exc:
        if path is not None:
            path.unlink(missing_ok=True)
        _update_job(job_id, status="failed", stage="failed",
                    error_message=str(exc), error_code="media_error",
                    source_path="", suggestions_json="[]")
    except Exception:
        if path is not None:
            path.unlink(missing_ok=True)
        _update_job(
            job_id, status="failed", stage="failed",
            error_message=("Analisis video dari tautan itu gagal. "
                           "Pastikan tautannya publik, file-nya video "
                           "yang tidak rusak, dan kamu berhak "
                           "memakainya, lalu coba lagi."),
            error_code="analysis_failed", source_path="",
            suggestions_json="[]")


def start_job(url: str, rights_confirmed: bool, language: str = "",
              owner_id: str | None = None,
              allow_legacy_owner: bool = False) -> dict:
    """Create the job immediately and analyze in a local background
    thread; poll get_job for the real stage."""
    info = _validate_request(url, rights_confirmed, language)
    job_id = _insert_job(info, owner_id)
    thread = threading.Thread(
        target=_run_job, args=(job_id, url, language),
        name=f"url-clipper-{job_id[:8]}", daemon=True)
    thread.start()
    return get_job(job_id, owner_id, allow_legacy_owner=allow_legacy_owner)


def create_job(url: str, rights_confirmed: bool, language: str = "",
               owner_id: str | None = None,
               allow_legacy_owner: bool = False) -> dict:
    """Synchronous variant kept for internal callers/tests; the HTTP
    endpoint uses start_job so the UI can show real progress."""
    info = _validate_request(url, rights_confirmed, language)
    job_id = _insert_job(info, owner_id)
    _run_job(job_id, url, language)
    job = get_job(job_id, owner_id, allow_legacy_owner=allow_legacy_owner)
    if job["status"] == "failed":
        raise UrlClipperError(job["error_message"] or "Analisis gagal.",
                              code=job["error_code"] or "analysis_failed")
    return job


def _row_for_owner(job_id: str, owner_id: str | None,
                   allow_legacy_owner: bool = False):
    cleanup_expired_jobs()
    with db.connect() as conn:
        row = conn.execute(
            "SELECT * FROM url_clip_jobs WHERE id=?", (job_id,)).fetchone()
    # Legacy rows (owner_id NULL, pre-auth) belong to the admin only;
    # everyone else must match exactly, including None == None for
    # the trusted single-user no-account setup.
    owned = row is not None and (
        row["owner_id"] == owner_id
        or (allow_legacy_owner and row["owner_id"] is None))
    if not owned:
        raise UrlClipperError(
            "Hasil Clipper dari URL ini tidak ditemukan atau sudah "
            "kedaluwarsa. Analisis ulang tautannya ya.",
            code="not_found", status_code=404)
    return row


def get_job(job_id: str, owner_id: str | None = None,
            allow_legacy_owner: bool = False) -> dict:
    if settings.is_public:
        raise UrlClipperError(
            "Clipper dari URL belum dibuka di edisi publik.",
            code="public_unavailable", status_code=403)
    return _public_job(_row_for_owner(job_id, owner_id, allow_legacy_owner))


def render_job_clip(job_id: str, rank: int, captions: bool = True,
                    owner_id: str | None = None,
                    allow_legacy_owner: bool = False) -> tuple[Path, str]:
    if settings.is_public:
        raise UrlClipperError(
            "Clipper dari URL belum dibuka di edisi publik.",
            code="public_unavailable", status_code=403)
    row = _row_for_owner(job_id, owner_id, allow_legacy_owner)
    if row["status"] != "ready":
        raise UrlClipperError(
            "Analisisnya belum selesai, jadi klip belum bisa dibuat. "
            "Tunggu sampai tahapnya selesai, lalu pilih klipnya ya."
            if row["status"] != "failed" else
            (row["error_message"] or
             "Analisis tautan ini gagal. Analisis ulang tautannya ya."),
            code="job_failed" if row["status"] == "failed" else "not_ready",
            status_code=409)
    suggestions = json.loads(row["suggestions_json"] or "[]")
    suggestion = next((s for s in suggestions if int(s.get("rank", 0)) == rank), None)
    if suggestion is None:
        raise UrlClipperError(
            "Pilihan klip itu tidak ditemukan. Pilih salah satu kartu "
            "hasil analisis ya.", code="clip_not_found", status_code=404)
    source = Path(row["source_path"])
    if not row["source_path"] or not source.exists():
        raise UrlClipperError(
            "File video sementara sudah tidak ada. Analisis ulang "
            "tautannya ya.", code="source_expired", status_code=410)
    rendered = media.cut_clip(source, float(suggestion["start"]),
                              float(suggestion["end"]), "9:16")
    try:
        if captions and str(suggestion.get("srt") or "").strip():
            captioned = media.burn_subtitles(rendered, suggestion["srt"], 16)
            rendered.unlink(missing_ok=True)
            rendered = captioned
    except BaseException:
        rendered.unlink(missing_ok=True)
        raise
    filename = f"ace-url-clip-{rank}-{int(suggestion['start'])}-{int(suggestion['end'])}s.mp4"
    return rendered, filename


def delete_job(job_id: str, owner_id: str | None = None,
               allow_legacy_owner: bool = False) -> dict:
    if settings.is_public:
        raise UrlClipperError(
            "Clipper dari URL belum dibuka di edisi publik.",
            code="public_unavailable", status_code=403)
    row = _row_for_owner(job_id, owner_id, allow_legacy_owner)
    if row["source_path"]:
        Path(row["source_path"]).unlink(missing_ok=True)
    with db.connect() as conn:
        conn.execute("DELETE FROM url_clip_jobs WHERE id=?", (job_id,))
    return {"ok": True, "deleted": job_id}
