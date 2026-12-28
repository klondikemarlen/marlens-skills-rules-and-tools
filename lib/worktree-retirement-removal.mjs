import { spawnSync } from "node:child_process"
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync } from "node:fs"
import { basename, dirname, isAbsolute, join, normalize } from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"

import { findOwnershipBlockers, repairDirectoryOwnership } from "./worktree-ownership-repair.mjs"

const STAT_OPTIONS = { bigint: true }

const gitEnv = { ...process.env, LC_ALL: "C" }
for (const key of Object.keys(gitEnv)) {
  if (key.startsWith("GIT_")) delete gitEnv[key]
}
gitEnv.GIT_NO_REPLACE_OBJECTS = "1"
gitEnv.GIT_TERMINAL_PROMPT = "0"

export function runGit(cwd, args, input) {
  return spawnSync("/usr/bin/git", ["--no-optional-locks", ...args], {
    cwd,
    env: gitEnv,
    input,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    timeout: 30_000,
  })
}

export function readGit(cwd, args, input) {
  const result = runGit(cwd, args, input)
  if (result.error) throw result.error
  if (result.status !== 0 || result.stderr) {
    throw new Error(
      result.stderr.trim() || `git ${args[0]} failed (${result.signal ?? result.status}).`
    )
  }

  return result.stdout
}

export function isExactPath(path) {
  // Reject ambiguous spellings and characters that can spoof command diagnostics.
  // eslint-disable-next-line no-control-regex
  const unsafeCharacters = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ufffd]/u
  return (
    isAbsolute(path) &&
    !path.endsWith("/") &&
    normalize(path) === path &&
    !unsafeCharacters.test(path)
  )
}

export function readWorktrees(primary) {
  const output = readGit(primary, ["worktree", "list", "--porcelain", "-z"])
  const records = output.split("\0\0")
  if (records.pop() !== "" || records.length === 0) {
    throw new Error("Git did not report a complete worktree registry.")
  }

  return records.map((raw) => {
    const [worktree, ...fields] = raw.split("\0")
    if (!worktree.startsWith("worktree /") || fields.length === 0) {
      throw new Error("Git reported an unexpected worktree registry entry.")
    }

    return { path: worktree.slice(9), fields, raw }
  })
}

export function matchingRegistration(primary, target) {
  const [main, ...linked] = readWorktrees(primary)
  if (main.path !== primary || main.fields.includes("bare")) {
    throw new Error("Run this command from the surviving primary Git checkout.")
  }

  const matches = linked.filter(({ path }) => path === target || path.startsWith(`${target}/`))
  if (matches.length > 1 || (matches.length === 1 && matches[0].path !== target)) {
    throw new Error("There are duplicate or nested registrations at the target.")
  }

  return matches[0]
}

export function assertUnlocked(registration) {
  if (registration.fields.some((field) => /^(bare|locked|prunable)( |$)/u.test(field))) {
    throw new Error("The target is bare, locked, or prunable; it cannot be retired.")
  }
}

export function statIfPresent(path) {
  return lstatSync(path, { ...STAT_OPTIONS, throwIfNoEntry: false })
}

export function directoryChain(path, requireTrustedAncestors = false) {
  const uid = BigInt(process.geteuid())
  const gid = BigInt(process.getegid())
  const chain = []
  let current = "/"
  for (const component of ["", ...path.slice(1).split("/")]) {
    current = join(current, component)
    const stat = lstatSync(current, STAT_OPTIONS)
    if (!stat.isDirectory()) {
      throw new Error(`Not a non-symlink directory: ${current}`)
    }

    if (
      requireTrustedAncestors &&
      ((stat.uid !== uid && stat.uid !== 0n) ||
        stat.mode & 0o002n ||
        (stat.mode & 0o020n && (stat.uid !== uid || stat.gid !== gid)))
    ) {
      throw new Error(`Not a trusted directory for administrator ownership repair: ${current}`)
    }

    chain.push(`${stat.dev}:${stat.ino}`)
  }

  return chain.join("/")
}

export function assertNoMounts(target) {
  // mountinfo sees same-device bind mounts that a device-number check misses.
  const escapes = { "040": " ", "011": "\t", "012": "\n", 134: "\\" }
  const mountInfo = readFileSync("/proc/self/mountinfo", "utf8").trimEnd()
  for (const line of mountInfo.split("\n")) {
    const fields = line.split(" ")
    if (!fields[4]?.startsWith("/") || !fields.includes("-")) {
      throw new Error("Cannot determine mount boundaries from /proc/self/mountinfo.")
    }

    const mountPoint = fields[4].replace(/\\(040|011|012|134)/gu, (_, code) => escapes[code])
    if (mountPoint === target || mountPoint.startsWith(`${target}/`)) {
      throw new Error(`Mounted filesystem at or below target: ${JSON.stringify(mountPoint)}`)
    }
  }
}

export function sameDirectory(first, second) {
  return second?.isDirectory() && first.dev === second.dev && first.ino === second.ino
}

export function primaryCheckout() {
  const primary = readGit(process.cwd(), ["rev-parse", "--show-toplevel"]).slice(0, -1)
  const [main] = readWorktrees(primary)
  if (!isExactPath(primary) || main.path !== primary || main.fields.includes("bare")) {
    throw new Error("Run this command from the surviving primary Git checkout.")
  }

  return primary
}

