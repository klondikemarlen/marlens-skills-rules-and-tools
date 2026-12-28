import { requireEvery } from "./verify-skill-workflows-assertions.mjs"

export function verifyFeatureProcedures({ read, fail, alwaysLoadedGuidance }) {
  const featureWorkflow = read("docs/workflows/feature-workflow.md")
  requireEvery(
    featureWorkflow,
    [
      "Open a draft pull request",
      "Resolve every actionable review finding or comment",
      "Reserve `review-and-merge` for explicit operator invocation",
      "to merge the verified head with a merge commit by default",
      "A corrected PR needs fresh applicable evidence",
      "explicit user or maintainer request to waive, drop, or clean up",
      "record the missing evidence",
      "Learner Coverage During Issue Triage",
      "Learner coverage: no action",
      "Learner coverage: propose bug/feature",
      "Learner coverage: filed",
      "concise, meaningful outcome slug",
      "Final branch/sync:",
      "Retained worktrees:",
      "Routine OMP installs use the generic `omp plugin install github:OWNER/REPOSITORY` reference",
      "Use `#<full-commit-hash> --force` only for exact-artifact reproduction or stale-cache diagnosis",
      "A signed-out browser does not block completed remote work",
      "Report browser authentication as `BLOCKED` only when browser UI behavior is the explicit requirement",
      "After any API mutation, perform a fresh API read that confirms the intended remote state",
      "## Requirements Snapshot",
      "ambiguous or cross-cutting feature work",
      "**Problem:**",
      "**Desired result/success condition:**",
      "**Acceptance criteria:**",
      "**Assumptions:**",
      "**Open questions:**",
      "**Non-goals:**",
      "Skip the snapshot for mechanical changes with an obvious scope",
      'check-title-case --title "<final title>"',
      "re-read the created title through GitHub and run the same final check",
      "## Contract Closure",
      "cross-cutting change whose observable semantic reaches product or runtime boundaries",
      "recording each boundary as `verified` or `N/A`",
      "Verify parity between equivalent user-visible paths",
      "Mechanical local changes skip contract closure.",
      "only when the changed contract actually reaches it",
      "not a generic whole-repository audit.",
      "## Conditional CI and Cache Closure",
      "changes to build images, dependency-install layers, migrations, bootstrap or initializers, generated artifacts, or test provisioning",
      "one representative changed file per relevant path class",
      "each path must independently enable the expected job or cache invalidation",
      "composition of positive rules",
      "no path-filtered CI or cache tied to the changed surface",
      "Ordinary source-only changes do not require CI/cache closure, generic CI edits, cache busting, or full-suite reruns.",
      "A UI notification alone is not correction evidence",
      "resolved model rather than `[no model]`",
    ],
    (requiredText) => `feature workflow must require ${requiredText}`,
    fail
  )
  if (featureWorkflow.includes("Keep the PR `BLOCKED` and do not merge while")) {
    fail(`feature workflow must not impose an unconditional blocked merge gate`)
  }
  if (
    featureWorkflow.includes("Resolve every actionable review finding or comment before merge.")
  ) {
    fail(`feature workflow must qualify merge resolution as the default`)
  }

  const handsOffWorkflow = read("docs/workflows/hands-off-agentic-coding-workflow.md")
  if (!handsOffWorkflow.includes("## Communication During Implementation"))
    fail("Autopilot must include implementation communication guidance")

  for (const [name, workflow] of [
    ["AGENTS.md", alwaysLoadedGuidance],
    ["authoritative feature workflow", featureWorkflow],
    ["hands-off workflow", handsOffWorkflow],
  ]) {
    requireEvery(
      workflow,
      [
        "Run an installed verifier only when its declared contract directly covers a changed acceptance criterion",
        "a generic repository-hygiene check is not relevant merely because a source file changed",
        "Record unrelated or already-covered verifiers as `N/A`, not `BLOCKED`",
      ],
      () => `${name} must scope verifier gates to relevant contracts`,
      fail
    )
  }

  return featureWorkflow
}
