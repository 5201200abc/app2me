import assert from "node:assert/strict";
import test from "node:test";
import type React from "react";
import type { KeyEvent } from "@mbears/opentui-core";
import type { SelectionState } from "./app-model.js";
import { selectedEffortOption } from "./app-input.js";
import { effortSliderWindow } from "./app-effort-slider-panel.js";
import { handleSelectionKey } from "./app-selection-keyboard.js";

function makeSelection(): SelectionState {
  return {
    layout: "slider", filterable: false, filter: "", selectedIndex: 2,
    title: "Set Effort", prompt: "Select reasoning effort.", emptyMessage: "No efforts.",
    items: ["disabled", "low", "high", "max"].map((id) => ({
      id, primary: id, command: `/effort ${id}`, meta: id === "high" ? "(current)" : undefined,
    })),
  };
}

test("arrow navigation clamps endpoints, Enter submits and Escape does not submit", () => {
  let state: SelectionState | undefined = makeSelection();
  const submitted: string[] = [];
  const setState: React.Dispatch<React.SetStateAction<SelectionState | undefined>> = (action) => {
    state = typeof action === "function" ? action(state) : action;
  };
  const press = (name: string) => handleSelectionKey(
    { name } as KeyEvent, state!, setState, () => {},
    async (value) => { submitted.push(value); },
  );
  press("right"); press("right");
  assert.equal(state?.selectedIndex, 3);
  press("return");
  assert.deepEqual(submitted, ["/effort max"]);
  state = makeSelection();
  press("left"); press("left"); press("left");
  assert.equal(state?.selectedIndex, 0);
  press("escape");
  assert.equal(state, undefined);
  assert.equal(submitted.length, 1);
});

test("narrow slider keeps the highlight visible within available width", () => {
  for (const width of [8, 24, 80]) {
    const window = effortSliderWindow(makeSelection(), width);
    assert.equal(window.items[window.selectedIndex]?.id, "high");
    assert.ok(window.items.length * window.cellWidth <= window.width);
  }
});

test("bare effort commands reach the selector instead of committing composer defaults", () => {
  const options = [{ id: "low", label: "low" }];
  assert.equal(selectedEffortOption("/effort", { selectedIndex: 0 }, options), undefined);
  assert.equal(selectedEffortOption("/variant ", { selectedIndex: 0 }, options), undefined);
  assert.equal(selectedEffortOption("/effort low", { selectedIndex: 0 }, options)?.id, "low");
});
