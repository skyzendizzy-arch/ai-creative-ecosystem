"""Project export to DOCX and PDF (local, no cloud).

Markdown is rendered structurally: headings, bold/italic runs, bullet and
numbered lists, code blocks. Anything unrecognized stays as plain text —
content is never dropped.
"""
from __future__ import annotations

import io
import re


def _parse_inline(text: str) -> list[tuple[str, bool, bool]]:
    """Split **bold** / *italic* into (text, bold, italic) runs."""
    runs, pos = [], 0
    for m in re.finditer(r"\*\*(.+?)\*\*|\*(.+?)\*", text):
        if m.start() > pos:
            runs.append((text[pos:m.start()], False, False))
        runs.append((m.group(1) or m.group(2), bool(m.group(1)), not m.group(1)))
        pos = m.end()
    if pos < len(text):
        runs.append((text[pos:], False, False))
    return runs or [(text, False, False)]


def _blocks(markdown: str) -> list[tuple[str, str]]:
    blocks, in_code, code = [], False, []
    for line in markdown.splitlines():
        if line.strip().startswith("```"):
            if in_code:
                blocks.append(("code", "\n".join(code))); code = []
            in_code = not in_code
            continue
        if in_code:
            code.append(line); continue
        stripped = line.strip()
        if not stripped:
            continue
        heading = re.match(r"^(#{1,3})\s+(.*)", stripped)
        if heading:
            blocks.append((f"h{len(heading.group(1))}", heading.group(2)))
        elif re.match(r"^[-*]\s+", stripped):
            blocks.append(("bullet", re.sub(r"^[-*]\s+", "", stripped)))
        elif re.match(r"^\d+[.)]\s+", stripped):
            blocks.append(("number", re.sub(r"^\d+[.)]\s+", "", stripped)))
        else:
            blocks.append(("p", stripped))
    if code:
        blocks.append(("code", "\n".join(code)))
    return blocks


def to_docx(title: str, markdown: str) -> bytes:
    from docx import Document
    doc = Document()
    doc.add_heading(title, level=0)
    for kind, text in _blocks(markdown):
        if kind.startswith("h"):
            doc.add_heading(text, level=int(kind[1]))
        elif kind in ("bullet", "number"):
            para = doc.add_paragraph(style="List Bullet" if kind == "bullet"
                                     else "List Number")
            for run_text, bold, italic in _parse_inline(text):
                run = para.add_run(run_text); run.bold, run.italic = bold, italic
        elif kind == "code":
            para = doc.add_paragraph()
            run = para.add_run(text); run.font.name = "Consolas"
        else:
            para = doc.add_paragraph()
            for run_text, bold, italic in _parse_inline(text):
                run = para.add_run(run_text); run.bold, run.italic = bold, italic
    buf = io.BytesIO(); doc.save(buf)
    return buf.getvalue()


def to_pdf(title: str, markdown: str) -> bytes:
    from fpdf import FPDF
    pdf = FPDF()
    pdf.set_auto_page_break(True, margin=18)
    pdf.add_page()
    pdf.set_font("helvetica", "B", 18)
    pdf.multi_cell(0, 10, _latin(title))
    pdf.ln(4)
    sizes = {"h1": 15, "h2": 13, "h3": 11.5}
    for kind, text in _blocks(markdown):
        plain = "".join(r[0] for r in _parse_inline(text))
        if kind in sizes:
            pdf.set_font("helvetica", "B", sizes[kind])
            pdf.ln(3); pdf.multi_cell(0, 8, _latin(plain)); pdf.ln(1)
        elif kind == "code":
            pdf.set_font("courier", "", 9)
            pdf.multi_cell(0, 5, _latin(text)); pdf.ln(2)
        else:
            pdf.set_font("helvetica", "", 11)
            prefix = "• " if kind == "bullet" else ""
            pdf.multi_cell(0, 6, _latin(prefix + plain)); pdf.ln(1.5)
    return bytes(pdf.output())


def _latin(text: str) -> str:
    """Core PDF fonts are Latin-1; replace unsupported glyphs visibly."""
    return text.encode("latin-1", "replace").decode("latin-1")
