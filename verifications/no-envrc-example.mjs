import { execFileSync } from "node:child_process"
import { statSync } from "node:fs"

import { isMainModule } from "../lib/is-main-module.mjs"

const FORBIDDEN_PATH = ".envrc.example"
const COMMIT_ID = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u

function result(status, summary, evidence, nextCheck) {
  return { status, summary, evidence, nextCheck }
}

function git(projectDirectory, args) {
  return execFileSync("git", args, {
    cwd: projectDirectory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  })
}

export function runVerification(projectDirectory = process.cwd()) {
  let repositoryRoot
  try {
    if (!statSync(projectDirectory).isDirectory()) {
      return result(
        "BLOCKED",
        "The active project directory is unavailable.",
        `Cannot inspect ${projectDirectory}.`,
        "Run the check from an accessible project directory."
      )
    }

    repositoryRoot = git(projectDirectory, ["rev-parse", "--show-toplevel"]).trim()
  } catch {
    return result(
      "BLOCKED",
      "Git metadata is unavailable for the active project.",
      `Cannot determine whether ${FORBIDDEN_PATH} is tracked.`,
      "Run the check from a Git project."
    )
  }

  let indexedPaths
  try {
    indexedPaths = git(repositoryRoot, ["--literal-pathspecs", "ls-files", "-z", "--", FORBIDDEN_PATH])
  } catch {
    return result(
      "BLOCKED",
      `Unable to inspect tracked ${FORBIDDEN_PATH}.`,
      "Git returned an unexpected error while checking the fixed path.",
      "Confirm Git can inspect the active project and run the check again."
    )
  }

  if (!indexedPaths.split("\0").includes(FORBIDDEN_PATH)) {
    return result(
      "PASS",
      `The project does not track ${FORBIDDEN_PATH}.`,
      `Git found no tracked ${FORBIDDEN_PATH} file.`,
      "No follow-up check is required."
    )
  }

  return result(
    "FAIL",
    `The project tracks ${FORBIDDEN_PATH}.`,
    `Remove ${FORBIDDEN_PATH} from version control and keep environment setup local.`,
    "Remove the tracked file, then run the check again."
  )
}

function isProjectPath(value) {
  return (
    typeof value === "string" &&
    !value.includes("\0") &&
    !(process.platform === "win32" && (value.includes("\\") || /^[a-z]:/iu.test(value))) &&
    value.split("/").every((part) => part && part !== "." && part !== "..")
  )
}

function readScope(encodedScope, paths) {
  const scope = JSON.parse(encodedScope)
  if (
    scope?.version !== 1 ||
    scope.mode !== "changed-lines" ||
    !["commit", "final"].includes(scope.reviewScope) ||
    !Array.isArray(scope.changedPaths) ||
    scope.changedPaths.length !== paths.length ||
    !scope.changedPaths.every((filePath, index) => filePath === paths[index]) ||
    !Array.isArray(scope.deletedPaths) ||
    (scope.renames !== undefined && !Array.isArray(scope.renames)) ||
    !Array.isArray(scope.wholeFilePaths) ||
    scope.wholeFilePaths.length !== 0
  ) {
    throw new Error("Expected version 1 committed changed-line evidence matching the selected paths.")
  }

  for (const key of ["baseCommit", "mergeBaseCommit", "comparisonCommit", "headCommit"]) {
    if (typeof scope[key] !== "string" || !COMMIT_ID.test(scope[key])) {
      throw new Error(`Expected a full Git commit ID in ${key}.`)
    }
  }

  for (const ranges of [scope.lineRanges, scope.removedLineRanges]) {
    if (!ranges || typeof ranges !== "object" || Array.isArray(ranges) ||
        (Object.hasOwn(ranges, FORBIDDEN_PATH) && !Array.isArray(ranges[FORBIDDEN_PATH]))) {
      throw new Error(`Expected both sides of the scope, including any ranges for ${FORBIDDEN_PATH}.`)
    }
  }

  return scope
}

function committedEntry(projectDirectory, revision) {
  const entry = git(projectDirectory, [
    "--no-replace-objects", "--literal-pathspecs", "ls-tree", "--full-tree", "-z",
    `${revision}^{commit}`, "--", FORBIDDEN_PATH,
  ])
  // A directory at that name is not a tracked file at that exact path.
  return !entry || entry.startsWith("040000 tree ") ? null : entry
}

