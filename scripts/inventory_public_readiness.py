"""Generate docs/KESIAPAN_PUBLIK.md from the real catalog and media code.

Run from the repository root:
    python3 scripts/inventory_public_readiness.py

The classification is deliberately conservative: LLM tools are central
AI, the seven deterministic local tools run in the browser, and every
media tool stays unavailable in the public edition until the queued
media worker passes its own gate. Media Lab special panels are not
invented into readiness claims; only conversion operations that can be
counted in code are counted.
"""
from __future__ import annotations

import ast
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "shared" / "tools.json"
MEDIA = ROOT / "backend" / "app" / "media.py"
OUTPUT = ROOT / "docs" / "KESIAPAN_PUBLIK.md"

READINESS = {
    "llm": ("AI terpusat", "Siap publik lewat gateway + kuota"),
    "local": ("Browser", "Siap publik di browser, aturan tetap bukan AI"),
    "media": ("Media/worker", "Belum tersedia publik; hanya lokal sampai worker beta lulus"),
}


def media_conversion_counts() -> tuple[int, int]:
    tree = ast.parse(MEDIA.read_text(encoding="utf-8"))
    counts: dict[str, int] = {}
    for node in tree.body:
        if not isinstance(node, ast.Assign):
            continue
        names = [target.id for target in node.targets
                 if isinstance(target, ast.Name)]
        for name in names:
            if name == "OPERATIONS" and isinstance(node.value, ast.Dict):
                counts[name] = len(node.value.keys)
            if name == "IMAGE_OPS" and isinstance(
                    node.value, (ast.List, ast.Tuple, ast.Set)):
                counts[name] = len(node.value.elts)
    return counts.get("OPERATIONS", 0), counts.get("IMAGE_OPS", 0)


def main() -> None:
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    tools = catalog["tools"]
    studios = {studio["id"]: studio["name"]
               for studio in catalog["studios"]}
    counts = Counter(tool["execution_mode"] for tool in tools)
    operations, image_ops = media_conversion_counts()
    conversions = operations + image_ops

    lines = [
        "# Kesiapan Publik Katalog — AI Creative Ecosystem",
        "",
        "> Dokumen ini dihasilkan terprogram oleh "
        "`scripts/inventory_public_readiness.py` dari "
        "`shared/tools.json` dan `backend/app/media.py`. Jangan sunting "
        "hitungan/tabelnya manual; jalankan ulang script setelah katalog "
        "atau operasi media berubah.",
        "",
        "## Ringkasan jujur",
        "",
        f"- Total katalog: **{len(tools)} tool**.",
        f"- **{counts['llm']} tool AI terpusat**: siap di edisi publik "
        "lewat AI gateway dan kuota harian.",
        f"- **{counts['local']} tool browser**: siap di edisi publik, "
        "berjalan langsung di browser dengan aturan tetap, bukan AI, "
        "tanpa API/model/kunci dan tanpa memotong jatah AI.",
        f"- **{counts['media']} tool media**: belum tersedia di edisi "
        "publik. Tool ini tidak ditampilkan sebagai siap pakai dan "
        "tidak mempunyai tombol jalankan palsu; jalurnya tetap edisi "
        "lokal sampai worker media antrean lulus gerbang Fase 3.",
        f"- Total yang benar-benar siap ditawarkan di katalog publik "
        f"saat ini: **{counts['llm'] + counts['local']} dari "
        f"{len(tools)} tool**.",
        "",
        "## Media Lab",
        "",
        f"Kode media memuat **{conversions} operasi konversi** yang dapat "
        f"dihitung langsung ({operations} `OPERATIONS` + {image_ops} "
        "`IMAGE_OPS`). Kemampuan khusus/panel lain yang selama ini "
        "disebut dalam total Media Lab **belum diinventarisasi satu per "
        "satu untuk kesiapan publik**, jadi tidak diberi label siap, "
        "beta, browser, server ringan, atau worker secara tebakan. "
        "Semuanya tetap hanya lokal di edisi publik sampai inventaris "
        "dan gerbang worker selesai.",
        "",
        "## Inventaris 97 tool",
        "",
        "| Tool | Studio | Mode katalog | Jalur publik | Kesiapan awal |",
        "|---|---|---|---|---|",
    ]
    for tool in tools:
        route, readiness = READINESS[tool["execution_mode"]]
        lines.append(
            f"| {tool['name']} (`{tool['id']}`) | "
            f"{studios.get(tool['studio'], tool['studio'])} | "
            f"`{tool['execution_mode']}` | {route} | {readiness} |")
    lines.extend([
        "",
        "## Batas klaim",
        "",
        "- \"Siap publik\" di dokumen ini berarti jalur eksekusinya nyata "
        "di fondasi lokal; layanan publiknya sendiri belum live/deploy.",
        "- Tool AI terpusat tetap bergantung pada provider, kuota, dan "
        "pagu biaya operator; bukan gratis tanpa batas.",
        "- Tool browser menghasilkan output aturan tetap dan harus selalu "
        "dilabeli bukan AI.",
        "- Tool media yang belum tersedia boleh disebut sebagai kelompok "
        "\"segera/worker beta\" hanya tanpa tombol jalankan dan tanpa "
        "janji tanggal.",
        "",
    ])
    OUTPUT.write_text("\n".join(lines), encoding="utf-8")
    print(
        f"Wrote {OUTPUT.relative_to(ROOT)}: {len(tools)} tools "
        f"({counts['llm']} central AI, {counts['local']} browser, "
        f"{counts['media']} media unavailable), "
        f"{conversions} counted media conversions.")


if __name__ == "__main__":
    main()
