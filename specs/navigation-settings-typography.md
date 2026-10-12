# Navigation and settings typography

## Product rules

MyCode and MyChat primary sidebar actions share `text-ui-lg` labels and icons
measuring `--ui-space × 5`. Action rows measure `--ui-space × 9`, maintaining room
for the larger content. Existing keyboard shortcut labels retain their secondary
typography. Desktop, mobile Web, light/dark themes, and Chinese/English use the
same sizes and remain operable without overflow.

Settings headings use one `text-ui-lg` size across every section group, including
Basic, Integrations, Coding, Tools, and Cost. Page titles, resource page titles,
subsection headings, card titles, and shared setting row/capability labels follow this rule;
descriptions and editable content retain their existing roles. The keyboard shortcut
page title uses `text-ui-xl` under the later shortcut readability requirement;
its command column retains the previous typography.

The default UI preference remains 16. The checked-out stylesheet's root size is
15px, so its default `1rem` UI token currently resolves to 15px. This change does
not alter that root or the stored font-size preference.

## Navigation and ownership

Connections is the first entry in the Settings sidebar's Coding group. Its in-page
remote connection panel reuses the existing Root-owned connection wizard. Its mobile
remote control panel reuses the existing controls without a top-level dialog, retaining the
current workspace path and identity. It attaches to the existing desktop Host;
opening settings must not create an Agent, Host, remote session, or duplicate
connection state. The footer mobile-control shortcut is removed. Contextual
project/workspace connection workflows continue to use the same owner.

Web layouts must not expose desktop-only mobile pairing or unsupported remote
connection capabilities. Mobile control requires an active workspace;
the remote connection panel remains usable without an active workspace when supported.
Narrow settings navigation retains tooltip labels and accessible names.

```mermaid
sequenceDiagram
    participant User
    participant Nav as Settings Coding
    participant Root
    participant Panel as Connections panels
    participant Host as Existing window Host
    User->>Nav: Connections
    Nav->>Panel: Show mobile / remote section with Add
    User->>Panel: Add connection
    Panel->>Root: Mount existing connection wizard inline
    Root->>Host: Existing connection command
    Panel->>Host: Existing attachment command with workspace identity
```

## Acceptance

- Primary action labels and SVG dimensions match between MyCode and MyChat and
  are larger than their previous values.
- All settings heading roles have the same computed font size across groups,
  including the Browser and Appearance pages shown in the references.
- Connections appears first in Coding with working panels; mobile control
  is absent from the workspace footer and keeps the correct workspace identity.
- Desktop and narrow Web layouts remain usable in both themes and both languages;
  changing the UI font preference scales the shared sizes without changing root size.
- The reported global default matches the current stylesheet and preference code.
