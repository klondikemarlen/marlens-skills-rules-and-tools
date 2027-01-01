import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const verificationModule = path.join(root, "verifications/no-envrc-example.mjs")

const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"))
const verifications = manifest.omp?.verifications
assert.ok(Array.isArray(verifications))
const automaticVerifications = verifications.filter(
  (verification) => verification.pathTriggers !== undefined
)
for (const verification of automaticVerifications) {
  assert.ok(
    Array.isArray(verification.pathTriggers) && verification.pathTriggers.length > 0,
    `${verification.id} must declare automatic path triggers`
  )
  assert.ok(
    verification.pathTriggers.every((trigger) => typeof trigger === "string" && trigger.length > 0),
    `${verification.id} path triggers must be non-empty strings`
  )
}

const environmentExampleVerification = verifications.find(
  (verification) => verification.id === "marlens-rules:no-envrc-example"
)
assert.equal(environmentExampleVerification?.executionScope, "changed-lines")
assert.deepEqual(environmentExampleVerification?.pathTriggers, [".envrc.example"])
assert.equal(
  verifications.find(
    (verification) => verification.id === "marlens-rules:no-oversized-source-files"
  )?.pathTriggers,
  undefined
)

const testAlignmentVerification = verifications.find(
  (verification) => verification.id === "marlens-rules:test-alignment"
)
assert.ok(
  Array.isArray(testAlignmentVerification?.pathTriggers) &&
    testAlignmentVerification.pathTriggers.length > 0
)
assert.ok(testAlignmentVerification.pathTriggers.every((trigger) => /test|spec/u.test(trigger)))

const assertionVerification = verifications.find(
  (verification) => verification.id === "marlens-rules:test-assertion-focus"
)
const assertionContract = JSON.parse(
  readFileSync(path.join(root, assertionVerification.contract), "utf8")
)
const [assertionSourcePath] = assertionContract.source.split("#")
const assertionSource = readFileSync(path.join(root, assertionSourcePath), "utf8")
const authoringGuide = readFileSync(
  path.join(root, "docs/references/code-organization-reference.md"),
  "utf8"
)
const scenarioPassage = authoringGuide.match(
  /^Every authored or modified test file must contain .*?^For example, a final-destination service [^\n]+/msu
)?.[0]
assert.ok(
  scenarioPassage,
  "Locate the scenario controls and itinerary example in the authoring guide"
)
assert.ok(
  assertionSource.includes(scenarioPassage),
  "Ship the complete authoring passage with assertion reviews"
)

const moduleGuide = readFileSync(
  path.join(root, "docs/references/types-modules-and-naming-reference.md"),
  "utf8"
)
const importPassage = moduleGuide.match(
  /^In tests, prefer owning bundle\/barrel imports .*?^Do not add a default export [^\n]+/msu
)?.[0]
assert.ok(importPassage, "Locate the test import rules and example in the authoring guide")
assert.ok(
  assertionSource.includes(importPassage),
  "Ship the complete test import passage with assertion reviews"
)

const arrangePassages = [
  {
    owner: authoringGuide,
    passage: /^Keep each test's meaningful Arrange, Act, and Assert visible[^\n]+/mu,
  },
  {
    owner: authoringGuide,
    passage:
      /^Keep component mount options and scenario-specific API response setup visible[^\n]+/mu,
  },
  {
    owner: readFileSync(
      path.join(root, "docs/workflows/test-factory-traits-and-service-shape-workflow.md"),
      "utf8"
    ),
    passage: /^ +For a typed provider rejection[^\n]+/mu,
  },
]
const assertionSourceWithLocalAnchors = assertionSource.replaceAll(
  "](code-organization-reference.md#",
  "](#"
)
for (const { owner, passage } of arrangePassages) {
  const arrangePassage = owner.match(passage)?.[0].trim()
  assert.ok(arrangePassage, `Locate Arrange guidance for ${passage}`)
  assert.ok(
    assertionSourceWithLocalAnchors.includes(arrangePassage),
    `Ship the Arrange guidance for ${passage} with assertion reviews`
  )
}

const doubleNamingPassage = authoringGuide.match(
  /^Name a binding that holds a spy, mock, or fake .*?^Choose names that fit the project[^\n]+/msu
)?.[0]
assert.ok(doubleNamingPassage, "Locate the test-double naming rule and example")
assert.ok(
  assertionSource.includes(doubleNamingPassage),
  "Ship the test-double naming rule and contrasting example with assertion reviews"
)

const defaultFunctionExportsVerification = verifications.find(
  (verification) => verification.id === "marlens-rules:default-function-exports"
)
assert.deepEqual(defaultFunctionExportsVerification?.pathTriggers, [
  "**/*.ts",
  "**/*.tsx",
  "**/*.cts",
  "**/*.mts",
])
const typescriptRuntimeEntrypointsVerification = verifications.find(
  (verification) => verification.id === "marlens-rules:typescript-runtime-entrypoints"
)
assert.equal(typescriptRuntimeEntrypointsVerification?.timeoutMs, 60000)
assert.ok(typescriptRuntimeEntrypointsVerification?.pathTriggers.includes("package.json"))
assert.ok(typescriptRuntimeEntrypointsVerification?.pathTriggers.includes("**/*.ts"))

