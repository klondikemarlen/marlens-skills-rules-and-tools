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
import { join, relative } from "node:path"
import process from "node:process"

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
    throw new Error(result.stderr.trim() || "Cannot inspect directory permissions.")
  }

  return result.stdout.split("\0").filter((directory) => directory && blocksRemoval(directory, uid))
}

export async function repairDirectoryOwnership({
  target,
  targetFd,
  blockers,
  revalidate,
  label = "Worktree",
}) {
  const home = realpathSync(userInfo().homedir)
  if (!target.startsWith(`${home}/`)) {
    throw new Error(
      "Ownership repair requires a verified disposable directory strictly below your home."
    )
  }

  const paths = blockers.map((directory) => JSON.stringify(directory)).join(", ")
  const noNewPrivileges = /^NoNewPrivs:\s+1$/mu.test(readFileSync("/proc/self/status", "utf8"))
  if (!process.stdin.isTTY || noNewPrivileges) {
    const reason = noNewPrivileges
      ? "This shell cannot authorize administrator repair."
      : "Ownership repair requires an operator terminal."
    throw new Error(
      `Ownership repair needed for ${paths}. ${reason} Removal has not started. ` +
        "Run the same repair command in your own terminal."
    )
  }

  const pins = []
  try {
    for (const directory of blockers) {
      pins.push({ directory, fd: pinDirectory(target, targetFd, directory) })
    }
    revalidate()
    for (const { directory, fd } of pins) {
      const stat = fstatSync(fd)
      if (
        readlinkSync(descriptorPath(fd)) !== directory ||
        stat.uid !== 0 ||
        (stat.mode & 0o300) !== 0o300
      ) {
        throw new Error(
          `Cannot repair ${JSON.stringify(directory)} by changing root ownership alone. Removal has not started.`
        )
      }
    }

    const selection = blockers
      .map((directory) => `  ${JSON.stringify(relative(target, directory) || ".")}`)
      .join("\n")
    console.error(`${label}: ${JSON.stringify(target)}\nRestore your ownership:\n${selection}`)
    await runApprovedRepair([
      "--no-dereference",
      "--from=+0",
      `+${process.getuid()}:+${process.getgid()}`,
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
    if (
      !directory.startsWith(`${target}/`) ||
      /[\u202a-\u202e\u2066-\u2069\ufffd]/u.test(directory)
    ) {
      throw new Error("Cannot establish an exact path inside the repair target.")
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
      const repair = spawn("/usr/bin/sudo", ["-k", "--", "/usr/bin/chown", ...argumentsList], {
        cwd: "/",
        stdio: "inherit",
      })
      repair.once("error", reject)
      repair.once("close", resolve)
    })

    if (interrupted || status !== 0) {
      throw new Error(
        "Ownership repair did not complete. Removal has not started; check ownership before retrying."
      )
    }
  } finally {
    for (const signal of signals) process.off(signal, interrupt)
  }
}
