import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"

import { Mnemopi } from "@oh-my-pi/pi-mnemopi"
import { onTestFinished, test } from "bun:test"

import { synchronizeDerivedMemory } from "../../lib/conventions-memory/sync.js"
import {
  existingBankDatabase,
  inventoryAuthoredMemory,
  previewIndexedSources,
  retireAuthoredMemory,
} from "../../lib/project-memory/reconciliation.js"
import { captureProjectKnowledge } from "../../lib/project-memory/source.js"

const pilots = [
  [
    "tests/mountVue.ts",
    "pelicanmount",
    "The project's typed mount helper installs i18n but disables transition stubs.",
  ],
  [
    "docs/design.md",
    "indigopicker",
    "The picker uses a side panel, not the modal shown in the comparison.",
  ],
  [
    "src/provider.ts",
    "firncreated",
    "Map provider observed_at to external creation time; leave local createdAt alone.",
  ],
  [
    "docs/signing.md",
    "flintsigning",
    "Current signing uses the current-user preview; the release records when privilege escalation stopped.",
  ],
  [
    "tests/knex.cjs",
    "marmotknex",
    "For PostgreSQL 16 and Knex 3.1, both options emit timestamptz under the tested config.",
  ],
  [
    "src/format.ts",
    "orbitformat",
    "This project formats dates in America/Vancouver and CAD amounts to two decimal places.",
  ],
  [
    "src/useAccess.ts",
    "cedaraccess",
    "Cancel requests on disposal, log and rethrow fetch failures, and let the form own save errors.",
  ],
  [
    "src/overlay.ts",
    "spruceoverlay",
    "Overlay displayName and boardId without mutating the saved record; mirror the sibling importer.",
  ],
]

test("when the eight pilot sources are selected, fresh recall finds each project fact at its reviewed location", async () => {
  // Arrange
  const { directory, revision } = createProject(
    Object.fromEntries(pilots.map(([file, token, text]) => [file, `${token}: ${text}\n`]))
  )
  const bank = createBank(directory, "project-fixture")
  const captured = captureProjectKnowledge(directory, revision)
  synchronizeDerivedMemory(bank.database, captured, captured.owner)

  // Act
  const recalled = []

  for (const [, query] of pilots) {
    recalled.push((await recallFrom(bank, query))[0]?.content)
  }

  // Assert
  for (const [index, [path, , fact]] of pilots.entries()) {
    assert.ok(recalled[index]?.includes(fact))
    assert.ok(
      recalled[index].includes(`example.invalid/fixtures/project @ ${revision}:${path} (line 1)`)
    )
  }
})

test("when a reviewed revision changes, repeat sync refreshes facts without duplicates and retires removed sources", async () => {
  // Arrange
  const { directory, revision } = createProject({
    "docs/active.md": "# Glassroad\n\nGlassroad routes through oldgrove.\n",
    "docs/removed.md": "Mauveorchard is in the retired design.\n",
  })
  const bank = createBank(directory, "project-fixture")
  const first = captureProjectKnowledge(directory, revision)
  synchronizeDerivedMemory(bank.database, first, first.owner)
  writeFileSync(
    join(directory, "docs/active.md"),
    "# Glassroad\n\nGlassroad routes through newgrove.\n"
  )
  rmSync(join(directory, "docs/removed.md"))
  const reviewedUpdate = commitFixture(directory)
  const update = captureProjectKnowledge(directory, reviewedUpdate)
  writeFileSync(join(directory, "docs/active.md"), "Glassroad is an unreviewed draft.\n")

  // Act
  synchronizeDerivedMemory(bank.database, update, update.owner)
  synchronizeDerivedMemory(bank.database, update, update.owner)
  const current = await recallFrom(bank, "glassroad")
  const removed = await recallFrom(bank, "mauveorchard")
  const rebuiltBank = createBank(directory, "rebuilt")
  synchronizeDerivedMemory(rebuiltBank.database, update, update.owner)
  const rebuilt = await recallFrom(rebuiltBank, "glassroad")

  // Assert
  assert.deepEqual(
    current.map(({ id, content }) => ({ id, content })),
    rebuilt.map(({ id, content }) => ({ id, content }))
  )
  assert.equal(current.length, 1)
  assert.match(current[0].content, /Glassroad routes through newgrove\./u)
  assert.doesNotMatch(current[0].content, /oldgrove|unreviewed/u)
  assert.deepEqual(removed, [])
})

