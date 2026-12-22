import { spawn, spawnSync } from "node:child_process"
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
import { createInterface } from "node:readline"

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
      ? "This shell cannot authorize administrator repair."
      : "Ownership repair requires an operator terminal."
    throw new Error(
      `Ownership repair needed for ${paths}. ${reason} Git removal has not started. ` +
        "Run the same repair-ownership command in your own terminal."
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
    const uid = process.getuid()
    const gid = process.getgid()
    const selection = blockers.map((directory) => `  ${JSON.stringify(directory)}`).join("\n")
    console.error(
      `Restore ownership to UID ${uid}, GID ${gid} for these directories only:\n${selection}`
    )
    const answer = await confirmOwnershipRepair()
    if (!/^y(?:es)?$/iu.test(answer.trim())) {
      throw new Error("Ownership repair declined. Git removal has not started.")
    }

    checkPinnedDirectories()
    await runApprovedRepair([
      "--no-dereference",
      "--from=+0",
      `+${uid}:+${gid}`,
      "--",
      // The final dot addresses the pinned directory, not the procfs symlink.
      ...pins.map(({ fd }) => `${descriptorPath(fd)}/.`),
    ])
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

function confirmOwnershipRepair() {
  const prompt = createInterface({ input: process.stdin, output: process.stderr, terminal: true })
  return new Promise((resolve) => {
    prompt.once("close", () => resolve(""))
    prompt.once("SIGINT", () => prompt.close())
    prompt.question("Repair these directories as administrator? [y/N] ", (answer) => {
      resolve(answer)
      prompt.close()
    })
  })
}

async function runApprovedRepair(argumentsList) {
  const signals = ["SIGINT", "SIGTERM", "SIGHUP"]
  let interrupted = false
  function interrupt() {
    // Keep the descriptors open until the approved system command has settled.
    interrupted = true
  }

  for (const signal of signals) process.on(signal, interrupt)
  try {
    const status = await new Promise((resolve, reject) => {
      const repair = spawn("/usr/bin/sudo", ["--", "/usr/bin/chown", ...argumentsList], {
        cwd: "/",
        stdio: "inherit",
      })
      repair.once("error", reject)
      repair.once("close", resolve)
    })

    if (interrupted || status !== 0) {
      throw new Error(
        "Ownership repair did not complete. Git removal has not started; check ownership before retrying."
      )
    }
  } finally {
    for (const signal of signals) process.off(signal, interrupt)
  }
}
