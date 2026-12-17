import { Buffer } from "node:buffer"
import { createHash, randomUUID } from "node:crypto"
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readFileSync,
  readdirSync,
  readSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { dirname, join } from "node:path"
import process from "node:process"
import {
  inspectRetirementDirectory,
  matchingRegistration,
  readGit,
  statIfPresent,
} from "./worktree-retirement-removal.mjs"
import { checkLocalConsumers, isGeneratedPath } from "./worktree-retirement-safety.mjs"

export function retirementRecovery(primary, options, repository, mergeCommit) {
  const { target, pr, branch, base, head } = options
  const commonDirectory = readGit(primary, [
    "rev-parse",
    "--path-format=absolute",
    "--git-common-dir",
  ]).slice(0, -1)
  const key = createHash("sha256").update(target).digest("hex")
  const path = join(commonDirectory, `mssrt-retirement-${key}.json`)
  const delivery = JSON.stringify([
    repository,
    primary,
    target,
    pr,
    branch,
    base,
    head,
    mergeCommit,
    Boolean(options.composeClean),
  ])

  return {
    record(generatedPaths) {
      const identity = inspectRetirementDirectory(target)
      const generated = Object.fromEntries(
        generatedPaths.map((path) => [path, directoryIdentity(join(target, path))])
      )
      const gitPointer = fileDigest(join(target, ".git"), "sha256")
      const temporary = `${path}.${randomUUID()}.tmp`
      writeFileSync(temporary, JSON.stringify({ delivery, identity, generated, gitPointer }), {
        flag: "wx",
        mode: 0o600,
      })
      try {
        renameSync(temporary, path)
      } finally {
        rmSync(temporary, { force: true })
      }
    },
    removeLeftover() {
      const receipt = statIfPresent(path)
      if (
        !receipt?.isFile() ||
        receipt.uid !== BigInt(process.geteuid()) ||
        receipt.mode & 0o077n
      ) {
        throw new Error(
          "No private retirement record for this unregistered checkout; leave it untouched."
        )
      }
      const record = JSON.parse(readFileSync(path, "utf8"))
      if (record.delivery !== delivery || inspectRetirementDirectory(target) !== record.identity) {
        throw new Error("Unregistered checkout no longer matches the recorded retirement identity.")
      }
      const generated = new Map(Object.entries(record.generated))
      if ([...generated.keys()].some((path) => !isGeneratedPath(path))) {
        throw new Error("The retirement record contains an unsupported artifact path.")
      }
      checkLocalConsumers(target)
      checkRemainingContents(primary, options, generated, record.gitPointer)
      if (
        matchingRegistration(primary, target) ||
        inspectRetirementDirectory(target, { writable: true }) !== record.identity
      ) {
        throw new Error("Unregistered checkout identity changed during recovery.")
      }
      rmSync(target, { recursive: true })
      if (statIfPresent(target) || matchingRegistration(primary, target)) {
        throw new Error("Unregistered checkout removal did not complete.")
      }
    },
    clear() {
      rmSync(path, { force: true })
    },
  }
}

function directoryIdentity(path) {
  const stat = lstatSync(path, { bigint: true })
  if (!stat.isDirectory() || stat.birthtimeNs <= 0n) {
    throw new Error("Cannot establish a stable identity for a disposable artifact directory.")
  }
  return `${stat.dev}:${stat.ino}:${stat.birthtimeNs}`
}

function checkRemainingContents(primary, options, generated, gitPointer) {
  const { head, target } = options
  const tree = new Map()
  const parents = new Set()
  function addParents(path) {
    let parent = dirname(path)
    while (parent !== "." && !parents.has(parent)) {
      parents.add(parent)
      parent = dirname(parent)
    }
  }

  for (const path of generated.keys()) addParents(path)
  for (const entry of readGit(primary, ["ls-tree", "-rz", head]).split("\0")) {
    if (!entry) continue

    const separator = entry.indexOf("\t")
    const path = entry.slice(separator + 1)
    const [mode, type, object] = entry.slice(0, separator).split(" ")
    if (type !== "blob" || !["100644", "100755"].includes(mode)) continue

    tree.set(path, { mode, object })
    addParents(path)
  }

  const algorithm = head.length === 40 ? "sha1" : "sha256"
  const buffer = Buffer.allocUnsafe(64 * 1024)
  function checkDirectory(relative = "") {
    for (const entry of readdirSync(join(target, relative), { withFileTypes: true })) {
      if (entry.name.includes("\ufffd")) {
        throw new Error("Cannot verify a leftover with an ambiguous filename.")
      }

      const path = relative ? `${relative}/${entry.name}` : entry.name
      const absolute = join(target, path)
      if (entry.isDirectory()) {
        if (generated.has(path)) {
          if (!options.generated.has(path) || directoryIdentity(absolute) !== generated.get(path)) {
            throw new Error(
              "A remaining artifact was not reapproved or no longer matches its recorded identity."
            )
          }
        } else if (parents.has(path)) {
          checkDirectory(path)
        } else {
          throw new Error("Unverified directories remain in the unregistered checkout.")
        }
      } else if (!entry.isFile()) {
        throw new Error("Unverified files remain in the unregistered checkout.")
      } else if (path === ".git") {
        if (fileDigest(absolute, "sha256", buffer) !== gitPointer) {
          throw new Error("The leftover Git pointer differs from the recorded retirement.")
        }
      } else {
        const tracked = tree.get(path)
        if (!tracked || fileDigest(absolute, algorithm, buffer, tracked.mode) !== tracked.object) {
          throw new Error("Unverified files remain in the unregistered checkout.")
        }
      }
    }
  }

  checkDirectory()
}

function fileDigest(path, algorithm, buffer = Buffer.allocUnsafe(4096), gitMode) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = fstatSync(fd, { bigint: true })
    if (!stat.isFile()) throw new Error("A leftover file changed type during retirement.")
    const hash = createHash(algorithm)
    if (gitMode) {
      const executable = stat.mode & 0o100n ? "100755" : "100644"
      if (executable !== gitMode) return null
      hash.update(`blob ${stat.size}\0`)
    }

    let count = readSync(fd, buffer)
    while (count > 0) {
      hash.update(buffer.subarray(0, count))
      count = readSync(fd, buffer)
    }

    return hash.digest("hex")
  } finally {
    closeSync(fd)
  }
}
