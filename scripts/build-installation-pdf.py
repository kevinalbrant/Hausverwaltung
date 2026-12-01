from __future__ import annotations

import re
import sys
from html import escape
from pathlib import Path
from xml.sax.saxutils import quoteattr

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    ListFlowable,
    ListItem,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
)


def inline(markdown: str) -> str:
    tokens = re.split(r"(\[[^\]]+\]\([^\)]+\)|\*\*.+?\*\*|`.+?`)", markdown)
    rendered: list[str] = []
    for token in tokens:
        if token.startswith("[") and "](" in token:
            label, url = re.fullmatch(r"\[([^\]]+)\]\(([^\)]+)\)", token).groups()
            rendered.append(f"<link href={quoteattr(url)} color=\"#23558A\">{escape(label)}</link>")
        elif token.startswith("**") and token.endswith("**"):
            rendered.append(f"<b>{escape(token[2:-2])}</b>")
        elif token.startswith("`") and token.endswith("`"):
            rendered.append(f"<font name=\"Courier\" size=\"8.5\">{escape(token[1:-1])}</font>")
        else:
            rendered.append(escape(token))
    return "".join(rendered)


def page_chrome(canvas, document) -> None:
    canvas.saveState()
    width, height = A4
    canvas.setStrokeColor(colors.HexColor("#DCE3EA"))
    canvas.setLineWidth(0.6)
    canvas.line(22 * mm, 17 * mm, width - 22 * mm, 17 * mm)
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#64748B"))
    canvas.drawString(22 * mm, 11 * mm, "Hausverwaltung - Windows 11")
    canvas.drawRightString(width - 22 * mm, 11 * mm, str(document.page))
    canvas.restoreState()


def make_story(markdown: str):
    base = getSampleStyleSheet()
    title = ParagraphStyle(
        "HVTitle", parent=base["Title"], fontName="Helvetica-Bold", fontSize=22,
        leading=27, textColor=colors.HexColor("#17324D"), alignment=TA_LEFT,
        spaceAfter=12,
    )
    heading = ParagraphStyle(
        "HVHeading", parent=base["Heading2"], fontName="Helvetica-Bold", fontSize=14,
        leading=18, textColor=colors.HexColor("#17324D"), spaceBefore=12,
        spaceAfter=5, keepWithNext=True,
    )
    body = ParagraphStyle(
        "HVBody", parent=base["BodyText"], fontName="Helvetica", fontSize=9.5,
        leading=14, textColor=colors.HexColor("#263746"), spaceAfter=7,
    )
    list_body = ParagraphStyle("HVList", parent=body, leftIndent=0, spaceAfter=1)

    lines = markdown.splitlines()
    story = []
    paragraph: list[str] = []

    def flush_paragraph() -> None:
        if paragraph:
            story.append(Paragraph(inline(" ".join(line.strip() for line in paragraph)), body))
            story.append(Spacer(1, 2))
            paragraph.clear()

    index = 0
    while index < len(lines):
        line = lines[index].strip()
        if not line:
            flush_paragraph()
            index += 1
            continue

        if line.startswith("# "):
            flush_paragraph()
            story.append(Paragraph(inline(line[2:]), title))
            index += 1
            continue
        if line.startswith("## "):
            flush_paragraph()
            story.append(Paragraph(inline(line[3:]), heading))
            index += 1
            continue
        if re.match(r"\d+\.\s+", line):
            flush_paragraph()
            items = []
            while index < len(lines) and re.match(r"\d+\.\s+", lines[index].strip()):
                text = re.sub(r"^\d+\.\s+", "", lines[index].strip())
                items.append(ListItem(Paragraph(inline(text), list_body), leftIndent=13))
                index += 1
            story.append(ListFlowable(items, bulletType="1", start="1", leftIndent=19, bulletFontName="Helvetica-Bold", bulletFontSize=9))
            story.append(Spacer(1, 9))
            continue

        paragraph.append(line)
        index += 1

    flush_paragraph()
    return story


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Nutzung: python scripts/build-installation-pdf.py <markdown> <pdf>")
    quelle = Path(sys.argv[1])
    ziel = Path(sys.argv[2])
    ziel.parent.mkdir(parents=True, exist_ok=True)
    document = SimpleDocTemplate(
        str(ziel), pagesize=A4, rightMargin=22 * mm, leftMargin=22 * mm,
        topMargin=22 * mm, bottomMargin=24 * mm,
        title="Hausverwaltung unter Windows 11 installieren",
        author="Hausverwaltung",
    )
    document.build(make_story(quelle.read_text(encoding="utf-8")), onFirstPage=page_chrome, onLaterPages=page_chrome)


if __name__ == "__main__":
    main()
