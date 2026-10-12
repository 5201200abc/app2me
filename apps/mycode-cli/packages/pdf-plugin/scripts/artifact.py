from html import escape
from pypdf import PdfReader
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont


def read(path):
    return {"pages": [page.extract_text() or "" for page in PdfReader(path).pages]}


def create(plan, path):
    pdfmetrics.registerFont(UnicodeCIDFont("STSong-Light"))
    styles = getSampleStyleSheet()
    styles["Title"].fontName = "STSong-Light"
    styles["BodyText"].fontName = "STSong-Light"
    story = []
    if plan.get("title"):
        story.append(Paragraph(escape(plan["title"]), styles["Title"]))
    for text in plan.get("paragraphs", []):
        story.extend([Paragraph(escape(str(text)).replace("\n", "<br/>"), styles["BodyText"]), Spacer(1, 8)])
    SimpleDocTemplate(str(path)).build(story)


# Original MyCode helper; Apache-2.0 (see repository LICENSE).
import json
import sys
from pathlib import Path


def main():
    if len(sys.argv) < 3 or sys.argv[1] not in {"read", "create"}:
        raise SystemExit("Usage: script.py read FILE | create PLAN_JSON OUTPUT")
    action = sys.argv[1]
    source = Path(sys.argv[2])
    if action == "read":
        print(json.dumps(read(source), ensure_ascii=False))
    else:
        if len(sys.argv) != 4:
            raise SystemExit("create requires PLAN_JSON OUTPUT")
        target = Path(sys.argv[3])
        if target.exists():
            raise FileExistsError(target)
        target.parent.mkdir(parents=True, exist_ok=True)
        create(json.loads(source.read_text(encoding="utf-8")), target)


if __name__ == "__main__":
    main()
