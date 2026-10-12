# Interactive effort selection

Submitting `/effort` or its existing `/variant` alias opens a horizontal, discrete level selector. `/effort list` retains the textual list; `/effort <level>` retains direct selection and persistence. Only levels supplied by the current model appear, in their existing order; no synthetic medium or other level is added.

The command center returns a TuiSelection with `layout: "slider"`, nonfilterable items, and the current level's selectedIndex. The TUI's existing SelectionState owns the uncommitted highlight. Left/right arrows move it with clamped endpoints; up/down remain supported. Enter submits the highlighted item's existing `/effort <level>` command, and Escape closes the panel without changing effort. The current level marker stays visible while highlighting another level.

The panel shows connected stops, labels, selected level information, and keyboard hints. Narrow terminals display a bounded window around the highlighted level rather than overflow. Empty model capabilities retain the existing unavailable message. Native terminal themes retain the existing palette. Busy command handling continues through the local command-result path.

```mermaid
sequenceDiagram
  participant CLI as Command center
  participant TUI as SelectionState
  participant App as Session runtime
  CLI->>App: read current model levels
  CLI->>TUI: slider selection / current index
  TUI->>TUI: arrows update highlight; Escape discards
  TUI->>CLI: Enter /effort selected-level
  CLI->>App: existing setThoughtLevel and persistence
  App->>TUI: committed thoughtLevel or existing error
```

Acceptance: bare commands open the slider even with loaded composer suggestions; the initial highlight matches the current effort; left/right do not wrap; Enter changes the selected effort through the existing setter; Escape leaves it unchanged; `/effort list` remains textual; arbitrary supported level sets and narrow terminals are covered; unsupported models do not open a slider.
