from openpyxl import Workbook, load_workbook


def read(path):
    book = load_workbook(path, data_only=False)
    return {"sheets": [{"name": sheet.title, "rows": [list(row) for row in sheet.iter_rows(values_only=True)]} for sheet in book.worksheets]}


def create(plan, path):
    book = Workbook()
    for index, sheet in enumerate(plan.get("sheets", [{"name": "Sheet1", "rows": []}])):
        target = book.active if index == 0 else book.create_sheet()
        target.title = sheet["name"]
        for row in sheet.get("rows", []):
            target.append(row)
    book.save(path)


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
