<div align="center">

# FAP: For Agent Protocol
For Agent Protocol. One wire for running coding agents in the background, on this machine or another one.

[![Spec](https://img.shields.io/badge/spec-v1-0b7285)](docs/protocol/overview.mdx)
[![Status](https://img.shields.io/badge/status-draft-orange)](docs/protocol/roadmap.mdx)
[![Reference implementation](https://img.shields.io/badge/reference-omo--harness-1f6feb)](https://github.com/sisyphuslabs/omo-harness-skill)
[![Runtime](https://img.shields.io/badge/bun-%E2%89%A51.4-black)](https://bun.sh)

[Introduction](docs/get-started/introduction.mdx) · [Architecture](docs/get-started/architecture.mdx) · [Protocol](docs/protocol/overview.mdx) · [Schema](docs/protocol/schema.mdx) · [Examples](docs/examples/minimal-agent.mdx)

</div>

## Why FAP

A caller wants an agent to do some work and tell it when it's done. The agent might be Claude Code, Codex, an ACP agent, a terminal UI or something you wrote last night. It might run on your laptop or on another machine across the network. FAP is the contract between those two sides.

The caller uses one set of thread calls. It creates a thread, sends it a message (each message starts or queues a turn), reads the answer, steers the running turn and closes the thread. The agent speaks one line-delimited JSON wire on stdin and stdout.

Neither side needs code from the other. A link is the connection between two FAP hosts, and the same calls reach a thread on another machine through it.

| | FAP | [ACP](https://agentclientprotocol.com) | MCP |
|---|---|---|---|
| Connects | A program to agents nobody is watching | An editor to an agent a person is watching | An agent to tools |
| Typical caller | An orchestrator running ten children | An editor | An agent |
| Knowing when work is done | A create with a prompt and every send return a receipt with a watch command, so the caller doesn't poll | The user watches the session | Not its job |
| Other machines | Reaches threads on machines it doesn't run on, through a link | Not its focus | Not its focus |

FAP borrows ACP's ideas where they fit and tracks every stable ACP row in a [coverage table](docs/get-started/related-protocols.mdx) so the gap stays visible.

## 30-second example

Write an agent in one file. It reads frames on stdin and writes frames on stdout:

```ts
#!/usr/bin/env bun
const emit = (f: object) => process.stdout.write(JSON.stringify(f) + "\n")
for await (const line of console) {
  const frame = JSON.parse(line)
  if (frame.type === "hello") emit({ type: "ready", id: frame.id })
  if (frame.type === "prompt") {
    emit({ type: "ack", id: frame.id, status: "active" })
    emit({ type: "assistant", text: `echo: ${frame.message}` })
    emit({ type: "turn_ended", status: "success" })
  }
}
```

Describe it with a spec file in `~/.config/omo-harness/drivers/echo.json`. The host reads every spec file in that folder and lists each agent it finds in `harnesses()`:

```json
{ "fap": 1, "id": "echo", "label": "Echo", "wire": "fap", "command": ["bun", "/path/to/echo.ts"] }
```

Call it from any Bun script:

```js
const { connect } = await import(`${process.env.HOME}/.agents/skills/omo-harness/scripts/sdk.ts`)
const fap = connect()
const made = await fap.thread_create({ harness: "echo", prompt: "hi" })
const read = await fap.thread_read({ thread: made.thread.thread, wait_ms: 30_000 })
// read.turn.response === "echo: hi"
```

The full walk-through is in [Examples: a minimal agent](docs/examples/minimal-agent.mdx).

## Architecture

Callers talk to a FAP host with `thread_*` calls. The host keeps threads, turns and an event log where each event has a sequence number (`seq`).

The host drives each agent over its wire. Two hosts talk to each other over a link.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/diagrams/readme-dark.svg">
  <img alt="readme diagram" src="docs/images/diagrams/readme-light.svg">
</picture>

<details>
<summary>Mermaid source</summary>

```mermaid
flowchart LR
  subgraph North["Callers"]
    SDK["SDK"] --- CLI["CLI"] --- MCP["MCP / thread tools"]
  end
  subgraph Core["FAP host"]
    T["threads, turns, event log (seq)"]
  end
  subgraph South["Agents"]
    W1["wire: fap"] --- W2["wire: terminal"] --- W3["wire: acp (planned)"] --- W4["TypeScript driver"]
  end
  North -->|thread_* calls| Core
  Core -->|hello / prompt / steer / abort| South
  South -->|assistant / tool_start / usage / turn_ended| Core
  Core <-->|"link (JSON-RPC, one frame per line)"| Far["FAP host on another machine"]
```
</details>

More detail is in [Architecture](docs/get-started/architecture.mdx).

## Status

FAP v1 is what the reference implementation runs today. Pages in the docs mark anything that isn't built yet with a Planned callout.

| Piece | Status |
|---|---|
| Thread calls and receipts | Built |
| Agent wire `fap: 1` | Built |
| Terminal UI agents (text only) | Built |
| Link to another machine: local, per-call and pipe routes | Built |
| ACP coverage table | Built |
| Generic ACP wire | Planned |
| Link: relay route | Planned |

See the [roadmap](docs/protocol/roadmap.mdx) for details.

## Documentation

| Section | Pages |
|---|---|
| Get started | [Introduction](docs/get-started/introduction.mdx), [Architecture](docs/get-started/architecture.mdx), [Related protocols](docs/get-started/related-protocols.mdx), [Agents](docs/get-started/agents.mdx), [Callers](docs/get-started/callers.mdx) |
| Protocol | [Overview](docs/protocol/overview.mdx), [Initialization](docs/protocol/initialization.mdx), [Thread setup](docs/protocol/thread-setup.mdx), [Prompt turn](docs/protocol/prompt-turn.mdx), [Events](docs/protocol/events.mdx), [Tool calls](docs/protocol/tool-calls.mdx), [Steering and interrupts](docs/protocol/steering.mdx), [Receipts and watching](docs/protocol/receipts.mdx), [Other machines](docs/protocol/link.mdx), [Errors](docs/protocol/errors.mdx), [Schema](docs/protocol/schema.mdx), [Roadmap](docs/protocol/roadmap.mdx) |
| Libraries | [TypeScript](docs/libraries/typescript.mdx) |
| Examples | [Minimal agent](docs/examples/minimal-agent.mdx), [Spec files](docs/examples/spec-files.mdx), [Calling from code](docs/examples/calling-from-code.mdx), [Another machine](docs/examples/another-machine.mdx), [Link frames](docs/examples/link-frames.mdx) |



## Reference implementation

[omo-harness](https://github.com/sisyphuslabs/omo-harness-skill) is the reference host. It runs agents such as Claude Code and Codex through FAP. Every example in the docs links to the file it came from at commit `719e952`.

## License

See [LICENSE](LICENSE) for the license.
