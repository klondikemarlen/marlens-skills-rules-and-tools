import { existsSync, readdirSync } from "node:fs"
import path from "node:path"

export function skillContract(read, skillName) {
  const text = read(path.join("skills", skillName, "SKILL.md"))
  const local = [...text.matchAll(/`((?:docs|agents)\/workflows\/[^`]+)`/g)].map(
    (match) => match[1]
  )
  const packaged = [...text.matchAll(/\[[^\]]+\]\(([^)]*workflow\.md)\)/g)].map((match) =>
    path.posix.join("skills", skillName, match[1])
  )
  return { local, packaged }
}

export function verifyWorkflowContracts({ root, read, fail }) {
  const specialistWorkflows = new Set(["agent-test-fixtures", "plan", "pr-stack", "project-docs"])

  for (const entry of readdirSync(path.join(root, "skills"), {
    withFileTypes: true,
  })) {
    if (!entry.isDirectory()) continue

    const { local, packaged } = skillContract(read, entry.name)

    if (local.length === 0) fail(`${entry.name}: missing local workflow path`)
    if (local.length !== packaged.length * 2)
      fail(`${entry.name}: local and packaged workflow paths must align`)

    for (let index = 0; index < local.length; index += 2) {
      const preferred = local[index]
      const legacy = local[index + 1]
      if (!preferred?.startsWith("docs/workflows/"))
        fail(`${entry.name}: preferred local workflow must use docs/workflows`)
      if (!existsSync(path.join(root, preferred)))
        fail(`${entry.name}: missing preferred workflow ${preferred}`)
      if (legacy !== preferred.replace("docs/workflows/", "agents/workflows/")) {
        fail(`${entry.name}: legacy local workflow must immediately follow matching docs workflow`)
      }
      const indexPath = path.posix.join("skills", entry.name, "workflow.md")
      const expected = specialistWorkflows.has(entry.name) ? indexPath : preferred
      if (packaged[index / 2] !== expected) fail(`${entry.name}: expected packaged ${expected}`)
      if (!existsSync(path.join(root, expected))) fail(`${entry.name}: missing ${expected}`)

      if (
        index === 0 &&
        expected === preferred &&
        existsSync(path.join(root, indexPath)) &&
        !read(indexPath).includes(`](../../${preferred})`)
      ) {
        fail(`${entry.name}: direct workflow must link to ${preferred}`)
      }
    }
  }

  const jiraReportingWorkflow = read("docs/workflows/jira-reporting-workflow.md")
  for (const requiredText of [
    "# Context",
    "# User Report",
    "# Proposed Solution",
    "Use H2 `To Reproduce` and `Expected Behavior` under `Context` for Bugs",
    "Embed supplied screenshots when the target supports media embeds",
    "Read the project-local Jira workflow, comparable tickets",
    "Link related Jira issues with the relationship that matches the evidence",
  ]) {
    if (!jiraReportingWorkflow.includes(requiredText)) {
      fail(`Jira reporting workflow must include ${requiredText}`)
    }
  }

  const expressWorkflow = read("docs/workflows/express-light-rail-backend-workflow.md")
  if (
    expressWorkflow.includes(
      "Pick only the templates needed from `docs/templates/backend/express-light-rail/`"
    )
  ) {
    fail("express-light-rail fallback must not require target-project docs/templates")
  }

  const learnWorkflow = read("docs/workflows/learn-workflow.md")
  if (!learnWorkflow.includes("repeated code-style correction")) {
    fail("learn workflow must route repeated code-style corrections")
  }
  if (!learnWorkflow.includes("over-generalized")) {
    fail("learn workflow must route over-generalized learner proposals to OMP Learner")
  }
  for (const requiredText of [
    "issues not clearly learner-authored",
    "evidence-backed current-signal misses or capability gaps",
  ]) {
    if (!learnWorkflow.includes(requiredText)) {
      fail(`learn workflow must document ${requiredText}`)
    }
  }

  const workflow = read("docs/workflows/self-improvement-workflow.md")
  if (!workflow.includes("node bin/agent-guidance-audit.js --strict <downstream-root>")) {
    fail(`self-improvement workflow must reserve the guidance audit for downstream repositories`)
  }
  for (const requiredText of [
    "existing compiler, test-runner, bundler, and editor/language-server module-resolution configuration",
    "deep cross-module relative imports exist",
    "whether an existing local guidance or lint rule already preserves the chosen style",
    "do not bulk-rewrite imports solely for style",
  ]) {
    if (!workflow.includes(requiredText)) {
      fail(`self-improvement workflow must make root-import guidance configuration-aware`)
    }
  }
}
