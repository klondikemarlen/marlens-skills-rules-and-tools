# Pull Request Management Workflow

Use when creating or updating a pull request.

Use [Work Levels](hands-off-agentic-coding-workflow.md#work-levels) for the current request. Initial PR completeness review remains a delivery gate; normal fixups use affected-contract proof and delta review, rearchitecture covers the whole affected design, and quick tweaks stop after editing without agent-initiated post-edit checks or re-review. A tweak alone does not authorize readiness, merge, or release. Remote mutation readbacks and required thread reaction/resolution verification below are not code rechecking and remain required.

## Required Inputs

- Current branch name and base branch.
- Diff or commit range being proposed.
- Authoritative ticket key and URL; any secondary tracker record explicitly required by the user or project policy.
- Existing PR body, when updating.

## Process

1. Inspect repository status and preserve unrelated local work.
   For implementation on an existing PR, follow [Continue an Existing Pull Request](worktree-creation-workflow.md#continue-an-existing-pull-request): resolve its live head repository/branch/commit and use that actual branch in the verified worktree, not a parallel review branch. Check branch identity, upstream, and current-head ancestry before committing or pushing; preserve read-only review and explicit user-selected branch exceptions.
2. Read the branch diff and recent commits before drafting text. Use [Decision-Relevant Reads](../references/github-tooling-reference.md#decision-relevant-reads) to scope the returned diff and summarize GitHub checks or threads without narrowing required review or mutation readbacks.
3. Create PRs as drafts. Before any fixup mutation to an existing open PR, inspect its live remote state; read-only investigation may happen first. Record current draft/ready status separately from explicit user intent about keeping draft or returning to review. Leave an already-draft PR in draft. Unless the user explicitly asks to keep it ready, convert a ready PR to draft and re-read the remote state before the first fixup edit or commit. If required state or conversion cannot be verified, stop before fixup mutations. Record an explicit user override rather than silently skipping the gate; do not defer the default transition until push.
   When follow-up work resolves review comments, use [Pull Request Comment Resolution](pull-request-comment-resolution-workflow.md). After feedback/thread resolution and applicable work-level proof are complete, restore ready-for-review only for an agent-temporary conversion from ready or explicit user intent to return to review. Follow [CI Run Budget and Readiness](#ci-run-budget-and-readiness): readiness may provision CI, but merge remains blocked until applicable checks pass. Otherwise preserve intentionally draft status. Verify the remote ready state before reporting it.
   For a routine PR correction with a prepared tip-review request, follow [Named Verifier Review](verified-merge-workflow.md#named-verifier-review) with the existing handle. This does not require or authorize a merge.
   Before correcting accepted review feedback, inspect the relevant PR context for the same underlying issue and correct every in-scope recurrence in a dedicated `:ok_hand:` commit whose body records the concern, corrective outcome, and scope checked when not obvious from the subject. Broaden this pre-edit inspection when the concern reaches the complete PR, not automatically for a local mechanical fix.
   When a maintainer's standing request applies, include the [unviewed-file recurrence sweep](pull-request-comment-resolution-workflow.md#unviewed-file-recurrence-sweep) in the same fixup pass.

   When revising previously corrected behavior, check its history before editing. Use `git blame -L <start>,<end> -- <file>` to identify the commit that introduced the current lines, `git log --follow -- <file>` to find earlier iterations of that file, and `git show <commit> -- <path-at-that-commit>` to read the actual before/after diff. Blame identifies the last edit, not its rationale; consult the linked review when the reason is unclear.

   Keep the history check scoped to the touched behavior, separate from the current PR recurrence check above. If the current request conflicts with a prior correction, surface the conflict explicitly. Preserve the correction unless an accepted new requirement supersedes it; don't silently undo it as part of a readability edit.

   For example, in [WRAP PR #595](https://github.com/icefoganalytics/wrap/pull/595), [the first correction](https://github.com/icefoganalytics/wrap/commit/872779458) made continuation state the loop condition. [Separating pagination from file mapping](https://github.com/icefoganalytics/wrap/commit/c6d4f2166) retained that decision, but [inlining request parameters](https://github.com/icefoganalytics/wrap/commit/805c9ee8e3) brought back `for (;;)`. Keep the request-parameter improvement and [preserve continuation-driven iteration](https://github.com/icefoganalytics/wrap/commit/a64a89fd86). This decision applies to that iterator, not to every use of `for (;;)`.

### Initial Draft Publication

Publish a draft PR linked to the authoritative ticket as soon as the first coherent, reviewable change can be pushed, then continue implementation in that same draft. Do not wait for all implementation, full self-review, passing QA, browser access, or finished screenshots. Include the source key and URL in the PR body; link a secondary ticket only when explicitly requested or required by project policy. Do not imply unfinished product work is complete: describe material product incompleteness and prerequisites that reviewers need. Keep operational reports and unrun QA details in the selected evidence location, not in the body merely because the PR is an initial draft.

As soon as the host returns the new draft's PR number, apply [Repository Metadata](#repository-metadata) and read it back before continuing implementation. Do not defer this to QA, readiness, or handoff. If the metadata cannot be applied or confirmed, leave the draft open and report the specific gap.

Push coherent progress and revise that existing description as implementation and QA change; preserve authoritative and explicitly required secondary ticket links, ownership/labels, intentional draft status, and all readiness, feedback-resolution, and merge gates. Honor explicit user or local-policy publication exceptions. If GitHub publication is unavailable, report its exact missing prerequisite; an unrelated browser-QA blocker does not itself prevent draft publication through GitHub's API.

Reconcile linked implementation tickets through [Ticket Lifecycle](feature-workflow.md#ticket-lifecycle) when starting a draft, requesting review, handling rework, or completing a merge. PR assignment does not assign its linked ticket, and merging a PR does not prove that Jira status or GitHub Project Status advanced. After merge, use the project's actual next state; retain QA/release requirements rather than marking incomplete delivery Done.

### Stack Target Advisory

Before beginning edits on a stacked PR, and when changing the target PR, inspect current remote PR states and actual base/head dependencies to identify the bottom-most still-open PR in the selected stack. Use verified native membership when available; ordinary base chaining may also establish dependencies. Exclude merged/closed prerequisites. Do not infer order from issue numbers, branch names, or an old plan.

If the target is above that PR, warn before editing with links to both the target and the bottom unmerged PR. Recommend placing prerequisite/shared fixes in the lower layer that owns them. This is advisory, not a prohibition: honor deliberate upper-layer work or an explicit override, and do not repeat the warning while the target and stack context are unchanged. Do not silently retarget, rebase, merge, or expand scope. If membership or order is unresolved, name that uncertainty instead of inventing a bottom PR.

| Observed Situation                                             | Expected Decision                                                                       |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Target is the verified bottom open PR.                         | Proceed within scope; no upper-layer warning.                                           |
| Target depends on a lower open PR.                             | Warn with both links before editing; recommend the owning lower layer for shared fixes. |
| Former bottom is merged; its child is now lowest open.         | Use the child as bottom; do not warn merely because the merged prerequisite existed.    |
| Remote membership or dependency order is unknown.              | State the unknown order; do not invent membership or retarget.                          |
| User deliberately selected the upper layer after the advisory. | Continue that scoped work without repeated warnings or unauthorized lower-layer edits.  |

Exercise these cases through a read-only guidance consumer using supplied remote-state evidence, including a target change. Check the actual warning/no-warning decision and links, not matching wording. This procedure adds no runtime guard or automatic stack mutation.

For a request to carry an accepted fix through open descendants, follow [Propagating a Fix Through an Existing Stack](../../skills/pr-stack/workflow.md#propagating-a-fix-through-an-existing-stack). Keep the existing PRs and apply the targeting advisory and fixup gates above.

### PR Size and Stack Planning

Use [Plan Reviewable PR Slices](hands-off-agentic-coding-workflow.md#plan-reviewable-pr-slices) for the advisory per-PR changed-file threshold. Reassess at planning, whenever a planned or active PR grows, and before marking it ready. Measure each PR against its actual review base, not cumulatively against trunk; a stacked child is reviewed against its immediate parent.

Prefer cohesive dependent slices as a bottom-to-top PR stack and separate PRs for unrelated work. Each slice retains the callers, tests, verification, review/CI gates, and dependencies needed for review. Keep atomic contract changes together when splitting would invalidate an intermediate slice. State whether the PRs are coordinated review units that must be integrated or released together, or independently deployable increments. Keep every ticket acceptance criterion in scope; merging one slice does not complete the ticket.

For requested native registration, first [preflight the chain](#creating-a-github-stack). Record each PR's repository, state, base and head branches and exact SHAs, draft state, and current native membership using the read-only REST pull-request resource:

```bash
repo=OWNER/REPO
number=PULL_NUMBER
gh api "repos/$repo/pulls/$number" \
  --jq '{number, state, base: .base.ref, base_sha: .base.sha, head: .head.ref, head_sha: .head.sha, draft, stack}'
```

Confirm all requested PR URLs match the explicitly authorized repository and, in bottom-to-top order, the bottom targets the intended trunk and every child targets its immediate predecessor's head branch. Registration does not authorize rewriting commits, merging, or changing readiness. Preserve the observed base and head SHAs and draft state for comparison. Use the installed `gh stack link --help` contract and existing full PR URLs:

```bash
gh stack link \
  https://github.com/OWNER/REPO/pull/BOTTOM_PR \
  https://github.com/OWNER/REPO/pull/NEXT_PR \
  https://github.com/OWNER/REPO/pull/TOP_PR
```

Do not pass branch arguments, which the command pushes automatically, or `--open`, which marks new and existing PRs ready for review. Re-read every PR through the same REST resource and verify its exact base and head SHAs, draft state, and base chain are unchanged; verify all PRs report the same non-null `stack.id` and `stack.number`, the expected `stack.size`, and consecutive `stack.position` values from bottom to top. A body link or correct base chain alone does not prove native membership. If the CLI, authentication, API membership, or any required state cannot be verified, report the exact missing prerequisite and do not claim registration. Ordinary dependent base chains remain valid when native registration was not requested.

See [GitHub's stacked pull request APIs](https://docs.github.com/en/pull-requests/reference/stacked-pull-requests-apis-and-webhooks) for the REST membership fields and [stack CLI commands](https://docs.github.com/en/pull-requests/reference/stacked-prs-cli-commands#gh-stack-link) for the registration command contract.

### Creating a GitHub Stack

A direct request to stack GitHub PRs (for example, “stack these PRs”) explicitly requests native GitHub registration. The requester does not need to say “register.” A planning question or read-only review does not authorize registration. Requests for dependent branches or PR bases without a stack request remain base-only, and an explicit instruction not to register takes precedence.

Create dependent slices as a bottom-to-top chain. For the bottom slice, create its branch from the intended trunk; for each child slice, create its branch from the immediate predecessor's head branch so its diff contains only its own work. Push each branch and open each PR as a draft targeting its predecessor's head branch (the bottom targets trunk), following [Initial Draft Publication](#initial-draft-publication). Do not mark the whole ticket ready while any slice remains unmerged; each PR must carry its own callers, tests, and verification.

For each PR in the chain, apply [Customer Contract in Stacked PRs](#customer-contract-in-stacked-prs) when drafting or updating its description.

Before native registration, preflight the chain with the installed `github-pr-stack` helper, which confirms every PR is in the same repository, reports each base/head branch, exact SHAs, draft state, and current stack membership, and prints the `gh stack link` command without running it:

```bash
github-pr-stack \
  https://github.com/OWNER/REPO/pull/BOTTOM_PR \
  https://github.com/OWNER/REPO/pull/NEXT_PR \
  https://github.com/OWNER/REPO/pull/TOP_PR
```

After a successful preflight, run the emitted `gh stack link` command only for a request that authorizes native registration, then re-verify membership, order, bases, heads, and draft state as above. Fix any base-chain error by retargeting the PR base, not by rewriting history, unless the user explicitly authorizes history changes.

If the requested order inserts or moves an existing member rather than appending a new tip, use [Re-register an Existing GitHub Stack](../../skills/pr-stack/workflow.md#re-register-an-existing-github-stack) instead of retrying `link` against the existing stack.

### Repository Metadata

Reconcile ownership and applicable existing labels immediately after creating a draft PR, including for documentation-only work, and again before every agent-created PR handoff, unless an explicit user instruction or repository policy directs otherwise. Returning an existing PR from a resumed session is a handoff too: read its live metadata there, even if an earlier session recorded successful reconciliation. A ready flag or a previous command receipt does not establish the current assignees and labels. Reviewer requests remain separately authorized.

Set the repository and PR number once for these commands:

```bash
repo=OWNER/REPO
number=PULL_NUMBER
```

- **Local policy:** Read the repository's local guidance first. Explicit ownership, label, and handoff exceptions override the generic defaults; never hard-code personal accounts or a fixed label taxonomy into shared standards.
- **Current PR state:** Inspect existing assignees, labels, and review requests before changing them. Preserve unrelated metadata and add only missing applicable assignments and labels:

  ```bash
  gh pr view "$number" --repo "$repo" --json assignees,labels,reviewRequests
  ```

- **Assignee:** Resolve the intended owner to a GitHub login. Use the authenticated GitHub user when that account is the intended owner, or an explicit verified mapping when supplied. Do not assume an automation credential identifies a different requesting human; ask only when the intended identity remains unresolved. When the authenticated user is the intended owner:

  ```bash
  assignee="$(gh api user --jq .login)"
  gh api "repos/$repo/issues/$number/assignees" -X POST \
    -f "assignees[]=$assignee"
  ```

  Keep identities service-specific: a Jira assignment requires a separately resolved Jira account, not a GitHub login. A Jira account ID likewise does not establish a PR owner's GitHub identity.

- **Available labels:** List the repository’s exact names across all pages. GitHub does not expand emoji shortcodes in label names: `bug`, `🐛 bug`, and `:bug: bug` are distinct. Choose the existing name rather than translating it or creating a second label.

  ```bash
  gh api --paginate "repos/$repo/labels" --jq '.[].name'
  ```

- **Addition:** Add every applicable label without discarding unrelated labels:

  ```bash
  # Copy only applicable, missing names verbatim from the list above.
  applicable_labels=(
    "<existing-label-1>"
    "<existing-label-2>"
  )
  label_fields=()
  for label in "${applicable_labels[@]}"; do
    label_fields+=(-f "labels[]=$label")
  done
  if ((${#label_fields[@]})); then
    gh api "repos/$repo/issues/$number/labels" -X POST "${label_fields[@]}"
  fi
  ```

  `POST` adds the selected labels. Use `PUT` only when local policy explicitly owns the complete
  label set, because `PUT` replaces the entire label set.

- **Confirmation:** After any metadata update, run the current PR state command again and confirm the intended owner, applicable labels, preserved unrelated metadata, and unchanged review requests without waiting for handoff:

  ```bash
  gh pr view "$number" --repo "$repo" --json assignees,labels,reviewRequests
  ```

- **Review requests:** Do not request reviewers unless the user or repository-local policy explicitly directs it.

**Example:** A new documentation draft already has a label added by automation. Add the intended assignee and the repository's existing documentation label if missing, then verify that both labels and the assignee are present while the PR is still a draft. Do not request reviewers or wait for QA. If local policy says to leave drafts unassigned, follow that exception and verify the applicable labels.

4. Resolve [Description and Evidence Placement](#description-and-evidence-placement), then maintain one reviewer-focused canonical description in the top-level PR body. The selected repository template is authoritative: follow its sections and order, and link to it from local workflows rather than reproducing its full generic skeleton. Preserve focused examples that help authors fill a section. Only when no description contract exists, use these concise reviewer-facing sections when applicable:
   - Related links
   - Context: why the change exists.
   - Implementation: what user-visible or maintainer-relevant behavior changed.
   - Screenshots: [required for UI changes at readiness](#ui-screenshots-at-readiness).
   - Testing instructions: runnable steps a reviewer can execute without branch-author context.
5. Before publishing each new or rewritten body, including each changed PR in a stack, compare its headings, order and checklist wording with that PR’s template, applying explicit local exceptions. Restore missing or abbreviated sections rather than substituting a scope and QA summary. Leave compliant sections intact. Without a template, follow the local contract or the fallback above.

   Change only the checkbox marker when the assertion holds under expected conditions. If tests pass only with a local dependency override, leave `- [ ] Unit tests pass` unchanged and report the qualified result in the permitted evidence section. Check the original item once the expected setup passes.

   After each write, read the saved body and discussion through GitHub. Repeat the same comparison on the saved body. Confirm it reflects the intended description, preserves authoritative issue links and relevant existing images, captions and prerequisites, and has no competing agent-generated description. Confirm links resolve. The saved body is canonical.

6. Keep testing instructions reproducible and usable without branch-author context, subject to local policy for their placement. Follow the [Testing Instructions Workflow](testing-instructions-workflow.md): put end-user/QA checks before separate developer setup/checks when needed, preserve relevant prerequisites before actions that need them, and use the project's existing template headings and structure.
7. Do not claim verification that was not performed.
8. Perform the initial complete-PR self-review before requesting review or merging. Apply the current work level to later fixups rather than restarting that review. Record material findings, decisions, limitations, fixups, blockers, and a `PASS`/`FAIL`/`BLOCKED` outcome in the evidence location selected by [Description and Evidence Placement](#description-and-evidence-placement).
9. Perform work-level-appropriate QA for the affected contract, reusing unchanged evidence; do not initiate post-edit verification for a quick tweak. Record truthful current-head status, useful evidence, failures, and blockers in that same location, distinguishing superseded results. Refresh the canonical description only for reader-needed new information within its permitted content. Comments are for genuine discussion, specific review responses, or reader-needed new information—not routine operational reports. An explicitly requested supplemental report updates its existing designated comment.
10. For an explicitly requested cleanup of duplicate reports, reconcile unique evidence into the existing permitted location or an existing linked check/artifact. Remove only identified, authorized agent-authored duplicates; preserve human discussion, reviewer findings and threads, bot checks, and unique evidence unless removal is explicitly authorized. Repair dangling links, then read back the remote body and discussion to verify the canonical description and absence of competing agent-generated descriptions. Do not post a cleanup-confirmation comment.
11. For every actionable inline review comment, follow the pull-request comment-resolution protocol: react `+1` for accepted/addressed feedback; react `-1` for rejected/not-applicable feedback. Avoid duplicate reactions, resolve the thread, and verify both the reaction and `reviewThread.isResolved` through GitHub. After a fixup, reconcile affected comments through this protocol; code review and QA follow the current work level.
12. Resolve every actionable review finding or comment before marking the PR ready or merging by default. If the user explicitly requests a waiver, drop, or cleanup instead, follow that instruction, record unresolved findings truthfully, and do not claim they were resolved.
13. Keep the PR `BLOCKED` while repository- or platform-enforced review requirements, review feedback, QA, or required checks are unresolved by default. If the user explicitly requests a waiver, drop, or cleanup instead, follow that disposition, record the missing evidence and do not claim verification that did not occur.
14. After applicable work-level proof and actionable feedback resolution, mark the PR ready when review entry is authorized, following [CI Run Budget and Readiness](#ci-run-budget-and-readiness). Where readiness provisions CI, it precedes that CI result; merge only after all applicable current-head checks and repository/platform review requirements pass. Preserve intentionally draft status and explicit user waivers without claiming unrun evidence.

## CI Run Budget and Readiness

Apply [Full-Suite Cost](hands-off-agentic-coding-workflow.md#full-suite-cost) and its cumulative PR attempt budget. Inspect the repository's actual CI triggers and existing attempts, including reruns, before launching anything. Reuse applicable current-head runs rather than duplicating them. Do not impose another repository's readiness trigger or path filters.

For initial review entry, complete initial PR completeness review, focused QA, and actionable feedback/thread resolution first. For authorized restoration from agent-temporary draft, use the current work level's fixup requirements and retain unchanged evidence; do not restart full self-review or QA. When readiness is the configured CI trigger, mark ready once and observe that automatic run rather than dispatching while draft and provisioning it again. Explicitly intended draft PRs stay draft; do not launch a full suite as a completion ritual. Independently required pre-readiness checks and approvals still apply under local policy.

Check [UI Screenshots at Readiness](#ui-screenshots-at-readiness) before marking or restoring a PR as ready.

Readiness is not merge approval. Missing, failed, cancelled, stale, or still-running applicable checks block merge. For PR-triggered checks, a platform-generated synthetic merge SHA is valid when its run/check association demonstrably represents the current PR head and applicable base. Do not require it to equal the branch head. An explicitly dispatched branch run must match its intended branch and head; rerunning a previous revision after a fix does not verify the fix.

For documentation-only path-filter skips, establish that the skipped suite/build is not required by the actual diff and project policy; report it as not required, not as passing application tests or a successful image build. Preserve automatic post-merge CI and separately required release checks.

## UI Screenshots at Readiness

Review the cumulative PR diff against its actual base. A UI change alters what people see or interact with, including changed copy, controls, layout, and visible states. A backend or configuration change can affect the UI; editing a UI file without changing what people see or do does not.

Drafts may be opened and updated before screenshots are available. Before marking or restoring a UI-changing PR as ready, confirm that real screenshots of the affected UI states are embedded in the saved top-level PR body and render there for reviewers. Use the repository template for placement and the [screenshot workflow](upload-pr-screenshots-workflow.md) for safe capture, upload, and verification. Reuse images only if they still show the current change. Mockups, placeholders, links without an embedded image, broken images, and screenshots in comments alone do not count. For a genuinely non-UI change, omit screenshots or use `N/A — <reason>` if the template calls for it.

If the required screenshots cannot be captured, published, or verified, report the specific blocker and do not mark the PR ready. This requirement does not authorize browser access, use of a personal session, or publication. Use only authorized capture and publishable data; ask for the needed approval or a safe image when necessary. If project-local instructions conflict, surface the conflict rather than treating optional wording as evidence. Screenshots do not replace behavioral QA or approval to request review.

## Closing Without Merging

When closing a PR without merging is already authorized, inspect its discussion for an adequate closure explanation. Reuse an existing comment that states the reason and disposition of the work, including the canonical or replacement PR link when applicable; otherwise add one concise explanatory comment before closing. For consolidated or superseded work, say where it continues; for abandoned work, say that it is not proceeding. A description change alone is insufficient. Preserve existing discussion and do not add a duplicate explanation.

After closing, read back the remote discussion and PR state to confirm the explanation and any applicable destination link are present, the PR is closed, and it is unmerged. If either the comment or state cannot be verified, report that missing evidence rather than claiming closure is complete. This procedure grants no new authority to close a PR.

For final reporting and bookkeeping, use [Concise Closeout](wrap-up-workflow.md#concise-closeout).

## Temporary Authoring Files

When a workflow needs a temporary authoring artifact, including a PR body file, allocate a unique file or private run directory for that invocation. Do not use a fixed global path: concurrent runs can overwrite or remove one another's work. Quote the allocated path at every use and clean up only the artifact owned by the current invocation. For example, this Bash pattern works with a `TMPDIR` containing spaces and `mktemp` creates the file privately:

```bash
body_file="$(mktemp "${TMPDIR:-/tmp}/pr-body.XXXXXXXXXX")"
trap 'rm -f -- "$body_file"' EXIT
# Pass "$body_file" to the authoring tool or command that consumes the file.
```

Keep this scoped to authoring-file safety; it does not change the PR publication or review contract.

## Description and Evidence Placement

Before drafting or refreshing a PR description, read the target repository's template/workflow and apply explicit current or already-established maintainer instructions. Retrieve a relevant known preference when needed; an already-current preference needs application, not another memory entry. These inputs define the description contract. The project template wins: follow its structure and do not add competing headings. Local workflows should link to the canonical template instead of copying its full generic skeleton; keep focused examples and a no-template fallback where useful.

Apply [Workflow Outputs and Publication](../references/guidance-precedence-reference.md#workflow-outputs-and-publication): an output contract specifies knowledge and evidence to produce, not mandatory public text/headings or permission to post it. Keep required self-review, QA, limitations, learner triage, and truthful `PASS`/`FAIL`/`BLOCKED` evidence in the existing designated check, artifact, work record, or session. Choose the reader, useful new information, and appropriate existing destination independently; if there is no useful reader-needed information, do not post. The PR body is for concise, reviewer-relevant change, risk, action, and evidence links, subject to its contract. Preserve actual reviewer findings, blockers/material prerequisites, requested detailed audits in their designated destination, and genuine discussion/review responses. Do not expand the body or add comments with routine execution reports, duplicate CI evidence, or housekeeping.

### Customer Contract in Stacked PRs

Every PR in a stack, including drafts, should make sense to a reviewer opening it first. This applies to both native GitHub stacks and PRs with chained bases. In each canonical PR body:

- Link the authoritative ticket and summarize the same end-to-end customer goal and material acceptance boundaries: what the delivered stack promises and what it leaves out. Keep the full specification in the ticket, not in every PR.
- Separately state what this PR delivers toward that goal and what still depends on later slices, if any. Do not present the stack's promise as behavior available in this slice.
- Fit these details into the repository template's existing sections. For example, use Related Links for the ticket, Context for the shared goal and boundaries, and Implementation for the slice's contribution and remaining work.

When the agreed customer contract changes, refresh every affected open PR body, including drafts. Keep each slice's description accurate and preserve other still-valid content. Read back the updated bodies through GitHub. If an affected body cannot be updated within the authorized scope, identify it as stale rather than reporting the stack as synchronized.

**Example:** The shared goal is for managers to download the last 30 days of active records as CSV, excluding archived records. The middle API PR adds the CSV endpoint and enforces that limit; the download button arrives in a later PR. If the agreed window increases to 90 days, refresh the shared summary across the affected open PRs without claiming the API supports 90 days until it does.

## Public GitHub Records

Before posting or updating any GitHub record—including issue descriptions or comments, PR bodies or comments, review comments, and QA reports—review its text and attachments for public-safe content:

- Never include personal usernames, absolute home paths, local browser profile/session paths, credentials/tokens, or workstation-specific locations. Keep operational local paths and profile/session details in local notes only.
- Legitimate repository-relative source/test paths and reviewer-facing app routes may remain. Use neutral screenshot filenames and captions; if an upload is blocked, state the exact blocker and what remains unverified without exposing local paths.
- When correcting existing record metadata, change only the affected metadata. Preserve generated attachment URLs, captions, surrounding text, and existing/user-uploaded images.

For screenshot-upload steps and safe successful-upload/blocked-auth examples, use the screenshot upload workflow linked in the Decision Rules.

## Stacked Pull Request Merge

Use this only when a pull request is stacked or the ordinary merge endpoint returns the stacked-merge `403`.

1. Re-read the pull request and capture its current head SHA and required merge method.
2. Use this authenticated `gh` and `jq` procedure; replace the uppercase values and select the repository's required merge method.

   ```bash
   repo=OWNER/REPO
   number=PULL_NUMBER
   method=merge
   head_sha="$(gh pr view "$number" --repo "$repo" --json headRefOid --jq .headRefOid)"
   result="$(gh api --method PUT "repos/$repo/pulls/$number/merge-async" \
     -f sha="$head_sha" \
     -f merge_method="$method" \
     -f merge_action=default)"
   status="$(jq -r .status <<<"$result")"
   attempts=0
   max_attempts=60

   if [ "$status" = pending ] || [ "$status" = enqueued ]; then
     uuid="$(jq -r .details.uuid <<<"$result")"
     while [ "$status" = pending ] || [ "$status" = enqueued ]; do
       [ "$attempts" -lt "$max_attempts" ] || break
       sleep 2
       result="$(gh api "repos/$repo/pulls/$number/merge-async/$uuid")"
       status="$(jq -r .status <<<"$result")"
       attempts=$((attempts + 1))
     done
   fi

   case "$status" in
     merged) ;;
     failed)
       printf 'Asynchronous merge failed after %s polls. Last response:\n%s\n' "$attempts" "$result" >&2
       false
       ;;
     *)
       printf 'Asynchronous merge ended as %s after %s polls. Last response:\n%s\n' "$status" "$attempts" "$result" >&2
       false
       ;;
   esac
   ```

3. Re-read the pull request, verify its merged state, merge commit, and base branch, then fetch remote refs before branch cleanup.

See [GitHub Asynchronous Merge for PR Stacks](../references/engineering-techniques-reference.md#github-asynchronous-merge-for-pr-stacks) for the safety boundary.

## Decision Rules

- Preserve existing `Fixes`/`Closes` semantics for GitHub issues and keep Jira ticket links as key-plus-URL references handled through [Ticket Lifecycle](feature-workflow.md#ticket-lifecycle); never imply a GitHub closing relationship from a Jira key.
- For stacked child PR conflicts, follow [Stacked Pull Request Conflicts](git-rebase-workflow.md#stacked-pull-request-conflicts): prefer a child-only rebase onto the freshly fetched actual parent, not a parent merge. Preserve explicit published-history rewrite authorization, current draft/fixup gates, and exact expected-remote-SHA leases.
- Prefer concise active language over file-by-file implementation summaries.
- When [GitHub Codex review applies](../references/github-tooling-reference.md#requested-codex-reviews), establish eligibility, distinguish publication from acknowledgement, and verify completion on the intended head without silently waiving the requirement.
- Preserve the canonical description contract through every implementation, review, QA, readiness, and merge refresh. Apply [Description and Evidence Placement](#description-and-evidence-placement); its output-placement procedure governs evidence and public reporting. Preserve human/reviewer/bot discussion and checks during authorized duplicate cleanup; reconcile unique evidence, repair dangling links, and verify the remote body and discussion without a cleanup-confirmation comment.
- Before creating or updating a GitHub issue or pull request, run `check-title-case --title "<final title>"`; pass exact identifiers with `--preserve`, then re-read the created title through GitHub and run the same final check.
- Write PR titles in title case. Read the first available title casing reference: local `docs/references/title-casing-reference.md`, then packaged `skill://pr/title-casing.md`.
- Keep actionable inline review comments incomplete until the expected `+1`/`-1` reaction and `reviewThread.isResolved: true` have been verified through GitHub.
- For manual CI dispatch/rerun eligibility and attempt accounting, follow [CI Run Budget and Readiness](#ci-run-budget-and-readiness). For an eligible `workflow_dispatch` launch, use `gh workflow run <workflow> --ref <branch>`, identify the exact new run, verify its intended branch and head, and observe that run. Never dispatch merely to satisfy a pre-readiness ritual or rerun a superseded commit.
- If a project has a local PR template or workflow, follow it over this generic workflow. Link to the canonical template rather than reproducing its full generic section skeleton; retain focused examples and the no-template fallback.
- Apply the local or shared code-review workflow at the current work level before authorized readiness, retaining initial completeness review and independently required gates unless explicitly waived. An initial work-in-progress draft still follows [Initial Draft Publication](#initial-draft-publication), preserving material product incompleteness and prerequisites without turning the body into an operational report.
- Do not stop at PR body drafting: include or update testing instructions unless the user explicitly says not to.

## Output Contract

Before returning an agent-created PR, apply [Repository Metadata](#repository-metadata) against its live state. Report confirmed metadata or the specific unresolved field or policy exception in the handoff, not as a routine public PR comment. Return the PR URL, draft/review state, base/head branches, and any verification or blockers.

For a single GitHub push confirmation, link the commit in its PR context once: `Pushed [the routing fix](https://github.com/OWNER/REPO/pull/NUMBER/commits/FULL_SHA).` Don't repeat the hash or overview link. Keep separate links for a full handoff or review request. Local-only commits need no PR link.
