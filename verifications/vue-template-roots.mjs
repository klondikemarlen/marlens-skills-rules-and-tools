import { execFileSync } from "node:child_process"
import { readFileSync, realpathSync, statSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { isMainModule } from "../lib/is-main-module.mjs"

// A preserved symlink can put the entrypoint outside the installed dependency tree.
const require = createRequire(realpathSync(fileURLToPath(import.meta.url)))
const { NodeTypes } = require("@vue/compiler-core")
const { compileTemplate, parse } = require("@vue/compiler-sfc")

const CONFIGURATION_FILE = ".marlens-verifications.json"
const CONFIGURATION_KEY = "vueTemplateRoots"
const SUBSTANTIVE_TEXT = /[^\t\n\f\r ]/u
const MAX_EVIDENCE_LENGTH = 3900

export function runVerification(projectDirectory = process.cwd(), environment = process.env) {
  try {
    const deliveryScope = JSON.parse(environment.OMP_VERIFIER_PR_SCOPE ?? "{}")
    if (deliveryScope.reviewScope !== undefined) {
      throw new Error("Vue template compilation requires complete files, not changed lines.")
    }

    const repositoryRoot = realpathSync(
      git(projectDirectory, ["rev-parse", "--show-toplevel"]).trim()
    )
    const files = vuePaths(repositoryRoot, environment.OMP_VERIFIER_CHANGED_PATHS)
    const conventions = files.size === 0 ? {} : pageConventions(repositoryRoot)
    const violations = []
    const blockers = []
    let inspected = 0

    for (const file of files) {
      try {
        const source = readProjectFile(repositoryRoot, file)
        if (source === undefined) continue

        const roots = compileRoots(file, source)
        if (!roots.length) continue

        inspected += 1
        if (roots.length === 1) continue

        const classification = classifyComponent(file, conventions)
        if (classification === "page") continue

        const locations = roots.map(({ label, line }) => `${file}:${line} ${label}`).join(", ")
        if (classification === "component") {
          violations.push(`Multiple compiled root groups: ${locations}.`)
        } else {
          const reason =
            classification === "conflicting"
              ? "matches both pagePaths and componentPaths"
              : "no declared page or component match"
          blockers.push(`Ambiguous page classification (${reason}): ${locations}.`)
        }
      } catch (error) {
        blockers.push(`${file}: ${error.message}`)
      }
    }

    if (violations.length) {
      return result(
        "FAIL",
        `${violations.length} reusable Vue component(s) have multiple compiled root groups.`,
        boundedEvidence([...violations, ...blockers]),
        "Inspect the reported groups. Use a v-if/v-else chain for alternatives or place simultaneous siblings inside an existing compatible root, then rerun the audit."
      )
    }
    if (blockers.length) {
      return result(
        "BLOCKED",
        "Could not verify all selected Vue template roots.",
        boundedEvidence(blockers),
        "Resolve the reported compiler input or declare the project's page/component paths, then rerun the audit."
      )
    }
    if (!inspected) return result("N/A", "No selected Vue files have rendered templates.")

    return result(
      "PASS",
      "Selected reusable Vue components have at most one compiled root group.",
      `Inspected ${inspected} Vue template(s).`
    )
  } catch (error) {
    return result(
      "BLOCKED",
      "Vue template root verification input is unavailable or invalid.",
      boundedEvidence([error.message]),
      "Run from the Git project with a valid changed-file scope and page configuration."
    )
  }
}

function result(status, summary, evidence = "", nextCheck = "") {
  return { status, summary, evidence, nextCheck }
}

function boundedEvidence(entries) {
  let evidence = ""
  for (const [index, entry] of entries.entries()) {
    if (evidence.length + entry.length > MAX_EVIDENCE_LENGTH) {
      return `${evidence}${entry.slice(0, MAX_EVIDENCE_LENGTH - evidence.length)}\nSelect fewer files to see the remaining ${entries.length - index} diagnostic(s).`
    }
    evidence += `${entry}\n`
  }
  return evidence.trimEnd()
}

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
}

function isProjectRelative(value) {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    !value.includes("\0") &&
    !value.includes("\\") &&
    value.split("/").every((segment) => segment && ![".", "..", ".git"].includes(segment))
  )
}

function vuePaths(repositoryRoot, selectedPaths) {
  let paths
  if (selectedPaths === undefined) {
    const args = ["ls-files", "--cached", "--others", "--exclude-standard", "-z"]
    paths = git(repositoryRoot, args).split("\0").filter(Boolean)
  } else {
    paths = JSON.parse(selectedPaths)
  }

  if (!Array.isArray(paths) || paths.some((file) => !isProjectRelative(file))) {
    throw new Error("Expected repository-relative paths in OMP_VERIFIER_CHANGED_PATHS.")
  }

  return new Set(paths.filter((file) => file.endsWith(".vue")))
}

