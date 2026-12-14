# GitHub Tooling Reference

Use this reference when cloning a GitHub repository locally or working with GitHub issues and pull requests.

## Rules

- Query GitHub directly instead of guessing issue or PR numbers from branch names, commit messages, or chat memory.
- Use [Decision-Relevant Reads](#decision-relevant-reads) to keep GitHub CLI output small without shrinking required evidence.
- Prefer higher-level `gh issue edit` / `gh pr edit` commands for body and title changes; use raw `gh api` only when the higher-level command cannot express the field safely.
- Verify authentication before assuming GitHub data is unavailable.
- For non-UI GitHub administration—issue, pull request, and release reconciliation—prefer an authenticated `gh`/GitHub API path when available. A signed-out browser session does not make API-backed work `BLOCKED`.
- After an API mutation, perform a fresh API read that confirms the intended remote state before reporting success. Reserve browser authentication blockers for explicit browser UI validation.
- Do not print credentials, tokens, or private URLs in issue/PR bodies or final summaries.
- Keep ordinary project issue/PR comments brief, natural, and human, not just upstream comments. Include the useful response, question, new evidence, link, or limitation; omit repetitive audit narration and boilerplate. Preserve requested detail and required facts without turning the comment into a large process report.

For an already-fixed issue, write to the maintainer: what changed, the useful link, and the closing decision—not the execution log. Omit ordinary local “I checked the app” assurances; keep that evidence in its existing record. If deployed behavior is material, identify the actual environment and observed result, or retain the missing verification as a blocker. Merge/local smoke do not prove deployment. Do not add a note when the conversation already covers the outcome and nobody needs a response. See [Issue Closing Notes](../../examples/reader-focused-publication.md#issue-closing-notes) for illustrations, not canned wording; preserve detail when explicitly requested.

## New Local Clones

When asked to clone a GitHub repository locally, default to SSH. Use an explicit SSH clone URL so the choice does not depend on GitHub CLI defaults. After a successful clone, check the new checkout's `origin`:

```bash
git clone git@github.com:OWNER/REPOSITORY.git &&
  git -C REPOSITORY remote get-url origin
```

The last command should print `git@github.com:OWNER/REPOSITORY.git`. With [`gh repo clone`](https://cli.github.com/manual/gh_repo_clone), pass an explicit SSH URL or use `OWNER/REPOSITORY` only if `gh config get git_protocol --host github.com` returns `ssh`.

Honor an explicitly requested alternative, such as HTTPS. If SSH is unavailable or the clone fails, report the SSH problem and stop rather than retrying over HTTPS. Do not change Git or GitHub CLI configuration or rewrite an existing remote to enforce this default.

A repository web URL supplied as a reference identifies the repository; it does not by itself request HTTPS for a clone. For a PR link or browser task, use the web URL. For GitHub API work, keep using authenticated `gh` or the API. Neither task requires a clone unless the user asks for a checkout.

## Targeting GitHub Writes

Before an authorized issue or PR write from an existing checkout, check `git remote get-url origin` against the intended repository. Name that repository explicitly with `--repo OWNER/REPOSITORY` or in the REST endpoint. An issue number is local to a repository; links in the body are evidence, not destinations.

For example, to comment on an authorized local issue about an upstream report and verify the posted comment, substitute the confirmed repository and issue number:

```bash
comment_id=$(gh api --method POST repos/OWNER/REPOSITORY/issues/123/comments \
  -f body='Upstream report: https://github.com/UPSTREAM/PROJECT/issues/456' --jq '.id') &&
  gh api "repos/OWNER/REPOSITORY/issues/comments/$comment_id" --jq '{html_url, body}'
```

If a boundary warning names an unexpected repository, stop and reconcile the checkout, command target, and intended destination. Correct an ambiguous command rather than asking for permission to write somewhere unintended. A genuine external write still needs authorization for that target; an otherwise authorized API operation does not require a clone.

## Decision-Relevant Reads

Start with the repository, target, revision when relevant, and the decision the read must support. Use `--json` to select fields and `--jq` or local `jq` to project nested results or aggregate collections before returning them. A compact result is not necessarily a smaller API response. Keep the target and stable IDs, paths, or links that let you recover the underlying evidence.

### Search and Target Details

Scope discovery with repository, state, and search terms; use a result limit only for an explicitly bounded question such as finding candidates. For example, set `repo=OWNER/REPO` and substitute the issue and PR numbers:

```bash
gh search issues 'project membership' --repo "$repo" --state open --limit 20 \
  --json number,title,state,url
gh issue view 123 --repo "$repo" --json number,title,body,state,url
gh pr view 456 --repo "$repo" --json number,baseRefOid,headRefOid,state,isDraft,url
```

Open plausible hits by number to read their source bodies and relevant discussion, or expand the search when the bounded result does not answer the question. For a PR body review or readback, request `body`; for readiness, don't fetch it just to identify the head and draft state. Search hits are candidates, not an inventory: limits, indexing, permissions, and incomplete search responses can hide matches. Use a paginated authoritative endpoint when the decision requires complete coverage.

### Complete Collections and Drilldown

For a complete review, retrieve every required collection and page before interpreting a compact summary. Follow REST next-page links (`gh api --paginate`) or GraphQL `pageInfo` with `$endCursor`; require a successful terminal page and check any available totals against the retrieved records. Keep counts, exceptions, and their locators, including evidence gaps. A missing field or connection, HTTP or GraphQL error (even with partial data), inaccessible record, or truncated nested connection is not an empty result or a pass. Keep any confirmed findings and report the uncovered scope as unknown.

For example, after associating a workflow run and attempt with the intended PR revision, summarize jobs from that exact attempt. This lists everything not observed as successful, including skipped or pending jobs; it neither decides which jobs are required nor replaces other check or status sources. Set `run_id` and `attempt` from that verified run:

```bash
(
  pages="$(mktemp "${TMPDIR:-/tmp}/github-job-pages.XXXXXXXXXX")" || exit
  trap 'rm -f -- "$pages"' EXIT
  gh api --paginate --slurp \
    "repos/$repo/actions/runs/$run_id/attempts/$attempt/jobs?per_page=100" >"$pages" &&
    jq -ec '
      [.[] | .jobs[]] as $jobs
      | if length == 0
          or any(.[]; (.jobs | type) != "array" or .total_count != ($jobs | length))
          or any($jobs[]; (.id | type) != "number")
          or ($jobs | map(.id) | unique | length) != ($jobs | length)
        then error("incomplete job inventory")
        else {
          scanned: ($jobs | length),
          notSuccessful: [$jobs[] | select(.status != "completed" or .conclusion != "success")
            | {id, name, status, conclusion, html_url}]
        } end
    ' "$pages"
)
```

Use an exception's job link or `gh api "repos/$repo/actions/jobs/$job_id"` for exact details. To inspect review threads, read the PR's paginated `reviewThreads` connection with `id`, `isResolved`, `path`, and `pageInfo`; report the scanned count and unresolved thread IDs/paths, and keep unreadable resolution states separate. Drill into a particular thread by ID and paginate its comments when needed. Thread state doesn't replace required review decisions, discussion, or current-head checks.

Check the source command's exit status before treating the summary as complete; don't let the last command of an unchecked pipe mask API failure. Do not use `head`, arbitrary line caps, or a filtered first page as evidence of no findings. When the summary can't support a decision, re-query the exact record, page, or revision, or inspect the raw response locally. Keep any authorized temporary captures private; return material details and diagnostics rather than dumping the whole response.

### Scoped Diff Reads

Use the actual review base (the immediate parent for a stacked PR) and the recorded head. With both commits available locally, inventory the complete PR diff via `git diff --name-status "$base_sha...$head_sha"`, then inspect a path with `git --literal-pathspecs diff "$base_sha...$head_sha" -- "$path"`. Include both old and new paths for a rename. Scope output by path or hunk for the decision at hand; for a complete review work through the inventory, including affected callers and tests beyond the changed paths as needed. Neither the inventory nor a focused patch is a complete review. If the service limits the remote file list or omits patch bodies, recover missing evidence from the verified revisions or mark it unavailable; see [Large Comparisons and Exact-Ref Evidence](#large-comparisons-and-exact-ref-evidence).

### Repository Issues and Projects V2 Reads

Repository issue state and Projects V2 item state are independent. A board view with all filters cleared can still omit archived items and issues that were never added. For an all-open repository audit, use the [repository issues endpoint](https://docs.github.com/en/rest/issues/issues#list-repository-issues) with pagination, filtering out pull requests (which this endpoint also returns):

```bash
gh api --paginate 'repos/OWNER/REPO/issues?state=open&per_page=100' \
  --jq '.[] | select(has("pull_request") | not) | {node_id, number, html_url, state}'
```

If project membership is in scope, resolve the exact project owner and number and its Projects V2 node ID. Read the `ProjectV2.items` connection in the [GitHub GraphQL Projects reference](https://docs.github.com/en/graphql/reference/projects) with both archive states explicitly included; the default is active items only. Set `project_id` to the verified node ID:

```bash
gh api graphql --paginate -f projectId="$project_id" -f query='
  query($projectId: ID!, $endCursor: String) {
    node(id: $projectId) {
      ... on ProjectV2 {
        items(first: 100, after: $endCursor, archivedStates: [NOT_ARCHIVED, ARCHIVED]) {
          nodes {
            isArchived
            content { __typename ... on Issue { id } }
            fieldValueByName(name: "Status") {
              ... on ProjectV2ItemFieldSingleSelectValue { name }
            }
          }
          pageInfo { hasNextPage endCursor }
        }
      }
    }
  }'
```

Match issue `node_id` to issue `content.id`, not the project item's ID or an issue number without the repository. Drafts, pull requests, issues from other repositories, and closed issues do not expand the open repository inventory. Interpret Status against the project's actual field options; distinguish a verified unset Status from an unreadable one, and do not infer issue closure from a completed option.

Require successful reads through the last page (`hasNextPage: false` for the GraphQL connection). A missing connection, error (including a partial GraphQL response), missing permissions, or redacted content that prevents identifying a possible match is an evidence gap, not an empty result. Keep confirmed matches and report unresolved membership as unknown; do not infer absence from an active-only or incomplete read. Use the [triage workflow](../workflows/ticket-triage-workflow.md#github-open-issues-and-project-membership) to reconcile and report the results without mutating repository issues or project items.

### Checking Target Branch Rules

For the PR's base repository and branch, read both [classic branch protection](https://docs.github.com/en/rest/branches/branch-protection#get-branch-protection) (`GET /repos/OWNER/REPO/branches/BRANCH/protection`) and [active rules that apply to the branch](https://docs.github.com/en/rest/repos/rules#get-rules-for-a-branch) (`GET /repos/OWNER/REPO/rules/branches/BRANCH`, all pages). A classic `404` does not establish that the branch is unprotected. If the rules include a `pull_request` rule requiring an approving review, that requirement still applies. If either source cannot be read or interpreted, report what is known and mark the unresolved protection state **unknown**, not “no approval required.” These are read-only checks; neither an empty rules list nor a protection lookup establishes that a particular PR is ready to merge.

### Large Comparisons and Exact-Ref Evidence

An absent path in a large comparison's `files` array does not prove unchanged source. GitHub's [compare endpoint](https://docs.github.com/en/rest/commits/commits#compare-two-commits) limits changed files to 300 for the entire comparison, shown only on the first page; paginating commits does not recover omitted files. For known boundary files, resolve both intended refs to exact commit SHAs and query the [contents endpoint](https://docs.github.com/en/rest/repos/contents#get-repository-content) for each exact path with `ref=<commit-sha>`, comparing file blob SHAs. Fetch and diff changed blobs before judging relevance. Missing/inaccessible paths or unsupported content leave that comparison unverified; do not substitute the default branch or infer equality from a missing patch.

## Requested Codex Reviews

### Decide Whether Codex Applies

GitHub Codex review is opt-in by project. Look for an explicit maintainer-approved policy requiring it for the target project and PR scope, such as applicable contribution instructions on the target base. Maintainers designate which production projects opt in. A repository name, an installed connector, a bot comment, or a generic review-and-merge invocation (including override mode) is not policy evidence.

An explicit maintainer request for Codex review on the identified PR is a one-off request, not project-wide opt-in. Honor it within its stated scope unless binding policy prohibits it; a review-only or wait-only request does not authorize a merge or a new dispatch, respectively. If neither project opt-in nor an explicit request applies, do not request Codex, inspect or ask about its connector setup, or wait for its verdict. Still honor independent project and host requirements, including normal code review, OMP Verifier or other named reviews, CI, and required human approvals.

### Request an Applicable Review

Follow OpenAI's [Codex GitHub review setup and troubleshooting guidance](https://learn.chatgpt.com/docs/third-party/github#troubleshoot-code-review). Before requesting, read the current PR head and draft/ready state. Check the configured review trigger: if it requires a ready PR, preserve draft status unless the maintainer authorizes making it ready. A manual `@codex review` request is distinct from automatic-review preferences.

Treat these as separate prerequisites:

- The ChatGPT Codex Connector GitHub App must have access to the target repository. Success on a sibling repository does not prove target access.
- Codex must have code review enabled/configured for the target repository in [Codex review settings](https://chatgpt.com/settings/code-review); automatic-review preferences and their trigger govern automatic reviews.

When settings are inaccessible, report exactly which prerequisite is unverified. Do not infer that access is absent from lack of `admin:org` visibility, claim a service-wide outage from one repository, alter access/settings, or treat an unverified required review as complete.

For a requested review, publish the exact `@codex review` comment on the PR. Publication is not acknowledgement. Check for Codex's eyes reaction or other clear acknowledgement before describing it as queued/running. If there is no acknowledgement after a bounded, context-appropriate wait, diagnose the exact trigger, target repository access, review enablement, and draft/ready eligibility before any further wait or fresh request. Do not repeat long waits or repost without new evidence. Choose bounded waits to fit the context; there is no universal timeout.

### Establish Current-Head Completion

After acknowledgement, observe in bounded intervals. Read the actual current PR head and fully paginate formal reviews, PR issue comments, and inline review comments; inspect unresolved review threads as well. An empty formal Reviews API response alone means neither running nor failed: the connector can publish its terminal result in issue comments.

Routine observation within an authorized review task is already authorized: do not ask the maintainer to approve another normal waiting interval. Use available comparable request-to-result timings to inform a context-appropriate observation window and abnormal-wait threshold; identify small samples honestly, without deriving a universal deadline or requiring historical research on every review. When no comparable timing is available, choose a bounded interval and reassess actual progress. Short polling windows are observations, not repeated permission gates. Escalate genuinely abnormal, ambiguous, or exhausted recovery under the procedure below; timeout never establishes completion or waives review.

Verify the result's author is the target repository's trusted Codex connector bot (normally `chatgpt-codex-connector[bot]`), not a human quoting a marker or an account with a similar display name. Compare the full reviewed commit SHA with the actual current PR head. Use the current canonical summary and corroborating receipts, not an older favorable comment; conflicting states, unknown marker versions, missing fields, inaccessible pages, or an unclear association with the intended request leave completion unverified.

Recognize these observed comment forms conservatively:

- A `codex-pull-request-review-summary` comment with a `codex-review-state:v1` payload identifies each review separately. For code review, inspect `code_review.commit_sha`, `status`, `has_any_findings`, and `has_unresolved_findings`. A current-head `status: "completed"` with both finding flags `false` establishes a terminal no-findings result, subject to the author and consistency checks above.
- A `codex-review-receipt:v1` comment can corroborate completion when it explicitly identifies the reviewed commit and terminal outcome, such as no major issues. The marker alone, an abbreviated or missing commit, or reassuring prose without a terminal result is insufficient. Do not guess a receipt schema or let a receipt override a conflicting canonical summary.

For example, this sanitized summary payload reports only code-review completion; it is not a live response:

```html
<!-- codex-pull-request-review-summary -->
<!-- codex-review-state:v1 {"code_review":{"commit_sha":"1111111111111111111111111111111111111111","has_any_findings":false,"has_unresolved_findings":false,"status":"completed"},"security_review":{"commit_sha":null,"has_any_findings":null,"has_unresolved_findings":null,"status":null}} -->
```

Inspect finding flags and actionable inline comments before declaring the requested review satisfied. A terminal review with findings is not a no-findings pass: resolve actionable findings and any explicit re-review requirement through the existing review workflow. An unresolved finding remains a gate even if another comment sounds favorable. Formal reviews also need author, current-head, and finding checks. Re-read the PR head before relying on the result; a changed head makes the old result stale and requires a fresh result when review is required.

Keep review scopes separate: code-review completion does not prove security-review completion, approving GitHub review, CI success, or permission to merge. Follow the existing authorized merge path only after its other gates pass.

### Recover From Acknowledged Reviews That Remain Running

After repeated context-appropriate observation windows without progress, inspect the intended head, current canonical summary/receipts, formal reviews, and inline findings before choosing another action. Distinguish a trusted current-head summary still reporting `running` from acknowledgement alone, terminal completion, stale-head results, and unavailable or ambiguous evidence. Do not restart the same long wait without a new decision.

- **Continue waiting** when there is useful progress or the maintainer chooses to wait; preserve that choice and use another bounded observation window. There is no fixed global deadline.
- **Make one fresh request** when inspection establishes persistent nonterminal current-head state without progress, eligibility remains satisfied, and the maintainer has not directed waiting only. Publish one exact `@codex review` request under the existing review authorization, verify its acknowledgement, and then observe for a current-head terminal result. Record the prior state and new request so this does not become a repeated-request loop. A later completion does not prove the fresh request caused recovery.
- **Report the unfulfilled gate for maintainer direction** when evidence is inaccessible/ambiguous, the fresh request is unacknowledged or remains nonterminal after bounded observation, or no justified next action remains. Name the missing evidence and attempted path; do not diagnose a service defect from elapsed time alone.

Waiving a separately required external approval does not waive a requested Codex review unless the maintainer explicitly says so. A pending review has not passed. Do not change model/provider defaults as recovery.

### Representative Decisions

Assume the intended head is unchanged unless noted; all comment-based completion cases require the trusted-author and complete-evidence checks above.

| Observed Evidence                                                                                                        | Decision                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Formal reviews `[]`; current-head v1 summary says completed with both finding flags false; no actionable inline findings | Code review completed with no findings; do not keep waiting on the empty Reviews API.                          |
| Eyes acknowledgement only                                                                                                | Acknowledged, not completed; observe in bounded intervals.                                                     |
| Repeated windows; trusted current-head summary still running; no new findings or progress                                | Apply the recovery decision, not an automatic retry loop or guessed pass; preserve a maintainer's wait choice. |
| Completed result names an older head                                                                                     | Stale; obtain the required current-head review.                                                                |
| Current-head completed summary reports unresolved findings, or actionable inline findings remain                         | Terminal result, but review gate unresolved; address findings and required re-review.                          |
| Human copies a valid-looking completed marker                                                                            | Untrusted result; completion unverified.                                                                       |
| Current-head code review completed; security review fields are null                                                      | Code review only; security review remains unverified.                                                          |
| Unknown marker version, missing commit, conflicting summary/receipt, or an API page cannot be read                       | Completion unverified; obtain the missing evidence or report the unfulfilled gate.                             |

## GitHub Actions Matrix Fail-Fast

Keep GitHub Actions matrix jobs fail-fast, using the default behavior. Do not set `fail-fast: false` as a routine diagnostic convenience: continuing sibling jobs after one matrix job fails consumes additional runner credits. Change this only when a specific, accepted requirement calls for the remaining matrix jobs to complete; do not treat that exception as a blanket policy change.

## Routine Maintenance on Upstream Pull Requests

When an existing upstream PR needs routine maintenance, such as a rebase to resolve conflicts, keep the work on that PR. Identify the owner, current target branch, and remote head. If public communication on that PR is authorized, ask its owner for the specific change there instead of opening a competing fork PR or editing the owner's branch. For private-only review or without authorization to post, report the suggested action privately and make no remote write. A replacement PR is a separate scope and authorization decision.

An owner's reply saying the work is done is not proof of a change. Re-read the original PR's live state, target/base and head SHA. Resume review of the maintenance result only after the remote head has changed as intended, and assess the new revision against the current base rather than carrying forward the old verdict.

**Example:** An open upstream PR conflicts with its current target. With posting authorized, ask the author on that PR to rebase onto the target and resolve the conflict. If they reply “Rebased” but the host still shows the old head, keep the maintenance result unconfirmed. If the head changes and the conflict is resolved, continue review on that revision. For the same conflict in private-only review, make no public request or duplicate PR.

## Upstream Issue Participation

Read the main issue and current discussion before commenting. Keep upstream issue comments brief and human: add only new evidence or useful context, such as a distinct reproduction or an observed constraint, rather than restating the report. Link supporting detail when needed instead of repeating a long report.

Defect ownership and permission to write are separate prerequisites. Before proposing an upstream bug report or recurrence comment, establish with a focused reproduction, source trace, or equivalent evidence that the defect is in the third-party project rather than our application, configuration, prompts, plugins, or integration. A similar issue upstream is not proof that a new symptom is caused by upstream code. Route a confirmed local defect to its owning project or user-controlled tracker; keep an unisolated integration finding user-owned until attribution is established. Only participate upstream when the defect is attributable to that project and the write is authorized. If repository-write authorization or the boundary is unclear, confirm it once before writing; a blocked or unclear write is not permission to retry.

Examples:

- An application, configuration, custom-prompt, or plugin defect stays with that code's owning repository, even if a related upstream issue exists.
- An integration symptom with no focused reproduction or source trace stays user-owned; do not report it upstream merely because a similar issue exists there.
- A focused reproduction or source trace isolates a defect in third-party code: an upstream report or useful recurrence comment is appropriate only when writing to that repository is authorized.

For agreement without additional information, use a `+1` reaction on the main issue rather than a comment. If the same actor has already reacted, do not add a duplicate reaction. Existing repository-write authorization still applies to comments and reactions; agreement is not permission to write to an external repository.

### Reader-Focused Feature Requests

Before drafting, identify the capability the receiving project would need to provide. If its current interface already supports the outcome and only the caller's implementation needs to change, keep the work with the caller.

Before publishing an upstream feature request or follow-up, draft for the receiving maintainer: lead with the user's problem, the requested behavior, and its benefit. Explain relevant plugin/integration behavior in ordinary language and retain technical details that help decide or implement the request. The request must stand on its own without internal project-issue links supplying the explanation; cite directly useful public API or reproduction evidence when needed.

For an existing request, add the missing behavior or acceptance example rather than replaying its history. Remove process reports, defensive disclaimers, and unexplained jargon, not material uncertainty, reproduction details, or safety limits. Review the actual proposed text from the recipient's perspective under [Reader-Focused Publication](../../examples/reader-focused-publication.md#upstream-feature-requests), not just a checklist. This writing guidance does not authorize upstream publication or assert upstream defect ownership.

### Refiling a Declined Upstream Feature

Read the original issue and its closure rationale before proposing another issue. A new title or narrower restatement is not new evidence. Keep it unfiled unless a working plugin implementation or workaround provides material evidence that addresses the reason for declining. Explain what works today, what native support would replace, and the concrete benefit; cite the prior decision so the receiving maintainer can see what changed.

If a shipped solution is useful to readers of the old issue, a brief link there may be enough instead of a new request. Post that link only when it adds useful information and the upstream write is authorized. Meeting the evidence threshold makes a proposal worth considering; it never authorizes filing or commenting.

**Example:** If a request for built-in export routing was declined because no working use case was shown, renaming it “Add an Export Folder Option” does not justify refiling. A shipped plugin that reliably writes scheduled exports to a chosen directory, but requires a maintained command wrapper, supplies a concrete case: explain how native routing would replace that wrapper. If the original rationale still stands, keep the new issue unfiled even with a working plugin.

## Metadata Updates

For issue or pull request body/title changes, prefer the high-level commands and verify with `gh issue view` or `gh pr view`:

```bash
(
  set -e
  body_file="$(mktemp "${TMPDIR:-/tmp}/github-body.XXXXXXXXXX")"
  trap 'rm -f -- "$body_file"' EXIT
  cat >"$body_file" <<'EOF'
Updated Markdown body.
EOF
  gh issue edit <number> --body-file "$body_file"
  gh issue edit <number> --title "New Title"
  gh issue view <number> --json title,body,state,url
  gh pr edit <number> --body-file "$body_file"
  gh pr edit <number> --title "New Title"
  gh pr view <number> --json title,body,state,isDraft,url
)
```

## REST Fallback for Pull Request Metadata

`gh pr edit` may fail while querying the deprecated `repository.pullRequest.projectCards` GraphQL field. Keep Markdown in a file, build a JSON request body from that file, and use the REST endpoint instead:

```bash
(
  set -e
  repo=OWNER/REPO
  number=NUMBER
  authoring_dir="$(mktemp -d "${TMPDIR:-/tmp}/github-pr-patch.XXXXXXXXXX")"
  trap 'rm -rf -- "$authoring_dir"' EXIT
  cat >"$authoring_dir/pr-body.md" <<'EOF'
Updated pull request body.
EOF
  jq -n --rawfile body "$authoring_dir/pr-body.md" '{body: $body}' >"$authoring_dir/pr-patch.json"
  gh api -X PATCH "repos/$repo/pulls/$number" --input "$authoring_dir/pr-patch.json" --silent
  gh api "repos/$repo/pulls/$number" >"$authoring_dir/pr-readback.json"
  jq -ec --argjson number "$number" --rawfile body "$authoring_dir/pr-body.md" '
    if .number == $number and .body == $body then {number, html_url, verified: true}
    else error("PR body readback did not match") end
  ' "$authoring_dir/pr-readback.json"
)
```

Use the same `gh api -X PATCH` endpoint with `{title: "New Title"}` for title updates and compare the resulting title in a fresh `GET`. Report success only after confirming the intended fields and any preservation requirements, not from the mutation response. If the write result is uncertain or the readback is missing or differs, inspect the live fields before retrying. Do not pass shell-sensitive Markdown inline.

## Automated Ready Transitions

The documented [`gh pr ready`](https://cli.github.com/manual/gh_pr_ready) interface has no expected-head/CAS flag. For an authorized automated readiness gate, read the exact PR identity, open/draft state, and verified head immediately before transitioning, then freshly verify that it remains open, ready, and on that verified head. These checks detect observed races; they do not make the transition atomic.

If the attempted transition or its postcheck fails or is uncertain—including a lost mutation response or changed head—compensate with `gh pr ready <number> --repo OWNER/REPO --undo`, then freshly read back `state` and `isDraft` to confirm `OPEN` and draft. Preserve and surface the original failure and any restoration/readback failure separately; if draft restoration cannot be confirmed, stop and name the manual remediation needed. Do not report readiness success or silently retry on the new head. This applies to authorized automation, not permission to change an intentionally draft or otherwise unrelated PR.

## Pull Request File Viewed State

For the explicitly requested, finding-free [selected-file review mode](../workflows/code-review-workflow.md#optional-selected-file-pr-review-and-viewed-state), GitHub GraphQL supports `markFileAsViewed(input: MarkFileAsViewedInput!)` and `unmarkFileAsViewed(input: UnmarkFileAsViewedInput!)`. Both inputs require `pullRequestId: ID!` and the exact relative `path: String!`; `clientMutationId` is optional. Confirm the authenticated viewer, query `headRefOid`, and resolve each exact selected path through the paginated `files` connection, reading `viewerViewedState`.

State is viewer-specific: `VIEWED` means marked viewed, `UNVIEWED` means not marked, and `DISMISSED` means new changes since it was viewed. Immediately before marking, require the current head to equal the reviewed OID. After mutation, freshly query both head and exact-path state; only the same reviewed OID with `VIEWED` confirms the observed result. A different head, unresolved path, or failed/incomplete readback does not confirm success.

The mutation has no expected-head input: pre-write and post-write queries detect observed head changes but cannot make this an atomic revision-pinned operation or guarantee future head stability. Report a mismatch separately and review the changed revision before another attempt. Do not infer approval, merge readiness, or authority to mark other paths. See the [GitHub GraphQL pull request reference](https://docs.github.com/en/graphql/reference/pulls) for these inputs, `PullRequest.files`, `PullRequestChangedFile.path`/`viewerViewedState`, and `FileViewedState`.

### Opt-In Reviewed Files Helper

`github-reviewed-files` consumes only the caller's explicit, reviewed and sufficiently verified exact paths; it does not conduct review or produce review/test PASS. It never infers a repository, PR, viewer, head, or file selection from the checkout. Authenticate with the existing `gh auth login` session or existing `GH_TOKEN`/`GITHUB_TOKEN`; there is no helper-specific token configuration.

The installed command is on OMP's process PATH, not automatically the external terminal's PATH. In an external terminal with the standard OMP installation, replace `github-reviewed-files` below with `node "$HOME/.omp/plugins/node_modules/marlens-skills-rules-and-tools/bin/github-reviewed-files"`; adjust the package location if different.

```bash
# Read-only default: resolves the viewer, target/head and all paginated PR files.
github-reviewed-files --repo OWNER/REPOSITORY --pr NUMBER \
  --viewer LOGIN --head FULL_40_CHARACTER_REVIEWED_OID \
  --path 'src/reviewed-file.js' --path 'removed test.js'

# Only after actual review/verification and explicit approval of these exact paths:
github-reviewed-files --repo OWNER/REPOSITORY --pr NUMBER \
  --viewer LOGIN --head FULL_40_CHARACTER_REVIEWED_OID \
  --path 'src/reviewed-file.js' --path 'removed test.js' --mark-viewed
```

Repeat `--path` for every approved repository-relative path, quoting shell-sensitive names. Use `--path=--fixture.js` for a literal path beginning with `--`. Paths are literal and case-sensitive, including removed files; no local file existence is required. The helper does not expand globs, select all files, guess rename aliases, unmark files, approve reviews, or merge PRs. `--dry-run` is an explicit spelling of the default read-only mode and cannot be combined with `--mark-viewed`.

Before any write, the helper validates the authenticated viewer, repository/PR identity, full reviewed OID, complete file counts/pagination, and every requested exact path. Missing/duplicate/ambiguous paths, incomplete or errored reads, unexpected identity, or unexpected head reject the whole preflight without mutation. Already-Viewed paths are preserved. Immediately before each necessary mutation it rereads the expected head and complete path set, then freshly rereads head and paths afterward. Only matching-head `VIEWED` confirms that file's marker. Unrelated paths are never mutated.

The JSON result includes the resolved viewer, target, observed head, total file count, and each requested path's state and proposed action after successful preflight. Outcomes distinguish `wouldMark`, `alreadyViewed`, `newlyMarked`, `rejected`, `failed`, `unconfirmed`, `race`, and `notAttempted`. `mutationAttempted` and `mutationMayHaveSucceeded` disclose writes whose response or readback was lost. A lost mutation response may still be confirmed by fresh same-head `VIEWED`, with `mutationError` retained. A failed/incomplete readback, non-Viewed readback, or detected head race stops further writes; prior confirmed changes remain disclosed, with no implied rollback. An initial race rejects preflight; a later race is a per-file outcome. Retry only the same expressly approved paths and reviewed OID after resolving the reported problem; a changed revision requires renewed review.

Each reported `state` is an observation, not a promise of current/future stability: `stateSource` identifies `preflight`, `preMutation`, or `readback`. A race or failed readback leaves the last available observation in place; consult the per-file outcome and mutation flags instead of treating that older state as confirmation.

Exit `0` means complete dry-run inspection or confirmed selected markers, **not review/test PASS**. Exit `1` means authentication/API rejection or a partial, stopped, failed, raced, or unconfirmed operation. Invalid/missing/unknown arguments exit `2` with usage; `--help` alone exits `0` without authentication. Operational preflight/partial results are JSON on stdout; argument/authentication errors are on stderr. Mutation has no expected-head condition: these pre/post checks are not revision-atomic and cannot prevent an intervening head race or guarantee future stability. The helper never automatically unmarks after a race.

## Review Comment Thread Actions

For this repository, use local script helpers before touching write-sensitive GitHub APIs:

```bash
github-review-thread upvote   --repo OWNER/REPOSITORY --comment-id COMMENT_ID
github-review-thread downvote --repo OWNER/REPOSITORY --comment-id COMMENT_ID
github-review-thread reply    --repo OWNER/REPOSITORY --pr NUMBER --comment-id COMMENT_ID --body-file PATH

# accepted/addressed inline comment
github-review-thread resolve --repo OWNER/REPOSITORY --pr NUMBER --comment-id COMMENT_ID --reaction +1
# rejected/not-applicable inline comment
github-review-thread resolve --repo OWNER/REPOSITORY --pr NUMBER --comment-id COMMENT_ID --reaction -1

```

The gated `resolve --reaction +1|-1` action maps the comment to its review thread, establishes and verifies the actor’s expected reaction before resolving, and performs a final check of both the reaction and `reviewThread.isResolved`. A resolved thread without that reaction is incomplete.

Never pass Markdown through inline `--body`; the shell evaluates backticks and `$()` before the CLI receives the argument. Write the exact text to a file and pass `--body-file`:

```bash
(
  set -e
  reply_file="$(mktemp "${TMPDIR:-/tmp}/github-review-reply.XXXXXXXXXX")"
  trap 'rm -f -- "$reply_file"' EXIT
  cat >"$reply_file" <<'EOF'
Addressed in <commit-hash>: <specific fix>.
EOF
  github-review-thread reply --repo OWNER/REPOSITORY --pr NUMBER --comment-id COMMENT_ID --body-file "$reply_file"
)
```

The helper rejects inline `--body` for replies. Use the same file-based pattern for `gh issue` and `gh pr` body/comment writes.

Use `--dry-run` for a JSON plan preview.

## Review Helper Package Boundary

The review helper is part of this repository's OMP plugin/package artifact. Its GitHub API calls are grouped behind the exported `GitHubReviewIntegration`; the CLI remains the user-facing surface. Do not create a separate gem/npm package or add Octokit/`gh api` transport until a second consumer needs the integration or it must be versioned independently.

## Screenshot Attachments

On GitHub.com, [GitHub CLI attachments](https://cli.github.com/manual/gh_pr_edit) can publish local images with an authenticated user account and repository write access. The [screenshot workflow](../workflows/upload-pr-screenshots-workflow.md#publish-with-github-cli) previews the exact files and reconciles the saved body; a nonzero exit can still mean a partial write. `gh api` can edit Markdown but is not the attachment uploader.

The CLI login does not authenticate a separate browser. Choose the workflow's Firefox route only when authorized; neither its disposable profile nor the target PR URL restricts the account's permissions. Do not transfer cookies or export a token to a browser extension.
