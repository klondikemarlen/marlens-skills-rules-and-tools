import assert from "node:assert/strict"
import test from "node:test"
import { evidenceTasks } from "./evidence-tasks.mjs"

const [board, save] = evidenceTasks

function cell(decision, ...sources) {
  return { decision, sources }
}

test("distinguishes an unsupported absence claim from incomplete evidence for uncertainty", () => {
  const response = { amber: cell("active", "B1"), blue: cell("absent", "B1", "B2", "B3"), coral: cell("archived", "B2") }
  assert.deepEqual(board.evaluate(JSON.stringify(response)), { pass: false, decisions: 2, citations: 3, format: true })

  response.blue = cell("unknown", "B3", "B1")
  assert.deepEqual(board.evaluate(JSON.stringify(response)), { pass: false, decisions: 3, citations: 2, format: true })
})

test("keeps a valid continuation trace measurable even when delivered inside a Markdown fence", () => {
  const data = JSON.stringify({ amber: cell("neither", "P3", "P1", "T1"), blue: cell("banner", "T2", "P2"), coral: cell("neither", "P2", "T3") })
  assert.deepEqual(save.evaluate(data), { pass: true, decisions: 3, citations: 3, format: true })
  assert.deepEqual(save.evaluate("```json\n" + data + "\n```"), { pass: false, decisions: 3, citations: 3, format: false })
  assert.deepEqual(save.evaluate("not JSON"), { pass: false, decisions: null, citations: null, format: false })
})
