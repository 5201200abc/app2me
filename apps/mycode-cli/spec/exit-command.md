# CLI `/exit`

The interactive CLI accepts `/exit` without arguments. It is listed in CLI completion and `/help`, including `/help exit`. It is CLI-only and does not add an exit command to desktop or Web conversations.

The command center returns `{ exitCode: 0, response: "" }` without creating an agent session or sending a model prompt. Arguments produce `Usage: /exit` and do not exit. Attachments follow the existing slash-command rejection rule.

The TUI owns terminal shutdown. It consumes the optional exitCode result through its existing onExit callback; the CLI's existing finally block closes the prompt handler and session resources. During a running turn, sendInput handles `/exit` locally rather than queueing it as agent input. Existing results without exitCode retain their behavior.

```mermaid
sequenceDiagram
  participant CLI as Command center
  participant TUI
  participant Runtime as CLI lifecycle
  CLI->>TUI: exitCode 0
  TUI->>TUI: existing onExit / renderer.destroy
  TUI->>Runtime: runTui returns 0
  Runtime->>Runtime: finally / promptHandler.close
```

Acceptance: idle `/exit` restores the terminal and returns 0; busy `/exit` bypasses the input queue and closes the existing runtime; no configured model is required; `/exit extra` keeps the CLI open; help and completion expose `/exit`; sessions persist through existing cleanup.
