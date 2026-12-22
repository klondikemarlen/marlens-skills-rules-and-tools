import { spawnSync } from "node:child_process"
import { lstatSync, readFileSync, readdirSync, readlinkSync, realpathSync } from "node:fs"
import { basename, isAbsolute, join } from "node:path"
import process from "node:process"
import { readGit, statIfPresent } from "./worktree-retirement-removal.mjs"

export function checkWorktreeContents(primary, options) {
  const { target, generated, copied, composeClean } = options
  const trackedFiles = readGit(target, ["ls-files", "-v", "-z"]).split("\0")
  if (trackedFiles.some((file) => /^(?:S|[a-z]) /u.test(file))) {
    throw new Error("Git may hide local changes in skip-worktree or assume-unchanged entries.")
  }
  if (!composeClean && trackedFiles.some((file) => isComposePath(file.slice(2)))) {
    throw new Error(
      "Docker Compose configuration detected; scoped runtime disposition is required."
    )
  }

  const status = readGit(target, [
    "-c",
    "core.fsmonitor=false",
    "status",
    "--porcelain=v1",
    "-z",
    "--untracked-files=all",
    "--ignored=matching",
    "--ignore-submodules=none",
  ])
  const verifiedGeneratedPaths = []
  for (const entry of status.split("\0")) {
    if (!entry) continue
    if (!entry.startsWith("!! ")) throw new Error("Tracked, staged, or untracked changes remain.")

    const path = entry.slice(3).replace(/\/$/u, "")
    if ((path === ".envrc" || copied?.has(path)) && copiedFileMatches(primary, target, path))
      continue
    if (generated.has(path) && statIfPresent(join(target, path))?.isDirectory()) {
      verifiedGeneratedPaths.push(path)
      continue
    }

    throw new Error(
      "Ignored contents include unique or unverified data; retain them without printing their contents."
    )
  }

  return verifiedGeneratedPaths
}

export function isGeneratedPath(path) {
  if (!isTaskRelativePath(path)) return false

  const name = basename(path)
  return generatedNames.has(name) || (name.endsWith(".egg-info") && name !== ".egg-info")
}

export function isTaskRelativePath(path) {
  return (
    !isAbsolute(path) &&
    path.split("/").every((part) => /^[\w.-]+$/u.test(part) && ![".", "..", ".git"].includes(part))
  )
}

export function checkHandoff(primary, options) {
  const { sourceReviewed, handoff, root, target, head } = options
  if (sourceReviewed) return
  if (!handoff)
    throw new Error("Verifier source review is outstanding or its disposition was not supplied.")

  try {
    const file = lstatSync(handoff, { bigint: true })
    if (
      !file.isFile() ||
      file.uid !== BigInt(process.geteuid()) ||
      file.mode & 0o077n ||
      realpathSync(handoff) !== handoff ||
      within(handoff, root)
    ) {
      throw new Error("Invalid handoff file")
    }

    const record = JSON.parse(readFileSync(handoff, "utf8"))
    const commonDir = readGit(primary, [
      "rev-parse",
      "--path-format=absolute",
      "--git-common-dir",
    ]).trimEnd()
    if (
      !["PREPARED", "RECOVERED"].includes(record.status) ||
      record.originalRoot !== target ||
      record.commonDirectory !== commonDir ||
      record.tipCommit !== head ||
      !/^[a-f0-9-]{36}$/u.test(record.id)
    ) {
      throw new Error("Invalid handoff source")
    }

    const pin = readGit(primary, [
      "show-ref",
      "--verify",
      "--hash",
      `refs/omp-verifier/deliveries/${record.id}`,
    ]).trimEnd()
    if (pin !== head) throw new Error("Missing handoff source pin")
  } catch {
    throw new Error(
      "The Verifier handoff is unavailable or does not preserve the exact task source; keep the checkout."
    )
  }
}

export function checkLocalConsumers(target) {
  const uid = BigInt(process.geteuid())
  for (const pid of readdirSync("/proc")) {
    if (!/^\d+$/u.test(pid) || Number(pid) === process.pid) continue

    const directory = `/proc/${pid}`
    try {
      if (statIfPresent(directory)?.uid !== uid) continue
      const links = ["cwd", "exe", "root"]
      try {
        links.push(...readdirSync(join(directory, "fd")).map((fd) => `fd/${fd}`))
      } catch (error) {
        if (!inaccessibleProcess(error)) throw error
      }
      for (const link of links) {
        const path = readProcessLink(join(directory, link))
        if (path && within(path.replace(/ \(deleted\)$/u, ""), target)) {
          throw new Error(`Active local process ${pid} is using the task worktree.`)
        }
      }
    } catch (error) {
      if (!inaccessibleProcess(error)) throw error
    }
  }
}

const composeFile = /^(?:docker-)?compose(?:[.\w-]*)\.ya?ml$/iu
const generatedNames = new Set([".venv", "node_modules", "dist", ".ruff_cache", "__pycache__"])

export function isComposePath(path) {
  return composeFile.test(basename(path))
}

function within(path, directory) {
  return path === directory || path.startsWith(`${directory}/`)
}

function copiedFileMatches(primary, target, path) {
  const source = join(primary, path)
  const copy = join(target, path)
  if (!statIfPresent(source)?.isFile() || !statIfPresent(copy)?.isFile()) return false
  if (realpathSync(source) !== source || realpathSync(copy) !== copy) return false

  const compared = spawnSync("/usr/bin/cmp", ["--silent", "--", source, copy], { stdio: "ignore" })
  return compared.status === 0
}

function readProcessLink(link) {
  try {
    return readlinkSync(link)
  } catch (error) {
    if (!inaccessibleProcess(error)) throw error
    return null
  }
}

function inaccessibleProcess(error) {
  return ["ENOENT", "ESRCH", "EACCES", "EPERM"].includes(error.code)
}
