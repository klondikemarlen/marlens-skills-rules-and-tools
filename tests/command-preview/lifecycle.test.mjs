import assert from "node:assert/strict"
import { EventEmitter } from "node:events"
import { PassThrough } from "node:stream"
import test from "node:test"

import { runPreview } from "../../lib/command-preview/run-preview.js"

function request() {
  return {
    target: [{ label: "Resource", value: "/etc/example.conf" }],
    reason: "The file is owned by root and the unprivileged edit was denied.",
    context: {
      agent: "Test agent",
      task: "Update the selected configuration",
      whatHappened: "The edit received a permission error.",
      completionEffect: "The configuration will contain the requested value.",
    },
    command: {
      executable: "/usr/bin/printf",
      arguments: ["%s", "a b", "$(touch /tmp/not-executed)", "", "--flag"],
      cwd: "/",
    },
  }
}

function childProcess() {
  const child = new EventEmitter()
  child.stdin = new PassThrough()
  child.stdout = new PassThrough()
  child.exitCode = null
  child.signalCode = null
  child.killedSignals = []
  child.unreferenced = false
  child.unref = () => {
    child.unreferenced = true
  }
  child.kill = (signal) => {
    child.killedSignals.push(signal)
    child.signalCode = signal
    child.emit("close", null, signal)
  }
  return child
}

function harness(events, { executorExitCode = 0, holdExecutor = false, terminalReceipt } = {}) {
  const calls = []
  const dialog = childProcess()
  const executor = childProcess()
  const inputLines = []
  dialog.stdin.on("data", (chunk) => {
    inputLines.push(JSON.parse(chunk.toString()))
    if (inputLines.length === 1)
      queueMicrotask(() => {
        for (const event of events) dialog.stdout.write(`${JSON.stringify({ result: event })}\n`)
      })
    else
      queueMicrotask(() => {
        dialog.exitCode = 0
        dialog.emit("close", 0, null)
      })
  })
  const spawnProcess = (executable, argumentsList, options) => {
    calls.push({ executable, argumentsList, options })
    if (calls.length === 1) return dialog
    if (!holdExecutor)
      queueMicrotask(() => {
        if (terminalReceipt) executor.stdout.write(`${JSON.stringify(terminalReceipt)}\n`)
        executor.emit("close", executorExitCode, null)
      })
    return executor
  }
  return {
    calls,
    dialog,
    executor,
    inputLines,
    spawnProcess,
    processStatus: () => "NoNewPrivs:\t0",
  }
}

test("when elevation is blocked, no preview progress or process starts", async () => {
  const boundary = harness(["ready", "approved"])
  const progress = []

  const outcome = await runPreview(request(), {
    ...boundary,
    processStatus: () => "Name:\tnode\nNoNewPrivs:\t1\nSeccomp:\t2\n",
    reportProgress: (message) => progress.push(message),
  })

  assert.equal(outcome.reason, "no-new-privileges")
  assert.deepEqual(progress, [])
  assert.deepEqual(boundary.calls, [])
})

for (const status of ["", "NoNewPrivs: 10", "NoNewPrivs: unknown"]) {
  test(`when process status is ${JSON.stringify(status)}, cancellation still works`, async () => {
    const boundary = harness(["ready", "cancelled"])

    const outcome = await runPreview(request(), { ...boundary, processStatus: () => status })

    assert.equal(outcome.result, "cancelled")
  })
}

for (const demo of [false, true]) {
  test(`when demo is ${demo} and no elevation is needed, restrictions allow preview`, async () => {
    const boundary = harness(["ready", "cancelled"])
    const input = demo ? request() : { ...request(), execution: "current-user" }

    const outcome = await runPreview(input, {
      ...boundary,
      demo,
      processStatus: () => "NoNewPrivs: 1",
    })

    assert.equal(outcome.result, "cancelled")
  })
}

test("when the terminal preview is cancelled, no terminal or approved command launches", async () => {
  // Arrange
  const boundary = harness(["ready", "cancelled"])

  // Act
  const outcome = await runPreview(
    { ...request(), execution: "current-user", terminal: true },
    boundary
  )

  // Assert
  assert.deepEqual(outcome, { result: "cancelled" })
  assert.equal(boundary.calls.length, 1)
})