test("when new decisions match the reviewed directory glob, preview and sync add them and retire removed files", async () => {
  // Arrange
  const oldPath = "docs/decisions/old.md"
  const keepPath = "docs/decisions/keep.md"
  const newPath = "docs/decisions/nested/new.md"
  const { directory, revision } = createProject(
    {
      [oldPath]: "Mauveorchard was retired.\n",
      [keepPath]: "Glassroad still ships.\n",
      "docs/outside.md": "Hiddenpoppy is outside the selection.\n",
    },
    { sources: [keepPath], globs: ["docs/decisions/**/*.md", "docs/decisions/*.md"] }
  )
  const bank = createBank(directory, "project-fixture")
  const initial = captureProjectKnowledge(directory, revision)
  synchronizeDerivedMemory(bank.database, initial, initial.owner)
  rmSync(join(directory, oldPath))
  mkdirSync(dirname(join(directory, newPath)))
  writeFileSync(join(directory, newPath), "Copperfin is the new decision.\n")
  const updatedRevision = commitFixture(directory)
  writeFileSync(join(directory, newPath), "Unreviewed draft.\n")
  writeFileSync(join(directory, "docs/decisions/untracked.md"), "Unreviewed addition.\n")

  // Act
  const updated = captureProjectKnowledge(directory, updatedRevision)
  const preview = previewIndexedSources(bank, updated.owner, updated.indexedPaths)
  const beforeSync = await recallFrom(bank, "mauveorchard")
  synchronizeDerivedMemory(bank.database, updated, updated.owner)
  synchronizeDerivedMemory(bank.database, updated, updated.owner)
  const current = await recallFrom(bank, "copperfin")
  const retired = await recallFrom(bank, "mauveorchard")
  const remainingChanges = previewIndexedSources(bank, updated.owner, updated.indexedPaths)

  // Assert
  assert.deepEqual(
    {
      selected: updated.paths,
      preview,
      beforeSync: beforeSync.map(({ content }) => content.includes("Mauveorchard")),
      current: current.map(({ content }) => content.includes("Copperfin")),
      retired,
      remainingChanges,
    },
    {
      selected: [keepPath, newPath],
      preview: { added: [newPath], retired: [oldPath] },
      beforeSync: [true],
      current: [true],
      retired: [],
      remainingChanges: { added: [], retired: [] },
    }
  )
})

test("when a directory-scoped glob has no remaining matches, syncing retires its previously indexed source", async () => {
  // Arrange
  const file = "docs/decisions/retired.md"
  const { directory, revision } = createProject(
    { [file]: "Coralridge is no longer current.\n" },
    { globs: ["docs/decisions/**/*.md"] }
  )
  const bank = createBank(directory, "project-fixture")
  const initial = captureProjectKnowledge(directory, revision)
  synchronizeDerivedMemory(bank.database, initial, initial.owner)
  rmSync(join(directory, file))
  const revisionWithoutFile = commitFixture(directory)

  // Act
  const updated = captureProjectKnowledge(directory, revisionWithoutFile)
  synchronizeDerivedMemory(bank.database, updated, updated.owner)
  const retired = await recallFrom(bank, "coralridge")

  // Assert
  assert.deepEqual(retired, [])
})

test("when a glob is not scoped to a literal directory, indexing rejects it", () => {
  // Arrange
  const { directory, revision } = createProject(
    { "docs/decision.md": "Scoped decision.\n" },
    { globs: ["**/*.md"] }
  )

  // Act and Assert
  assert.throws(() => captureProjectKnowledge(directory, revision), /directory-scoped Markdown/u)
})

test("when a reviewed glob matches a restricted directory, indexing refuses the selection", () => {
  // Arrange
  const { directory, revision } = createProject(
    { "docs/secrets/private.md": "Synthetic restricted information.\n" },
    { globs: ["docs/**/*.md"] }
  )

  // Act and Assert
  assert.throws(() => captureProjectKnowledge(directory, revision), /restricted knowledge path/u)
})

test("when a reviewed glob matches a symlink, indexing refuses rather than following it", () => {
  // Arrange
  const { directory } = createProject(
    { "docs/source.md": "Reviewable source.\n" },
    { globs: ["docs/**/*.md"] }
  )
  symlinkSync("source.md", join(directory, "docs/link.md"))
  const revision = commitFixture(directory)

  // Act and Assert
  assert.throws(() => captureProjectKnowledge(directory, revision), /regular file/u)
})

test("when a reviewed YAML manifest replaces JSON, existing source identities remain stable", () => {
  // Arrange
  const decision = "docs/decisions/panel.md"
  const check = "tests/panel.test.ts"
  const { directory, revision } = createProject({
    [decision]: "Keep the inspector docked.\n",
    [check]: "Verify the selected item stays visible.\n",
  })
  const previous = captureProjectKnowledge(directory, revision)
  rmSync(join(directory, ".mssrt/project-memory.json"))
  writeFileSync(
    join(directory, ".mssrt/project-memory.yaml"),
    `# Reviewed sources\nsources:\n  - ${check}\nglobs:\n  - "docs/decisions/**/*.md"\n`
  )
  const migrated = commitFixture(directory)

  // Act
  const current = captureProjectKnowledge(directory, migrated)

  // Assert
  assert.deepEqual(
    current.records.map(({ id }) => id),
    previous.records.map(({ id }) => id)
  )
})

