from pptx import Presentation


def read(path):
    deck = Presentation(path)
    return {"slides": [{"text": [shape.text for shape in slide.shapes if shape.has_text_frame]} for slide in deck.slides]}


def create(plan, path):
    deck = Presentation()
    for content in plan.get("slides", []):
        slide = deck.slides.add_slide(deck.slide_layouts[1])
        slide.shapes.title.text = content.get("title", "")
        slide.placeholders[1].text = content.get("body", "")
    deck.save(path)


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
