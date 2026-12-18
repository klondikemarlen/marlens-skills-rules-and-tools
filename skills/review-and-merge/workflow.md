# Review and Merge Workflow

Use for an explicit operator request to review one existing PR and merge if no changes are required. If review or verification requires corrections, make routine in-scope fixes and hand the PR back for manual re-review by default. Feature and Evolve deliveries use [Autonomous Merge](../autonomous-merge/workflow.md) instead; it is not a way to clear an operator hold on a later invocation.

## Intent

**WHY this workflow exists:** One memorable request should merge a PR that needed no corrections while giving the maintainer a chance to review any corrective work before deciding whether to merge.

**WHAT this workflow produces:** An authorized merge of the verified head, a verified and pushed correction with the PR open for manual re-review, or a precise unresolved gate with the PR preserved.

**Decision Rules:**

- The explicit invocation authorizes reviewing, making routine in-scope corrections, and merging the identified PR when ready. It does not by itself request Codex review.
- Required corrections normally put the PR on hold for manual re-review. In the same invocation, complete GitHub Viewed evidence can satisfy re-review and preserve the original merge authorization. Otherwise retain the hold unless the maintainer explicitly authorized merging after fixes. Explicit read-only, no-merge, wait-only, or other narrower instructions prevail.
- Standard mode does not authorize administrative override. The **With Override** mode or an equally explicit instruction can authorize it for the identified PR only. A quoted example or a blocked merge grants no override authority. Administrative override does not clear a manual re-review hold.
- “With override when ready” permits bypassing an administrative merge restriction, not treating missing or failing verification as success. Applicable Codex review, actionable findings, security gates, and required CI remain gates unless separately and explicitly waived by an authorized maintainer under the existing delivery policy.
- Project-local procedures and authorization boundaries remain authoritative. Do not change protection rules, App access, credentials, models, or advisor cadence to make a PR mergeable.

## Read-Only Readiness Questions

“Is this PR ready to merge?” asks for a status assessment, not approval, fixes, a merge, or an administrative override. Inspect the actual base and current head, required review and checks, unresolved findings, and any post-fix re-review hold. Do not change PR state.

When the maintainer uses “ready” to mean that only administrative approval remains, answer **“Yes—pending admin approval.”** Use that answer only when every other applicable gate is satisfied. For example, if the required review covers the previous head, answer **“No—the latest commit still needs review,”** even if CI is green. Report the actual remaining gate; do not assume this wording is every maintainer's convention.

## Inputs and Discovery

Accept a PR URL/number or the uniquely established current PR. Resolve its repository, base, head repository/branch/SHA, draft state, issue, accepted scope, and current review/check evidence from GitHub. If target or fix scope is ambiguous, ask only for that missing decision; never choose another PR or drain a backlog.

- **Standard:** `/skill:review-and-merge <PR URL>`.
- **With Override:** `/skill:review-and-merge <PR URL> with override`. This uses the same procedure and considers the administrative override only if the verified head is otherwise ready to merge.

**Capture the request baseline.** At the first live PR lookup for the request, record the PR identity, target branch, and exact base and head SHAs in the existing session or review evidence, before any edits, pushes, or rebases. Keep that baseline alongside later reviewed revisions and the commits or patches from corrections made during the workflow. Do not create a separate report or tracker record.

**Recover evidence on continuation.** Reuse the original baseline and correction record across review rounds, rebases, handoffs, and a renewed merge invocation for the same review. Recover them from the existing session evidence, PR discussion, or fixup history. If the original revisions cannot be established, label the baseline unavailable rather than substituting the current revisions. Read the correction record separately from current-head readiness: the absence of current findings does not establish that no correction was required. If the prior disposition needed for the merge decision cannot be established, leave the PR open and name the missing evidence.

Use each applicable skill's project-local workflow before its packaged fallback. Do not create another issue, PR, branch, or delivery lifecycle for an already identified PR.

## Process