test("when YAML and JSON are both committed, indexing refuses an ambiguous selection", () => {
  // Arrange
  const { directory } = createProject({ "docs/decision.md": "Reviewed notes.\n" })
  writeFileSync(join(directory, ".mssrt/project-memory.yaml"), "sources: []\n")
  const revision = commitFixture(directory)

  // Act and Assert
  assert.throws(
    () => captureProjectKnowledge(directory, revision),
    /only one project memory manifest/u
  )
})

test("when a YAML manifest repeats a selection key, indexing refuses the ambiguous paths", () => {
  // Arrange
  const { directory } = createProject({ "docs/decision.md": "Reviewed notes.\n" })
  rmSync(join(directory, ".mssrt/project-memory.json"))
  writeFileSync(
    join(directory, ".mssrt/project-memory.yaml"),
    "sources: [docs/decision.md]\nsources: []\n"
  )
  const revision = commitFixture(directory)

  // Act and Assert
  assert.throws(() => captureProjectKnowledge(directory, revision), /Invalid YAML/u)
})

test("when YAML uses an alias to populate another selection, indexing refuses to expand it", () => {
  // Arrange
  const { directory } = createProject({ "docs/decision.md": "Reviewed notes.\n" })
  rmSync(join(directory, ".mssrt/project-memory.json"))
  writeFileSync(
    join(directory, ".mssrt/project-memory.yaml"),
    "sources: &paths [docs/decision.md]\nglobs: *paths\n"
  )
  const revision = commitFixture(directory)

  // Act and Assert
  assert.throws(() => captureProjectKnowledge(directory, revision), /Invalid YAML/u)
})

test("when opt-in is absent from the committed snapshot, enrichment alone cannot enter memory", () => {
  // Arrange
  const { directory } = createProject({ "docs/architecture.md": "Project-owned contract.\n" })
  rmSync(join(directory, ".mssrt/project-memory.json"))
  const revision = commitFixture(directory)
  writeFileSync(
    join(directory, ".mssrt/project-memory.json"),
    '{"sources":["docs/architecture.md"]}'
  )

  // Act and Assert
  assert.throws(() => captureProjectKnowledge(directory, revision), /no committed opt-in/iu)
})

test("when a tracked symlink or transcript is selected, no external or private file is indexed", () => {
  // Arrange
  const { directory } = createProject({ "docs/source.md": "Reviewable source.\n" })
  symlinkSync("source.md", join(directory, "docs/link.md"))
  writeFileSync(join(directory, ".mssrt/project-memory.json"), '{"sources":["docs/link.md"]}')
  const reviewedLink = commitFixture(directory)

  // Act and Assert
  assert.throws(() => captureProjectKnowledge(directory, reviewedLink), /regular file/u)
  writeFileSync(
    join(directory, ".mssrt/project-memory.json"),
    '{"sources":["private/session.jsonl"]}'
  )
  const reviewedTranscript = commitFixture(directory)
  assert.throws(
    () => captureProjectKnowledge(directory, reviewedTranscript),
    /knowledge files only/u
  )
})

test("when the default bank has a late arrival and a changed record, the next scan identifies both but emits no memory text", () => {
  // Arrange
  const { directory } = createProject({
    "docs/decision.md": "Chalkroute belongs to this repository.\n",
  })
  const target = createBank(directory, "default")
  const editedId = rememberAuthored(target, "Chalkroute originally went west.")
  const first = inventoryAuthoredMemory(target)
  const lateId = rememberAuthored(target, "Mossroute is stored in the wrong bank.")
  withMemory(target, (memory) => memory.update(editedId, "Chalkroute now goes north."))

  // Act
  const second = inventoryAuthoredMemory(target)

  // Assert
  assert.ok(second.some(({ id }) => id === lateId))
  assert.notEqual(second.find(({ id }) => id === editedId).version, first[0].version)
  assert.doesNotMatch(JSON.stringify(second), /Mossroute|Chalkroute/u)
})

test("when an authored entry changed after review, atomic retirement keeps the current authored text recallable", async () => {
  // Arrange
  const { directory } = createProject({ "docs/route.md": "Fabletrail goes east.\n" })
  const target = createBank(directory, "default")
  const id = rememberAuthored(target, "Fabletrail goes west.")
  const [record] = inventoryAuthoredMemory(target)
  withMemory(target, (memory) => memory.update(id, "Fabletrail instead goes north."))

  // Act
  assert.throws(
    () => retireAuthoredMemory(target, record, "fabletrail-project"),
    /exact authored source changed/iu
  )
  const matching = await recallFrom(target, "fabletrail")

  // Assert
  assert.equal(matching.find((hit) => hit.id === id)?.content, "Fabletrail instead goes north.")
})

