import assert from "node:assert/strict"
import { tmpdir } from "node:os"
import { fileURLToPath } from "node:url"

import { mock, test } from "bun:test"

// Isolate preview behavior from the unrelated memory and reminder capabilities.
mock.module("../../omp-plugin/memory-sync.ts", () => ({ registerMemorySync() {} }))
mock.module("../../omp-plugin/project-memory.ts", () => ({ registerProjectMemory() {} }))
mock.module("../../omp-plugin/reminders.ts", () => ({ registerReminders() {} }))

const { default: activatePlugin } = await import("../../omp-plugin/index.ts")

function activatePreviewCommands(exec) {
  const commands = new Map()
  const notices = []
  const context = {
    cwd: tmpdir(),
    ui: {
      notify: (message, severity) => notices.push({ message, severity }),
    },
  }
  const originalPath = process.env.PATH
  try {
    activatePlugin({
      zod: {
        z: {
          object: (schema) => schema,
        },
      },
      registerCommand: (name, command) => commands.set(name, command),
      registerTool() {},
      setLabel() {},
      exec,
    })
  } finally {
    if (originalPath === undefined) delete process.env.PATH
    else process.env.PATH = originalPath
  }

  return { commands, context, notices }
}

for (const name of ["command-preview", "privilege-preview"]) {
  test(`when /${name} receives a demo prefix, it completes only the safe demo argument`, () => {
    // Arrange
    const { commands } = activatePreviewCommands()
    const { getArgumentCompletions } = commands.get(name)

    // Act
    const demoMatches = getArgumentCompletions("de")
    const commandMatches = getArgumentCompletions("exec")

    // Assert
    assert.deepEqual(demoMatches, [
      {
        value: "demo",
        label: "demo",
        description: "No authentication or execution",
      },
    ])
    assert.equal(commandMatches, null)
  })

  test(
    `when /${name} starts the safe demo, native cancellation is reported to the user`,
    { skip: process.platform !== "linux" },
    async () => {
      // Arrange
      const executable = fileURLToPath(new URL("../../bin/command-preview", import.meta.url))
      const { commands, context, notices } = activatePreviewCommands(
        async (command, args, options) => {
          if (
            command !== "node" ||
            args[0] !== executable ||
            args[1] !== "--demo" ||
            args.length !== 2 ||
            options.cwd !== tmpdir()
          ) {
            throw new Error("The command did not launch the packaged safe demo.")
          }

          return {
            stdout: '{"result":"cancelled"}\n',
            stderr: "",
            code: 3,
          }
        }
      )

      // Act
      await commands.get(name).handler("demo", context)

      // Assert
      assert.deepEqual(notices, [
        {
          message: "Opening the safe GNOME demo. No authentication or execution.",
          severity: "info",
        },
        {
          message: "Command preview demo cancelled.",
          severity: "info",
        },
      ])
    }
  )

  test(`when /${name} receives extra arguments, it refuses to launch a process`, async () => {
    // Arrange
    const { commands, context, notices } = activatePreviewCommands(() => {
      throw new Error("Unexpected process launch")
    })

    // Act
    await commands.get(name).handler("demo --expires-in 30", context)

    // Assert
    assert.deepEqual(notices, [
      {
        message: `Usage: /${name} demo`,
        severity: "info",
      },
    ])
  })
}
