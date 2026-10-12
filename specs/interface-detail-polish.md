# Interface detail polish

## Product rules

1. Connections has one Add button in its empty state, for mobile and remote tabs.
   The duplicate header New/Add action is removed. Back and existing request ownership remain.
2. The + menu places Plugins above Control, preserving matching keyboard/click
   indexes and the existing disabled/conflicted capability guards.
3. Store avatars use one outer size and inset artwork size for document plugins,
   Browser and Computer Use. Direct capability-card logos retain their artwork.
4. Browser's card reads 浏览器 / Browser; Computer Use's card reads 计算机使用 /
   Computer Use. The page and navigation labels retain their distinct existing roles.
5. An empty MyChat composer matches MyCode's input, toolbar and shell height at the
   same width and font preference. Textarea growth derives its limits from CSS,
   still supports multiline editing, scrolling, attachments, sending and IME.
6. Every model logo in MyChat/MyCode controls and lists has a chromatic family color.
   Existing transparent SVG masks and model-family resolution remain authoritative;
   unrecognized families use a colored generic glyph. No new third-party assets.
7. Chinese renders 本地计算机 everywhere English renders Local computer, including
   scope pickers and default badges. English remains unchanged.
8. Local GGUF details use smaller summary/metadata fonts. On the model path line,
   the path occupies the flexible left area and size stays visible at the right.
   A localized vision badge in the summary and projector status/path below identify
   models with a discovered vision projector. Metadata comes from the scan result,
   never inferred from a filename. Paths retain full text in accessible/title details.

## Ownership

These changes are UI projections. Plugin/reference stores retain enablement, scope,
identity and session catalog authority. Root retains the sole connection wizard.
Local importer/scan retains accepted model and projector facts. ModelLogo owns
family colors; shared composer CSS owns empty-size tokens; MyChat's existing local
draft owns text and invokes its existing send/attachment handlers.

```mermaid
sequenceDiagram
  participant User
  participant Composer as MyChat draft
  participant CSS as Shared composer geometry
  participant Runtime as Existing send owner
  User->>Composer: Edit text
  Composer->>CSS: Measure scroll height within CSS limits
  CSS-->>Composer: Current visible input height
  User->>Composer: Send
  Composer->>Runtime: Existing onSend admission
```

## Acceptance

Both connection tabs show exactly one Add and mount the existing flow only after
selection. The + menu shows Plugins then Control and inserts the chosen identity.
Store avatar canvas/artwork dimensions match across six official items. Both card
labels, Chinese scope labels and English scope preservation render correctly.
Empty composer heights agree within one pixel; multiline text grows/scrolls and
returns to the empty size. All built-in families and generic logos have color in
both themes; both real model-picker paths reuse ModelLogo. Local GGUF size aligns
to the path's right edge while vision is discoverable collapsed and expanded.
Desktop and narrow Web views have no viewport overflow or hidden primary controls.