const configurationIntentVerification = verifications.find(
  (verification) => verification.id === "marlens-rules:configuration-intent-alignment"
)
assert.equal(configurationIntentVerification?.mode, "agentic")
const configurationPaths = [
  "settings.yaml",
  "config/nested/settings.yml",
  "omp-plugins.json",
  "config/services.json",
  "fixtures/omp-plugins.json",
  "data/records.json",
  "package-lock.json",
]
const automaticConfigurationPaths = configurationPaths.filter((changedPath) =>
  configurationIntentVerification.pathTriggers.some((trigger) =>
    path.matchesGlob(changedPath, trigger)
  )
)
assert.deepEqual(
  automaticConfigurationPaths,
  ["settings.yaml", "config/nested/settings.yml", "omp-plugins.json"],
  "Select the root OMP snapshot without reviewing unrelated JSON automatically or losing YAML coverage"
)
assert.equal(configurationIntentVerification.entry, undefined)
assert.equal(configurationIntentVerification.executionScope, undefined)

const forbiddenPath = ".envrc.example"
const allowedPath = "environment-local-notes"
const gitProject = mkdtempSync(path.join(os.tmpdir(), "marlens-verification-"))
const nonGitProject = mkdtempSync(path.join(os.tmpdir(), "marlens-verification-"))
const childEnvironment = { ...process.env }
delete childEnvironment.OMP_VERIFIER_CHANGED_PATHS
delete childEnvironment.OMP_VERIFIER_PR_SCOPE

function git(args, input) {
  return execFileSync("git", args, {
    cwd: gitProject,
    encoding: "utf8",
    input,
    env: childEnvironment,
  }).trim()
}

function runEntry(projectDirectory, changedPaths, scope) {
  const env = { ...childEnvironment }
  if (changedPaths !== undefined) {
    env.OMP_VERIFIER_CHANGED_PATHS = JSON.stringify(changedPaths)
  }

  if (scope !== undefined) {
    env.OMP_VERIFIER_PR_SCOPE = typeof scope === "string" ? scope : JSON.stringify(scope)
  }

  const output = execFileSync(process.execPath, [verificationModule], {
    cwd: projectDirectory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env,
  }).trim()
  assert.equal(output.split("\n").length, 1)
  const parsed = JSON.parse(output)
  assert.deepEqual(Object.keys(parsed).sort(), ["evidence", "nextCheck", "status", "summary"])
  return parsed
}

function commitSnapshot(parent) {
  const args = [
    "-c",
    "user.name=Path Policy",
    "-c",
    "user.email=policy@example.invalid",
    "commit-tree",
    git(["write-tree"]),
    "-m",
    "Path policy fixture",
  ]
  if (parent) {
    args.push("-p", parent)
  }

  return git(args)
}

function reviewScope({
  base,
  target = base,
  comparison,
  head,
  review = "commit",
  paths,
  after = {},
  before = {},
  deleted = [],
  renames,
}) {
  return {
    version: 1,
    mode: "changed-lines",
    reviewScope: review,
    baseRef: "upstream",
    baseCommit: target,
    mergeBaseCommit: base,
    comparisonCommit: comparison,
    headCommit: head,
    changedPaths: paths,
    lineRanges: after,
    removedLineRanges: before,
    wholeFilePaths: [],
    deletedPaths: deleted,
    ...(renames ? { renames } : {}),
  }
}

