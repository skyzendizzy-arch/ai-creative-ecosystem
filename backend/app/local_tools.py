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
the a an and or of to in for with on is are be this that it as at by from your you we
yg biar dong nih kak min tolong bikinin buatin bikin buat pengen pengin mau aja
tolongin coba gimana cara please want need make hasteg hastag hashtag caption kapsyen""".split())


def _en(inputs: dict) -> bool:
    return str(inputs.get("language", "")).strip().lower() == "english"


def _label(inputs: dict) -> str:
    if _en(inputs):
        return "_Generated locally on your device with fixed rules (rule-based), not an AI model._"
    return "_Dihasilkan lokal di perangkatmu dengan aturan tetap (rule-based), bukan model AI._"


def _keywords(text: str, limit: int = 24) -> list[str]:
    words = [re.sub(r"\d+$", "", w) for w in
             re.findall(r"[a-zA-ZÀ-ÿ][a-zA-ZÀ-ÿ0-9]{2,}", text.lower())]
    counts = Counter(w for w in words if w not in STOPWORDS)
    return [w for w, _ in counts.most_common(limit)]


def hashtags(inputs: dict) -> str:
    brief = str(inputs.get("brief", ""))
    kws = _keywords(brief) or _keywords(str(inputs.get("audience", "")))
    en = _en(inputs)
    if not kws:
        return ("Enter a more specific topic/keyword to generate hashtags." if en
                else "Masukkan topik/kata kunci yang lebih spesifik untuk menghasilkan hashtag.")
    broad = ["#" + w for w in kws[:5]]
    suffixes = ("tips", "community") if en else ("tips", "indonesia")
    niche = ["#" + w + suffix for w in kws[:5] for suffix in suffixes
             if not w.endswith(suffix)][:8]
    combos = ["#" + a + b.capitalize() for a, b in zip(kws[::2], kws[1::2])][:6]
    if en:
        return (
            "## Main hashtags (broad)\n" + " ".join(broad) + "\n\n"
            "## Niche & community hashtags\n" + " ".join(niche) + "\n\n"
            "## Keyword combinations\n" + " ".join(combos) + "\n\n"
            "## How many to use\n- TikTok: 3-5 most relevant hashtags\n"
            "- Instagram: 5-10 mixed broad + niche hashtags\n"
            "- YouTube Shorts: 3 hashtags in the title/description\n\n"
            + _label(inputs) + " Check each hashtag before posting."
        )
    return (
        "## Hashtag utama (luas)\n" + " ".join(broad) + "\n\n"
        "## Hashtag niche & komunitas\n" + " ".join(niche) + "\n\n"
        "## Kombinasi kata kunci\n" + " ".join(combos) + "\n\n"
        "## Rekomendasi jumlah\n- TikTok: 3-5 hashtag paling relevan\n"
        "- Instagram: 5-10 hashtag campuran luas + niche\n"
        "- YouTube Shorts: 3 hashtag di judul/deskripsi\n\n"
        + _label(inputs) + " Periksa relevansi tiap hashtag sebelum posting."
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


# Nama warna & suasana seperti yang ditulis pengguna awam (v5.27.0):
# kata -> (hue derajat, saturasi, terang, label id, label en).
COLOR_WORDS = [
    (r"merah muda|pink", 330, 0.65, 0.72, "merah muda", "pink"),
    (r"merah|red", 0, 0.72, 0.5, "merah", "red"),
    (r"jingga|oranye|orange", 28, 0.85, 0.55, "jingga", "orange"),
    (r"kuning|yellow", 48, 0.9, 0.55, "kuning", "yellow"),
    (r"emas|gold|keemasan", 45, 0.75, 0.5, "emas", "gold"),
    (r"hijau|green", 130, 0.5, 0.42, "hijau", "green"),
    (r"tosca|teal|toska", 174, 0.6, 0.42, "tosca", "teal"),
    (r"dongker|navy", 222, 0.65, 0.3, "biru dongker", "navy blue"),
    (r"biru|blue", 212, 0.7, 0.52, "biru", "blue"),
    (r"ungu|purple|violet", 268, 0.55, 0.55, "ungu", "purple"),
    (r"cokelat|coklat|brown", 25, 0.5, 0.35, "cokelat", "brown"),
    (r"hitam|black", 0, 0.08, 0.14, "hitam", "black"),
    (r"putih|white", 0, 0.05, 0.95, "putih", "white"),
    (r"abu|grey|gray", 220, 0.08, 0.55, "abu-abu", "grey"),
]
MOOD_WORDS = [
    (r"pastel|lembut|soft", 0.38, 0.78, "pastel/lembut", "pastel/soft"),
    (r"tenang|adem|sejuk|calm|cool", 0.42, 0.55, "tenang/sejuk", "calm/cool"),
    (r"hangat|warm", 0.68, 0.55, "hangat", "warm"),
    (r"ceria|semangat|cheerful|bright|cerah", 0.85, 0.58, "ceria/cerah", "cheerful/bright"),
    (r"gelap|dark|misterius", 0.55, 0.32, "gelap", "dark"),
    (r"elegan|mewah|elegant|luxury", 0.45, 0.42, "elegan", "elegant"),
    (r"bumi|earthy|alami|natural", 0.42, 0.45, "warna bumi/alami", "earthy/natural"),
    (r"neon|mencolok|bold|berani", 0.95, 0.55, "berani/mencolok", "bold"),
]


def palette(inputs: dict) -> str:
    brief = str(inputs.get("brief", ""))
    en = _en(inputs)
    match = re.search(r"#([0-9a-fA-F]{6})", brief)
    understood = []
    if match:
        h = match.group(1)
        r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
        hue, light, sat = colorsys.rgb_to_hls(r, g, b)
    else:
        low = brief.lower()
        color = next((c for c in COLOR_WORDS if re.search(rf"\b(?:{c[0]})\b", low)), None)
        moods = [m for m in MOOD_WORDS if re.search(rf"\b(?:{m[0]})\b", low)]
        mood = moods[-1] if moods else None
        if color:
            hue, sat, light = color[1] / 360, color[2], color[3]
            understood.append(color[5] if en else color[4])
        else:
            hue = int(hashlib.md5(brief.encode()).hexdigest()[:4], 16) / 0xFFFF
            sat, light = 0.65, 0.5
        if mood:
            sat, light = mood[1], mood[2]
            understood.extend(m[4] if en else m[3] for m in moods)
            if not color and re.search(r"tenang|adem|sejuk|calm|cool", low):
                hue = 195 / 360
            if not color and re.search(r"hangat|warm|ceria|semangat|cheerful", low):
                hue = 32 / 360
            if not color and re.search(r"elegan|mewah|elegant|luxury", low):
                hue = 45 / 360
            if not color and re.search(r"bumi|earthy|alami|natural", low):
                hue = 28 / 360
    role_names = (["Primary", "Secondary (analogous)", "Accent (complementary)",
                   "Dark neutral", "Light neutral"] if en else
                  ["Primer", "Sekunder (analog)", "Aksen (komplementer)",
                   "Netral gelap", "Netral terang"])
    roles = [
        (role_names[0], hue, sat, light if match else 0.50), (role_names[1], hue + 1 / 12, sat * 0.85, 0.55),
        (role_names[2], hue + 0.5, sat, 0.55), (role_names[3], hue, sat * 0.25, 0.16),
        (role_names[4], hue, sat * 0.18, 0.94),
    ]
    rows = "\n".join(
        f"| {name} | `{_hsl_hex(h, s, l)}` | {round(h % 1 * 360)}°, {round(s * 100)}%, {round(l * 100)}% "
        f"| {_contrast(_hsl_hex(h, s, l))}:1 vs {'white' if en else 'putih'} |"
        for name, h, s, l in roles)
    swatches = " ".join(_hsl_hex(h, s, l) for _, h, s, l in roles)
    note = ""
    if understood:
        note = (f"_I understand you mean: {', '.join(understood)}._\n\n" if en
                else f"_Saya pahami maksudmu: {', '.join(understood)}._\n\n")
    if en:
        return (f"## Color palette\n\n{note}`{swatches}`\n\n"
                "| Role | HEX | HSL | Contrast |\n|---|---|---|---|\n" + rows +
                "\n\nUse Primary for main elements, Accent sparingly for calls to action, "
                "Dark neutral for text on Light neutral. Aim for text contrast of at least 4.5:1 (WCAG AA).\n\n"
                + _label(inputs))
    return (f"## Palet warna\n\n{note}`{swatches}`\n\n"
            "| Peran | HEX | HSL | Kontras |\n|---|---|---|---|\n" + rows +
            "\n\nGunakan Primer untuk elemen utama, Aksen hemat untuk CTA, "
            "Netral gelap untuk teks di atas Netral terang. Target kontras teks ≥ 4.5:1 (WCAG AA).\n\n"
            + _label(inputs))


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


MINOR_PROGRESSIONS = [
    ("Pop minor", [(0, "m"), (8, ""), (3, ""), (10, "")], "i–VI–III–VII"),
    ("Emosional minor", [(0, "m"), (5, "m"), (8, ""), (7, "")], "i–iv–VI–V"),
    ("Melankolis minor", [(0, "m"), (10, ""), (8, ""), (10, "")], "i–VII–VI–VII"),
    ("Folk minor", [(0, "m"), (3, ""), (10, ""), (0, "m")], "i–III–VII–i"),
]
MINOR_LABELS_EN = {"Pop minor": "Minor pop", "Emosional minor": "Emotional minor",
                   "Melankolis minor": "Melancholy minor", "Folk minor": "Minor folk"}
LABELS_EN = {"Pop ceria": "Cheerful pop", "Emosional": "Emotional",
             "Jazz santai": "Relaxed jazz", "Melankolis": "Melancholy",
             "Anthemic": "Anthemic"}


# Nama nada seperti ditulis pengguna Indonesia (v5.27.0): solmisasi
# (do=C ... la=A, si=B) dan ejaan kres/mol (fis=F#, bes=Bb, es=Eb).
SOLFEGE = {"do": "C", "re": "D", "mi": "E", "fa": "F", "sol": "G",
           "la": "A", "si": "B", "ti": "B"}
KRES_MOL = {"cis": "C#", "dis": "Eb", "fis": "F#", "gis": "Ab",
            "ais": "Bb", "des": "Db", "es": "Eb", "ges": "F#",
            "as": "Ab", "bes": "Bb"}
# Suasana/gaya kata santai -> label progresi yang didahulukan.
CHORD_MOODS = [
    (r"galau|sedih|patah hati|sad|melankolis", ["Melankolis minor", "Emosional minor", "Melankolis", "Emosional"],
     "suasana galau/sedih", "a sad/galau mood"),
    (r"ceria|semangat|happy|cheerful|gembira", ["Pop ceria", "Anthemic", "Pop minor"],
     "suasana ceria", "a cheerful mood"),
    (r"santai|akustik|acoustic|chill|jazz", ["Jazz santai", "Folk minor", "Pop ceria"],
     "gaya santai/akustik", "a relaxed/acoustic style"),
    (r"romantis|romantic|pacar|cinta", ["Emosional", "Pop ceria", "Emosional minor"],
     "suasana romantis", "a romantic mood"),
]


def _parse_key(brief: str) -> tuple[str, bool, str | None]:
    """Baca kunci dari tulisan apa adanya: 'la minor', 'a minor',
    'Am', 'Amin', 'kunci G', 'nada dasar fis minor', 'do mayor'."""
    low = brief.lower()
    m = re.search(r"\b(cis|dis|fis|gis|ais|des|ges|bes|es|as|do|re|mi|fa|sol|la|si|ti)"
                  r"\s*-?\s*(minor|min|mayor|major|m)?\b", low)
    if m and (m.group(2) or re.search(r"(kunci|nada dasar|key of)\s*$", low[:m.start()])):
        name = KRES_MOL.get(m.group(1)) or SOLFEGE[m.group(1)]
        return name, m.group(2) in ("minor", "min", "m"), m.group(0).strip()
    m = (re.search(r"\b(C#|Db|Eb|F#|Ab|Bb|[A-Ga-g])\s*-?\s*(minor|min|mayor|major)\b", brief)
         or re.search(r"\b(C#|Db|Eb|F#|Ab|Bb|[A-G])(m|min)\b", brief)
         or re.search(r"(?:kunci|nada dasar|key of)\s+(C#|Db|Eb|F#|Ab|Bb|[A-Ga-g])\b", brief, re.I)
         or re.search(r"\b(C#|Db|Eb|F#|Ab|Bb|[A-G])\b", brief))
    if not m:
        return "C", False, None
    root = m.group(1)
    root = root[0].upper() + root[1:] if len(root) > 1 else root.upper()
    suffix = m.group(2) if m.lastindex and m.lastindex >= 2 else None
    return root, suffix in ("minor", "min", "m"), m.group(0).strip()


def chords(inputs: dict) -> str:
    brief = str(inputs.get("brief", ""))
    en = _en(inputs)
    root_name, is_minor, heard = _parse_key(brief)
    root = KEYS[root_name]
    progs = list(MINOR_PROGRESSIONS if is_minor else PROGRESSIONS)
    heard_mood = None
    for pattern, first_labels, label_id, label_en in CHORD_MOODS:
        if re.search(rf"\b(?:{pattern})\b", brief.lower()):
            heard_mood = label_en if en else label_id
            progs.sort(key=lambda pr: first_labels.index(pr[0])
                       if pr[0] in first_labels else len(first_labels))
            break
    if en:
        key_label = f"{root_name} {'minor' if is_minor else 'major'}"
        lines = [f"## Chord progressions in the key of {key_label}\n"]
    else:
        key_label = f"{root_name} {'minor' if is_minor else 'mayor'}"
        lines = [f"## Progresi akor dalam kunci {key_label}\n"]
    if heard or heard_mood:
        bits = []
        if heard:
            bits.append(f'"{heard}" = {key_label}')
        if heard_mood:
            bits.append(heard_mood)
        lines.append(("_I understand you mean: " if en else "_Saya pahami maksudmu: ")
                     + ", ".join(bits) + "._\n")
    for label, prog, roman in progs:
        chord_names = " – ".join(NAMES[(root + step) % 12] + suffix for step, suffix in prog)
        shown = (MINOR_LABELS_EN.get(label, label) if is_minor else LABELS_EN.get(label, label)) if en else label
        lines.append(f"- **{shown}** ({roman}): {chord_names}")
    if en:
        lines.append("\nPlay each chord for 1 bar in 4/4, or 2 beats at a faster tempo. "
                     "To transpose, shift every chord by the same interval.\n\n" + _label(inputs))
    else:
        lines.append("\nMainkan tiap akor 1 bar pada 4/4, atau 2 ketukan untuk tempo cepat. "
                     "Transposisi: geser semua akor dengan interval yang sama.\n\n" + _label(inputs))
    return "\n".join(lines)


def summarize(inputs: dict) -> str:
    text = str(inputs.get("brief", "")).strip()
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text) if len(s.strip()) > 25]
    en = _en(inputs)
    if len(sentences) < 3:
        return ("The text is too short to summarize by picking key sentences. Please provide at least a few paragraphs."
                if en else
                "Teks terlalu pendek untuk diringkas secara ekstraktif. Berikan minimal beberapa paragraf.")
    freq = Counter(_keywords(text, 200))
    scored = sorted(
        ((sum(freq[w] for w in _keywords(s, 50)) / max(len(s.split()), 1), i, s)
         for i, s in enumerate(sentences)), reverse=True)
    low = text.lower()
    if re.search(r"\b(singkat|pendek|sependek|brief|short)\b", low):
        want = max(2, len(sentences) // 6)
    elif re.search(r"\b(detail|panjang|lengkap|mendalam|detailed)\b", low):
        want = max(4, len(sentences) // 3)
    else:
        want = max(3, len(sentences) // 4)
    keep = sorted(scored[:want], key=lambda x: x[1])
    keywords = ", ".join(_keywords(text, 10))
    body = "\n".join(f"- {s}" for _, _, s in keep)
    if en:
        return (f"## Summary (key sentences)\n\n{body}\n\n**Keywords:** {keywords}\n\n"
                f"_The most important sentences were picked from your original text "
                f"({len(keep)} of {len(sentences)} sentences)._\n\n" + _label(inputs))
    return (f"## Ringkasan ekstraktif\n\n{body}\n\n**Kata kunci:** {keywords}\n\n"
            f"_Kalimat terpenting dipilih dari teks asli "
            f"({len(keep)} dari {len(sentences)} kalimat)._\n\n" + _label(inputs))


def _initials(text: str) -> str:
    words = re.findall(r"[A-Za-z0-9]+", text)
    return "".join(w[0].upper() for w in words[:2]) or "A"


def logo_svg(inputs: dict) -> str:
    brief = str(inputs.get("brief", "Brand"))
    initials = _initials(brief)
    hue = int(hashlib.md5(brief.encode()).hexdigest()[:4], 16) / 0xFFFF
    c1, c2 = _hsl_hex(hue, 0.7, 0.5), _hsl_hex(hue + 1 / 12, 0.7, 0.45)
    words = re.findall(r"[A-Za-z0-9]+", brief)[:3]
    raw_name = " ".join(words)
    while len(raw_name) > 28 and " " in raw_name:
        raw_name = raw_name.rsplit(" ", 1)[0]
    name = html.escape(raw_name[:28] or "Brand")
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
    if _en(inputs):
        return (f"## Logo concept (editable SVG)\n\n```svg\n{svg}\n```\n\n"
                f"Colors: `{c1}` → `{c2}`. Save the SVG block above as an `.svg` file, "
                "then edit it in Inkscape/Figma. This is a simple geometric starting concept.\n\n"
                + _label(inputs))
    return (f"## Konsep logo (SVG, bisa diedit)\n\n```svg\n{svg}\n```\n\n"
            f"Warna: `{c1}` → `{c2}`. Simpan blok SVG di atas sebagai file `.svg`, "
            "lalu edit di Inkscape/Figma. Ini konsep awal geometris sederhana.\n\n"
            + _label(inputs))


def icon_svg(inputs: dict) -> str:
    brief = str(inputs.get("brief", "")).lower()
    shapes = {
        "bintang|star": '<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z"/>',
        "hati|love|heart": '<path d="M12 21s-7.5-4.9-10-9.3C.4 8.6 2.3 5 5.7 5c2 0 3.4 1.1 4.3 2.4h4c.9-1.3 2.3-2.4 4.3-2.4 3.4 0 5.3 3.6 3.7 6.7C19.5 16.1 12 21 12 21z" transform="scale(.92) translate(1,0)"/>',
        "musik|music|nada": '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
        "kamera|camera|foto": '<rect x="2" y="6" width="20" height="14" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M8 6l1.5-3h5L16 6"/>',
        "play|video": '<circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z"/>',
        "daun|leaf|tanaman": '<path d="M5 19C5 10 12 4 20 4c0 8-6 15-15 15z"/><path d="M5 19c3-6 7-10 12-12"/>',
        "api|fire|semangat": '<path d="M12 3c1 4-4 6-4 10a4.5 4.5 0 0 0 9 0c0-2-1-3.5-2-5 2 1 3.5 3 3.5 5.5A6.5 6.5 0 0 1 5.5 13C5.5 8 11 6.5 12 3z"/>',
        "petir|listrik|lightning": '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>',
        "matahari|sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 17.5l2 2M19.5 4.5l-2 2M6.5 17.5l-2 2"/>',
        "bulan|moon|malam": '<path d="M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10z"/>',
        "awan|cloud": '<path d="M7 18a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 10a4 4 0 0 1-1 8z"/>',
        "keranjang|belanja|cart|toko|jualan": '<path d="M3 4h2l2.5 12h11L21 8H7"/><circle cx="10" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/>',
        "rumah|home": '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
        "telepon|phone|hubungi": '<path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
        "centang|check|selesai": '<path d="M4 12.5l5 5L20 6.5"/>',
    }
    body = next((v for k, v in shapes.items() if re.search(k, brief)),
                '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>')
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="240" height="240" '
           f'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
           f'stroke-linejoin="round">{body}</svg>')
    if _en(inputs):
        return (f"## SVG icon\n\n```svg\n{svg}\n```\n\n"
                "A 24×24 stroke icon; change `currentColor` and `stroke-width` as needed.\n\n"
                + _label(inputs))
    return (f"## Ikon SVG\n\n```svg\n{svg}\n```\n\n"
            "Ikon garis 24×24; ubah `currentColor` dan `stroke-width` sesuai kebutuhan.\n\n"
            + _label(inputs))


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
    if _en(inputs):
        return (f"## Generative SVG illustration/pattern\n\n```svg\n{svg}\n```\n\n"
                "The pattern is deterministic: the same brief always makes the same pattern. "
                "Edit its colors/shapes in Inkscape.\n\n" + _label(inputs))
    return (f"## Ilustrasi/pola SVG generatif\n\n```svg\n{svg}\n```\n\n"
            "Pola yang sama selalu dihasilkan dari brief yang sama. "
            "Edit warna/bentuknya di Inkscape.\n\n" + _label(inputs))


LOCAL_EXECUTORS = {
    "creator-hashtag-generator": hashtags,
    "design-color-palette-generator": palette,
    "music-chord-progression-assistant": chords,
    "writing-summarizer": summarize,
    "design-logo-concept-generator": logo_svg,
    "design-icon-generator": icon_svg,
    "design-svg-generator": svg_pattern,
}
