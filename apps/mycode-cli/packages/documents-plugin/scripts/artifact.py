from docx import Document


def read(path):
    document = Document(path)
    return {"paragraphs": [p.text for p in document.paragraphs], "tables": [[[cell.text for cell in row.cells] for row in table.rows] for table in document.tables]}


def create(plan, path):
    document = Document()
    if plan.get("title"):
        document.add_heading(plan["title"], 0)
    for text in plan.get("paragraphs", []):
        document.add_paragraph(str(text))
    document.save(path)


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
