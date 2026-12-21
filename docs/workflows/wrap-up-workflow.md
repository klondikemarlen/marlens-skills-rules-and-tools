# Wrap-Up Workflow

Use when closing a requested unit of work, including when asked to wrap up, finish, or report completion. This workflow closes loops; it does not authorize a new implementation campaign.

## Intent

**WHY this workflow exists:** A task can appear finished while delivery, release, installation, review, or cleanup is still incomplete. Explicit closeout prevents premature success claims and preserves useful evidence without disturbing unrelated resources.

**WHAT this workflow produces:** An accurate completion, incomplete, or blocked status; relevant delivery evidence; safely handled owned temporary resources; and deduplicated, correctly routed session insights when warranted.

## Decision Rules

- Project-local instructions and the task's authorized target/scope govern. Preserve exact repository, issue, PR, release, install, and environment targets; never infer blanket personal-repository authority.
- Check the actual delivery/release/install state before saying something is delivered. A merge alone does not prove release, publication, installation, or user-visible behavior. Claim only observed status.
- If requested work is incomplete, continue reachable work already authorized by the request. If a prerequisite prevents completion, state the exact missing prerequisite and what was attempted; do not relabel incomplete work as success or exit early.
- Do not turn wrap-up into another implementation campaign. Do not add unrelated fixes or broaden scope. Work required to meet the already-requested outcome remains in scope.
- Normal wrap-up authorizes verified disposable task cleanup by default under [Worktree and Branch Cleanup](feature-workflow.md#worktree-and-branch-cleanup), including its ownership, delivery, contents, and Docker safeguards. Complete those checks, then remove the scoped resources without another disposal prompt. Preserve explicit retention/read-only instructions, primary checkouts, unrelated or uncommitted user changes, and uncertain resources; ask only for a genuinely unresolved safety or scope decision.
- After the requested implementation, verification, and release work is complete, use [Data Mine](../../skills/data-mine/SKILL.md) to inspect the current session and the completed task's commit history. Deduplicate against existing guidance/issues, route findings to their actual owners, and file only where the current task or local workflow authorizes it. No blanket external issue permission and no external implementation are implied.
- Bare wrap-up does not authorize ending the OMP session. An explicit request to wrap up and exit authorizes scheduling supported runtime exit after the final response, but only once the work is complete. Never exit in place of reporting a blocker or unfinished work.
- An authorized installed-plugin update uses [Current-Session Restart](../references/omp-plugin-install-reference.md#applying-installed-updates-to-the-current-session) after delivery and verification are complete. This is a scoped resume handoff, not permission for restart-all or an implicit wrap-up-and-exit.

## Retiring a Merged Worktree

[Worktree and Branch Cleanup](feature-workflow.md#worktree-and-branch-cleanup) owns disposal authority and safety. For normal same-origin GitHub Feature/Evolve delivery on Linux, use the combined checkpoint for a task checkout directly in the primary checkout's sibling `<repo>-worktrees` directory. Run from the surviving primary, after establishing authorization and all gates for the exact PR base and head:

```bash
retire-merged-worktree merge "$task_worktree" \
  --pr "$pr" --branch "$topic" --base "$delivery_base" --head "$reviewed_head" \
  --disposable --source-reviewed
```

Use `--disposable` only after verifying exact ownership, local data, dependent PRs, and absence of active consumers, including external users and services. Use `--source-reviewed` only if no outstanding Verifier review needs the checkout. Otherwise prepare the native handoff as specified in Worktree and Branch Cleanup and pass `--handoff <absolute-path>` with the retained source identity. If the source or any task resource must stay, use `--retain '<reason>'` instead of authorizing disposal.

For Docker-backed worktrees, first finish the project's scoped wrapper cleanup, check protected resources, and supply `--compose-clean`; the checkpoint itself never touches Docker. Repeat `--generated <relative-path>` only for exact ignored artifact directories whose task provenance and contents were checked. Use `--copied <relative-path>` for other verified task-local file copies; the standard `.envrc` copy is recognized automatically. Copies must be byte-identical regular files and are compared without printing them. Other uncertain data is retained.

Follow the project's merge method with `--method squash`, `rebase`, or `queue` when applicable; the default is `merge`.

The command confirms GitHub's actual merged state, checks freshly fetched delivery history and checkout state, and reports the worktree, local and remote topic, and checkout container as removed, already absent, or retained with a reason. It never adopts an unrecorded orphan, deletes another task's resources, or switches the primary to a different branch. Merge success and retention can coexist: read the dispositions even when the command exits successfully. Use the same arguments with `closeout` (without `--method`) to reconcile a queued or separately merged PR once merged, or retry one retained checkout after resolving its blocker.

The checkpoint reports missed candidates among standard sibling worktrees using up to 100 recent same-origin merged PRs. This inventory is read-only and bounded, so absence from it is not proof of disposal or ownership. For a candidate from an earlier cycle, carry its exact path and PR into the existing closeout evidence. Use exact `closeout` only under that candidate's own disposal authority and after verifying its ownership, data, dependents, and review needs; never clean an entire inventory by default.

For a verified disposable checkout when the combined path does not apply, use the one-path form `retire-merged-worktree <absolute-worktree-path>` instead of a separate `git worktree remove` on Linux in the standard layout. It does not verify delivery or clean refs; complete the ordinary policy checks independently. Use the installed package's `bin/retire-merged-worktree` when it is not on `PATH`. For other platforms, hosts, or worktree layouts, use ordinary cleanup under Worktree and Branch Cleanup.

### Hand Off Ownership Repair

If the retirement helper reports that ownership repair is needed, leave the checkout registered. Use the project's documented, trusted repair command for the exact verified path; confirm its executable and working directory from project guidance. Do not prepend `sudo` to a wrapper that already handles elevation. If no trusted repair command is established, retain the checkout. A refusal because the target failed a safety check is not a preview failure; do not offer a manual command that bypasses that check.

When the command needs terminal input and the launch environment supports the required authorization, use [Command Preview](../references/command-preview-reference.md#run-an-interactive-command-in-a-terminal) with `"execution": "current-user"`, `"terminal": true`, and the actual executable, literal arguments, and working directory. Preview the repair, not Git removal or a launcher. For example, pass the absolute path to the trusted `bin/dev` and the arguments `ownit` and the verified absolute target. Never change process restrictions to make this work.

Choose the repair target before handoff. Prefer the verified disposable worktree itself when recursive repair is safe for the entire checkout, so one command covers the generated blockers. If a nested mount, externally shared hard link, unrelated data, or a safety refusal prevents whole-tree repair, use only an independently verified safe subtree or retain the checkout. Do not bypass the refusal.

On cancellation, leave the checkout untouched and do not retry. On a failed or unavailable terminal handoff, report the observed failure and give the operator one copyable command per target, with the verified absolute path as a literal argument. Resolve paths before handoff; do not include `$(realpath …)`, other path-discovery steps, or extra `sudo`. Use the operator's established trusted `ownit` shortcut, for example `ownit '/home/operator/code/project-worktrees/issue-worktree'`, or the documented project wrapper. State any required working directory separately. A noninteractive shell not resolving the shortcut is not evidence it is unavailable to the operator. Do not substitute a raw ownership command, expose launcher plumbing, or run it through another executor. If the outcome is unknown, check the target before considering another repair. Successful terminal launch is not successful repair.

After the operator completes repair, verify ownership and revalidate the same target, delivery, disposable contents, and consumers. Retry `closeout` for a confirmed merge, not `merge`; use the one-path form again only if that was the original supported path. Writable worktrees need no further ownership prompt. Distinguish a declined repair from a failed repair; both leave cleanup incomplete. Do not switch executors silently or use elevated deletion. Git runs as the ordinary user, and cleanup is complete only when both path and registration are verified absent.

### Handle an Unregistered Leftover

If the path remains but Git no longer registers it, report partial cleanup. If this toolkit recorded the checkout before Git removal, recheck what remains and confirm the same exact disposable artifact paths before retrying `closeout` with the same PR, topic, head, and disposition arguments. This removes only the recorded, now-writable leftover as the ordinary user, verifies both its path and registration are absent, and then reconciles topic refs. It does not request elevation.

If there is no retirement record, the directory was replaced, or other contents remain, retain the directory and report why. Do not infer ownership from its path or use the one-path form to adopt it. The record does not prove that artifacts are still disposable or that external writers have stopped; confirm both before retrying. Do not use elevated deletion.

## Verification-Only Compose Runtime

Before verification can create resources, record the owning checkout, wrapper, resolved Compose project and whether its exact private network already exists (including its ID). A failed lookup is not absence. A retained checkout does not by itself require keeping a runtime created solely for a lint or test run.

When QA finishes, compare against that baseline. Inspect project labels, all project containers (including stopped ones), network endpoints, pending jobs, other users and dependent services. If the runtime was absent beforehand, belongs only to this verification and has no remaining consumers, declare the exact intended dispositions, including the retained checkout, gateway and named volumes. Run the owning wrapper’s scoped `down` without volume removal, then verify those dispositions from fresh observations. A successful command alone is not proof.

If the network predated QA, the baseline is unknown, there is concurrent or pending use, or the wrapper would affect unrelated resources, retain the runtime and state why. An empty network does not establish ownership. Never prune the daemon or use `down -v` for this cleanup.

## Process

1. **Reconstruct the requested finish line.** Use the original request and existing issue/plan as source of scope, acceptance criteria, target, and non-goals. Retain the repository, immutable task base/head revisions, and relevant paths for commit-history mining before cleanup removes worktrees or topic refs. Do not invent new criteria or drop accepted ones.
2. **Check completion and delivery state.** Compare actual work with each acceptance criterion; inspect relevant review, merge, release, publication, installation, and user-visible verification state required by the project. Distinguish completed, not applicable, unverified, failed, and blocked gates. Use existing records and CI rather than duplicating evidence.
   If the work has a linked ticket, apply [Ticket Lifecycle](feature-workflow.md#ticket-lifecycle) in its authoritative tracker. Read its current status and allowed transitions. Use the project’s mapping for what actually happened: a merge and green CI do not establish deployment, UAT, acceptance, or release. Transition only the linked ticket, only when authorized and necessary, and read it back. Leave it unchanged on read-only closeout or when the mapping is unknown; report the observed delivery and the missing mapping instead of guessing Done.
3. **Resolve what is reachable.** If required work remains, continue it under the existing authorization and local feature/release process. If blocked, finish other reachable required work and retain the exact blocker, attempted path, and missing prerequisite. Do not start new goals merely because a follow-up seems useful.
   If the authorized disposition is to close a PR without merging, follow [Closing Without Merging](pull-request-management-workflow.md#closing-without-merging) for its discussion explanation and remote read-back.
   For a completed PR or execution scope, apply [Plan Retirement](../plans/README.md#plan-retirement) before disposing of task artifacts: preserve useful knowledge with its existing owner, retain PR-specific evidence in the owning task record, repair references, and remove only an exhausted plan. Active plans, valuable historical records, and explicit retention requirements remain protected.
4. **Complete owned-resource disposition.** Apply [Verify Task Cleanup Before Exit](#verify-task-cleanup-before-exit) even for a merged PR, after a peer handoff, and on cleanup-only requests. Do not start PR verification or require a Verifier receipt for housekeeping.
5. **Mine insights after completion.** Once implementation, verification, and release work are complete, use [Data Mine](../../skills/data-mine/SKILL.md) for current-session signals and the retained task commit range. Its [Commit-History Mining](session-insight-mining-workflow.md#commit-history-mining) procedure checks actual diffs and the accepted result, deduplicates, and routes supported findings through the existing classifications. Broader history mining requires an explicitly selected bounded scope. Make only currently authorized changes or filings; do not create a second ledger or execute changes in external repositories.
6. **Report truthfully.** State the requested outcome, evidence, and outstanding gates. Cleanup is complete only after the owning workflow checks the final state; a successful command, merge, or source review is not proof of disposal. Report incomplete work and its next action rather than claiming success.
7. **Honor explicit exit.** Schedule exit after the final response only for an explicit wrap-up-and-exit request, after delivery and [verified task cleanup](#verify-task-cleanup-before-exit) are complete. Call the supported exit tool before the final response; do not defer cleanup to a post-exit message. If required cleanup is blocked or no supported exit mechanism is available, report the exact limitation and leave the session running.

## Verify Task Cleanup Before Exit

Apply [Worktree and Branch Cleanup](feature-workflow.md#worktree-and-branch-cleanup) to the completed task's exact worktree, local and remote topic refs, and associated Compose resources. Check delivery, local-only work and data, dependents, and current users before removal. Use the owning wrapper for any disposable Compose resources before removing the checkout. For a separately merged PR in the supported layout, run [the existing retirement checkpoint in `closeout` mode](#retiring-a-merged-worktree) from the surviving primary checkout.

A successful Compose shutdown is not checkout or branch retirement. For an exact merged PR when closeout cannot run now, use `retire-merged-worktree inspect <absolute-worktree-path> --pr N --branch NAME --base NAME --head SHA` from the surviving primary. It reads the current origin base without fetching or changing anything. `pending closeout` supplies the exact command arguments; complete the normal disposal checks and add only the authorized disposition flags before running them. If origin's history is not available locally, fetch the exact delivery history and inspect again. Inspect any superseded PR separately with its own path, branch, PR, and head. If its historical merge is no longer on the current base, report the retained topic separately; backup refs or old merged status alone do not authorize force-deletion.

Verify each disposition: check both the checkout path and Git registry, the exact refs, and any affected Compose resources. Record removed, already absent, or retained with a specific reason and next action. A failed lookup, cleanup still owed, or unknown consumer status is not completion; finish independent safe cleanup and do not schedule exit while required cleanup remains unresolved. Verified intentional retention of protected or explicitly preserved resources is a valid disposition.

For example, after a PR merges, a peer may take a follow-up that needs only the merged revision. Give them that revision and the surviving checkout, then retire the disposable task stack, worktree, and topic refs and verify their absence. A sent or acknowledged message alone does not show the peer needs the old checkout or that anything was removed. If the peer still needs exact local source or a service, verify that dependency and retain only what it needs; do not stop its runtime or remove its checkout.

## Concise Closeout

Keep completion bookkeeping current as substantive work finishes. Do not spend a tool turn solely marking todo entries complete or recording completion, whether through a direct call, eval cell, loop, or nested tool wrapper. Pair necessary bookkeeping with the actual final substantive action in the same turn; do not invent filler work to justify a bookkeeping call. If no substantive action remains, give the final response instead of starting another completion-only tool turn. Do not dump internal todo structures into tool output or the user-facing report.

Establish readiness for the final response first: required review, verification, delivery, and cleanup gates must have their truthful dispositions. Never mark an incomplete gate complete to shorten closeout. Continue reachable required work; when blocked, report the exact missing prerequisite rather than success. Once readiness is established, send the final response without further completion-only orchestration.

When review findings arrive after a completion response or during another discussion, apply [Findings Delivered After Completion](code-review-workflow.md#findings-delivered-after-completion). Reassess the affected completion claim and disposition the findings within existing authority; do not stop at disclosing them.

## Recovering Interrupted Verifier Review

Use this procedure when an applicable Verifier review has not produced the expected result or required project lint is blocked by setup. It does not start a review for status or cleanup alone.

When investigating a lingering activity label, distinguish observed unnecessary tool orchestration from a stale UI status, scheduler delay, or advisor latency. A screenshot or unmeasured wait alone does not establish which caused the delay. Keep required advisor/review gates intact, and do not claim guidance changes fix runtime/UI behavior or improve latency without measured evidence.

Before waiting or retrying, inspect the exact request and its supported diagnostics in the owning checkout. For PR/MR reviews, follow [Named Verifier Review](verified-merge-workflow.md#named-verifier-review) for the standalone live preflight, handoff, and evidence of pickup or a verdict. Do not start a second reviewer while ownership of the same request is live or uncertain.

- **Active reviewer.** Confirm which named session or task is advancing the exact request and how its terminal result will arrive. Let that reviewer finish through the supported completion path; waiting is not a verdict.
- **Prepared or interrupted review.** Preserve the eligible handle, source identity, and evidence in the owning checkout. Return the request to the configured named verifier for ordinary `review --resume` and assessment. If the route or pickup cannot be confirmed, record the failed action or missing evidence and leave the review outstanding. Do not start a file watcher, repeat full preparation on equivalent inputs, assess on the reviewer's behalf, or turn its next command into an operator task.
- **Project finding.** Act on a substantiated finding in the affected project, even if another review remains pending. Fix it within the authorized scope and refresh affected proof for the corrected revisions. A finding is not evidence of a Verifier defect.
- **Missing project lint setup.** If lint is already configured, complete its routine documented setup in the authorized checkout. If an applicable lint check lacks meaningful language coverage in a maintainer-owned tooling repository already authorized for delivery, proactively open or reuse a separate, bounded tooling PR under the [Feature Workflow](feature-workflow.md). Follow [Project Linting Verification](../references/rules-and-verifications-reference.md#project-linting-verification): use project-appropriate rules and reproducible development setup, show that a representative violation fails, and observe the normal lint command pass. Avoid runtime dependency changes and unrelated cleanup; never weaken the check or install tooling in another repository. Once the tooling is integrated, obtain applicable lint and named verification for the original PR's current target, base, and head.
- **Invalidated request.** If the target, revisions, or review inputs no longer match, retain the old evidence as historical and do not use its verdict for the new scope. Obtain fresh applicable review only for a confirmed eligible scope when required. A different handle alone does not prove erroneous invalidation; check for changes to source, configuration, or tool/provider generation.
- **Tool or integration failure.** Record the failing operation, observed diagnostics, and exact unavailable prerequisite, if known. Do not label an interrupted reviewer or an unread page a tool failure without evidence. Keep an unsatisfied required gate outstanding.

In `omp-exit-command`, [#45](https://github.com/klondikemarlen/omp-exit-command/pull/45) made the JavaScript lint gate runnable and showed that it rejected a real violation. [#43](https://github.com/klondikemarlen/omp-exit-command/pull/43) still needed its own lint and named semantic review on the integrated head.

When evidence isolates a defect, follow [GitHub Bug Reporting](github-bug-reporting-workflow.md): search the owning tool, host, or integration tracker for an existing report. Reuse it; add a versioned occurrence only if it contributes new evidence, or file a new report if none covers the defect. Write only with authorization for that tracker. Record observed tool, host and relevant provider versions and distinguish installed files from what the affected process loaded. Sanitize diagnostics and reproduction steps; keep credentials, private source, and raw transcripts out of the report. If diagnosis is inconclusive, describe the observable integration failure in the task's existing evidence rather than alleging a provider defect.

Continue reachable work while recovery or reporting is outstanding. Run focused local checks or isolated candidate-artifact QA for the affected behavior, as appropriate. Record those results separately from an accepted named Verifier verdict for the current scope and from QA on the actual released artifact. None substitutes for another or waives required review, CI, human approvals, or release gates. Ask the maintainer only for a prerequisite they actually own, such as required approval or access; otherwise report the exact unmet gate and what has already been proved. Once the required evidence is accepted and the other gates allow it, continue authorized delivery rather than stopping at the review handoff.

After stopping an owned wait, report exactly what stopped and what verification remains outstanding. Stopping an observer does not cancel its review request or stop a separately dispatched reviewer. Do not silently start a replacement job.

## Reporting

Prefer concise, reader-useful evidence and links already available in the owning issue/PR/release record. Distinguish merge from release/install and pass from unrun or blocked checks. Preserve material residual risks and the next action for incomplete work; do not publish internal bookkeeping or duplicate an existing record. An explicit requested report format takes precedence.