1. **Review, verify, and resolve findings.** Apply the [shared verified merge procedure](../../docs/workflows/verified-merge-workflow.md) for live target/base/head identity, initial review, fixups, and current evidence. Use its Codex applicability decision in both standard and override mode.
   - **Check correction scope before editing or pushing.** Make routine localized fixes within the accepted PR scope without asking. At any round, if the smallest safe correction would materially broaden that scope or invalidate a substantial portion of completed review, obtain the maintainer's scoped confirmation before editing or pushing that correction. Judge by changes to accepted behavior, reviewed contracts, and review assumptions, not by file count. Explain the blocking risk, propose the smallest safe correction, and identify work that can be split out without leaving the PR unsafe. Ask the maintainer to confirm that correction for this PR or direct it elsewhere. While waiting, leave the PR open and preserve its current head and review evidence. Scope confirmation does not grant post-fix merge authority; neither post-fix merge authority nor administrative override grants scope confirmation or waives review or verification.
   - If final verification returns `PENDING`, follow [Named Verifier Review](../../docs/workflows/verified-merge-workflow.md#named-verifier-review) now. The handle is an intermediate result, not a handoff to the operator. Continue to the merge decision on the accepted verdict under the original request; do not ask the operator to repeat it.
2. **Check readiness, then choose the handoff or merge.** Apply the shared gates and assess the separate record of corrections before merging.
   - **Check the corrected GitHub diff for manual re-review.** Use read-only GitHub GraphQL as the reviewing maintainer. Record the viewer login, PR identity, target branch, base OID and head OID before reading, paginate `files` to the last page, then confirm the same viewer, PR and revisions afterward. Require a nonempty set of distinct paths matching `changedFiles` and `files.totalCount`. If every `viewerViewedState` is `VIEWED`, manual re-review is complete for that diff, including after a rebase. Do not mark files for the maintainer. An unviewed or dismissed file leaves re-review outstanding; missing pages, errors, a different viewer or a moving diff cannot establish completion.
   - **Continue the original invocation only when it still applies.** If complete Viewed evidence establishes manual re-review of the pinned corrected diff, continue under the original explicit merge instruction for that PR. The marks satisfy re-review; they do not grant authority, override host or project gates, or clear an explicit instruction to hand back the PR. If the diff changes again, reconfirm review evidence and all gates on the new revisions.
   - If corrections still require manual re-review and there is no explicit post-fix merge authority for this PR, leave the verified, pushed PR open for the maintainer's manual re-review. Share what changed, the current-head evidence, and any remaining merge-only restriction, then stop without asking whether to merge now or requesting an override. Do not merge, enable auto-merge, or enqueue a merge. Preserve the branch, worktree, and review evidence; do not publish, install, or perform merged-branch cleanup.
   - After that handoff, a maintainer who has manually reviewed the corrected head can authorize merging it by invoking review and merge again for the same PR. The new command is the merge instruction; no special wording or second confirmation is needed. Match the reviewed head to the live PR and recheck target, base, head and all applicable gates before the pinned attempt. After a handoff, viewed files or a clean rerun do not restart the original invocation. If the reviewed head changed, keep the PR open. Use administrative override only if requested. An [unambiguous reply to a scoped merge question](../../docs/workflows/verified-merge-workflow.md#contextual-merge-authorization) can also supply authority when one was properly asked.
3. **Merge only the authorized, verified head.** If no corrections were required, complete Viewed evidence satisfies re-review under the same invocation, or explicit post-fix merge authority covers the corrections, use the shared procedure to reconfirm the remote revisions, pin the operation to the verified head, and confirm the merge. Consider administrative override only under the boundary below.
4. **Proceed with delivery after the confirmed merge.** Apply the project's existing [Feature](../feature/SKILL.md) release/install and [Wrap-Up](../wrap-up/SKILL.md) procedures. Do not re-enter Feature's merge stage or exit unless requested. Report only observed results.

## Administrative Override Boundary

For the identified GitHub PR, `with override` authorizes an administrative merge attempt without another prompt when the only remaining restriction is GitHub’s required approving-review count. Establish that the project does not independently require human sign-off and that all other gates pass; `REVIEW_REQUIRED` alone does not establish either fact. Never treat a missing approval as a review that passed.

Reconfirm the live target, base and head, then use `gh pr merge <PR> --repo <OWNER/REPO> --admin --match-head-commit <SHA>` with the repository’s required merge method. If GitHub denies the bypass, report the denial and leave the PR open. Do not change the ruleset, credentials or repository settings, or retry without the head pin.

Pending, failed, stale, or unavailable review or verification is not a pass. Administrative override does not turn any of these states into readiness, resolve an outstanding security finding, or remove the post-fix hold. A separately explicit waiver follows the existing feature policy and is reported as waived/unverified, never PASS.

## Representative Decisions

- No Codex requirement, clean self-review, and all other applicable gates passing: use the authorized ordinary merge, pinned to that head. Do not post a Codex request, ask about connector setup, or wait for a Codex verdict. If both revisions are unchanged, report “No changes during review,” even if the PR already contained a substantial diff.
- A review finding or a verifier failure required a fix: verify the affected behavior, push the correction, and obtain applicable current-head review and verification results. If the complete current diff is still Viewed by the reviewing maintainer, the original invocation can continue; otherwise hand back the still-open PR for manual re-review. A clean rerun after a rebase does not establish manual review. Read the current file states: an unviewed new file still needs review. Evidence-backed dismissal of an incorrect finding does not itself mean changes were required.
- A missing guard in the changed handler can be fixed without changing its callers' contract: make the localized correction without asking, then follow the post-fix handoff. A late finding instead requires changing a shared authorization contract that reviewers already relied on, even if the patch fits in one file: explain why merging is blocked, propose the smallest safe correction and any separable work, and wait before touching the PR in either mode.
- The maintainer explicitly says “fix those findings and merge this PR after fixes,” or later explicitly directs merging the corrected PR: merge only if that authority covers the corrections and all applicable gates pass on the current head. Administrative override still needs its own authority. Report the exact corrections in the merged head against the original baseline, just as for a manual handoff.
- When Codex applies, a trusted terminal current-head summary can establish completion without a formal review. A stale, pending, unavailable, or conflicting result does not satisfy that gate, even with administrative override.
- A solo maintainer’s verified PR lacks only the GitHub approval count: standard mode leaves it open; explicit `with override` attempts the pinned administrative merge. An independent required human review or a post-fix hold still stops both modes.
- A local no-merge instruction or non-waivable security policy: retain it regardless of the generic skill or example invocation.

## Output Contract

Return the PR link and merged/not-merged state, whether corrections were required, the current review and verification outcome, and any post-fix merge authority or separate administrative waiver exercised. Report applicable release/install and cleanup results only if observed. For a manual handoff, lead with the open PR ready for manual re-review and point to the pushed revision and evidence worth reviewing. Do not end with a merge approval question or describe the handoff as a completed delivery. If a gate remains unresolved, name the missing evidence and next action without claiming readiness.

**Include a concise change audit in every disposition** (clean, blocked, handed back, or merged):

- Give the starting and final reviewed base/head SHAs. After merge, use the pinned pre-merge pair, not the merge commit or the new destination tip. If review was incomplete or the live PR moved after review, name the last examined pair and separately identify the unreviewed revisions, if known. Do not present proposed, local-only, or unreviewed edits as reviewed PR changes.
- Compare the two PR diffs against their respective bases, not the entire final PR diff. Cite the intervening commits or exact comparison ranges and the affected files or symbols, including concrete code-style changes (for example, a renamed helper or reordered guards). Separate corrections made during this workflow from concurrent changes by others and from base movement or history-only rewrites. Use patch comparison and the correction record across rewritten history; changed SHAs alone do not prove a content change or who made it.
- Say explicitly when there were no changes during review or when there were revision changes but no PR content changes. Identify missing revisions, comparisons, or attribution rather than assuming no changes. If work stopped partway, list applied local-only or unreviewed pushed changes separately with their pending checks. Do not list proposed corrections as applied.
