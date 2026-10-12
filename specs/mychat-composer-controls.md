# MyChat composer controls

The attachment control stays at the bottom left of the MyChat composer. The model
and reasoning selector appears at the bottom right, immediately before Send or Stop.
The same arrangement applies to new and existing chats, desktop and narrow Web
layouts, and both themes. Long model names truncate without displacing Send or Stop.

The English placeholder is `Ask MyChat`; the Chinese placeholder is `向 MyChat 提问`.
Neither has a trailing ellipsis. Placeholder text uses the shared `text-ui-base`
size, matching typed text, instead of adding 1px. The MyChat name and all other text
remain unchanged.

This is a presentation change. App remains the owner of model, reasoning effort,
draft, attachments and streaming state; Composer forwards the same callbacks.
No new persistence, services, protocol or write path is introduced.

Acceptance: attachment at left; selector adjacent to Send/Stop at right; model and
reasoning changes still work; sending and stopping still work; both placeholders
lack ellipses; long model names remain usable at 375px without composer overflow.
