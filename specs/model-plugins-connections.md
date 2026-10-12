# Models, plugins and Connections

## Product rules

Local HuggingFace models accept manually selected GGUF model files and vision
projectors through the existing platform file picker. Host-side asynchronous
import and model discovery own accepted files and metadata; the UI never infers
vision support from a selected filename alone. Failures are visible and do not
overwrite existing models. Each discovered model has an independently collapsible
details list. Distinct models imported from one source folder remain isolated;
only model shards share an import directory. A projector imported with several
distinct models requires explicit model selection rather than guessing its target.
The local provider can be renamed through the same persisted provider
settings owner as DeepSeek; identity and connection configuration do not change.

Documents, PDF, Spreadsheets and Presentations are real bundled, enabled-by-default
official plugins with their skill assets, listings and distinct colored icons.
Installed management and conversation mention catalogs use the existing plugin
resolver and enablement state. Internal Node Repl Host stays available to runtime
consumers but is excluded from user-facing plugin candidates.

Opening the composer plus menu selects no item. Arrow keys begin at the first or
last enabled item; Enter with no selection performs no action. Pointer selection
and editor selection restoration continue working. Widen the menu while retaining
a viewport width bound. Plugin titles in settings use the same heading weight as
other settings page headings. The composer project chip has no adjacent remote
connection shortcut.

## Connections ownership

Coding begins with one Connections section, with in-page mobile remote control
and remote workspace tabs. Selecting it opens settings content, without a dialog
or new native window. Both tabs start with a Hooks-style section and Add action;
only Add mounts configuration. SSH, Docker and Windows WSL continue to use the existing
Root-owned connection admission callbacks and the same wizard flow instance.
An inline presentation changes only the rendering target; it does not duplicate
connections, sessions, Agent or Host state. Leaving the page minimizes an accepted
flow; explicit cancellation retains existing confirmation and lease checks.
Mobile controls retain workspace identity and the existing desktop Host attachment.
Channel configuration reuses existing Bot controls. Unsupported Web capabilities
are not exposed. No workspace produces an explanatory empty state for mobile
control while remote workspace setup remains available.

```mermaid
sequenceDiagram
    participant Nav as Settings Connections
    participant View as Inline presentation
    participant Root as Existing flow owner
    participant Host as Existing window Host
    Nav->>View: Choose mobile or remote tab
    Nav->>View: Add connection
    View->>Root: Mount rendering target / existing command
    Root->>Host: Existing connection admission with request ID
    Host-->>Root: Existing progress and session events
    Root-->>View: Current flow state
    Nav->>Root: Unmount rendering target (minimize)
```

## Acceptance

- Import a model and matching projector; rescan, persistence, rejection and vision
  metadata are verified using real temporary GGUF files and host-side discovery.
- Rename the local provider and reload settings; independently collapse models.
- All four document plugins seed usable skills and are visible in management and
  enabled mention catalogs; disabling one removes it from the mention menu.
- No initial plus-menu selection or attachment activation; keyboard and pointer
  activation work, colored icons load, internal host is absent, no narrow overflow.
- Plugin page heading weight matches other settings titles.
- Connections navigation renders in-page; mobile identity is retained and the same
  SSH/Docker/WSL wizard advances, cancels, minimizes and resumes safely.
- Composer project chip has no remote connection shortcut.
- Desktop/Web, Chinese/English, light/dark and narrow layouts are exercised;
  typecheck, lint and architecture gates pass with baseline warnings reported.
