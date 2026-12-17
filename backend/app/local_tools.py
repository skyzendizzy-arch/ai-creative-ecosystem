"""Deterministic local utilities.

These run entirely on-device with no AI model. They are labelled
"rule-based / lokal" in the UI so users never mistake them for model
output. Each returns Markdown.
"""
from __future__ import annotations

import colorsys
import hashlib
import html
import math
import re
from collections import Counter

STOPWORDS = set("""yang dan di ke dari untuk dengan adalah ini itu pada tidak akan atau juga
saya anda kami kita mereka dia bisa ada dalam sebagai oleh karena saat sudah lebih sangat
the a an and or of to in for with on is are be this that it as at by from your you we""".split())


def _keywords(text: str, limit: int = 24) -> list[str]:
    words = re.findall(r"[a-zA-ZÀ-ÿ][a-zA-ZÀ-ÿ0-9]{2,}", text.lower())
    counts = Counter(w for w in words if w not in STOPWORDS)
    return [w for w, _ in counts.most_common(limit)]


def hashtags(inputs: dict) -> str:
    brief = str(inputs.get("brief", ""))
    kws = _keywords(brief + " " + str(inputs.get("audience", "")))
    if not kws:
        return "Masukkan topik/kata kunci yang lebih spesifik untuk menghasilkan hashtag."
    broad = ["#" + w for w in kws[:5]]
    niche = ["#" + w + suffix for w in kws[:5] for suffix in ("tips", "indonesia")][:8]
    combos = ["#" + a + b.capitalize() for a, b in zip(kws[::2], kws[1::2])][:6]
    return (
        "## Hashtag utama (luas)\n" + " ".join(broad) + "\n\n"
        "## Hashtag niche & komunitas\n" + " ".join(niche) + "\n\n"
        "## Kombinasi kata kunci\n" + " ".join(combos) + "\n\n"
        "## Rekomendasi jumlah\n- TikTok: 3-5 hashtag paling relevan\n"
        "- Instagram: 5-10 hashtag campuran luas + niche\n"
        "- YouTube Shorts: 3 hashtag di judul/deskripsi\n\n"
        "_Dihasilkan lokal dari ekstraksi kata kunci (rule-based), bukan model AI. "
        "Periksa relevansi tiap hashtag sebelum posting._"
    )


def _hsl_hex(h: float, s: float, l: float) -> str:
    r, g, b = colorsys.hls_to_rgb(h % 1.0, l, s)
    return "#{:02X}{:02X}{:02X}".format(round(r * 255), round(g * 255), round(b * 255))


