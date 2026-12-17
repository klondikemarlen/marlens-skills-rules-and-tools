import { spawnSync } from "node:child_process"
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync } from "node:fs"
import { basename, dirname, isAbsolute, join, normalize } from "node:path"
import process from "node:process"

const STAT_OPTIONS = { bigint: true }

const gitEnv = { ...process.env, LC_ALL: "C" }
for (const key of Object.keys(gitEnv)) {
  if (key.startsWith("GIT_")) delete gitEnv[key]
}
gitEnv.GIT_NO_REPLACE_OBJECTS = "1"
gitEnv.GIT_TERMINAL_PROMPT = "0"

export function runGit(cwd, args) {
  return spawnSync("/usr/bin/git", ["--no-optional-locks", ...args], {
    cwd,
    env: gitEnv,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    timeout: 30_000,
  })
}

export function readGit(cwd, args) {
  const result = runGit(cwd, args)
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

function assertUnlocked(registration) {
  if (registration.fields.some((field) => /^(bare|locked|prunable)( |$)/u.test(field))) {
    throw new Error("The target is bare, locked, or prunable; it cannot be retired.")
  }
}

export function statIfPresent(path) {
  return lstatSync(path, { ...STAT_OPTIONS, throwIfNoEntry: false })
}

function directoryChain(path, requireTrustedAncestors = false) {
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

function assertNoMounts(target) {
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

function sameDirectory(first, second) {
  return second?.isDirectory() && first.dev === second.dev && first.ino === second.ino
}

function containsMatch(target, expression) {
  const found = spawnSync(
    "/usr/bin/find",
    ["-P", target, "-xdev", ...expression, "-printf", "1", "-quit"],
    { encoding: "utf8" }
  )
  if (found.error) throw found.error
  if (found.status !== 0)
    throw new Error(found.stderr.trim() || "Cannot inspect worktree permissions.")
  return found.stdout === "1"
}

function needsOwnershipRepair(target) {
  return containsMatch(target, ["-type", "d", "(", "!", "-writable", "-o", "!", "-executable", ")"])
}

function repairOwnership(primary, target) {
  if (readGit(target, ["status", "--porcelain", "--untracked-files=all"])) {
    throw new Error("Refusing ownership repair on a worktree with local changes.")
  }
  if (containsMatch(target, ["!", "-type", "d", "-links", "+1"])) {
    throw new Error("Refusing recursive ownership repair on hard-linked files.")
  }

  if (!process.stdin.isTTY) {
    throw new Error(
      `Ownership repair needed for ${JSON.stringify(target)}. Git removal has not started. Use the project's trusted repair command in your own terminal, then retry the same retirement command.`
    )
  }

  console.error(`Ownership repair needed for ${JSON.stringify(target)}.`)
  const repair = spawnSync(
    "/bin/bash",
    [
      "-ic",
      [
        "type ownit >/dev/null || exit 1",
        'read -r -p "Run ownit on this worktree before removing it? [y/N] " answer || exit 1',
        "[[ $answer == [yY] ]] || exit 1",
        'ownit "$1"',
      ].join("\n"),
      "retire-merged-worktree",
      target,
    ],
    { cwd: primary, stdio: ["inherit", 2, 2] }
  )
  if (repair.error) throw repair.error
  if (repair.status !== 0 || needsOwnershipRepair(target)) {
    throw new Error("Ownership repair did not complete; Git removal has not started.")
  }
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
  if (writable && needsOwnershipRepair(target)) {
    throw new Error("Ownership still prevents ordinary-user removal; leave the orphan untouched.")
  }

  return `${chain}:${birthtimeNs}`
}

export function retireMergedWorktree(
  target,
  { primary = primaryCheckout(), checkDisposable, beforeRemove } = {}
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

    assertNoMounts(target)
    const requiresRepair = needsOwnershipRepair(target)
    if (requiresRepair) {
      if (directoryChain(target, true) !== targetChain)
        throw new Error("Worktree identity changed before repair.")
      checkDisposable?.()
      repairOwnership(primary, target)
    }

    assertNoMounts(target)
    if (
      directoryChain(target, requiresRepair) !== targetChain ||
      matchingRegistration(primary, target)?.raw !== registration.raw ||
      !sameDirectory(originalGitDir, statIfPresent(gitDir))
    ) {
      throw new Error("Worktree identity changed before removal.")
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

function removedResult(method, disposition) {
  let result = "removed"
  if (disposition.targetPresent) {
    result = "target-retained"
  } else if (disposition.registrationPresent) {
    result = "registration-retained"
  }

  return { result, method, ...disposition }
}