test("when a terminal child exits nonzero, the preview reports the child's status, not the launcher exit", async () => {
  // Arrange
  const boundary = harness(["ready", "approved", "approved"], {
    terminalReceipt: { exitCode: 37, signal: null },
  })
  const input = { ...request(), execution: "current-user", terminal: true }

  // Act
  const result = await runPreview(input, boundary)

  // Assert
  assert.deepEqual(result, {
    result: "authorization-or-command-failed",
    exitCode: 37,
    signal: null,
  })
  assert.equal(boundary.calls.length, 2)
  const terminalCall = boundary.calls[1]
  assert.equal(terminalCall.executable, "/usr/bin/python3")
  assert.deepEqual(terminalCall.argumentsList.slice(1), [
    input.command.executable,
    ...input.command.arguments,
  ])
  assert.equal(terminalCall.options.cwd, input.command.cwd)
  assert.equal(terminalCall.options.shell, false)
  assert.deepEqual(boundary.inputLines[0].request.command, input.command)
})

test("when the terminal closes without a child result, the preview reports an interruption", async () => {
  // Arrange
  const boundary = harness(["ready", "approved"])

  // Act
  const result = await runPreview(
    { ...request(), execution: "current-user", terminal: true },
    boundary
  )

  // Assert
  assert.deepEqual(result, { result: "interrupted", executionMayContinue: true })
})

for (const execution of ["administrator", "current-user"]) {
  for (const result of ["cancelled", "expired"]) {
    test(`when the ${execution} dialog returns ${result}, no executor launches`, async () => {
      // Arrange
      const boundary = harness(["ready", result])
      // Act / Assert
      assert.deepEqual(await runPreview({ ...request(), execution }, boundary), { result })
      assert.equal(boundary.calls.length, 1)
    })
  }
}

test("when a preview has a PR link, the dialog receives it and cancellation still runs nothing", async () => {
  // Arrange
  const boundary = harness(["ready", "cancelled"])
  const original = { ...request(), execution: "current-user" }
  original.context.pullRequestUrl = "https://github.com/example-owner/example-repo/pull/115"
  // Act
  const outcome = await runPreview(original, boundary)
  // Assert
  assert.deepEqual(outcome, { result: "cancelled" })
  assert.equal(
    boundary.inputLines[0].request.context.pullRequestUrl,
    original.context.pullRequestUrl
  )
  assert.equal(boundary.calls.length, 1)
})

test("when an administrator target check fails, approval does not launch the command", async () => {
  // Arrange
  const boundary = harness(["ready", "approved"])

  // Act
  const outcome = await runPreview(request(), {
    ...boundary,
    beforeExecution() {
      throw new Error("Target is no longer the selected worktree.")
    },
  })

  // Assert
  assert.equal(outcome.result, "error")
  assert.match(outcome.message, /Target is no longer the selected worktree/)
  assert.deepEqual(
    boundary.calls.map(({ executable }) => executable),
    ["/usr/bin/python3"]
  )
})

test("when approved repeatedly, the exact frozen argv executes only once without a shell", async () => {
  // Arrange
  const boundary = harness(["ready", "approved", "approved"])
  const original = request()
  // Act
  const outcome = runPreview(original, boundary)
  original.command.arguments[0] = "changed after handoff"
  original.execution = "current-user"
  // Assert
  assert.deepEqual(await outcome, { result: "command-completed", exitCode: 0, signal: null })
  assert.equal(boundary.calls.length, 2)
  const invocation = boundary.calls[1]
  assert.equal(invocation.executable, "/usr/bin/pkexec")
  assert.deepEqual(invocation.argumentsList, [
    "--disable-internal-agent",
    "--keep-cwd",
    "/usr/bin/printf",
    "%s",
    "a b",
    "$(touch /tmp/not-executed)",
    "",
    "--flag",
  ])
  assert.equal(invocation.options.cwd, "/")
  assert.equal(invocation.options.shell, false)
  assert.equal(invocation.options.stdio[0], "ignore")
  assert.deepEqual(invocation.options.env, { PATH: "/usr/bin:/bin", LANG: "C.UTF-8" })
  assert.equal(boundary.inputLines[0].request.command.arguments[0], "%s")
  assert.equal(boundary.inputLines[0].request.execution, "administrator")
  assert.equal(boundary.inputLines.at(-1).result, "command-completed")
})

