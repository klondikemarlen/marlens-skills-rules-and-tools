import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { onTestFinished, test } from "bun:test"
import { Mnemopi } from "@oh-my-pi/pi-mnemopi"

import { captureInstalledConventions } from "../../lib/conventions-memory/source.js"
import { synchronizeConventions } from "../../lib/conventions-memory/sync.js"

import { reconcileAuthoredGlobalMemory } from "../../lib/conventions-memory/reconcile-global.js"

const PREFERENCE = "Do not ask me to confirm again before publishing vetted screenshots to an already-authorized pull request."
const CONTEXT = "Keep the exact target and ordered files in the preview, check screenshots for private data, and ask separately before interactive sign-in or profile revocation."
// Public policy sections from #1952, without the unrelated workflow sections.
const REVIEWED_GUIDANCE = readFileSync(new URL("./fixtures/screenshot-replacement.txt", import.meta.url), "utf8")
const TITLE_CASE_REFERENCE = readFileSync(new URL("../../docs/references/title-casing-reference.md", import.meta.url), "utf8")
const TITLE_CASE_TEXT = TITLE_CASE_REFERENCE.slice(TITLE_CASE_REFERENCE.indexOf("\n") + 1).trim()

function fixture({ screenshotGuidance = REVIEWED_GUIDANCE, titleCaseReference } = {}) {
  const stateDirectory = mkdtempSync(join(tmpdir(), "mssrt-global-reconcile-"))
  onTestFinished(() => rmSync(stateDirectory, { recursive: true, force: true }))
  const packageRoot = join(stateDirectory, "installed")
  const workflows = join(packageRoot, "docs", "workflows")
  mkdirSync(workflows, { recursive: true })
  writeFileSync(join(packageRoot, "package.json"), JSON.stringify({ name: "marlens-skills-rules-and-tools", version: "9.0.0" }))
  writeFileSync(join(workflows, "upload-pr-screenshots-workflow.md"), screenshotGuidance)
  if (titleCaseReference) {
    const references = join(packageRoot, "docs", "references")
    mkdirSync(references, { recursive: true })
    writeFileSync(join(references, "title-casing-reference.md"), titleCaseReference)
  }

  const database = join(stateDirectory, "owned-shared.db")
  const bank = "owned-shared"
  const open = (sessionId = bank) => new Mnemopi({ dbPath: database, bank, sessionId, noEmbeddings: true, llm: false, reconcile: false })
  const memory = open()
  onTestFinished(() => memory.close())

  const captured = captureInstalledConventions(packageRoot)
  synchronizeConventions(database, captured)
  const completion = { id: "isolated-sync", revision: captured.revision, target: { database, bank } }
  return { open, memory, reconcile: (recheck = async () => {}) => reconcileAuthoredGlobalMemory({ captured, completion, stateDirectory, recheck }) }
}

function storeAuthored(memory, { content = PREFERENCE, context = CONTEXT, scope = "bank" } = {}) {
  return memory.remember(content, {
    scope,
    source: "coding-agent-retain",
    veracity: "tool",
    memoryType: "fact",
    importance: 0.75,
    metadata: { tool: "retain", context, session_id: "owned-fixture", cwd: "/fixture" },
    extract: false,
    extractEntities: false,
  })
}

test("when complete guidance supersedes the full record, a fresh bank recalls the source-backed replacement instead", async () => {
  // Arrange
  const { open, memory, reconcile } = fixture()
  const id = storeAuthored(memory)

  // Act
  await reconcile()
  const fresh = open()
  onTestFinished(() => fresh.close())
  const recalled = await fresh.recall("publishing vetted screenshots authorized pull request", 20)
  const historical = fresh.get(id)

  // Assert
  assert.ok(historical.valid_until)
  assert.equal(historical.content, PREFERENCE)
  assert.ok(recalled.some((entry) => entry.id === historical.superseded_by))
  assert.match(
    fresh.get(historical.superseded_by).content,
    /Installed package: marlens-skills-rules-and-tools@9\.0\.0/u
  )
  assert.ok(!recalled.some((entry) => entry.id === id))
})

