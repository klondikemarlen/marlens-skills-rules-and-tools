import { requireEvery } from "./verify-skill-workflows-assertions.mjs"

export function verifyTestingProcedures({ read, fail }) {
  const workflow = read("docs/workflows/testing-instructions-workflow.md")
  requireEvery(
    workflow,
    ["Start from the success condition", "Use `PASS`, `FAIL`, and `BLOCKED`"],
    (requiredText) => `testing instructions workflow must require ${requiredText}`,
    fail
  )
  requireEvery(
    workflow,
    ["## Evidence Ownership", "Documentation or guidance", "Tura's [contribution guide]"],
    (requiredText) => `testing instructions workflow must include ${requiredText}`,
    fail
  )
}
