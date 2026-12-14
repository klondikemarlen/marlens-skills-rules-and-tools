import assert from "node:assert/strict"
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { spawn, spawnSync } from "node:child_process"
import { once } from "node:events"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import {
  acquireLease,
  parseArgs,
  interruptExitStatus,
  recoverStaleLease,
  runTemporaryMcpTask,
  temporaryMcpConfig,
} from "../bin/temporary-mcp-task.js"

const root = mkdtempSync(path.join(os.tmpdir(), "temporary-mcp-task-"))
const originalCwd = process.cwd()
const originalStateHome = process.env.XDG_STATE_HOME
const launcherPath = fileURLToPath(new URL("../bin/temporary-mcp-task", import.meta.url))
const stateHome = path.join(root, "state")
const latestReceiptPath = path.join(
  stateHome,
  "marlens-skills-rules-and-tools",
  "temporary-mcp-task",
  "latest.json"
)
const childReply = "PRIVATE_REPLY: the MCP task completed\n"
const childReady = "Fake OMP is ready for SIGTERM\n"

function assertReportedUsage(stderr, expectedReceipt) {
  const prefix = "temporary-mcp-task usage: "
  const lines = stderr.trimEnd().split("\n")
  assert.equal(lines.length, 1, stderr)
  assert(lines[0].startsWith(prefix), stderr)
  assert.deepEqual(JSON.parse(lines[0].slice(prefix.length)), expectedReceipt)
}