test("when installed guidance no longer proves separate login consent, the authored record stays active", async () => {
  // Arrange
  const incomplete = REVIEWED_GUIDANCE.replace("confirm separately before the command", "proceed before the command")
  const { memory, reconcile } = fixture({ screenshotGuidance: incomplete })
  const id = storeAuthored(memory)

  // Act
  await reconcile()

  // Assert
  assert.equal(memory.get(id).valid_until, null)
})

test("when a record adds private context or belongs to another scope, it stays active", async () => {
  // Arrange
  const { open, memory, reconcile } = fixture()
  const mixed = storeAuthored(memory, { context: `${CONTEXT} Keep my private report format.` })
  const conflicting = storeAuthored(memory, { content: "Always ask again before publishing vetted screenshots to an authorized pull request." })
  const projectBank = open("owned-project")
  onTestFinished(() => projectBank.close())
  const project = storeAuthored(projectBank, { content: PREFERENCE.toUpperCase() })
  const generated = memory.remember(PREFERENCE.toLowerCase(), { scope: "bank", source: "coding-agent-transcript", extract: false })

  // Act
  await reconcile()

  // Assert
  assert.deepEqual([mixed, conflicting, generated].map((id) => memory.get(id).valid_until), [null, null, null])
  assert.equal(projectBank.get(project).valid_until, null)
})

test("when the authored record changes after review, the native transaction leaves the edit active", async () => {
  // Arrange
  const { memory, reconcile } = fixture()
  const id = storeAuthored(memory)
  const revised = `${PREFERENCE} Except on private repositories.`

  // Act
  await reconcile(async () => {
    memory.update(id, revised)
  })
  const current = memory.get(id)

  // Assert
  assert.equal(current.valid_until, null)
  assert.equal(current.content, revised)
})

test("when a run is interrupted before invalidation, it can resume without retiring twice", async () => {
  // Arrange
  const { memory, reconcile } = fixture()
  const id = storeAuthored(memory)

  // Act
  const interrupt = async () => {
    throw new Error("test interruption")
  }
  await assert.rejects(reconcile(interrupt), /test interruption/u)
  const interrupted = memory.get(id)
  await reconcile()
  const completed = memory.get(id)
  await reconcile()

  // Assert
  assert.equal(interrupted.valid_until, null)
  assert.ok(completed.valid_until)
  assert.equal(memory.get(id).valid_until, completed.valid_until)
})

test("when an authored record and its context equal an unrelated complete installed reference, recall traces to that reference", async () => {
  // Arrange
  const { open, memory, reconcile } = fixture({ titleCaseReference: TITLE_CASE_REFERENCE })
  const rulesAt = TITLE_CASE_TEXT.indexOf("\n\n## Rules")
  const content = TITLE_CASE_TEXT.slice(0, rulesAt)
  const context = TITLE_CASE_TEXT.slice(rulesAt).trimStart()
  const id = storeAuthored(memory, { content, context })

  // Act
  await reconcile()
  const fresh = open()
  onTestFinished(() => fresh.close())
  const recalled = await fresh.recall("Title Casing Reference rules first and last word", 20)
  const historical = fresh.get(id)

  // Assert
  assert.ok(historical.valid_until)
  assert.ok(!recalled.some((result) => result.id === id))
  assert.ok(recalled.some((result) => result.id === historical.superseded_by))
  assert.match(fresh.get(historical.superseded_by).content, /Source: docs\/references\/title-casing-reference\.md:3/u)
})

test("when a reference match omits its governing heading or changes its scope or context, the authored record stays active", async () => {
  // Arrange
  const { memory, reconcile } = fixture({ titleCaseReference: TITLE_CASE_REFERENCE })
  const modifiedScope = TITLE_CASE_TEXT.replace("Explicit local style guides win.", "Ignore explicit local style guides.")
  const missingScope = TITLE_CASE_TEXT.slice(TITLE_CASE_TEXT.indexOf("## Rules"))
  const scope = storeAuthored(memory, { content: modifiedScope, context: null })
  const section = storeAuthored(memory, { content: missingScope, context: null })
  const context = storeAuthored(memory, { content: TITLE_CASE_TEXT, context: "Use sentence case for my team’s internal pull requests instead." })

  // Act
  await reconcile()

  // Assert
  assert.deepEqual([scope, section, context].map((id) => memory.get(id).valid_until), [null, null, null])
})
