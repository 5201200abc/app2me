# Workspace side pane toggle

The top-right tool pane toggle is available only for an existing conversation. A new
conversation header does not expose it. Existing conversations can expand an empty
pane to the existing Open tab launcher, collapse it, and reopen its existing tabs.
Toggling does not create or switch tabs.

`useAppPanels` owns the scoped collapsed preference and tabs. The header issues its
existing toggle command; `useAnimatedResizablePanel` projects visibility into panel
width. The first expansion must work after mounting collapsed. Subsequent
toggles preserve the chosen width. No session, protocol, or remote state changes.

```mermaid
sequenceDiagram
  participant Header
  participant Owner as useAppPanels
  participant Layout as useAnimatedResizablePanel
  participant Panel
  Header->>Owner: toggle
  Owner->>Layout: collapsed preference / open
  Layout->>Panel: expand or collapse
```

Acceptance scenarios: draft header has no tool pane toggle; an existing empty thread
opens the launcher on the first click; its close button collapses the pane; reopening
works repeatedly; existing content remains available; restored expanded layouts keep
their width; desktop and narrow Web headers follow the same visibility rule.
