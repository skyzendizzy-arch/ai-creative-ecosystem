import { useEffect, useState } from 'react';
import { L, Lf } from './i18n';

export type MediaKind = 'video' | 'audio' | 'image' | 'file';

export interface MediaResult {
  id: string;
  title: string;
  url: string;
  downloadName: string;
  mime: string;
  kind: MediaKind;
  size: number;
}

const VIDEO_EXT = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogv']);
const AUDIO_EXT = new Set(['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac']);
const IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg', 'bmp']);

export function mediaKind(mime: string, name: string): MediaKind {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (mime.startsWith('video/') || VIDEO_EXT.has(ext)) return 'video';
  if (mime.startsWith('audio/') || AUDIO_EXT.has(ext)) return 'audio';
  if (mime.startsWith('image/') || IMAGE_EXT.has(ext)) return 'image';
  return 'file';
}

export function makeMediaResult(blob: Blob, downloadName: string,
  title: string): MediaResult {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    title,
    url: URL.createObjectURL(blob),
    downloadName,
    mime: blob.type,
    kind: mediaKind(blob.type, downloadName),
    size: blob.size,
  };
}

export function formatMediaSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * In-app preview for a finished media result. Playback is always
 * user-started (no autoplay), and a format the browser cannot play
 * still leaves the download beside the honest explanation.
 */
export function MediaPreview({ result, onClose, compact = false }: {
  result: MediaResult;
  onClose?: () => void;
  compact?: boolean;
}) {
  const [unsupported, setUnsupported] = useState(false);
  useEffect(() => setUnsupported(false), [result.url]);

  return (
    <div className={`media-preview ${compact ? 'compact' : ''}`}
         data-media-kind={result.kind}>
      <div className="media-preview-head">
        <div className="grow">
          <strong>{result.title}</strong>
          <div className="muted small">
            {result.downloadName}
            {result.size > 0 && <> · {formatMediaSize(result.size)}</>}
          </div>
        </div>
        {onClose && (
          <button className="btn small" onClick={onClose}>
            {L('Tutup pratinjau')}
          </button>
        )}
      </div>

      {result.kind === 'video' && !unsupported && (
        <video className="media-preview-video" src={result.url} controls
               playsInline preload="metadata"
               aria-label={Lf('Pemutar video hasil: {0}', result.title)}
               onError={() => setUnsupported(true)} />
      )}
      {result.kind === 'audio' && !unsupported && (
        <audio className="media-preview-audio" src={result.url} controls
               preload="metadata"
               aria-label={Lf('Pemutar audio hasil: {0}', result.title)}
               onError={() => setUnsupported(true)} />
      )}
      {result.kind === 'image' && !unsupported && (
        <a className="media-preview-image-link" href={result.url}
           target="_blank" rel="noreferrer"
           aria-label={Lf('Buka gambar hasil ukuran penuh: {0}', result.title)}>
          <img className="media-preview-image" src={result.url}
               alt={Lf('Pratinjau gambar hasil: {0}', result.title)}
               onError={() => setUnsupported(true)} />
        </a>
      )}
      {(result.kind === 'file' || unsupported) && (
        <div className="banner warn" role="status">
          {unsupported
            ? L('Browser ini belum bisa memutar/menampilkan format hasil ini di halaman. File-nya tetap jadi — unduh lalu buka dengan aplikasi pemutar/gambar di perangkatmu.')
            : L('Format hasil ini tidak ditampilkan sebagai pratinjau di halaman. Unduh file-nya untuk membukanya di perangkatmu.')}
        </div>
      )}

      <div className="actions wrap media-preview-actions">
        {result.kind === 'image' && !unsupported && (
          <a className="btn" href={result.url} target="_blank" rel="noreferrer">
            {L('Lihat ukuran penuh')}
          </a>
        )}
        <a className="btn primary" href={result.url}
           download={result.downloadName}>{L('Unduh hasil')}</a>
        {(result.kind === 'video' || result.kind === 'audio') && !unsupported && (
          <span className="muted small">
            {L('Tekan tombol putar pada pemutar untuk melihat/mendengar hasilnya di sini, tanpa mengunduh dulu.')}
          </span>
        )}
      </div>
    </div>
  );
}
