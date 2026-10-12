---
name: pptx
description: Read, create and edit PowerPoint presentations (.pptx); verify contents and rendered layout before delivering files.
---

# Presentations

Use this skill for PowerPoint presentations (.pptx). Work in the user's workspace and preserve
unrelated files. Select the host's available Python interpreter; import the libraries
in ../../scripts/requirements.txt before starting. If unavailable, install them in a
workspace virtual environment when authorized by the task, or report the missing dependency.
Do not assume a private machine-specific runtime path.

The bundled helper is ../../scripts/artifact.py, relative to this SKILL.md directory.
It reads files as JSON or creates a file from a JSON content plan:

```sh
python3 /absolute/plugin/root/scripts/artifact.py read /absolute/input.pptx
python3 /absolute/plugin/root/scripts/artifact.py create /absolute/plan.json /absolute/output.pptx
```

Example plan:

```json
{"slides":[{"title":"Overview","body":"First point\nSecond point"}]}
```

Preserve masters, slide order and existing layouts when editing. Use python-pptx to edit shapes and text, and keep content within slide bounds.

For richer creation or edits, use the same installed library directly in a workspace
Python script. Read the original first, apply the user's requested changes, save a
copy unless overwriting is requested, and reopen to verify text and document structure.
For DOCX/PPTX/XLSX, use an installed LibreOffice to export a PDF when available.
For PDF, use an installed PDF renderer (such as pdftoppm) to inspect every affected page.
Inspect images for clipping, overlap, broken glyphs, table alignment and page boundaries.
Repair defects and render again. If a renderer is unavailable, state that visual
verification could not be completed; never claim rendered verification from XML or text.
Return a link to the saved deliverable and concise actual verification results.