function readProjectFile(repositoryRoot, file) {
  const filePath = path.join(repositoryRoot, file)
  try {
    if (realpathSync(filePath) !== filePath || !statSync(filePath).isFile()) {
      throw new Error("Expected a regular file at its project-relative path, not a linked file.")
    }

    return readFileSync(filePath, "utf8")
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return undefined
    throw error
  }
}

function pageConventions(repositoryRoot) {
  const source = readProjectFile(repositoryRoot, CONFIGURATION_FILE)
  if (source === undefined) return {}

  const configuration = JSON.parse(source)
  if (!configuration || Array.isArray(configuration) || typeof configuration !== "object") {
    throw new Error(`${CONFIGURATION_FILE} must contain an object.`)
  }

  const conventions = configuration[CONFIGURATION_KEY]
  if (conventions === undefined) return {}
  if (!conventions || Array.isArray(conventions) || typeof conventions !== "object") {
    throw new Error(`${CONFIGURATION_KEY} must contain pagePaths and/or componentPaths arrays.`)
  }

  for (const [key, patterns] of Object.entries(conventions)) {
    if (
      !["pagePaths", "componentPaths"].includes(key) ||
      !Array.isArray(patterns) ||
      patterns.some((pattern) => !isProjectRelative(pattern))
    ) {
      throw new Error(
        `${CONFIGURATION_KEY} requires pagePaths or componentPaths with repository-relative glob patterns.`
      )
    }
  }

  return conventions
}

function classifyComponent(file, { pagePaths = [], componentPaths = [] }) {
  const matches = (pattern) => pattern === file || path.matchesGlob(file, pattern)
  const isPage = pagePaths.some(matches)
  const isComponent = componentPaths.some(matches)
  if (isPage && isComponent) return "conflicting"
  if (isPage) return "page"
  if (isComponent) return "component"

  return file.endsWith("Page.vue") ? "undeclared" : "component"
}

function compileRoots(filename, source) {
  const { descriptor, errors } = parse(source, { filename })
  if (errors.length > 0) throw compilerError(errors[0])

  const { template } = descriptor
  if (!template) return []
  if (template.src || (template.lang && template.lang !== "html")) {
    throw new Error(`line ${template.loc.start.line}: the check needs an inline Vue HTML template.`)
  }

  const templateStart = template.loc.start.line - 1
  const compiled = compileTemplate({
    filename,
    id: filename,
    source: template.content,
    compilerOptions: { comments: false, expressionPlugins: ["typescript"] },
  })
  if (compiled.errors.length > 0) throw compilerError(compiled.errors[0], templateStart)

  return renderedRoots(compiled.ast.children, templateStart)
}

function compilerError(error, precedingLines = 0) {
  const line = error.loc?.start.line
  const location = line ? `line ${precedingLines + line}: ` : ""
  return new Error(`${location}${error.message ?? error}`)
}

function renderedRoots(children, precedingLines) {
  const roots = []
  for (const node of children) {
    if (node.type === NodeTypes.IF) {
      // Only one branch can render at a time. Retain a witness with the most roots.
      let widestBranch = []
      for (const branch of node.branches) {
        const branchRoots = renderedRoots(branch.children, precedingLines)
        if (branchRoots.length > widestBranch.length) widestBranch = branchRoots
      }
      roots.push(...widestBranch)
      continue
    }

    const root = renderedRoot(node, precedingLines)
    if (root) roots.push(root)
  }
  return roots
}

function renderedRoot(node, precedingLines) {
  if (node.type === NodeTypes.COMMENT) return

  const line = precedingLines + node.loc.start.line
  if (node.type === NodeTypes.ELEMENT) return { label: `<${node.tag}>`, line }
  if (node.type === NodeTypes.FOR) return { label: "v-for group", line }
  if (node.type === NodeTypes.INTERPOLATION) return { label: "interpolation", line }
  if (node.type === NodeTypes.TEXT_CALL) return renderedRoot(node.content, precedingLines)
  if (node.type === NodeTypes.COMPOUND_EXPRESSION) {
    for (const part of node.children) {
      if (typeof part !== "object") continue
      const root = renderedRoot(part, precedingLines)
      if (root) return root
    }
    return
  }

  const firstText = node.loc.source.search(SUBSTANTIVE_TEXT)
  if (firstText === -1) return

  const leadingLines = node.loc.source.slice(0, firstText).split("\n").length - 1
  return { label: "text", line: line + leadingLines }
}

if (isMainModule(import.meta.url)) {
  process.stdout.write(`${JSON.stringify(runVerification())}\n`)
}
