# Conversation inventory activity

The inventory keeps its current workspace title and Changes row, then shows Background processes, Pull requests, and Sources in that order. Each populated activity section uses the existing semantic surface, divider, typography, single-line truncated titles, and icons. Empty sections are omitted. Both locales and desktop/mobile layouts are supported.

Background processes are the current session snapshot's `backgroundWorks` entries with `kind: "bash"`. Work IDs, titles, and status remain runtime-owned; the inventory neither polls nor persists another copy. Clicking a process invokes the same output-side-pane callback as the existing status panel, carrying workspace identity, remote session identity, session ID, and work ID. Read-only output inspection remains allowed. If the host cannot open output, the row remains informational.

Pull requests are derived from actual HTTP(S) PR URLs in user/assistant conversation text and successful tool output. A PR URL must identify an owner, repository, and numeric pull-request number. Structured `html_url`/`url` with `title` and Markdown link titles take precedence over a repository/number fallback. Query strings and fragments do not create duplicate entries. Issue URLs, failed tool output, and non-HTTP URLs are excluded. This list represents PRs observed in the loaded conversation, not all PRs on the repository. Sources retain their existing behavior.

The session projection remains the single owner; `ConversationInventoryModel` derives PR entries, while the inventory receives background work directly from the snapshot. No new protocol, persistence, repository access, timer, or GitHub query is introduced. Clicks use the existing browser or platform external-link interface. Missing or malformed evidence is skipped without affecting conversation rendering.

```mermaid
flowchart LR
  S[Session snapshot owner] --> B[backgroundWorks bash entries]
  S --> R[loaded conversation rows]
  R --> P[deduplicated PR projection]
  B --> I[Inventory sections]
  P --> I
  I --> O[existing output and browser callbacks]
```

Acceptance: duplicate PR references collapse while keeping a real title; two PRs render in the requested list style; issue links and failed calls do not become PRs; process status updates and removals follow new snapshots; process clicks preserve remote identity; PR clicks use the exact normalized URL; empty sections are hidden; long titles truncate without horizontal overflow at mobile width; both locales and themes remain legible; existing Changes and Sources interactions are unchanged.
