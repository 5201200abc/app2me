# Settings labels, icons and plugin enablement

## Product rules

The computer control navigation is named 计算机使用 / Computer Use. Its settings
navigation icon is Tabler Pointer2. The Browser navigation icon is Tabler Browser;
the Globe icon belongs to Connections. Connections is the first entry in Coding,
followed by the existing Coding entries. Platform availability remains unchanged.

The local HuggingFace provider's ellipsis menu contains Rename followed immediately
by Upload local GGUF files. The standalone upload button is removed; per-model
projector uploads remain available. The upload command uses the existing platform
file picker and provider import service without changing import ownership.

The Plugins tab displays all materialized built-in and installed plugins as rows,
with their icon, localized name, description and enablement switch. Built-in
document plugins are visible even when no external plugin has been installed.
Internal Node Repl Host, the official browser/computer capabilities and
missing-package diagnostics are excluded. Search and counts cover the same displayed
inventory. Rows use compact icons, labels and spacing in the current theme, and fit narrow views.
Detail, update, uninstall and workspace override operations remain available.

## Ownership and ordering

The selected Host and User/Workspace scope select the existing plugin-management
service. The management store owns loaded plugin facts, pending operations and
target generation; rows derive their inventory without adding state or a catalog
fallback. Enabling a plugin uses the existing store command and persists to the
selected scope. A failed save retains the prior value and exposes the existing
error. Scope changes retain existing stale-result protection. Permission checks
and runtime preparation continue to belong to their existing services.

```mermaid
sequenceDiagram
    participant User
    participant Row as Plugin row
    participant Store as Plugin management store
    participant Host as Selected Host service
    User->>Row: Change enabled switch
    Row->>Store: Existing setEnabled(id, value, scope)
    Store->>Host: Persist selected User/Workspace configuration
    Host-->>Store: Current plugin inventory
    Store-->>Row: Enabled value or failure with prior value
```

## Acceptance

- Desktop labels and SVG shapes match the references; Connections appears first
  in Coding and no longer in Integrations; unsupported Web entries stay hidden.
- Opening the local provider menu reveals Rename, then Upload; choosing Upload
  opens the real existing picker command; cancellation leaves models unchanged.
- With only built-in plugins returned by the selected service, rows and switches
  are visible; Node Repl Host and missing packages are absent.
- Switch saves update and survive inventory refresh in both scopes; a failure
  keeps the old value, and search can find disabled as well as enabled plugins.
- The computer-use artwork matches its capability card; localized light/dark and
  narrow layouts retain readable rows, accessible switches and bounded width.