def _contrast(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    rgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    rgb = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
    return round(1.05 / (lum + 0.05), 2)  # contrast vs white


def palette(inputs: dict) -> str:
    brief = str(inputs.get("brief", ""))
    match = re.search(r"#([0-9a-fA-F]{6})", brief)
    if match:
        h = match.group(1)
        r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
        hue, light, sat = colorsys.rgb_to_hls(r, g, b)
    else:
        hue = int(hashlib.md5(brief.encode()).hexdigest()[:4], 16) / 0xFFFF
        sat, light = 0.65, 0.5
    roles = [
        ("Primer", hue, sat, 0.50), ("Sekunder (analog)", hue + 1 / 12, sat * 0.85, 0.55),
        ("Aksen (komplementer)", hue + 0.5, sat, 0.55), ("Netral gelap", hue, sat * 0.25, 0.16),
        ("Netral terang", hue, sat * 0.18, 0.94),
    ]
    rows = "\n".join(
        f"| {name} | `{_hsl_hex(h, s, l)}` | {round(h % 1 * 360)}°, {round(s * 100)}%, {round(l * 100)}% "
        f"| {_contrast(_hsl_hex(h, s, l))}:1 vs putih |"
        for name, h, s, l in roles)
    swatches = " ".join(_hsl_hex(h, s, l) for _, h, s, l in roles)
    return (f"## Palet warna\n\n`{swatches}`\n\n"
            "| Peran | HEX | HSL | Kontras |\n|---|---|---|---|\n" + rows +
            "\n\nGunakan Primer untuk elemen utama, Aksen hemat untuk CTA, "
            "Netral gelap untuk teks di atas Netral terang. Target kontras teks ≥ 4.5:1 (WCAG AA).\n\n"
            "_Dihitung lokal dengan teori warna HSL (rule-based)._")


KEYS = {"C": 0, "C#": 1, "Db": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6,
        "G": 7, "Ab": 8, "A": 9, "Bb": 10, "B": 11}
NAMES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
PROGRESSIONS = [
    ("Pop ceria", [(0, ""), (7, ""), (9, "m"), (5, "")], "I–V–vi–IV"),
    ("Emosional", [(9, "m"), (5, ""), (0, ""), (7, "")], "vi–IV–I–V"),
    ("Jazz santai", [(2, "m7"), (7, "7"), (0, "maj7"), (9, "m7")], "ii–V–I–vi"),
    ("Melankolis", [(9, "m"), (4, "m"), (5, ""), (7, "")], "vi–iii–IV–V"),
    ("Anthemic", [(0, ""), (5, ""), (9, "m"), (7, "")], "I–IV–vi–V"),
]


def chords(inputs: dict) -> str:
    brief = str(inputs.get("brief", ""))
    m = re.search(r"\b(C#|Db|Eb|F#|Ab|Bb|[A-G])\b", brief)
    root_name = m.group(1) if m else "C"
    root = KEYS[root_name]
    lines = [f"## Progresi akor dalam kunci {root_name} mayor\n"]
    for label, prog, roman in PROGRESSIONS:
        chord_names = " – ".join(NAMES[(root + step) % 12] + suffix for step, suffix in prog)
        lines.append(f"- **{label}** ({roman}): {chord_names}")
    lines.append("\nMainkan tiap akor 1 bar pada 4/4, atau 2 ketukan untuk tempo cepat. "
                 "Transposisi: geser semua akor dengan interval yang sama.\n\n"
                 "_Dihitung lokal dari teori harmoni (rule-based)._")
    return "\n".join(lines)


def summarize(inputs: dict) -> str:
    text = str(inputs.get("brief", "")).strip()
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if len(s.strip()) > 25]
    if len(sentences) < 3:
        return "Teks terlalu pendek untuk diringkas secara ekstraktif. Berikan minimal beberapa paragraf."
    freq = Counter(_keywords(text, 200))
    scored = sorted(
        ((sum(freq[w] for w in _keywords(s, 50)) / max(len(s.split()), 1), i, s)
         for i, s in enumerate(sentences)), reverse=True)
    keep = sorted(scored[:max(3, len(sentences) // 4)], key=lambda x: x[1])
    keywords = ", ".join(_keywords(text, 10))
    body = "\n".join(f"- {s}" for _, _, s in keep)
    return (f"## Ringkasan ekstraktif\n\n{body}\n\n**Kata kunci:** {keywords}\n\n"
            f"_Ringkasan ekstraktif lokal: kalimat terpenting dipilih dari teks asli "
            f"({len(keep)} dari {len(sentences)} kalimat), tanpa model AI._")


def _initials(text: str) -> str:
    words = re.findall(r"[A-Za-z0-9]+", text)
    return "".join(w[0].upper() for w in words[:2]) or "A"


def logo_svg(inputs: dict) -> str:
    brief = str(inputs.get("brief", "Brand"))
    initials = _initials(brief)
    hue = int(hashlib.md5(brief.encode()).hexdigest()[:4], 16) / 0xFFFF
    c1, c2 = _hsl_hex(hue, 0.7, 0.5), _hsl_hex(hue + 1 / 12, 0.7, 0.45)
    name = html.escape(" ".join(re.findall(r"[A-Za-z0-9 ]+", brief)[:1]).strip()[:28] or "Brand")
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 160" width="480" height="160">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/>
  </linearGradient></defs>
  <rect x="10" y="10" width="140" height="140" rx="32" fill="url(#g)"/>
  <text x="80" y="102" font-family="Inter, Arial, sans-serif" font-size="64" font-weight="700"
        fill="#ffffff" text-anchor="middle">{html.escape(initials)}</text>
  <text x="175" y="92" font-family="Inter, Arial, sans-serif" font-size="40" font-weight="700"
        fill="#111827">{name}</text>
</svg>'''
    return (f"## Konsep logo (SVG, bisa diedit)\n\n```svg\n{svg}\n```\n\n"
            f"Warna: `{c1}` → `{c2}`. Simpan blok SVG di atas sebagai file `.svg`, "
            "lalu edit di Inkscape/Figma. Ini konsep awal geometris lokal (rule-based); "
            "gunakan skill Brand Identity dengan model AI untuk eksplorasi konsep yang lebih dalam.")


def icon_svg(inputs: dict) -> str:
    brief = str(inputs.get("brief", "")).lower()
    shapes = {
        "bintang|star": '<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/>',
        "hati|love|heart": '<path d="M12 21s-7.5-4.9-10-9.3C.4 8.6 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.4h4c.9-1.3 2.3-2.4 4.3-2.4 3.4 0 5.3 3.6 3.7 6.7C19.5 16.1 12 21 12 21z" transform="scale(.92) translate(1,0)"/>',
        "musik|music|nada": '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
        "kamera|camera|foto": '<rect x="2" y="6" width="20" height="14" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M8 6l1.5-3h5L16 6"/>',
        "play|video": '<circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z"/>',
    }
    body = next((v for k, v in shapes.items() if re.search(k, brief)),
                '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>')
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="240" height="240" '
           f'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
           f'stroke-linejoin="round">{body}</svg>')
    return (f"## Ikon SVG\n\n```svg\n{svg}\n```\n\n"
            "Ikon stroke 24×24 bergaya Lucide/Feather; ubah `currentColor` dan `stroke-width` sesuai kebutuhan. "
            "_Dihasilkan lokal (rule-based).")


def svg_pattern(inputs: dict) -> str:
    brief = str(inputs.get("brief", "pattern"))
    seed = int(hashlib.md5(brief.encode()).hexdigest()[:8], 16)
    hue = (seed % 360) / 360
    cells = []
    for row in range(8):
        for col in range(8):
            v = math.sin(seed + row * 12.9898 + col * 78.233) * 43758.5453
            frac = v - math.floor(v)
            if frac > 0.45:
                color = _hsl_hex(hue + frac * 0.12, 0.65, 0.35 + frac * 0.35)
                cells.append(f'<circle cx="{col * 50 + 25}" cy="{row * 50 + 25}" '
                             f'r="{8 + frac * 14:.0f}" fill="{color}" opacity="0.85"/>')
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">'
           f'<rect width="400" height="400" fill="{_hsl_hex(hue, 0.4, 0.96)}"/>'
           + "".join(cells) + "</svg>")
    return (f"## Ilustrasi/pola SVG generatif\n\n```svg\n{svg}\n```\n\n"
            "Pola deterministik dari brief Anda — brief yang sama menghasilkan pola yang sama. "
            "Edit warna/bentuknya di Inkscape. _Dihasilkan lokal (rule-based).")


LOCAL_EXECUTORS = {
    "creator-hashtag-generator": hashtags,
    "design-color-palette-generator": palette,
    "music-chord-progression-assistant": chords,
    "writing-summarizer": summarize,
    "design-logo-concept-generator": logo_svg,
    "design-icon-generator": icon_svg,
    "design-svg-generator": svg_pattern,
}