try {
  process.chdir(root)
  process.env.XDG_STATE_HOME = stateHome
  mkdirSync(".omp")

  const configPath = path.join(root, ".omp", "mcp.json")
  const originalConfig = `{
  "mcpServers": {
    "github": { "type": "http", "url": "https://example.test/github", "enabled": false },
    "slack": { "type": "http", "url": "https://example.test/slack" }
  },
  "disabledServers": ["github"]
}
`
  writeFileSync(configPath, originalConfig, "utf8")

  assert.deepEqual(
    parseArgs([
      "--confirm",
      "--config",
      ".omp/mcp.json",
      "--server",
      "github",
      "--",
      "List",
      "issues",
    ]),
    {
      confirm: true,
      config: ".omp/mcp.json",
      server: "github",
      omp: "omp",
      prompt: ["List", "issues"],
    }
  )
  assert.throws(
    () => parseArgs(["--config", ".omp/mcp.json", "--server", "github", "--", "List"]),
    /without --confirm/
  )
  assert.equal(interruptExitStatus("SIGQUIT"), 131)

  const temporaryConfig = temporaryMcpConfig(JSON.parse(originalConfig), "github")
  assert.equal(temporaryConfig.mcpServers.github.enabled, true)
  assert.equal(temporaryConfig.mcpServers.slack.enabled, false)
  assert(!temporaryConfig.disabledServers.includes("github"))
  assert(temporaryConfig.disabledServers.includes("slack"))
  assert.throws(() => temporaryMcpConfig(JSON.parse(originalConfig), "missing"), /not defined/)

  const fakeOmpPath = path.join(root, "fake-omp.mjs")
  const capturePath = path.join(root, "captured-mcp.json")
  writeFileSync(fakeOmpPath, `#!/usr/bin/env node
import assert from "node:assert/strict"
import { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { pathToFileURL } from "node:url"

const capturePath = process.env.TEMPORARY_MCP_CAPTURE
appendFileSync(capturePath + ".spawned", "child spawned\\n")

const args = process.argv.slice(2)
assert(args.includes("--no-session"))
assert.equal(args[args.indexOf("--cwd") + 1], process.cwd())
const promptIndex = args.indexOf("-p")
assert.notEqual(promptIndex, -1)
assert.match(args[promptIndex + 1], /Use only MCP server "github".*PRIVATE_PROMPT/s)
const extensionIndex = args.indexOf("-e")
assert.notEqual(extensionIndex, -1)

const configPath = ".omp/mcp.json"
const activeConfig = readFileSync(configPath, "utf8")
writeFileSync(capturePath, activeConfig)
writeFileSync(capturePath + ".backup", readFileSync(configPath + ".temporary-mcp-task.lock/mcp.json.backup"))

const snapshotPath = process.env.MSSRT_MCP_USAGE_SNAPSHOT
assert(snapshotPath)
assert(!existsSync(snapshotPath))
assert.equal(statSync(dirname(snapshotPath)).mode & 0o777, 0o700)

const scenario = process.env.TEMPORARY_MCP_TEST_SCENARIO
const reply = ${JSON.stringify(childReply)}
if (scenario !== "missing") {
  const handlers = new Map()
  const { default: captureUsage } = await import(pathToFileURL(args[extensionIndex + 1]).href)
  captureUsage({
    on(eventType, handler) {
      handlers.set(eventType, handler)
    },
  })

  const mainContext = { agent: { kind: "main" } }

  async function emit(type, details, context = mainContext) {
    await handlers.get(type)?.({ type, ...details }, context)
  }

  function finishMessage(message) {
    return emit("message_end", { message })
  }

  function finishAssistant({ usage, stopReason = "stop", model = "gpt-6.2-sol", content }) {
    return finishMessage({ role: "assistant", provider: "openai-codex", model, usage, stopReason, content })
  }

  await finishMessage({ role: "user", content: [{ type: "text", text: args[promptIndex + 1] }] })
  if (scenario === "incomplete") {
    await finishAssistant({
      usage: { input: 12, output: 5, cacheRead: 2 },
      content: [{ type: "text", text: reply }],
    })
  } else {
    await finishAssistant({
      usage: { input: 12, output: 5, cacheRead: 2, cacheWrite: 0 },
      stopReason: "toolUse",
      content: [{ type: "toolCall", name: "fake_mcp_tool", arguments: { path: process.cwd() } }],
    })
    await finishMessage({
      role: "toolResult",
      content: [{ type: "text", text: "PRIVATE_TOOL_PAYLOAD and PRIVATE_CREDENTIAL" }],
    })
    await emit("message_end", {
      message: {
        role: "assistant",
        provider: "openai-codex",
        model: "gpt-6.2-sol",
        stopReason: "stop",
        usage: { input: 9000, output: 9000, cacheRead: 0, cacheWrite: 0 },
      },
    }, { agent: { kind: "subagent" } })
    await finishAssistant({
      usage: { input: 8, output: 3, cacheRead: 1, cacheWrite: 4 },
      content: [{ type: "text", text: reply }],
    })
    await finishAssistant({
      model: "gpt-fixture-secondary",
      usage: { input: 4, output: 2, cacheRead: 0, cacheWrite: 0 },
      content: [{ type: "text", text: reply }],
    })
  }

  if (scenario !== "wait-for-parent-signal") await emit("session_shutdown")
}

if (scenario === "wait-for-parent-signal") {
  const deadline = setTimeout(() => { process.exitCode = 8 }, 5000)
  process.once("SIGTERM", () => {
    clearTimeout(deadline)
    assert.equal(readFileSync(configPath, "utf8"), activeConfig)
    process.stdout.write(reply)
  })
  process.stdout.write(${JSON.stringify(childReady)})
} else {
  process.stdout.write(reply)
  if (scenario === "fail") process.exitCode = 7
  if (scenario === "self-signal") process.kill(process.pid, "SIGTERM")
}
`, "utf8")
  chmodSync(fakeOmpPath, 0o755)

  const taskArgs = [
    "--config", configPath,
    "--server", "github",
    "--omp", fakeOmpPath,
    "--", "PRIVATE_PROMPT: List issues",
  ]
  const confirmedTaskArgs = ["--confirm", ...taskArgs]

  function taskEnvironment({ scenario = "complete", usageStateHome = stateHome } = {}) {
    return {
      ...process.env,
      TEMPORARY_MCP_CAPTURE: capturePath,
      TEMPORARY_MCP_TEST_SCENARIO: scenario,
      XDG_STATE_HOME: usageStateHome,
    }
  }

  function launchTask(options) {
    return spawnSync(launcherPath, confirmedTaskArgs, {
      cwd: root,
      encoding: "utf8",
      env: taskEnvironment(options),
      timeout: 5000,
    })
  }

  function assertPersistedUsage(expectedReceipt) {
    assert.deepEqual(JSON.parse(readFileSync(latestReceiptPath, "utf8")), expectedReceipt)
  }

  const unconfirmedTask = spawnSync(launcherPath, taskArgs, {
    cwd: root,
    encoding: "utf8",
    env: taskEnvironment(),
    timeout: 5000,
  })
  assert.equal(unconfirmedTask.status, 2, unconfirmedTask.stderr)
  assert.equal(unconfirmedTask.stdout, "")
  assert.match(unconfirmedTask.stderr, /without --confirm/)
  assert.doesNotMatch(unconfirmedTask.stderr, /temporary-mcp-task usage:/)
  assert(!existsSync(`${capturePath}.spawned`), "unconfirmed task must not spawn the child")
  assert(!existsSync(latestReceiptPath))
  assert.equal(readFileSync(configPath, "utf8"), originalConfig)

  const { lockPath } = acquireLease(configPath)
  assert.throws(() => acquireLease(configPath), /another temporary MCP task/)
  await assert.rejects(
    () => runTemporaryMcpTask({
      configPath,
      serverName: "github",
      omp: fakeOmpPath,
      prompt: ["List issues"],
      cwd: root,
    }),
    /another temporary MCP task/
  )
  assert.equal(readFileSync(configPath, "utf8"), originalConfig)
  assert(existsSync(lockPath))
  rmSync(lockPath, { recursive: true, force: true })

  const staleLockPath = `${configPath}.temporary-mcp-task.lock`
  mkdirSync(staleLockPath)
  writeFileSync(
    path.join(staleLockPath, "owner.json"),
    JSON.stringify({ pid: 99999999, mode: 0o600 }),
    "utf8"
  )
  writeFileSync(path.join(staleLockPath, "mcp.json.backup"), originalConfig, "utf8")
  writeFileSync(configPath, JSON.stringify(temporaryConfig), "utf8")
  recoverStaleLease(configPath, staleLockPath)
  assert.equal(readFileSync(configPath, "utf8"), originalConfig)
  assert(!existsSync(staleLockPath))

  // The stale on-disk config is not the baseline for the next task.
  mkdirSync(staleLockPath)
  writeFileSync(
    path.join(staleLockPath, "owner.json"),
    JSON.stringify({ pid: 99999999, mode: 0o666 }),
    "utf8"
  )
  writeFileSync(path.join(staleLockPath, "mcp.json.backup"), originalConfig, "utf8")
  writeFileSync(
    configPath,
    '{"mcpServers":{"slack":{"url":"https://stale.example.test","enabled":true}}}\n',
    "utf8"
  )
  chmodSync(configPath, 0o600)

  const recoveredTask = launchTask({ scenario: "missing" })
  assert.equal(recoveredTask.status, 0, recoveredTask.stderr)
  assert.equal(recoveredTask.stdout, childReply)
  const missingUsage = {
    outcome: "completed",
    accounting: "unavailable",
    models: [],
  }
  assertReportedUsage(recoveredTask.stderr, missingUsage)
  assertPersistedUsage(missingUsage)
  assert.deepEqual(readFileSync(configPath), Buffer.from(originalConfig))
  assert.deepEqual(readFileSync(`${capturePath}.backup`), Buffer.from(originalConfig))
  assert.equal(statSync(configPath).mode & 0o777, 0o666)
  assert.deepEqual(
    JSON.parse(readFileSync(capturePath, "utf8")),
    temporaryConfig
  )
  assert(!existsSync(staleLockPath))

  await assert.rejects(
    () => runTemporaryMcpTask({
      configPath,
      serverName: "missing",
      omp: fakeOmpPath,
      prompt: ["List issues"],
      cwd: root,
    }),
    /not defined/
  )
  assert.deepEqual(readFileSync(configPath), Buffer.from(originalConfig))
  assert.equal(statSync(configPath).mode & 0o777, 0o666)
  assert(!existsSync(staleLockPath))

  const invalidConfig = "{ invalid JSON }\r\n"
  writeFileSync(configPath, invalidConfig, "utf8")
  await assert.rejects(
    () => runTemporaryMcpTask({
      configPath,
      serverName: "github",
      omp: fakeOmpPath,
      prompt: ["List issues"],
      cwd: root,
    }),
    /invalid JSON/
  )
  assert.deepEqual(readFileSync(configPath), Buffer.from(invalidConfig))
  assert.equal(statSync(configPath).mode & 0o777, 0o666)
  assert(!existsSync(staleLockPath))
  writeFileSync(configPath, originalConfig, "utf8")

  const help = spawnSync(launcherPath, ["--help"], { encoding: "utf8", cwd: root })
  assert.equal(help.status, 0, help.stderr)
  assert.match(help.stdout, /Usage: temporary-mcp-task/)
  const invalidArgs = spawnSync(launcherPath, [], { encoding: "utf8", cwd: root })
  assert.equal(invalidArgs.status, 2)
  assert.match(invalidArgs.stderr, /temporary-mcp-task:/)

  function assertOriginalConfigRestored() {
    assert.deepEqual(readFileSync(configPath), Buffer.from(originalConfig))
    assert.equal(statSync(configPath).mode & 0o777, 0o666)
    assert(!existsSync(staleLockPath))
  }

  const previousSpawns = readFileSync(`${capturePath}.spawned`, "utf8")
  const completedTask = launchTask()
  assert.equal(completedTask.status, 0, completedTask.stderr)
  assert.equal(completedTask.stdout, childReply)
  assert.equal(readFileSync(`${capturePath}.spawned`, "utf8"), `${previousSpawns}child spawned\n`)
  assert.deepEqual(JSON.parse(readFileSync(capturePath, "utf8")), temporaryConfig)
  assertOriginalConfigRestored()

  const observedModels = [
    {
      provider: "openai-codex",
      model: "gpt-6.2-sol",
      input: 20,
      output: 8,
      cacheRead: 3,
      cacheWrite: 4,
    },
    {
      provider: "openai-codex",
      model: "gpt-fixture-secondary",
      input: 4,
      output: 2,
      cacheRead: 0,
      cacheWrite: 0,
    },
  ]
  const completedUsage = {
    outcome: "completed",
    accounting: "complete",
    models: observedModels,
  }
  // Exact receipt shape excludes the private prompt, reply, tool payload, credential, and path.
  assertReportedUsage(completedTask.stderr, completedUsage)
  assertPersistedUsage(completedUsage)

  const incompleteTask = launchTask({ scenario: "incomplete" })
  assert.equal(incompleteTask.status, 0, incompleteTask.stderr)
  assert.equal(incompleteTask.stdout, childReply)
  const incompleteUsage = {
    outcome: "completed",
    accounting: "partial",
    models: [
      {
        provider: "openai-codex",
        model: "gpt-6.2-sol",
        input: 12,
        output: 5,
        cacheRead: 2,
        cacheWrite: null,
      },
    ],
  }
  assertReportedUsage(incompleteTask.stderr, incompleteUsage)
  assertPersistedUsage(incompleteUsage)
  assertOriginalConfigRestored()

  const failedTask = launchTask({ scenario: "fail" })
  assert.equal(failedTask.status, 7, failedTask.stderr)
  assert.equal(failedTask.stdout, childReply)
  const failedUsage = {
    outcome: "failed",
    accounting: "partial",
    models: observedModels,
  }
  assertReportedUsage(failedTask.stderr, failedUsage)
  assertPersistedUsage(failedUsage)
  assertOriginalConfigRestored()

  const signalledTask = launchTask({ scenario: "self-signal" })
  assert.equal(signalledTask.status, 1, signalledTask.stderr)
  const cancelledUsage = {
    outcome: "cancelled",
    accounting: "partial",
    models: observedModels,
  }
  assertReportedUsage(signalledTask.stderr, cancelledUsage)
  assertPersistedUsage(cancelledUsage)
  assertOriginalConfigRestored()

  const interruptedTask = spawn(launcherPath, confirmedTaskArgs, {
    cwd: root,
    env: taskEnvironment({ scenario: "wait-for-parent-signal" }),
  })
  let interruptedStdout = ""
  let interruptedStderr = ""
  interruptedTask.stdout.setEncoding("utf8").on("data", (chunk) => {
    interruptedStdout += chunk
    if (interruptedStdout.includes(childReady) && !interruptedTask.killed) {
      interruptedTask.kill("SIGTERM")
    }
  })
  interruptedTask.stderr.setEncoding("utf8").on("data", (chunk) => {
    interruptedStderr += chunk
  })
  const [interruptedStatus] = await once(interruptedTask, "close")
  assert.equal(interruptedStatus, 143, interruptedStderr)
  assert.equal(interruptedStdout, childReady + childReply)
  assertReportedUsage(interruptedStderr, cancelledUsage)
  assertPersistedUsage(cancelledUsage)
  assertOriginalConfigRestored()

  // A regular file blocks the state directory even for a privileged test runner.
  const blockedStateHome = path.join(root, "not-a-state-directory")
  writeFileSync(blockedStateHome, "state location is not a directory")
  const taskWithUnwritableState = launchTask({ usageStateHome: blockedStateHome })
  assert.equal(taskWithUnwritableState.status, 0, taskWithUnwritableState.stderr)
  assert.equal(taskWithUnwritableState.stdout, childReply)
  const storageWarning = "temporary-mcp-task: could not save the usage receipt\n"
  assert(taskWithUnwritableState.stderr.startsWith(storageWarning))
  assertReportedUsage(taskWithUnwritableState.stderr.slice(storageWarning.length), completedUsage)
  assert.equal(readFileSync(blockedStateHome, "utf8"), "state location is not a directory")
  assertPersistedUsage(cancelledUsage)
  assertOriginalConfigRestored()

  for (const modulePath of [launcherPath, `${launcherPath}.js`]) {
    const moduleUrl = pathToFileURL(modulePath).href
    const serializedModuleUrl = JSON.stringify(moduleUrl)
    const importExpression = `await import(${serializedModuleUrl})`
    const imported = spawnSync(
      process.execPath,
      ["--input-type=module", "-e", importExpression],
      { encoding: "utf8", cwd: root }
    )
    assert.equal(imported.status, 0, imported.stderr)
    assert.equal(imported.stdout, "")
    assert.equal(imported.stderr, "")
  }

  console.log("temporary MCP task checks passed")
} finally {
  process.chdir(originalCwd)
  if (originalStateHome === undefined) delete process.env.XDG_STATE_HOME
  else process.env.XDG_STATE_HOME = originalStateHome
  rmSync(root, { recursive: true, force: true })
}