try {
  git(["init", "--quiet"])
  mkdirSync(path.join(gitProject, "nested"))
  const nested = path.join(gitProject, "nested")
  assert.equal(runEntry(gitProject).status, "PASS")
  assert.equal(runEntry(nonGitProject).status, "BLOCKED")

  // Build commits via the index without ever writing the forbidden pathname into a checkout.
  const example = "# Example fixture only\n"
  const exampleBlob = git(["hash-object", "-w", "--stdin"], example)
  const indexPath = (filePath, blob = exampleBlob) => {
    git(["update-index", "--add", "--cacheinfo", `100644,${blob},${filePath}`])
  }
  const unindexPath = (filePath) => git(["update-index", "--force-remove", "--", filePath])
  indexPath("nested/.envrc.example")
  indexPath(".envrc.example/readme")
  assert.equal(runEntry(nested).status, "PASS")
  unindexPath(".envrc.example/readme")
  const base = commitSnapshot()
  indexPath("target-notes")
  const target = commitSnapshot(base)
  unindexPath("target-notes")

  indexPath(forbiddenPath)
  assert.equal(runEntry(nested).status, "FAIL")
  assert.equal(runEntry(gitProject).status, "FAIL")
  const introduction = commitSnapshot(base)
  indexPath("tip-notes")
  const tip = commitSnapshot(introduction)

  const tipScope = reviewScope({
    base,
    target,
    comparison: introduction,
    head: tip,
    paths: ["tip-notes"],
    after: { "tip-notes": [[1, 1]] },
  })
  // The root path is tracked in both the index and reviewed tip, but was not changed by the tip.
  assert.equal(runEntry(gitProject, tipScope.changedPaths, tipScope).status, "N/A")
  assert.equal(runEntry(nonGitProject, tipScope.changedPaths, tipScope).status, "N/A")

  const finalScope = reviewScope({
    base,
    target,
    comparison: base,
    head: tip,
    review: "final",
    paths: [forbiddenPath],
    after: { [forbiddenPath]: [[1, 1]] },
  })
  unindexPath(forbiddenPath)
  assert.equal(runEntry(nested).status, "PASS")
  const introductionResult = runEntry(nested, finalScope.changedPaths, finalScope)
  assert.equal(introductionResult.status, "FAIL")
  assert.match(introductionResult.evidence, new RegExp(tip, "u"))

  const deletion = commitSnapshot(tip)
  const deletionScope = reviewScope({
    base,
    comparison: tip,
    head: deletion,
    paths: [forbiddenPath],
    before: { [forbiddenPath]: [[1, 1]] },
    deleted: [forbiddenPath],
  })
  indexPath(forbiddenPath)
  assert.equal(runEntry(gitProject).status, "FAIL")
  const deletionResult = runEntry(gitProject, deletionScope.changedPaths, deletionScope)
  assert.equal(deletionResult.status, "PASS")
  assert.match(deletionResult.evidence, new RegExp(`${tip}.*${deletion}`, "u"))

  const editedBlob = git(["hash-object", "-w", "--stdin"], `${example}# Edit\n`)
  indexPath(forbiddenPath, editedBlob)
  const modification = commitSnapshot(tip)
  const modificationScope = reviewScope({
    base,
    comparison: tip,
    head: modification,
    paths: [forbiddenPath],
    after: { [forbiddenPath]: [[2, 2]] },
  })
  assert.equal(
    runEntry(gitProject, modificationScope.changedPaths, modificationScope).status,
    "FAIL"
  )

  unindexPath(forbiddenPath)
  indexPath(allowedPath)
  const renameAway = commitSnapshot(tip)
  const renameAwayScope = reviewScope({
    base,
    comparison: tip,
    head: renameAway,
    paths: [forbiddenPath],
    renames: [{ from: forbiddenPath, to: allowedPath }],
  })
  assert.equal(runEntry(gitProject, renameAwayScope.changedPaths, renameAwayScope).status, "PASS")

  indexPath(allowedPath, editedBlob)
  const editedRename = commitSnapshot(tip)
  const editedRenameScope = reviewScope({
    base,
    comparison: tip,
    head: editedRename,
    paths: [forbiddenPath, allowedPath],
    after: { [allowedPath]: [[2, 2]] },
    renames: [{ from: forbiddenPath, to: allowedPath }],
  })
  assert.equal(
    runEntry(gitProject, editedRenameScope.changedPaths, editedRenameScope).status,
    "PASS"
  )

  const selectedSourceOnly = { ...editedRenameScope, changedPaths: [forbiddenPath] }
  assert.equal(
    runEntry(gitProject, selectedSourceOnly.changedPaths, selectedSourceOnly).status,
    "BLOCKED"
  )

  unindexPath(allowedPath)
  indexPath(forbiddenPath)
  const renameIn = commitSnapshot(renameAway)
  const renameInScope = reviewScope({
    base,
    comparison: renameAway,
    head: renameIn,
    paths: [forbiddenPath],
    after: { [forbiddenPath]: [] },
    renames: [{ from: allowedPath, to: forbiddenPath }],
  })
  assert.equal(runEntry(gitProject, renameInScope.changedPaths, renameInScope).status, "FAIL")

  // Malformed scoped evidence must not fall through to the manual index audit.
  unindexPath(forbiddenPath)
  for (const invalidScope of [
    undefined,
    "{unparseable",
    { ...finalScope, comparisonCommit: tip },
    { ...finalScope, baseCommit: tip },
    { ...finalScope, headCommit: "0".repeat(tip.length) },
    { ...finalScope, lineRanges: {} },
    { ...finalScope, lineRanges: { [forbiddenPath]: false } },
    { ...finalScope, removedLineRanges: null },
    { ...finalScope, deletedPaths: [forbiddenPath] },
    { ...finalScope, wholeFilePaths: [forbiddenPath] },
    { ...finalScope, changedPaths: ["unselected"] },
    { ...renameAwayScope, renames: [{ from: forbiddenPath, to: "../elsewhere" }] },
    { ...deletionScope, deletedPaths: [] },
  ]) {
    assert.equal(runEntry(gitProject, [forbiddenPath], invalidScope).status, "BLOCKED")
  }

  assert.equal(runEntry(gitProject, undefined, finalScope).status, "BLOCKED")

  console.log("Verification manifest checks passed")
} finally {
  rmSync(gitProject, { recursive: true, force: true })
  rmSync(nonGitProject, { recursive: true, force: true })
}
