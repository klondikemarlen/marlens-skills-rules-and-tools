import assert from "node:assert/strict"
import test from "node:test"
import { extractAnswer } from "./answer.mjs"
import { summarize } from "./report.mjs"

const model = "test/author"
const order = ["none", "item", "collection"]
const plan = { revision: "fixture", model, itemCount: 15, blocks: [
  { caseId: "a", target: "first", order }, { caseId: "b", target: "second", order },
  { caseId: "a", target: "first", order },
] }

test("retains losses, equal failures, interrupted blocks and provider errors separately", () => {
  const result = summarize(plan, [
    { block: 0, arm: "collection", pass: true }, { block: 0, arm: "item", pass: true }, { block: 0, arm: "none", pass: false },
    { block: 1, arm: "item", pass: false }, { block: 1, arm: "none", pass: true }, { block: 1, arm: "collection", error: "timeout" },
    { block: 2, arm: "none", pass: false }, { block: 2, arm: "collection", pass: false },
  ])
  assert.deepEqual(result.contrasts[0], { treatment: "item", control: "none", completed: 2, unavailable: 1,
    wins: 1, losses: 1, bothPassed: 0, bothFailed: 0, pairedDifference: 0 })
  assert.equal(result.contrasts[1].pairedDifference, 0.5)
  assert.equal(result.contrasts[1].bothFailed, 1)
  assert.equal(result.perCase[1].contrasts[1].pairedDifference, null)
  assert.equal(result.itemsWithScoredComparison, 2)
  assert.equal(result.itemsWithoutScoredComparison, 13)
  assert.equal(result.errors, 1)
  assert.equal(result.missing, 1)
})

test("context selection or a lone scored attempt is not paired coverage", () => {
  const row = { block: 0, arm: "item", pass: true }
  assert.equal(summarize(plan, [row]).itemsWithScoredComparison, 0)
  assert.throws(() => summarize(plan, [row, row]), /duplicate/)
})

function message(overrides) {
  return JSON.stringify({ type: "message_end", message: { role: "assistant", provider: "test", model: "author",
    stopReason: "stop", content: [{ type: "thinking", thinking: "not the answer" }, { type: "text", text: "answer" }], ...overrides } })
}

test("scores only final answer text from a single author on the pinned route", () => {
  assert.equal(extractAnswer(message(), model), "answer")
  assert.throws(() => extractAnswer(message({ model: "other" }), model), /Expected test\/author/)
  assert.throws(() => extractAnswer(message({ stopReason: "aborted" }), model), /aborted/)
  assert.throws(() => extractAnswer([message(), message()].join("\n"), model), /one completed/)
})

test("counts completed messages on both sides of a rejected role without exposing its content", () => {
  const stream = [message({ role: "user" }), message({ role: "toolResult" }), message()].join("\n")
  assert.throws(() => extractAnswer(stream, model), {
    message: "Unexpected non-author message_end: role=toolResult, completed=3, assistants=1",
  })
})

test("does not copy unknown role values or invalid JSON into unavailable-attempt records", () => {
  assert.throws(() => extractAnswer(message({ role: "private value" }), model), {
    message: "Unexpected non-author message_end: role=unknown, completed=1, assistants=0",
  })
  assert.throws(() => extractAnswer("private malformed record", model), { message: "Invalid JSON in author stream" })
})

test("route effects give each case equal weight and bound missing answers without treating repeats as new tasks", () => {
  const primary = { role: "primary", model: "openai/a", thinking: "auto" }
  const scout = { role: "scout", model: "openai/b", thinking: "medium" }
  const block = (caseId, route, kind = "capability") => ({ caseId, target: caseId, role: route.role, kind, order })
  const plan = { itemCount: 4, routes: { primary, scout }, blocks: [
    block("a", primary), block("a", primary), block("b", primary), block("c", scout), block("d", primary, "regression"),
  ] }
  const rows = [0, 1, 2].flatMap(i => [
    { block: i, arm: "item", pass: i < 2 }, { block: i, arm: "none", pass: i === 2 },
  ])
  rows.push({ block: 3, arm: "item", pass: true }, { block: 4, arm: "none", pass: true })
  const [integration, evidence, regression] = summarize(plan, rows).strata
  assert.equal(integration.distinctCases, 2)
  assert.equal(integration.effects[0].meanCaseDifference, 0)
  assert.deepEqual(integration.effects[0].missingBounds, [0, 0])
  assert.equal(evidence.model, scout.model)
  assert.equal(evidence.effects[0].meanCaseDifference, null)
  assert.deepEqual(evidence.effects[0].missingBounds, [0, 1])
  assert.equal(regression.kind, "regression")
  assert.deepEqual(regression.effects[0].missingBounds, [-1, 0])
})
