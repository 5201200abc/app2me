# Conversation generation speed

The context-window indicator has an adjacent `t/s` readout on its right. The CLI
projection owns one request measurement in `usage.generation`; the renderer derives
the label without local token counting, polling, or a second session store. No speed
label or placeholder is rendered before output exists. Once output exists but elapsed
timing is not yet positive, render `· t/s`; never render an em dash. Measure only active
model output, not idle time, queueing or tool execution. Completion freezes the average
for the finished model request until another request/turn starts.

Only `main_turn` model network events from the active runtime turn qualify. A request
start replaces the previous measurement; first content marks generating. Each accepted
text, reasoning or tool-input delta adds weighted characters (CJK characters count
twice) using the existing shared token-estimation divisor. Accumulate characters before
rounding so splitting chunks cannot change the estimate. Runtime event timestamps
measure elapsed time since first content, excluding TTFT. Each delta updates the current
request average, e.g. `24 t/s`, without a prefix symbol. The localized tooltip and
token-count source metadata distinguish estimates from provider measurements.
Completion replaces this estimate with provider measurements and
records provider output tokens and the interval `durationMs - timeToFirstContentMs`.
The resulting value is the current model request's average output tokens per second,
including reasoning/tool output counted by the provider, excluding TTFT, tool execution,
queueing and prior requests. It is not instantaneous decoder throughput. Missing output,
failed or interrupted requests hide the label. Counted output with missing or nonpositive
timing displays `· t/s`. Completion without provider counts retains the tooltip-labeled
stream estimate. Live estimates describe observed output throughput, not exact decoder
counters; they never count chunks, animation, context usage or another thread's output.

The CLI projection is the single owner of weighted characters, first-content timestamp
and latest stream sequence. Duplicate, out-of-order and stale-turn streams cannot advance
the measurement. The publisher's stream growth bound includes these bounded fields.
Exact provider counts remain available at completion. The display updates from each snapshot
delta, including request transitions. New turns clear measurements. Duplicate or late
events for older requests cannot replace current request measurements. Old peers that
omit the optional field continue to render an unavailable readout.

```mermaid
sequenceDiagram
  participant Provider
  participant CLI as Active CLI projection owner
  participant Host
  participant UI as Context window + TPS
  Provider->>CLI: request start / first content / stream deltas / completion
  CLI->>CLI: active turn + request/sequence guard, live estimate then exact usage
  CLI->>Host: usage.generation in existing state.updated delta
  Host->>UI: desktop continuous delivery
  Host->>UI: mobile replayable snapshot + gap repair
  UI->>UI: derive estimated or measured t/s; no local counters
```

Acceptance: 72 weighted characters over 1000ms renders `24 t/s` while generating;
another delta changes the number; chunk splitting preserves counts; reasoning-only
streams work; exact 120 tokens over 2000ms renders `60 t/s` and remains stable while idle;
empty/new/waiting states show no speed; counted output without timing displays `· t/s`;
TTFT is excluded; retries replace old measurements; other queries and
stale turns cannot contaminate the current thread; refresh/replay preserves the same
measurement; narrow screens and both themes preserve the right-hand position.
