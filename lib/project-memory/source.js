import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { realpathSync } from "node:fs"
import { posix } from "node:path"

import { markdownSections } from "../conventions-memory/source.js"

const manifestPath = ".mssrt/project-memory.json"
const maxFileBytes = 32 * 1024
const gitRevisionPattern = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u
const decoder = new TextDecoder("utf-8", { fatal: true })

export function captureProjectKnowledge(directory, reviewedRevision) {
  if (!gitRevisionPattern.test(reviewedRevision)) {
    throw new Error("Supply the exact full Git revision you reviewed.")
  }
  const root = realpathSync(directory)
  if (git(root, "rev-parse", "--show-toplevel").trimEnd() !== root) {
    throw new Error("Run project memory from the repository root to select its OMP bank.")
  }
  requireReviewedHead(root, reviewedRevision)
  const repository = repositoryIdentity(
    git(root, "config", "--local", "--get", "remote.origin.url").trim()
  )
  const selection = readCommittedText(root, reviewedRevision, manifestPath)
  if (selection === null) throw new Error(`No committed opt-in at ${manifestPath}.`)

  const paths = selectedPaths(selection)
  const timestamp = new Date(
    git(root, "show", "-s", "--format=%cI", reviewedRevision).trim()
  ).toISOString()
  const owner = `marlens-skills-rules-and-tools/project-memory/v1/${digest(repository)}`
  const records = []
  const removedPaths = []

  for (const path of paths) {
    const text = readCommittedText(root, reviewedRevision, path)
    if (text === null) {
      removedPaths.push(path)
      continue
    }
    const sections = /\.md$/iu.test(path)
      ? markdownSections(text)
      : [{ key: "file", heading: posix.basename(path), line: 1, text }]

    for (const section of sections) {
      if (!section.text.trim()) continue

      const key = JSON.stringify([owner, path, section.key])
      records.push({
        id: `mssrt_project_${digest(key)}`,
        content: `${section.heading}\nGit source: ${repository} @ ${reviewedRevision}:${path} (line ${section.line})\n\n${section.text.trim()}`,
        source: owner,
        session_id: owner,
        timestamp,
        created_at: timestamp,
        consolidated_at: timestamp,
        // Global visibility is local to this physical project database. The
        // importer session owns the row; project session IDs differ.
        scope: "global",
        importance: 0.8,
        veracity: "imported",
        trust_tier: "IMPORTED",
        memory_type: "fact",
        metadata_json: JSON.stringify({
          owner,
          repository,
          path,
          line: section.line,
          heading: section.heading,
          revision: reviewedRevision,
        }),
      })
    }
  }
  return { root, repository, revision: reviewedRevision, paths, removedPaths, owner, records }
}

export function requireReviewedHead(root, revision) {
  if (git(root, "rev-parse", "--verify", "HEAD^{commit}").trim() !== revision) {
    throw new Error("The reviewed revision must match the project's current Git HEAD.")
  }
}

function selectedPaths(selection) {
  let value
  try {
    value = JSON.parse(selection)
  } catch {
    throw new Error(`Invalid JSON at ${manifestPath}.`)
  }
  if (!Array.isArray(value?.sources) || Object.keys(value).length !== 1) {
    throw new Error(`Expected an object with a sources array at ${manifestPath}.`)
  }
  const paths = new Set()

  for (const path of value.sources) {
    if (
      typeof path !== "string" ||
      !path ||
      path.split("/").some((part) => !part || part === "." || part === "..") ||
      /[\\\p{Cc}]/u.test(path) ||
      /(?:^|\/)(?:(?:\.git|\.mssrt|\.omp|\.claude|transcripts?|sessions?|secrets?)(?:\/|$)|\.env[^/]*(?:\/|$))/iu.test(
        path
      ) ||
      /(?:\.(?:pem|key|p12|pfx|kdbx|jsonl)|(?:^|\/)(?:id_rsa|id_ed25519))$/iu.test(path) ||
      paths.has(path)
    ) {
      throw new Error(
        `Select distinct, repository-relative knowledge files only in ${manifestPath}.`
      )
    }
    paths.add(path)
  }
  return [...paths].sort()
}

function readCommittedText(root, revision, path) {
  const entry = git(root, "--literal-pathspecs", "ls-tree", "-z", revision, "--", path)
  if (!entry) return null

  const [mode, kind, object] = entry.slice(0, entry.indexOf("\t")).split(" ")
  if (kind !== "blob" || !["100644", "100755"].includes(mode)) {
    throw new Error(`Selected Git source must be a regular file: ${path}`)
  }
  if (Number(git(root, "cat-file", "-s", object)) > maxFileBytes) {
    throw new Error(`Selected Git source exceeds ${maxFileBytes / 1024} KiB: ${path}`)
  }
  try {
    const text = decoder.decode(gitOutput(root, "cat-file", "blob", object))
    if (!text.includes("\0")) return text
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
  }
  throw new Error(`Selected Git source must be UTF-8 text: ${path}`)
}

function repositoryIdentity(remote) {
  const ssh = /^git@([\w.-]+):([\w./-]+)$/u.exec(remote)
  const normalized = ssh ? `ssh://git@${ssh[1]}/${ssh[2]}` : remote
  let url
  try {
    url = new URL(normalized)
  } catch {
    throw new Error("Set origin to a supported HTTPS or SSH repository URL.")
  }
  const repository = url.pathname.replace(/^\/+|\/+$/gu, "").replace(/\.git$/u, "")
  if (
    !["https:", "ssh:"].includes(url.protocol) ||
    !url.hostname ||
    !/^[\w.-]+(?:\/[\w.-]+)+$/u.test(repository) ||
    url.search ||
    url.hash
  ) {
    throw new Error("Set origin to a supported HTTPS or SSH repository URL.")
  }
  return `${url.host.toLowerCase()}/${repository}`
}

function git(root, ...args) {
  return gitOutput(root, ...args).toString("utf8")
}

function gitOutput(root, ...args) {
  const environment = { ...process.env, GIT_NO_LAZY_FETCH: "1" }
  for (const name of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_OBJECT_DIRECTORY"]) {
    delete environment[name]
  }
  try {
    return execFileSync("git", ["--no-replace-objects", "-C", root, ...args], {
      stdio: ["ignore", "pipe", "pipe"],
      env: environment,
    })
  } catch {
    throw new Error(`Couldn't read the Git snapshot (${args[0]}). Run from the project root.`)
  }
}

function digest(value) {
  return createHash("sha256").update(value).digest("hex")
}