test("when current-user approval arrives, the frozen command runs directly with the invoking environment", async () => {
  // Arrange
  const commandOutput = new PassThrough()
  const boundary = harness(["ready", "approved", "approved"])
  const original = { ...request(), execution: "current-user" }
  const expectedCommand = structuredClone(original.command)
  // Act
  const outcome = runPreview(original, { ...boundary, commandOutput })
  original.execution = "administrator"
  original.command.executable = "/usr/bin/false"
  original.command.arguments[0] = "changed after handoff"
  original.command.cwd = "/tmp"
  // Assert
  assert.deepEqual(await outcome, { result: "command-completed", exitCode: 0, signal: null })
  assert.equal(boundary.calls.length, 2)
  assert.deepEqual(boundary.calls[1], {
    executable: expectedCommand.executable,
    argumentsList: expectedCommand.arguments,
    options: {
      cwd: expectedCommand.cwd,
      stdio: ["ignore", commandOutput, commandOutput],
      shell: false,
    },
  })
  // Omitting env/uid/gid preserves Node spawn's invoking-user environment and identity.
  assert.equal(Object.hasOwn(boundary.calls[1].options, "env"), false)
  assert.equal(boundary.inputLines[0].request.execution, "current-user")
  assert.deepEqual(boundary.inputLines[0].request.command, expectedCommand)
  assert.equal(boundary.inputLines.at(-1).result, "command-completed")
})

for (const execution of ["administrator", "current-user"]) {
  test(`when the ${execution} command exits nonzero, the existing failure result is preserved`, async () => {
    // Arrange
    const boundary = harness(["ready", "approved"], { executorExitCode: 126 })
    // Act / Assert
    assert.deepEqual(await runPreview({ ...request(), execution }, boundary), {
      result: "authorization-or-command-failed",
      exitCode: 126,
      signal: null,
    })
  })
}

for (const execution of ["administrator", "current-user"]) {
  for (const events of [["approved"], ["ready", "unknown"], ["ready", "demo-completed"]]) {
    test(`when the ${execution} dialog sends ${events.join(" then ")}, the invalid transition fails closed`, async () => {
      // Arrange
      const boundary = harness(events)
      // Act / Assert
      assert.equal((await runPreview({ ...request(), execution }, boundary)).result, "error")
      assert.equal(boundary.calls.length, 1)
    })
  }
}

test("when the native window becomes ready, progress distinguishes opening from waiting for approval", async () => {
  // Arrange
  const boundary = harness([])
  const progress = []

  // Act
  const outcome = runPreview(
    { ...request(), execution: "current-user" },
    {
      ...boundary,
      reportProgress: (message) => progress.push(message),
    }
  )

  // Assert
  assert.deepEqual(progress, ["Request accepted; opening the native window."])
  boundary.dialog.stdout.write('{"result":"ready"}\n')
  assert.deepEqual(progress, [
    "Request accepted; opening the native window.",
    "Native window presentation requested; waiting for a decision.",
  ])
  boundary.dialog.stdout.write('{"result":"cancelled"}\n')
  assert.deepEqual(await outcome, { result: "cancelled" })
  assert.equal(progress.length, 2)
  assert.equal(boundary.calls.length, 1)
})

test("when the native dialog stalls, progress never reports presentation or approval", async (context) => {
  // Arrange
  context.mock.timers.enable({ apis: ["setTimeout"] })
  const boundary = harness([])
  const progress = []

  // Act
  const outcome = runPreview(request(), {
    ...boundary,
    reportProgress: (message) => progress.push(message),
  })
  context.mock.timers.tick(10_000)

  // Assert
  assert.deepEqual(await outcome, {
    result: "error",
    message: "Native dialog did not become ready.",
  })
  assert.deepEqual(progress, ["Request accepted; opening the native window."])
  assert.equal(boundary.calls.length, 1)
})

