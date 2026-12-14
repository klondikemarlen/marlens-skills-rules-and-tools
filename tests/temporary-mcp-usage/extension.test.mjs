import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { EventEmitter } from "node:events"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"

import extension from "../../lib/temporary-mcp-usage/extension.mjs"

const mainContext = {
  agent: {
    kind: "main",
  },
}

function openCapture(t) {
  const root = mkdtempSync(join(tmpdir(), "temporary-mcp-usage-test-"))
  t.after(() => rmSync(root, {
    force: true,
    recursive: true,
  }))
  const snapshotPath = join(root, "usage.json")
  const env = {
    MSSRT_MCP_USAGE_SNAPSHOT: snapshotPath,
    MSSRT_MCP_USAGE_OWNER_PID: String(process.ppid),
  }
  const previous = Object.entries(env).map(([key]) => [key, process.env[key]])
  const events = new EventEmitter()

  try {
    Object.assign(process.env, env)
    extension(events)
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }

  return {
    events,
    snapshotPath,
    env,
  }
}

function assistantMessage(overrides) {
  return {
    role: "assistant",
    provider: "openai-codex",
    model: "gpt-6.2-sol",
    stopReason: "stop",
    usage: {
      input: 12,
      output: 5,
      cacheRead: 3,
      cacheWrite: 0,
    },
    ...overrides,
  }
}

function readSnapshot(snapshotPath) {
  return JSON.parse(readFileSync(snapshotPath, "utf8"))
}

test("when the child finishes several responses, the snapshot contains only totals for each provider and model", (t) => {
  // Arrange
  const { events, snapshotPath } = openCapture(t)
  const first = assistantMessage({
    stopReason: "toolUse",
    content: [
      {
        type: "text",
        text: "private reply",
      },
    ],
    credentialId: 123,
  })
  const toolResult = {
    ...first,
    role: "toolResult",
    content: [
      {
        type: "text",
        text: "/private/tool/result",
      },
    ],
  }
  const second = assistantMessage({
    usage: {
      input: 4,
      output: 9,
      cacheRead: 8,
      cacheWrite: 1,
      cost: { total: 7 },
    },
  })
  const fallback = assistantMessage({
    provider: "openai",
  })
  const namespacedModel = assistantMessage({
    provider: "openai",
    model: "openai/gpt-6.2-sol",
  })

  // Act
  events.emit("message_end", { message: first }, mainContext)
  events.emit("message_end", { message: toolResult }, mainContext)
  events.emit("message_end", { message: fallback }, mainContext)
  events.emit("message_end", { message: second }, mainContext)
  events.emit("message_end", { message: namespacedModel }, mainContext)
  events.emit("session_shutdown", { type: "session_shutdown" }, mainContext)

  // Assert
  assert.deepEqual(readSnapshot(snapshotPath), {
    complete: true,
    models: [
      {
        provider: "openai-codex",
        model: "gpt-6.2-sol",
        input: 16,
        output: 14,
        cacheRead: 11,
        cacheWrite: 1,
      },
      {
        provider: "openai",
        model: "gpt-6.2-sol",
        input: 12,
        output: 5,
        cacheRead: 3,
        cacheWrite: 0,
      },
      {
        provider: "openai",
        model: "openai/gpt-6.2-sol",
        input: 12,
        output: 5,
        cacheRead: 3,
        cacheWrite: 0,
      },
    ],
  })
})

test("when the child stops before shutdown, all completed responses survive as a partial checkpoint", (t) => {
  // Arrange
  const { events, snapshotPath } = openCapture(t)
  const first = assistantMessage({ stopReason: "toolUse" })
  const second = assistantMessage({ stopReason: "toolUse" })

  // Act
  events.emit("message_end", { message: first }, mainContext)
  events.emit("message_end", { message: second }, mainContext)

  // Assert
  assert.deepEqual(readSnapshot(snapshotPath), {
    complete: false,
    models: [
      {
        provider: "openai-codex",
        model: "gpt-6.2-sol",
        input: 24,
        output: 10,
        cacheRead: 6,
        cacheWrite: 0,
      },
    ],
  })
})

test("when counters are missing or invalid, the snapshot retains earlier counts without inventing zeros", (t) => {
  // Arrange
  const { events, snapshotPath } = openCapture(t)
  const measured = assistantMessage({
    usage: {
      input: 20,
      output: 7,
      cacheRead: 0,
      cacheWrite: -1,
    },
  })
  const unmeasured = assistantMessage({ usage: undefined })

  // Act
  events.emit("message_end", { message: measured }, mainContext)
  events.emit("message_end", { message: unmeasured }, mainContext)
  events.emit("session_shutdown", { type: "session_shutdown" }, mainContext)

  // Assert
  assert.deepEqual(readSnapshot(snapshotPath), {
    complete: false,
    models: [
      {
        provider: "openai-codex",
        model: "gpt-6.2-sol",
        input: 20,
        output: 7,
        cacheRead: 0,
        cacheWrite: null,
      },
    ],
  })
})

