import { requireEvery } from "./verify-skill-workflows-assertions.mjs"

export function verifyRoutingProcedures({ read, fail }) {
  const workflow = read("docs/workflows/layered-page-orchestration-workflow.md")
  requireEvery(
    workflow,
    [
      "initial route only decides between concrete pathways",
      "route replacement",
      "unmounted after redirect",
      "Do not add a resolver layer",
      "## Routing Example",
    ],
    (requiredText) => `layered-page workflow must include ${requiredText}`,
    fail
  )
}