test("when demo completes, no executor launches", async () => {
  // Arrange
  const boundary = harness(["ready", "demo-completed"])
  // Act / Assert
  assert.deepEqual(await runPreview(request(), { ...boundary, demo: true }), {
    result: "demo-completed",
  })
  assert.equal(boundary.calls.length, 1)
})

test("when demo sends approval, execution is rejected", async () => {
  // Arrange
  const boundary = harness(["ready", "approved"])
  // Act / Assert
  assert.equal((await runPreview(request(), { ...boundary, demo: true })).result, "error")
  assert.equal(boundary.calls.length, 1)
})

test("when interrupted before approval, the UI closes without launching an executor", async () => {
  // Arrange
  const boundary = harness([])
  const controller = new AbortController()
  // Act
  const outcome = runPreview(request(), { ...boundary, signal: controller.signal })
  controller.abort()
  // Assert
  assert.deepEqual(await outcome, { result: "interrupted", executionMayContinue: false })
  assert.equal(boundary.calls.length, 1)
  assert.equal(boundary.dialog.stdin.writableEnded, true)
})

test("when interrupted after execution starts, command cancellation is neither claimed nor attempted", async () => {
  // Arrange
  const boundary = harness(["ready", "approved"], { holdExecutor: true })
  const controller = new AbortController()
  // Act
  const outcome = runPreview(request(), { ...boundary, signal: controller.signal })
  await new Promise((resolve) => queueMicrotask(resolve))
  controller.abort()
  // Assert
  assert.deepEqual(await outcome, { result: "interrupted", executionMayContinue: true })
  assert.equal(boundary.executor.unreferenced, true)
  assert.deepEqual(boundary.executor.killedSignals, [])
})

test("when the approved preview closes, the caller still waits for the actual command result", async () => {
  // Arrange
  const boundary = harness(["ready", "approved"], { holdExecutor: true })
  let result

  // Act
  const progress = []
  const outcome = runPreview(request(), {
    ...boundary,
    reportProgress: (message) => progress.push(message),
  }).then((status) => {
    result = status
    return status
  })
  await new Promise((resolve) => queueMicrotask(resolve))
  assert.deepEqual(progress, [
    "Request accepted; opening the native window.",
    "Native window presentation requested; waiting for a decision.",
    "Approval received.",
  ])
  boundary.dialog.exitCode = 0
  boundary.dialog.emit("close", 0, null)
  await new Promise((resolve) => queueMicrotask(resolve))

  // Assert
  assert.equal(result, undefined)
  assert.deepEqual(boundary.executor.killedSignals, [])
  boundary.executor.emit("close", 126, null)
  assert.deepEqual(await outcome, {
    result: "authorization-or-command-failed",
    exitCode: 126,
    signal: null,
  })
  assert.equal(boundary.calls.length, 2)
})

test("when the dialog closes without a decision, execution fails closed", async () => {
  // Arrange
  const boundary = harness([])
  // Act
  const outcome = runPreview(request(), boundary)
  boundary.dialog.exitCode = 1
  boundary.dialog.emit("close", 1, null)
  // Assert
  assert.equal((await outcome).result, "error")
  assert.equal(boundary.calls.length, 1)
})

for (const execution of ["administrator", "current-user"]) {
  test(`when ${execution} dialog output is oversized or malformed, execution fails closed`, async () => {
    for (const output of ["not JSON\n", "x".repeat(4_097)]) {
      // Arrange
      const boundary = harness([])
      // Act
      const outcome = runPreview({ ...request(), execution }, boundary)
      boundary.dialog.stdout.write(output)
      // Assert
      assert.equal((await outcome).result, "error")
      assert.equal(boundary.calls.length, 1)
    }
  })
}

test("when the request is invalid, no subprocess starts", () => {
  // Arrange
  const boundary = harness(["ready", "approved"])
  // Act / Assert
  assert.throws(() => runPreview({ ...request(), unexpected: true }, boundary))
  assert.equal(boundary.calls.length, 0)
})

