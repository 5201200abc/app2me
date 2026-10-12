# Thought strength controls

The shared MyCode effort control uses a 14px rounded track, a 20px thumb and
24px action targets. Its label uses `text-ui-sm`, independent of the enclosing
popover or model menu font. Track fill and color change smoothly with the selected
Host level; hover and drag enlarge the thumb without moving the surrounding layout.
Reduced-motion mode disables these transitions.

Lightning represents actual generation acceleration, not a thinking toggle. The
current connection contract exposes no acceleration capability or request parameter.
Keep Lightning disabled with a localized explanation; it must emit no reasoning
changes and must not claim a measured or guaranteed 1.5x speedup. Implementing actual
acceleration remains blocked on an execution-provider capability and request contract.
Do not substitute display animation, weaker reasoning or a different model.

The two-arrow refresh icon resets to the declared default. With no declared default,
use the last enabled level, matching the existing highest-level convention. Reset is
disabled when already at that value, so it does not imply a change that cannot occur.
Both actions retain the existing `onValueChange` path, including inside the model menu.

The Composer draft remains the sole selection owner. The control derives its label,
color, thumb and action availability from the returned option. No additional model,
session, persistence or timer state is introduced.

```mermaid
sequenceDiagram
  participant User
  participant Control
  participant ComposerDraft
  User->>Control: drag, keyboard, toggle or reset
  Control->>ComposerDraft: onValueChange(original Host value)
  ComposerDraft-->>Control: option.currentValue
  Control->>Control: derive label, fill, color and disabled actions
```

Qwen and DeepSeek use SVGs from their official repositories, rendered as native images
without masks or CSS recoloring. Qwen uses the official interlocking-arrow glyph from
Qwen Code, with the #615CED fill sampled from the user's reference. DeepSeek retains
the official whale path and #4D6BFE fill. Both glyphs have white interior cutouts:
place an opaque white copy of the original outer silhouette behind the compound path,
leaving pixels outside the silhouette transparent in both themes. A CSS mask or a
transparent interior incorrectly picks up the dark surface instead of brand white.
DeepSeek's wordmark is removed and the SVG viewport cropped to the whale. Record pinned revisions, source
hashes, modifications and upstream licenses. Chat and Code share these assets.

All refresh actions use the official Tabler `refresh` geometry. Branch buttons use
`git-fork`; graph and merge icons retain their existing semantics. Keep the existing
button commands, sizes, focus behavior and accessible labels.

Acceptance: mouse drag and keyboard change the original level; Lightning cannot
disable thinking or falsely enable acceleration; Reset restores DeepSeek high and Qwen xhigh, and is disabled
at default; off aliases and an off default work without inventing values; disabled
controls emit no changes; both presentations, themes and narrow layouts remain usable;
font scaling does not enlarge the label to body size; native official model artwork is
loaded in both themes; Chat and Code model rows and selected models use the same
Qwen and DeepSeek assets; refresh and branch paths match the official Tabler components.