export function worktreeContainer(primary) {
  return join(dirname(primary), `${basename(primary)}-worktrees`)
}

export function inspectRetirementDirectory(target, { writable = false } = {}) {
  const chain = directoryChain(target)
  const { birthtimeNs } = lstatSync(target, STAT_OPTIONS)
  if (birthtimeNs <= 0n) throw new Error("Cannot establish a stable retirement directory identity.")

  assertNoMounts(target)
  if (writable && findOwnershipBlockers(target).length) {
    throw new Error("Ownership still prevents ordinary-user removal; leave the orphan untouched.")
  }

  return `${chain}:${birthtimeNs}`
}

export async function retireMergedWorktree(
  target,
  { primary = primaryCheckout(), checkDisposable, beforeRemove, repairOnly = false } = {}
) {
  if (dirname(target) !== worktreeContainer(primary)) {
    throw new Error(
      "Target must be a direct child of the primary checkout's sibling worktree root."
    )
  }

  const registration = matchingRegistration(primary, target)
  if (!registration) {
    throw new Error("Target is not an exactly registered linked worktree.")
  }

  assertUnlocked(registration)
  const targetChain = directoryChain(target)
  const commonDirArgs = ["rev-parse", "--path-format=absolute", "--git-common-dir"]
  const commonDir = readGit(primary, commonDirArgs).slice(0, -1)
  const gitDir = readGit(target, ["rev-parse", "--absolute-git-dir"]).slice(0, -1)
  if (!isExactPath(gitDir) || dirname(gitDir) !== join(commonDir, "worktrees")) {
    throw new Error("Target's Git metadata does not belong to the surviving checkout.")
  }

  const originalGitDir = lstatSync(gitDir, STAT_OPTIONS)
  // Holding the directory open prevents its inode from being recycled before approval.
  const targetFd = openSync(
    target,
    constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW
  )
  try {
    const originalTarget = fstatSync(targetFd, STAT_OPTIONS)
    if (
      !sameDirectory(originalTarget, statIfPresent(target)) ||
      directoryChain(target) !== targetChain
    ) {
      throw new Error("Target directory identity changed before removal.")
    }

    function revalidate(requireTrustedAncestors) {
      assertNoMounts(target)
      if (
        directoryChain(target, requireTrustedAncestors) !== targetChain ||
        matchingRegistration(primary, target)?.raw !== registration.raw ||
        !sameDirectory(originalGitDir, statIfPresent(gitDir))
      ) {
        throw new Error("Worktree identity changed before retirement.")
      }
    }

    assertNoMounts(target)
    const blockers = findOwnershipBlockers(target)
    if (blockers.length) {
      revalidate(true)
      checkDisposable?.()
      if (
        readGit(target, [
          "-c",
          "core.fsmonitor=false",
          "status",
          "--porcelain",
          "--untracked-files=all",
        ])
      ) {
        throw new Error("Refusing ownership repair on a worktree with local changes.")
      }
      if (!repairOnly) {
        const directories = blockers.map((directory) => JSON.stringify(directory)).join(", ")
        const executable = fileURLToPath(new URL("../bin/retire-merged-worktree", import.meta.url))
        throw new Error(
          `Ownership repair needed for ${directories}. Git removal has not started.\n` +
            "Run in your own terminal:\n" +
            `cd -- ${quoteShell(primary)} && ${quoteShell(executable)} repair-ownership ${quoteShell(target)}`
        )
      }

      await repairDirectoryOwnership({
        target,
        targetFd,
        blockers,
        revalidate: () => revalidate(true),
      })
      revalidate(true)
      if (findOwnershipBlockers(target).length) {
        throw new Error(
          "Ownership still prevents ordinary-user removal. Git removal has not started."
        )
      }
    } else {
      revalidate(false)
    }

    if (repairOnly) {
      return { target, result: blockers.length ? "ownership-repaired" : "already-writable" }
    }

    const generatedPaths = checkDisposable?.()
    beforeRemove?.(generatedPaths)
    const removal = runGit(primary, [
      "-c",
      "status.showUntrackedFiles=all",
      "-c",
      "core.fsmonitor=false",
      "worktree",
      "remove",
      "--",
      target,
    ])
    if (removal.stdout) process.stderr.write(removal.stdout)
    if (removal.stderr) process.stderr.write(removal.stderr)
    if (removal.error) throw removal.error

    function disposition() {
      const targetPresent = Boolean(statIfPresent(target))
      const registrationPresent = Boolean(matchingRegistration(primary, target))
      return { target, targetPresent, registrationPresent }
    }

    if (removal.status === 0) {
      return removedResult("git", disposition())
    }

    return {
      result: "git-remove-failed",
      ...disposition(),
      exitCode: removal.status,
      signal: removal.signal,
    }
  } finally {
    closeSync(targetFd)
  }
}

function quoteShell(value) {
  return `'${value.replaceAll("'", "'\\''")}'`
}

function removedResult(method, disposition) {
  let result = "removed"
  if (disposition.targetPresent) {
    result = "target-retained"
  } else if (disposition.registrationPresent) {
    result = "registration-retained"
  }

  return { result, method, ...disposition }
}