test("when retirement finishes but indexing is interrupted, reviewed Git rebuilds the missing replacement without duplicate rows", async () => {
  // Arrange
  const { directory, revision } = createProject({
    "docs/policy.md": "Sugarpine uses the blue ledger.\n",
  })
  const wrongBank = createBank(directory, "default")
  const projectBank = createBank(directory, "project-fixture")
  const id = rememberAuthored(wrongBank, "Sugarpine uses the old ledger.")
  const otherId = rememberAuthored(wrongBank, "Sugarpine unrelated note stays in this bank.")
  const record = inventoryAuthoredMemory(wrongBank).find((candidate) => candidate.id === id)
  const captured = captureProjectKnowledge(directory, revision)
  const replacementId = captured.records[0].id

  // Act
  const first = retireAuthoredMemory(wrongBank, record, replacementId)
  const interrupted = await recallFrom(projectBank, "sugarpine")
  const rerun = retireAuthoredMemory(wrongBank, record, replacementId)
  synchronizeDerivedMemory(projectBank.database, captured, captured.owner)
  synchronizeDerivedMemory(projectBank.database, captured, captured.owner)
  const wrongResults = await recallFrom(wrongBank, "sugarpine")
  const projectResults = await recallFrom(projectBank, "sugarpine")
  const archived = withMemory(wrongBank, (memory) => memory.beam.get(id))

  // Assert
  assert.equal(first, "retired")
  assert.deepEqual(interrupted, [])
  assert.equal(rerun, "already-retired")
  assert.deepEqual(
    wrongResults.map((result) => result.id),
    [otherId]
  )
  assert.deepEqual(
    projectResults.map((result) => result.id),
    [replacementId]
  )
  assert.ok(projectResults[0].content.includes(`${revision}:docs/policy.md`))
  assert.equal(archived.content, "Sugarpine uses the old ledger.")
  assert.equal(archived.superseded_by, replacementId)
})

function createProject(files, selection = { sources: Object.keys(files) }) {
  const fixture = mkdtempSync(join(tmpdir(), "mssrt-project-bank-"))
  onTestFinished(() => rmSync(fixture, { recursive: true, force: true }))
  const directory = join(fixture, "repository")
  mkdirSync(directory)
  git(directory, "init", "--quiet")
  git(directory, "remote", "add", "origin", "https://example.invalid/fixtures/project.git")
  mkdirSync(join(directory, ".mssrt"))
  writeFileSync(join(directory, ".mssrt/project-memory.json"), JSON.stringify(selection))
  writeFileSync(join(directory, ".env"), "SYNTHETIC_SECRET=hiddenstargate\n")

  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(directory, path)), { recursive: true })
    writeFileSync(join(directory, path), text)
  }
  const revision = commitFixture(directory)
  return { directory, revision }
}

function commitFixture(directory) {
  git(directory, "add", "--all")
  git(
    directory,
    "-c",
    "user.name=Pilot",
    "-c",
    "user.email=pilot@example.invalid",
    "-c",
    "commit.gpgsign=false",
    "commit",
    "--quiet",
    "-m",
    "Synthetic reviewed fixture"
  )
  return git(directory, "rev-parse", "HEAD").trim()
}

function git(directory, ...args) {
  return execFileSync("git", ["-C", directory, ...args], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: dirname(directory), GIT_CONFIG_NOSYSTEM: "1" },
  })
}

function createBank(directory, bank) {
  const target = { bank, database: join(dirname(directory), `${bank}.db`) }
  withMemory(target, () => {})
  return { ...target, fileIdentity: existingBankDatabase(target.database) }
}

function rememberAuthored(target, content) {
  return withMemory(target, (memory) =>
    memory.remember(content, {
      source: "coding-agent-retain",
      veracity: "tool",
      scope: "bank",
      memoryType: "fact",
      metadata: { tool: "retain" },
    })
  )
}

async function recallFrom(target, query) {
  const memory = openMemory(target)
  try {
    return await memory.recall(query, 20, { contentPreviewChars: 0 })
  } finally {
    memory.close()
  }
}

function withMemory(target, operation) {
  const memory = openMemory(target)
  try {
    return operation(memory)
  } finally {
    memory.close()
  }
}

function openMemory({ database, bank }) {
  return new Mnemopi({
    dbPath: database,
    bank,
    sessionId: bank,
    noEmbeddings: true,
    llm: false,
    proactiveLinking: false,
    reconcile: false,
  })
}
