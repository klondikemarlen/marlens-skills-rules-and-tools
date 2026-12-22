import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

import { prepareControlledComparison } from "./controlled-comparison.mjs"

const corpus = [
  { id: "before", text: "Keep this section before the tested items." },
  { id: "a", text: "Original A." },
  { id: "middle", text: "Do not replace this section." },
  { id: "b", text: "Original B." },
  { id: "after", text: "Keep this section afterward." },
  { id: "unrelated", text: "Not in the planned layout." },
]
const layout = ["before", "a", "middle", "b", "after"]
const command = fileURLToPath(new URL("./study.mjs", import.meta.url))

function replay(t, outcomes) {
  const { contexts } = prepareControlledComparison({ layout, factors: ["a", "b"] }, corpus, 8_000)
  const contextIds = Object.fromEntries(
    Object.entries(contexts).map(([arm, items]) => [arm, items.map((item) => item.id)])
  )
  const plan = {
    runId: "controlled-fixture",
    revision: "frozen",
    controlled: { design: "factorial" },
    blocks: [
      {
        caseId: "fixture-a",
        role: "primary",
        design: "factorial",
        order: ["second", "background", "both", "first"],
        contextIds,
      },
    ],
  }
  const rows = Object.entries(outcomes).map(([arm, pass]) => ({
    block: 0,
    arm,
    pass,
    contextIds: contextIds[arm],
  }))
  const root = mkdtempSync(join(tmpdir(), "guidance-factorial-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const file = join(root, "run.jsonl")
  writeFileSync(file, [plan, ...rows].map((row) => JSON.stringify(row)).join("\n") + "\n", {
    mode: 0o600,
  })
  return file
}

function study(operation, file) {
  return JSON.parse(
    execFileSync(process.execPath, ["--no-warnings", command, operation, file], {
      encoding: "utf8",
    })
  )
}

test("when adding two optional rules, only those slots change across factorial arms", () => {
  // Arrange
  const selection = { layout, factors: ["a", "b"] }

  // Act
  const { contexts } = prepareControlledComparison(selection, corpus, 8_000)

  // Assert
  assert.deepEqual(contexts, {
    background: [corpus[0], corpus[2], corpus[4]],
    first: [corpus[0], corpus[1], corpus[2], corpus[4]],
    second: [corpus[0], corpus[2], corpus[3], corpus[4]],
    both: [corpus[0], corpus[1], corpus[2], corpus[3], corpus[4]],
  })
})

test("when rewriting a rule, the candidate occupies the same slot without replacing its neighbors", () => {
  // Arrange
  const rewrite = { target: "a", text: "Replacement wording for A." }

  // Act
  const { contexts, candidateIdentity } = prepareControlledComparison(
    { layout, rewrite },
    corpus,
    8_000
  )

  // Assert
  assert.deepEqual(
    contexts.candidate.map(({ text }) => text),
    [
      "Keep this section before the tested items.",
      "Replacement wording for A.",
      "Do not replace this section.",
      "Original B.",
      "Keep this section afterward.",
    ]
  )
  assert.equal(contexts.original[1].id, contexts.candidate[1].id)
  assert.match(candidateIdentity, /^a@rewrite:[a-f0-9]{64}$/)
})

test("when a factor is not in the original layout, the controlled comparison refuses to proceed", () => {
  // Arrange
  const selection = { layout, factors: ["a", "unrelated"] }

  // Act
  const prepare = () => prepareControlledComparison(selection, corpus, 8_000)

  // Assert
  assert.throws(prepare, /distinct factors in the layout/)
})

test("when the complete context exceeds the budget, the study does not backfill or drop material", () => {
  // Arrange
  const selection = { layout, factors: ["a", "b"] }

  // Act
  const prepare = () => prepareControlledComparison(selection, corpus, 90)

  // Assert
  assert.throws(prepare, /no items were removed/)
})

test("when A helps alone but hurts beside B, offline replay exposes the opposite marginal effects", (t) => {
  // Arrange
  const file = replay(t, { background: false, first: true, second: true, both: false })

  // Act
  const controlled = study("report", file)
  const matrix = study("matrix", file)

  // Assert
  assert.deepEqual(controlled.blocks[0].effects, {
    "first-background": 1,
    "both-second": -1,
    "second-background": 1,
    "both-first": -1,
    interaction: -2,
  })
  const combined = matrix.cells.find(
    (cell) =>
      cell.identity.treatment.items.includes("a") &&
      cell.identity.treatment.items.includes("b") &&
      cell.identity.control.items.includes("b")
  )
  assert.deepEqual(
    [combined.identity.treatment.method, combined.pairedDifference],
    ["controlled", -1]
  )
})

test("when a matched block is incomplete, replay does not report an interaction from unpaired outcomes", (t) => {
  // Arrange
  const file = replay(t, { background: false, first: true, second: true })

  // Act
  const { blocks } = study("report", file)

  // Assert
  assert.deepEqual(
    { both: blocks[0].statuses.both, effects: blocks[0].effects },
    { both: "missing", effects: null }
  )
})
