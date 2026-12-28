---
name: review-and-merge
description: Explicit operator review and merge. Add "with override" to allow a needed administrative override. Merge only the verified head; after fixes, preserve any outstanding manual re-review hold.
---

# Review and Merge

Use the local `docs/workflows/review-and-merge-workflow.md`, then `agents/workflows/review-and-merge-workflow.md`; otherwise use the [packaged workflow](../../docs/workflows/review-and-merge-workflow.md).

Use this only for an explicit operator request. For an authorized Feature or Evolve delivery, select [Autonomous Merge](../autonomous-merge/SKILL.md) instead.

- **Standard:** `/skill:review-and-merge <PR URL>` does not authorize an administrative override.
- **With Override:** `/skill:review-and-merge <PR URL> with override` explicitly allows a needed administrative override for that PR only. Both modes follow the same workflow.
- Neither mode requests GitHub Codex review by itself. Apply the [Codex review policy](../../docs/references/github-tooling-reference.md#decide-whether-codex-applies) separately from the normal review and merge gates.

- If no corrections were required, merge only when review and all applicable checks pass for the same head. Pending, failed, stale, or unavailable verification is not a pass.
- Verify and push routine in-scope corrections. Continue the original merge invocation only if the current corrected GitHub diff has complete Viewed evidence from the reviewing maintainer or explicit post-fix merge authority covers the corrections. Otherwise hand back the PR for manual re-review; a fresh invocation is required after handoff. The marks satisfy review, not merge authorization.

The override mode does not lift the post-fix hold or waive review or verification. See the [decision examples](../../examples/outcome-skills.md#review-and-merge).
