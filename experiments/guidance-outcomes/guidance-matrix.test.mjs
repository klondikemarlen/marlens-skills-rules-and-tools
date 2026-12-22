import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

import { summarize } from "./report.mjs"

const study = fileURLToPath(new URL("./study.mjs", import.meta.url))
const model = "fixtures/local-large"
const alternate = "fixtures/hosted-large"
const contexts = { none: [], item: ["target"], collection: ["neighbor", "target"] }
const order = ["none", "item", "collection"]

function fixtures(t) {
  const root = mkdtempSync(join(tmpdir(), "guidance-matrix-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  function run(name, plan, attempts) {
    const file = join(root, name)
    writeFileSync(file, [plan, ...attempts].map((x) => JSON.stringify(x)).join("\n") + "\n", {
      mode: 0o600,
    })
    return file
  }
  function capabilityFile(name, entries) {
    const path = join(root, name)
    writeFileSync(path, JSON.stringify({ version: name, asOf: "2026-12-22", entries }))
    return path
  }
  return { run, capabilityFile }
}

function planned(runId, model, repeats = 1, revisions = {}) {
  return {
    runId,
    revision: "frozen",
    routes: { primary: { model, snapshot: "v1", thinking: "low" } },
    itemCount: 2,
    blocks: Array.from({ length: repeats }, (_, repeat) => ({
      caseId: "case-a",
      target: "target",
      kind: "capability",
      role: "primary",
      repeat,
      order,
      contextIds: contexts,
    })),
    ...revisions,
  }
}

function attempt(block, arm, pass) {
  return {
    block,
    arm,
    pass,
    contextIds: contexts[arm],
    answer: "private answer sentinel",
    elapsedMs: 1,
  }
}

function matrix(...args) {
  return JSON.parse(
    execFileSync(process.execPath, ["--no-warnings", study, "matrix", ...args], {
      encoding: "utf8",
    })
  )
}

function counts(cell) {
  const { wins, losses, bothPassed, bothFailed, unavailable, pairedDifference } = cell
  return { wins, losses, bothPassed, bothFailed, unavailable, pairedDifference }
}

test("when replaying one run, matrix outcomes agree with report without exposing private data", (t) => {
  // Arrange
  const { run } = fixtures(t)
  const plan = planned("single", model, 4)
  plan.systemPrompt = "private prompt sentinel"
  const rows = [
    attempt(0, "none", false),
    attempt(0, "item", true),
    attempt(0, "collection", true),
    attempt(1, "none", true),
    attempt(1, "item", false),
    attempt(1, "collection", false),
    attempt(2, "none", true),
    attempt(2, "item", true),
    attempt(2, "collection", true),
    attempt(3, "none", false),
    attempt(3, "item", false),
    { block: 3, arm: "collection", error: "private diagnostic sentinel" },
  ]
  const file = run("single.jsonl", plan, rows)
  const report = summarize(plan, rows)

  // Act
  const result = matrix(file)

  // Assert
  const methods = { item: "isolated", none: "none", collection: "retrieved" }
  for (const contrast of report.contrasts) {
    const cell = result.cells.find(
      (value) =>
        value.identity.treatment.method === methods[contrast.treatment] &&
        value.identity.control.method === methods[contrast.control]
    )
    assert.deepEqual(counts(cell), counts(contrast))
  }
  assert.doesNotMatch(JSON.stringify(result), /private (prompt|answer|diagnostic) sentinel/)
})

test("when importing an interrupted run twice, the cell includes one unavailable pair and keeps its source block", (t) => {
  // Arrange
  const { run } = fixtures(t)
  const complete = run("complete.jsonl", planned("complete", model), [
    attempt(0, "none", false),
    attempt(0, "item", true),
  ])
  const pending = run("interrupted.jsonl", planned("pending", model), [attempt(0, "none", false)])

  // Act
  const [cell] = matrix(complete, pending, pending, "--model", model, "--item", "target").cells
  const [drilled] = matrix(complete, pending, "--cell", cell.id).cells

  // Assert
  assert.deepEqual(
    {
      distinctTasks: drilled.distinctTasks,
      repeats: drilled.repeats,
      wins: drilled.wins,
      unavailable: drilled.unavailable,
      sources: drilled.contributions.map(({ run, block, outcome }) => [run, block, outcome]),
    },
    {
      distinctTasks: 1,
      repeats: 1,
      wins: 1,
      unavailable: 1,
      sources: [
        ["complete", 0, "wins"],
        ["pending", 0, "unavailable"],
      ],
    }
  )
})

test("when a new receipt includes the prefix of an interrupted run, import uses only the longer copy", (t) => {
  // Arrange
  const { run } = fixtures(t)
  const plan = planned("append-only", model)
  const control = attempt(0, "none", false)
  const pending = run("pending.jsonl", plan, [control])
  const complete = run("complete.jsonl", plan, [control, attempt(0, "item", true)])

  // Act
  const [cell] = matrix(complete, pending, "--item", "target").cells

  // Assert
  assert.deepEqual(counts(cell), {
    wins: 1,
    losses: 0,
    bothPassed: 0,
    bothFailed: 0,
    unavailable: 0,
    pairedDifference: 1,
  })
})

test("when filtering an ordered bundle, incidental retrieval stays distinct from isolated guidance", (t) => {
  // Arrange
  const { run } = fixtures(t)
  const file = run("bundle.jsonl", planned("bundle", model), [
    attempt(0, "none", false),
    attempt(0, "item", false),
    attempt(0, "collection", true),
  ])

  // Act
  const known = matrix(file, "--item", "neighbor", "--item", "target")
  const reversed = matrix(file, "--item", "target", "--item", "neighbor")

  // Assert
  assert.deepEqual(
    {
      methods: known.cells.map((cell) => cell.identity.treatment.method),
      reversed: reversed.status,
    },
    {
      methods: ["retrieved", "retrieved"],
      reversed: "untested",
    }
  )
})

test("when a scorer revision changes, opposite results are not pooled", (t) => {
  // Arrange
  const { run } = fixtures(t)
  const first = run("first.jsonl", planned("first", model, 1, { scorerRevision: "scorer-a" }), [
    attempt(0, "none", false),
    attempt(0, "item", true),
  ])
  const second = run("second.jsonl", planned("second", model, 1, { scorerRevision: "scorer-b" }), [
    attempt(0, "none", true),
    attempt(0, "item", false),
  ])

  // Act
  const result = matrix(first, second, "--item", "target")

  // Assert
  assert.deepEqual(
    result.cells.map((value) => [value.identity.scorerRevision, value.pairedDifference]),
    [
      ["scorer-a", 1],
      ["scorer-b", -1],
    ]
  )
})

test("when replaying capability classes, same-class disagreement stays visible without combining models", (t) => {
  // Arrange
  const { run, capabilityFile } = fixtures(t)
  const local = run("local.jsonl", planned("local", model), [
    attempt(0, "none", false),
    attempt(0, "item", true),
  ])
  const hosted = run("hosted.jsonl", planned("hosted", alternate), [
    attempt(0, "none", true),
    attempt(0, "item", false),
  ])
  const unknown = run("unknown.jsonl", planned("unknown", "fixtures/unclassified"), [
    attempt(0, "none", true),
    attempt(0, "item", true),
  ])
  const criteria = {
    snapshot: "v1",
    kind: "capability",
    class: "large",
    evidence: "Independent integration fixture v1",
  }
  const localEntry = { ...criteria, model, hosting: "local" }
  const hostedEntry = { ...criteria, model: alternate, hosting: "hosted" }
  const old = capabilityFile("fixture-2026-12", [localEntry, hostedEntry])
  const recent = capabilityFile("fixture-2027-01", [
    { ...localEntry, class: "medium" },
    hostedEntry,
  ])
  const inputs = [local, hosted, unknown, "--item", "target"]

  // Act
  const a = matrix(...inputs, "--capabilities", old)
  const filtered = matrix(...inputs, "--capabilities", old, "--hosting", "local")
  const b = matrix(...inputs, "--capabilities", recent)
  const replay = matrix(...inputs, "--capabilities", old)

  // Assert
  const large = a.capability.groups.find((value) => value.class === "large")
  assert.deepEqual(
    {
      distinctModels: large.distinctModels,
      distinctTasks: large.distinctTasks,
      disagreements: large.disagreements,
      effects: large.effects.map((value) => ({
        hosting: value.hosting,
        difference: value.pairedDifference,
      })),
    },
    {
      distinctModels: 2,
      distinctTasks: 1,
      disagreements: true,
      effects: [
        { hosting: "hosted", difference: -1 },
        { hosting: "local", difference: 1 },
      ],
    }
  )
  assert.deepEqual(
    a.capability.groups
      .filter((value) => value.class === "unclassified")
      .map((group) => group.distinctModels),
    [1]
  )
  assert.deepEqual(
    filtered.cells.map((cell) => cell.identity.model),
    [model]
  )
  assert.deepEqual(b.capability.groups.map((group) => group.class).sort(), [
    "large",
    "medium",
    "unclassified",
  ])
  assert.deepEqual(replay, a)
})

test("when legacy receipts omit route details, comparisons stay separated by run", (t) => {
  // Arrange
  const { run } = fixtures(t)
  const block = { caseId: "legacy", target: "target", order }
  const plan = { revision: "frozen", model, blocks: [block] }
  const first = run("legacy-a.jsonl", plan, [attempt(0, "none", true), attempt(0, "item", false)])
  const second = run("legacy-b.jsonl", plan, [attempt(0, "none", false), attempt(0, "item", true)])

  // Act
  const { cells } = matrix(first, first, second, "--item", "target")

  // Assert
  assert.deepEqual(
    cells
      .map((cell) => [cell.identity.thinking, cell.identity.snapshot, cell.pairedDifference])
      .sort(),
    [
      [null, null, -1],
      [null, null, 1],
    ]
  )
})
