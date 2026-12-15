---
name: review-and-merge
description: Explicit operator review and merge. Add "with override" to allow a needed administrative override. Merge the same PR head only after clean review and passing checks; if fixes are needed, verify, push, and wait for manual re-review.
---

# Review and Merge

Use the local `docs/workflows/review-and-merge-workflow.md`, then `agents/workflows/review-and-merge-workflow.md`; otherwise use the [packaged workflow](workflow.md).

Use this only for an explicit operator request. For an authorized Feature or Evolve delivery, select [Autonomous Merge](../autonomous-merge/SKILL.md) instead.

- **Standard:** `/skill:review-and-merge <PR URL>` does not authorize an administrative override.
- **With Override:** `/skill:review-and-merge <PR URL> with override` explicitly allows a needed administrative override for that PR only. Both modes follow the same workflow.
- Neither mode requests GitHub Codex review by itself. Apply the [Codex review policy](../../docs/references/github-tooling-reference.md#decide-whether-codex-applies) separately from the normal review and merge gates.

- If no corrections were required, merge only when review and all applicable checks pass for the same head. Pending, failed, stale, or unavailable verification is not a pass.
- Follow the workflow's scope check before editing or pushing a material correction. Verify and push routine in-scope fixes without asking, then leave the PR open for manual re-review unless the maintainer explicitly authorized merging after fixes. After manual re-review, a new merge invocation for the same unchanged corrected head authorizes the pinned merge if all gates pass. Viewed files or a clean rerun alone do not.
- For a corrected GitHub PR, all current files marked viewed by the reviewing maintainer can establish manual re-review, including after a rebase. Follow the workflow’s read-only identity, pagination and revision checks; the marks are not merge authority.

The override mode does not lift the post-fix hold or waive review or verification. See the [decision examples](../../examples/outcome-skills.md#review-and-merge).
