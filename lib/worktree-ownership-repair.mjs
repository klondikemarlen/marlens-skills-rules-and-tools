import { spawnSync } from "node:child_process"
import {
  accessSync,
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
} from "node:fs"
import { userInfo } from "node:os"
import { join } from "node:path"
import process from "node:process"

import { runPreview } from "./command-preview/run-preview.js"

export function findOwnershipBlockers(target) {
  const uid = process.getuid()
  const result = spawnSync(
    "/usr/bin/find",
    [
      "-P",
      target,
      "-xdev",
      "-type",
      "d",
      "(",
      "!",
      "-writable",
      "-o",
      "!",
      "-executable",
      "-o",
      "(",
      "-perm",
      "-1000",
      "!",
      "-uid",
      String(uid),
      ")",
      ")",
      "-print0",
    ],
    { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }
  )
  if (result.error) throw result.error
  if (result.status !== 0 || result.stderr) {
    throw new Error(result.stderr.trim() || "Cannot inspect worktree permissions.")
  }

  return result.stdout.split("\0").filter((directory) => directory && blocksRemoval(directory, uid))
}

export async function repairWorktreeOwnership({ target, targetFd, blockers, revalidate }) {
  const home = realpathSync(userInfo().homedir)
  if (!target.startsWith(`${home}/`)) {
    throw new Error("Ownership repair requires a disposable worktree strictly below your home.")
  }

  const paths = blockers.map((directory) => JSON.stringify(directory)).join(", ")
  const noNewPrivileges = /^NoNewPrivs:\s+1$/mu.test(readFileSync("/proc/self/status", "utf8"))
  if (!process.stdin.isTTY || noNewPrivileges) {
    const reason = noNewPrivileges
      ? "This shell cannot elevate a previewed command."
      : "Ownership repair requires an operator terminal."
    throw new Error(
      `Ownership repair needed for ${paths}. ${reason} Git removal has not started. ` +
        "Run the same retirement command in your own terminal for native approval."
    )
  }

  const pins = []
  try {
    for (const directory of blockers) {
      pins.push({ directory, fd: pinDirectory(target, targetFd, directory) })
    }
    function checkPinnedDirectories() {
      revalidate()
      for (const { directory, fd } of pins) {
        const stat = fstatSync(fd)
        if (
          readlinkSync(descriptorPath(fd)) !== directory ||
          stat.uid !== 0 ||
          (stat.mode & 0o300) !== 0o300
        ) {
          throw new Error(
            `Cannot repair ${JSON.stringify(directory)} by changing root ownership alone. Git removal has not started.`
          )
        }
      }
    }

    checkPinnedDirectories()
    const request = {
      execution: "administrator",
      target: [{ label: "Worktree", value: target }, ...describeBlockers(blockers)],
      reason: "Root-owned directories prevent ordinary-user Git from removing this disposable worktree.",
      context: {
        agent: "Worktree retirement",
        task: "Restore ownership before retiring the worktree",
        whatHappened: "Git removal has not started. Only the listed directories are selected.",
        completionEffect: "Change ownership of the selected directories, not their contents. After revalidation, Git removes the worktree as the current user.",
      },
      command: {
        executable: "/usr/bin/chown",
        arguments: [
          "--no-dereference",
          "--from=+0",
          `+${process.getuid()}:+${process.getgid()}`,
          "--",
          // The final dot addresses the pinned directory, not the procfs symlink.
          ...pins.map(({ fd }) => `${descriptorPath(fd)}/.`),
        ],
        cwd: "/",
      },
    }
    await runOwnershipPreview(request, checkPinnedDirectories)
  } finally {
    for (const { fd } of pins) closeSync(fd)
  }
}

function blocksRemoval(directory, uid) {
  try {
    accessSync(directory, constants.W_OK | constants.X_OK)
  } catch (error) {
    if (error.code === "EACCES" || error.code === "EROFS") return true
    throw error
  }

  // A writable sticky directory can still prevent removal of another user's entries.
  const stat = lstatSync(directory)
  if (!(stat.mode & 0o1000) || stat.uid === uid) return false

  return readdirSync(directory).some((name) => lstatSync(join(directory, name)).uid !== uid)
}

function pinDirectory(target, targetFd, directory) {
  let parts = ["."]
  if (directory !== target) {
    if (!directory.startsWith(`${target}/`) || directory.includes("\ufffd")) {
      throw new Error("Cannot establish an exact repair path inside the worktree.")
    }
    parts = directory.slice(target.length + 1).split("/")
  }
  let parentFd = targetFd
  try {
    for (const part of parts) {
      const fd = openSync(
        `${descriptorPath(parentFd)}/${part}`,
        constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW
      )
      if (parentFd !== targetFd) closeSync(parentFd)
      parentFd = fd
    }
    return parentFd
  } catch (error) {
    if (parentFd !== targetFd) closeSync(parentFd)
    throw error
  }
}

function descriptorPath(fd) {
  return `/proc/${process.pid}/fd/${fd}`
}

function describeBlockers(blockers) {
  const details = []
  let group = ""
  for (const directory of blockers) {
    const name = JSON.stringify(directory)
    if (group && group.length + name.length + 1 > 2_000) {
      details.push({ label: "Directories to Repair", value: group })
      group = ""
    }
    group = group ? `${group}\n${name}` : name
  }
  details.push({ label: "Directories to Repair", value: group })
  return details
}

async function runOwnershipPreview(request, checkPinnedDirectories) {
  const controller = new AbortController()
  const signals = ["SIGINT", "SIGTERM", "SIGHUP"]
  let executionStarted = false
  let interrupted = false
  function interrupt() {
    interrupted = true
    // An approved executor may still need the pinned descriptors during authentication.
    if (!executionStarted) controller.abort()
  }

  for (const signal of signals) process.on(signal, interrupt)
  try {
    const outcome = await runPreview(request, {
      beforeExecution() {
        checkPinnedDirectories()
        executionStarted = true
      },
      signal: controller.signal,
    })
    if (interrupted) {
      throw new Error(
        "Ownership repair was interrupted. Git removal has not started; check ownership before retrying."
      )
    }
    if (outcome.result === "command-completed") return

    if (outcome.result === "cancelled") {
      throw new Error("Ownership repair declined. Git removal has not started.")
    }
    if (outcome.result === "expired") {
      throw new Error("Ownership repair approval expired. Git removal has not started.")
    }

    const detail = outcome.message ? ` ${outcome.message}` : ""
    throw new Error(
      `Ownership repair did not complete (${outcome.result}).${detail} ` +
        "Git removal has not started; check ownership before retrying."
    )
  } finally {
    for (const signal of signals) process.off(signal, interrupt)
  }
}
