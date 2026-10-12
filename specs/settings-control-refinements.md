# Settings control surfaces

## Product rules

- Keyboard shortcuts retain the command column's current typography. The page
  heading increases to `text-ui-xl`. All other
  table labels, scope labels, key symbols, recording hints, search/reset controls
  and edit/delete icons increase using shared UI tokens. Key caps and action targets
  accommodate those sizes on desktop and narrow Web layouts.
- Browser and Computer Use navigation retain their labels and icons. Their page
  headings read 控制 / Control; capability card headings use Browser / Computer Use.
  Browser data and
  permission descriptions retain their existing meaning.
- Connections follows Hooks' section header, action and dashed empty-state
  pattern, with a single Add in the empty state. Entering Connections or switching its mobile/remote tabs shows Add;
  it does not mount a connection/configuration form. Add opens the existing
  configuration flow; Back returns to the section. Missing workspace disables
  mobile Add and retains the project-required guidance.
- Plugins lists materialized document/third-party plugins with smaller icons,
  text, gaps and switches. Official browser-use, computer-use and node-repl-host
  are runtime capabilities and do not appear or affect search counts here.
- The composer's + menu presents Browser and Computer Use in a Control section,
  separate from plugins. Computer Use uses the shared gradient pointer logo;
  Browser uses the Browser outline on blue/white artwork. Disabled capabilities
  remain visible but cannot insert references; their hint directs users to
  settings. Enabled entries use the existing catalog identity and mention path.
  Ordinary @ candidates continue to exclude disabled entries.

## Ownership and ordering

Connections owns only its tab and list/form presentation. Root retains the sole
SSH/Docker wizard and its request/session owner. Mobile configuration retains the
existing BotsDialog owner. Mounting a section makes no remote request. Add mounts
the existing surface; unmounting does not duplicate or cancel an accepted request.
The reference catalog remains workspace/session-authoritative, including frozen
session enablement and conflicts. No UI change enables a runtime capability or
creates fake catalog entries. Public shared IDs distinguish official capabilities
from third-party plugins with similar names.

```mermaid
sequenceDiagram
  participant User
  participant Section as Connections presentation
  participant Root as Existing wizard owner
  User->>Section: Open / switch tab
  Section-->>User: Section header + Add
  User->>Section: Add remote connection
  Section->>Root: Mount existing inline surface
  User->>Root: Submit connection
  Root->>Root: Existing request / session admission
  User->>Section: Back
  Section->>Root: Remove inline surface, retain owner
```

## Acceptance

Desktop and Web, both locales and themes, show unchanged navigation labels and
Control content headings. Shortcut symbols/icons and non-command text compute
larger while command labels retain their previous size; recording/search still
work. Connections starts with Add on both tabs and mounts the mobile or sole remote
surface only after Add; returning/switching removes the form. Four built-in document
rows remain visible while browser/computer/host rows and counts are absent. Compact
rows retain scoped saves, refresh and rollback. The real + menu shows both capability
logos, gates disabled/conflicted entries, and inserts enabled entries with the
existing identity. Narrow views have no horizontal overflow.
