<div align="center">

# FAP

**For Agent Protocol.** One wire for running coding agents in the background, on this machine or another one.

[![Spec](https://img.shields.io/badge/spec-v1-0b7285)](docs/protocol/overview.mdx)
[![Status](https://img.shields.io/badge/status-draft-orange)](docs/protocol/roadmap.mdx)
[![Reference implementation](https://img.shields.io/badge/reference-omo--harness-1f6feb)](https://github.com/sisyphuslabs/omo-harness-skill)
[![Runtime](https://img.shields.io/badge/bun-%E2%89%A51.4-black)](https://bun.sh)

[Introduction](docs/get-started/introduction.mdx) · [Architecture](docs/get-started/architecture.mdx) · [Protocol](docs/protocol/overview.mdx) · [Schema](docs/protocol/schema.mdx) · [Examples](docs/examples/minimal-agent.mdx)

</div>

## What FAP is

A caller wants an agent to do some work and tell it when it's done. The agent might be Claude Code, Codex, an ACP agent, a terminal UI or something you wrote last night, and it might run on a laptop or a build box across the network. FAP is the contract between those two sides.

The caller speaks one set of thread calls: create a thread, send it a turn, read the answer, steer it, close it. The agent speaks one line-delimited JSON wire on stdin and stdout. Neither side needs code from the other, and the same calls reach a thread on another machine through a *link*.

```mermaid
flowchart LR
  subgraph North["Callers"]
    SDK["SDK"] --- CLI["CLI"] --- MCP["MCP / thread tools"]
  end
  subgraph Core["FAP host"]
    T["threads · turns · event log (seq)"]
  end
  subgraph South["Agents"]
    W1["wire: fap"] --- W2["wire: terminal"] --- W3["wire: acp (planned)"] --- W4["TypeScript driver"]
  end
  North -->|thread_* calls| Core
  Core -->|hello / prompt / steer / abort| South
  South -->|assistant · tool_start · usage · turn_ended| Core
  Core <-->|"link (JSON-RPC, one frame per line)"| Far["FAP host on another machine"]
```

## Why another protocol

[ACP](https://agentclientprotocol.com) connects an editor to an agent the user is watching. FAP connects a *program* to agents nobody is watching: an orchestrator that runs ten children, waits for receipts instead of polling, and reaches threads on machines it doesn't run on. FAP borrows ACP's ideas where they fit and tracks every stable ACP row in a [coverage table](docs/get-started/related-protocols.mdx) so the gap stays visible.

## Quick start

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

Describe it with a spec file in `~/.config/omo-harness/drivers/echo.json`:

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

The walk-through is in [Examples: a minimal agent](docs/examples/minimal-agent.mdx).

## Documentation

| Section | Pages |
|---|---|
| Get started | [Introduction](docs/get-started/introduction.mdx), [Architecture](docs/get-started/architecture.mdx), [Related protocols](docs/get-started/related-protocols.mdx), [Agents](docs/get-started/agents.mdx), [Callers](docs/get-started/callers.mdx) |
| Protocol | [Overview](docs/protocol/overview.mdx), [Initialization](docs/protocol/initialization.mdx), [Thread setup](docs/protocol/thread-setup.mdx), [Prompt turn](docs/protocol/prompt-turn.mdx), [Events](docs/protocol/events.mdx), [Tool calls](docs/protocol/tool-calls.mdx), [Steering and interrupts](docs/protocol/steering.mdx), [Receipts and watching](docs/protocol/receipts.mdx), [Other machines](docs/protocol/link.mdx), [Errors](docs/protocol/errors.mdx), [Schema](docs/protocol/schema.mdx), [Roadmap](docs/protocol/roadmap.mdx) |
| Libraries | [TypeScript](docs/libraries/typescript.mdx) |
| Examples | [Minimal agent](docs/examples/minimal-agent.mdx), [Spec files](docs/examples/spec-files.mdx), [Calling from code](docs/examples/calling-from-code.mdx), [Another machine](docs/examples/another-machine.mdx), [Link frames](docs/examples/link-frames.mdx) |

The `docs/` folder is a [Mintlify](https://mintlify.com) site, laid out the way the ACP docs are. Preview it with `npx mint dev` inside `docs/`.

## Status

FAP v1 is what the reference implementation runs today: the thread calls, the agent wire, receipts, and the link with its local, per-call and pipe routes. Pages mark anything that isn't built yet with a **Planned** callout. The biggest planned pieces are a generic ACP wire, an ACP agent face, the ACP v2 style event vocabulary and a relay route. See the [roadmap](docs/protocol/roadmap.mdx).

## Reference implementation

[omo-harness](https://github.com/sisyphuslabs/omo-harness-skill) is the reference host. It runs Claude Code, Codex, omo, omp and agy as FAP agents, and every example here links to the file it came from at commit `719e952`.

## License

Docs are MIT, see [LICENSE](LICENSE).
