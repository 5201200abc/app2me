import React from "react";
import type { SelectionState } from "./app-model.js";
import { palette } from "./app-model.js";
import { visibleSelectionItemWindow } from "./app-selection-keyboard.js";
import { displayWidth, truncateDisplay } from "./app-terminal-width.js";

const MIN_STOP_WIDTH = 12;
const DEFAULT_WIDTH = 80;
const PANEL_INSET = 4;
const PANEL_HEIGHT = 8;
const h = React.createElement;

export function effortSliderWindow(selection: SelectionState, contentWidth = DEFAULT_WIDTH) {
  const width = Math.max(1, Math.floor(contentWidth) - PANEL_INSET);
  const visibleCount = Math.max(1, Math.floor(width / MIN_STOP_WIDTH));
  const window = visibleSelectionItemWindow(selection.items, selection.selectedIndex, visibleCount);
  const cellWidth = Math.max(1, Math.floor(width / Math.max(1, window.items.length)));
  return { ...window, cellWidth, width };
}

export function EffortSliderPanel({ contentWidth, selection }: {
  contentWidth?: number;
  selection: SelectionState;
}): React.ReactElement {
  const window = effortSliderWindow(selection, contentWidth);
  const selected = window.items[window.selectedIndex];
  return h("box", {
    title: selection.title,
    style: {
      backgroundColor: palette.panel, border: true, borderColor: palette.accent,
      flexDirection: "column", height: PANEL_HEIGHT, paddingLeft: 1, paddingRight: 1,
      width: "100%",
    },
  },
  h("text", { style: { fg: palette.muted, height: 1 } }, selection.prompt),
  h("box", { style: { flexDirection: "row", height: 2, width: "100%" } },
    ...window.items.map((item, index) => {
      const active = index === window.selectedIndex;
      const midpoint = Math.floor(window.cellWidth / 2);
      const left = index === 0 && window.startIndex === 0 ? " " : "─";
      const right = window.startIndex + index === selection.items.length - 1 ? " " : "─";
      const label = truncateDisplay(`${item.primary}${item.meta ? "*" : ""}`, window.cellWidth);
      const labelPadding = " ".repeat(Math.max(0, midpoint - Math.floor(displayWidth(label) / 2)));
      const track = left.repeat(midpoint) + (active ? "◉" : "●")
        + right.repeat(Math.max(0, window.cellWidth - midpoint - 1));
      return h("box", { key: item.id, style: { flexDirection: "column", width: window.cellWidth } },
        h("text", { style: { fg: active ? palette.accent : palette.muted } }, track),
        h("text", { style: { fg: active ? palette.accent : palette.text } },
          truncateDisplay(labelPadding + label, window.cellWidth)),
      );
    }),
  ),
  h("text", { style: { fg: palette.accent, height: 1 } },
    truncateDisplay(selected ? `${selected.primary} ${selected.meta ?? ""}`.trim()
      : selection.emptyMessage, window.width)),
  h("text", { style: { fg: palette.muted, height: 1 } },
    truncateDisplay(selection.help ?? "", window.width)),
  );
}