function verifyCommittedPath(projectDirectory, scope) {
  const { baseCommit, comparisonCommit, headCommit, mergeBaseCommit, reviewScope } = scope
  const final = reviewScope === "final"
  const comparator = final ? ["merge-base", `${baseCommit}^{commit}`, `${headCommit}^{commit}`]
    : ["rev-parse", "--verify", `${headCommit}^1`]
  const comparison = git(projectDirectory, ["--no-replace-objects", ...comparator]).trim()
  if (comparison !== comparisonCommit || (final && comparison !== mergeBaseCommit)) {
    throw new Error("The comparison commit does not match the requested review scope.")
  }

  const outgoing = scope.renames?.find((rename) => rename?.from === FORBIDDEN_PATH)
  const incoming = scope.renames?.find((rename) => rename?.to === FORBIDDEN_PATH)
  const destination = outgoing?.to
  if (
    (incoming && !isProjectPath(incoming.from)) ||
    (outgoing && (!isProjectPath(destination) || destination === FORBIDDEN_PATH)) ||
    (outgoing && !scope.changedPaths.includes(destination) &&
      (Object.hasOwn(scope.lineRanges, destination) || Object.hasOwn(scope.removedLineRanges, destination)))
  ) {
    throw new Error(`Invalid rename identity for ${FORBIDDEN_PATH}.`)
  }

  // The range maps establish selected identities. This policy needs tree entries, never file contents.
  const previousEntry = committedEntry(projectDirectory, comparisonCommit)
  const headEntry = committedEntry(projectDirectory, headCommit)
  const deleted = scope.deletedPaths.includes(FORBIDDEN_PATH)
  const hasHeadIdentity = Object.hasOwn(scope.lineRanges, FORBIDDEN_PATH)
  const hasRemovedLines = Boolean(scope.removedLineRanges[FORBIDDEN_PATH]?.length)
  const removed = !headEntry && Boolean(previousEntry)

  if (
    previousEntry === headEntry ||
    hasHeadIdentity !== Boolean(headEntry) ||
    (deleted && (!removed || outgoing)) ||
    (removed && !outgoing && !deleted && previousEntry.startsWith("100")) ||
    (outgoing && !removed) ||
    (incoming && !headEntry) ||
    (hasRemovedLines && !previousEntry && !incoming)
  ) {
    throw new Error(`The supplied change does not match the committed identities of ${FORBIDDEN_PATH}.`)
  }

  if (headEntry) {
    return result(
      "FAIL",
      `The reviewed change tracks ${FORBIDDEN_PATH}.`,
      `${headCommit}:${FORBIDDEN_PATH} is tracked${previousEntry ? " and was tracked at the comparison revision" : ""}.`,
      "Remove the tracked file and keep environment setup local."
    )
  }

  return result(
    "PASS",
    `The reviewed change removes tracked ${FORBIDDEN_PATH}.`,
    `${comparisonCommit}:${FORBIDDEN_PATH} was tracked; the path is not tracked at ${headCommit}.`,
    "No follow-up check is required."
  )
}

function runScopedVerification(projectDirectory, encodedPaths, encodedScope) {
  try {
    if (encodedPaths === undefined) {
      throw new Error("OMP_VERIFIER_CHANGED_PATHS is required for scoped execution.")
    }

    const paths = JSON.parse(encodedPaths)
    if (!Array.isArray(paths) || !paths.every(isProjectPath) || new Set(paths).size !== paths.length) {
      throw new Error("Expected unique project-relative paths in OMP_VERIFIER_CHANGED_PATHS.")
    }

    const evidence = encodedScope === undefined ? null : readScope(encodedScope, paths)
    if (!paths.includes(FORBIDDEN_PATH)) {
      return result(
        "N/A",
        `The review does not select ${FORBIDDEN_PATH}.`,
        "No applicable root path was selected.",
        "No follow-up check is required."
      )
    }

    if (!evidence) {
      throw new Error(`A pinned comparison and head are required to assess ${FORBIDDEN_PATH}.`)
    }

    return verifyCommittedPath(projectDirectory, evidence)
  } catch (error) {
    return result(
      "BLOCKED",
      `Cannot verify the scoped change to ${FORBIDDEN_PATH}.`,
      error.message,
      "Capture a fresh commit or final review against the actual base, or run the manual tracked-path audit separately."
    )
  }
}

if (isMainModule(import.meta.url)) {
  const { OMP_VERIFIER_CHANGED_PATHS: paths, OMP_VERIFIER_PR_SCOPE: scope } = process.env
  const verification = paths === undefined && scope === undefined
    ? runVerification()
    : runScopedVerification(process.cwd(), paths, scope)
  process.stdout.write(`${JSON.stringify(verification)}\n`)
}