for (const execution of [null, undefined, "", "root", "CURRENT-USER", 0, false, [], {}]) {
  test(`when execution is ${JSON.stringify(execution)}, validation rejects before any subprocess starts`, () => {
    // Arrange
    const boundary = harness(["ready", "approved"])
    // Act / Assert
    assert.throws(() => runPreview({ ...request(), execution }, boundary), /execution/u)
    assert.equal(boundary.calls.length, 0)
  })
}

for (const execution of ["administrator", "current-user"]) {
  test(`when Python cannot start for ${execution}, execution fails closed`, async () => {
    // Arrange
    const boundary = harness([])
    // Act
    const outcome = runPreview({ ...request(), execution }, boundary)
    boundary.dialog.emit("error", new Error("ENOENT"))
    // Assert
    assert.equal((await outcome).result, "error")
    assert.equal(boundary.calls.length, 1)
  })
}

for (const execution of ["administrator", "current-user"]) {
  test(`when the ${execution} executor cannot start, the final result reports failure without retry`, async () => {
    // Arrange
    const boundary = harness(["ready", "approved"], { holdExecutor: true })
    // Act
    const outcome = runPreview({ ...request(), execution }, boundary)
    await new Promise((resolve) => queueMicrotask(resolve))
    boundary.executor.emit("error", new Error("ENOENT"))
    // Assert
    assert.equal((await outcome).result, "authorization-or-command-failed")
    assert.equal(boundary.calls.length, 2)
  })
}

for (const { label, options, seconds, execution = "administrator" } of [
  {
    label: "current-user 30-second",
    options: { expiresInSeconds: 30 },
    seconds: 30,
    execution: "current-user",
  },
  { label: "default 30-minute", options: {}, seconds: 1_800 },
  { label: "24-hour", options: { expiresInSeconds: 86_400 }, seconds: 86_400 },
  { label: "72-hour", options: { expiresInSeconds: 259_200 }, seconds: 259_200 },
]) {
  test(`when the ${label} approval deadline elapses, expiry occurs only at the deadline without execution`, async (context) => {
    // Arrange
    context.mock.timers.enable({ apis: ["setTimeout"] })
    const boundary = harness(["ready"])
    let result

    // Act
    const outcome = runPreview({ ...request(), execution }, { ...boundary, ...options }).then(
      (status) => {
        result = status
        return status
      }
    )
    await new Promise((resolve) => queueMicrotask(resolve))
    context.mock.timers.tick(seconds * 1_000 - 1)
    await new Promise((resolve) => queueMicrotask(resolve))

    // Assert
    assert.equal(result, undefined)
    context.mock.timers.tick(1)
    assert.deepEqual(await outcome, { result: "expired" })
    assert.equal(boundary.calls.length, 1)
  })
}

test("when the wall-clock deadline passes before a queued approval arrives, nothing executes", async (context) => {
  // Arrange
  context.mock.timers.enable({ apis: ["Date"], now: 0 })
  const boundary = harness(["ready"])
  const outcome = runPreview(request(), { ...boundary, expiresInSeconds: 30 })
  await new Promise((resolve) => queueMicrotask(resolve))

  // Act
  context.mock.timers.setTime(30_001)
  boundary.dialog.stdout.write('{"result":"approved"}\n')

  // Assert
  assert.deepEqual(await outcome, { result: "expired" })
  assert.equal(boundary.calls.length, 1)
})

test("when approval starts execution, the approval deadline does not expire the running command", async (context) => {
  // Arrange
  context.mock.timers.enable({ apis: ["setTimeout"] })
  const boundary = harness(["ready", "approved"], { holdExecutor: true })
  let result

  // Act
  const outcome = runPreview(request(), { ...boundary, expiresInSeconds: 30 }).then((status) => {
    result = status
    return status
  })
  await new Promise((resolve) => queueMicrotask(resolve))
  context.mock.timers.tick(31_000)
  await new Promise((resolve) => queueMicrotask(resolve))

  // Assert
  assert.equal(result, undefined)
  boundary.executor.emit("close", 0, null)
  assert.deepEqual(await outcome, { result: "command-completed", exitCode: 0, signal: null })
})