test("when a subtotal exceeds safe integer precision, later responses do not replace it with a smaller count", (t) => {
  // Arrange
  const { events, snapshotPath } = openCapture(t)
  const first = assistantMessage({
    stopReason: "toolUse",
    usage: {
      input: Number.MAX_SAFE_INTEGER,
      output: 5,
      cacheRead: 3,
      cacheWrite: 0,
    },
  })

  // Act
  events.emit("message_end", { message: first }, mainContext)
  events.emit("message_end", { message: assistantMessage({ stopReason: "toolUse" }) }, mainContext)
  events.emit("message_end", { message: assistantMessage() }, mainContext)
  events.emit("session_shutdown", { type: "session_shutdown" }, mainContext)

  // Assert
  assert.deepEqual(readSnapshot(snapshotPath), {
    complete: false,
    models: [
      {
        provider: "openai-codex",
        model: "gpt-6.2-sol",
        input: null,
        output: 15,
        cacheRead: 9,
        cacheWrite: 0,
      },
    ],
  })
})

test("when a response fails after reporting some usage, unconfirmed zeros are not counted", (t) => {
  // Arrange
  const { events, snapshotPath } = openCapture(t)
  const message = assistantMessage({
    stopReason: "error",
    errorMessage: "/private/provider/error",
    usage: {
      input: 12,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
    },
  })

  // Act
  events.emit("message_end", { message }, mainContext)
  events.emit("session_shutdown", { type: "session_shutdown" }, mainContext)

  // Assert
  assert.deepEqual(readSnapshot(snapshotPath), {
    complete: false,
    models: [
      {
        provider: "openai-codex",
        model: "gpt-6.2-sol",
        input: 12,
        output: null,
        cacheRead: null,
        cacheWrite: null,
      },
    ],
  })
})

test("when a response supplies only the default zero counters, accounting stays unavailable", (t) => {
  // Arrange
  const { events, snapshotPath } = openCapture(t)
  const message = assistantMessage({
    usage: {
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
    },
  })

  // Act
  events.emit("message_end", { message }, mainContext)
  events.emit("session_shutdown", { type: "session_shutdown" }, mainContext)

  // Assert
  assert.deepEqual(readSnapshot(snapshotPath), {
    complete: false,
    models: [],
  })
})

test("when the model label contains an absolute path, the snapshot omits the label and its counters", (t) => {
  // Arrange
  const { events, snapshotPath } = openCapture(t)
  const message = assistantMessage({ model: "/private/models/local.gguf" })

  // Act
  events.emit("message_end", { message }, mainContext)
  events.emit("session_shutdown", { type: "session_shutdown" }, mainContext)

  // Assert
  assert.deepEqual(readSnapshot(snapshotPath), {
    complete: false,
    models: [],
  })
})

test("when an in-process subagent emits a response, it cannot become part of the child's snapshot", (t) => {
  // Arrange
  const { events, snapshotPath } = openCapture(t)
  const message = assistantMessage()
  const subagentContext = {
    agent: {
      kind: "sub",
    },
  }

  // Act
  events.emit("message_end", { message }, subagentContext)
  events.emit("session_shutdown", { type: "session_shutdown" }, subagentContext)

  // Assert
  assert.throws(() => readSnapshot(snapshotPath), { code: "ENOENT" })
})

test("when a separate process inherits the capture environment, it cannot overwrite the original snapshot", (t) => {
  // Arrange
  const { events, snapshotPath, env } = openCapture(t)
  const message = assistantMessage({ stopReason: "toolUse" })
  events.emit("message_end", { message }, mainContext)
  const extensionUrl = import.meta.resolve("../../lib/temporary-mcp-usage/extension.mjs")
  const descendant = `
    import { EventEmitter } from "node:events";
    import extension from ${JSON.stringify(extensionUrl)};
    const events = new EventEmitter();
    extension(events);
    events.emit("message_end", { message: ${JSON.stringify(assistantMessage())} }, ${JSON.stringify(mainContext)});
    events.emit("session_shutdown", { type: "session_shutdown" }, ${JSON.stringify(mainContext)});
  `

  // Act
  execFileSync(process.execPath, ["--input-type=module", "-e", descendant], { env })

  // Assert
  assert.deepEqual(readSnapshot(snapshotPath), {
    complete: false,
    models: [
      {
        provider: "openai-codex",
        model: "gpt-6.2-sol",
        input: 12,
        output: 5,
        cacheRead: 3,
        cacheWrite: 0,
      },
    ],
  })
})
