import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { realpathSync } from "node:fs"
import { matchesGlob, posix } from "node:path"

import { parseDocument } from "yaml"

import { markdownSections } from "../conventions-memory/source.js"

const yamlManifestPath = ".mssrt/project-memory.yaml"
const jsonManifestPath = ".mssrt/project-memory.json"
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
  const { manifestPath, selection } = readSelection(root, reviewedRevision)
  const { paths, matchedEntries } = selectedSources(root, reviewedRevision, selection, manifestPath)
  const indexedPaths = []
  const timestamp = new Date(
    git(root, "show", "-s", "--format=%cI", reviewedRevision).trim()
  ).toISOString()
  const owner = `marlens-skills-rules-and-tools/project-memory/v1/${digest(repository)}`
  const records = []
  const removedPaths = []

  for (const path of paths) {
    const text = readCommittedText(root, reviewedRevision, path, matchedEntries.get(path))
    if (text === null) {
      removedPaths.push(path)
      continue
    }
    const sections = /\.md$/iu.test(path)
      ? markdownSections(text)
      : [{ key: "file", heading: posix.basename(path), line: 1, text }]

    const priorCount = records.length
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
    if (records.length > priorCount) indexedPaths.push(path)
  }
  return {
    root,
    repository,
    revision: reviewedRevision,
    paths,
    removedPaths,
    indexedPaths,
    owner,
    records,
  }
}

export function requireReviewedHead(root, revision) {
  if (git(root, "rev-parse", "--verify", "HEAD^{commit}").trim() !== revision) {
    throw new Error("The reviewed revision must match the project's current Git HEAD.")
  }
}

function isKnowledgePath(path) {
  return (
    typeof path === "string" &&
    path.length > 0 &&
    !path.split("/").some((part) => !part || part === "." || part === "..") &&
    !/[\\\p{Cc}]/u.test(path) &&
    !/(?:^|\/)(?:(?:\.git|\.mssrt|\.omp|\.claude|transcripts?|sessions?|secrets?)(?:\/|$)|\.env[^/]*(?:\/|$))/iu.test(
      path
    ) &&
    !/(?:\.(?:pem|key|p12|pfx|kdbx|jsonl)|(?:^|\/)(?:id_rsa|id_ed25519))$/iu.test(path)
  )
}

function globDirectory(pattern, manifestPath) {
  if (isKnowledgePath(pattern) && pattern.endsWith(".md") && !/[[\]{}?!()+]/u.test(pattern)) {
    const firstWildcard = pattern.indexOf("*")
    if (firstWildcard > 0) {
      const directory = pattern.slice(0, firstWildcard).split("/").slice(0, -1).join("/")
      if (directory && pattern.split("/").every((part) => !part.includes("**") || part === "**")) {
        return directory
      }
    }
  }
  throw new Error(
    `Use a directory-scoped Markdown glob such as docs/decisions/**/*.md in ${manifestPath}.`
  )
}

function readSelection(root, revision) {
  const yaml = readCommittedText(root, revision, yamlManifestPath)
  const json = readCommittedText(root, revision, jsonManifestPath)

  if (yaml === null && json === null) {
    throw new Error(`No committed opt-in at ${yamlManifestPath} or ${jsonManifestPath}.`)
  }
  if (yaml !== null && json !== null) {
    throw new Error(
      `Commit only one project memory manifest: ${yamlManifestPath} or ${jsonManifestPath}.`
    )
  }

  const manifestPath = yaml !== null ? yamlManifestPath : jsonManifestPath
  try {
    if (yaml === null) return { manifestPath, selection: JSON.parse(json) }

    const document = parseDocument(yaml)
    if (document.errors.length > 0 || document.warnings.length > 0) {
      throw new Error("The manifest must be a plain YAML document.")
    }
    return { manifestPath, selection: document.toJS({ maxAliasCount: 0 }) }
  } catch {
    throw new Error(`Invalid ${yaml !== null ? "YAML" : "JSON"} at ${manifestPath}.`)
  }
}

function selectedSources(root, revision, selection, manifestPath) {
  if (
    !selection ||
    Object.keys(selection).length === 0 ||
    Object.entries(selection).some(
      ([key, entries]) => !["sources", "globs"].includes(key) || !Array.isArray(entries)
    )
  ) {
    throw new Error(`Expected sources or globs arrays at ${manifestPath}.`)
  }

  const paths = new Set()
  for (const path of selection.sources ?? []) {
    if (!isKnowledgePath(path) || paths.has(path)) {
      throw new Error(
        `Select distinct, repository-relative knowledge files only in ${manifestPath}.`
      )
    }
    paths.add(path)
  }

  const globs = selection.globs ?? []
  const matchedEntries = new Map()
  if (globs.length > 0) {
    const directories = [...new Set(globs.map((pattern) => globDirectory(pattern, manifestPath)))]
    const tree = decoder.decode(
      gitOutput(root, "--literal-pathspecs", "ls-tree", "-r", "-z", revision, "--", ...directories)
    )
    for (const entry of tree.split("\0")) {
      if (!entry) continue

      const path = entry.slice(entry.indexOf("\t") + 1)
      if (!globs.some((pattern) => matchesGlob(path, pattern))) continue

      if (!isKnowledgePath(path)) {
        throw new Error(`Glob matches a restricted knowledge path: ${JSON.stringify(path)}`)
      }
      paths.add(path)
      matchedEntries.set(path, entry)
    }
  }
  return { paths: [...paths].sort(), matchedEntries }
}

function readCommittedText(root, revision, path, matchedEntry) {
  const entry =
    matchedEntry ?? git(root, "--literal-pathspecs", "ls-tree", "-z", revision, "--", path)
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
