# Engineering Techniques Reference

Use this reference for durable implementation background that is too specific for a global rule and too cross-cutting for one workflow. Keep executable procedures in workflows; the cited product examples are evidence, not shared schemas or requirements.

## Evidence Status and Limits

- **Established technique:** an observed implementation or review outcome that is reusable across projects.
- **Upstream limitation:** a source-verified absence of a safe public capability. It documents the current boundary; it does not require a workaround.
- **Speculative extension:** a new API, helper, or policy not supported by the cited evidence. Do not present it as established guidance until its contract and verification exist.

## Long-Lived Local History

For local histories that accumulate across runs, including analytics, prefer a suitable store the project already manages, or SQLite when the history belongs on the local machine. Avoid indefinitely accumulating JSON files. A managed store can support indexed reads and transactional updates without scanning a directory or rewriting an entire history. JSON is still a good fit for settings, interchange, snapshots, and small histories with an enforced bound when a database would add more work than it saves.

Choose and document what to keep and for how long or how many records, based on actual consumers and applicable data policies. Name the owner and the normal lifecycle path that prunes automatically, such as writes, startup, or a scheduled cleanup. Storage choice alone does not enforce retention. Use deterministic tests that trigger the real cleanup path with a controlled clock or record count. Check that expired or excess records disappear, records at the documented boundary behave as promised, and records that should survive are still readable.

When you encounter an indefinitely growing JSON history in another project, proactively recommend a migration even if it is outside the current change. Cite the writer, readers, and missing or ineffective retention; report measured growth or query cost only if observed. Explain what an existing managed store or SQLite would improve and what it would cost in dependencies, schema maintenance, or preserving existing records. Suggest a separate scoped upgrade rather than changing the store, moving or deleting data, or filing downstream work without authorization.

For example, a timing history that writes a JSON file per run and scans all records to answer “last 30 days” with no pruning is a migration candidate. A small last-run snapshot that is replaced on each run is not.

Follow binding project-local requirements and preserve any required history or export format. The storage recommendation does not authorize changing retention promises or data handling.

## Safe Worktree Cleanup in Dockerized Projects

Before cleanup, verify the target branch, pull request, worktree owner, and local changes. Preserve the primary checkout and untracked files outside the authorized disposal scope.

Use the target project's documented wrapper to stop only services belonging to the target worktree. Remove only explicitly allowlisted Docker-owned generated artifacts from inside those project containers; do not use host-side ownership guesses to delete source or user files.

Before deleting the worktree or its configuration, capture its exact Compose project identity and inventory its containers, volumes, networks, and worktree-specific image tags. Establish ownership from the project configuration and resource metadata, including `com.docker.compose.project` labels; a matching label alone does not prove that data is disposable.

Use the documented wrapper with that exact project selected for service/database cleanup. Normal delivery or wrap-up authorizes removal of verified disposable task resources under [Worktree and Branch Cleanup](../workflows/feature-workflow.md#worktree-and-branch-cleanup); no separate disposal prompt is needed for that case. Include owned disposable database/search volumes and task-local bind-mounted data after checking their contents and purpose. Preserve explicit retention/read-only instructions, unrelated user development data, shared/external volumes, and genuinely uncertain ownership/data; record intentional retention and its reason. Do not create unwanted backups or make `down --volumes` a blanket default.

Remove only obsolete worktree-specific image tags when safe; preserve shared tags/layers. Do not use global image, volume, or system pruning. Verify the final inventory by the captured exact project labels/identities, and report retained Docker resources and their reasons separately from successful Git/filesystem cleanup.

`git worktree remove` can remove registry metadata while leaving the directory behind. Re-check the worktree registry before treating a remaining directory as orphaned, then verify the target directory, worktree list, branch state, and primary checkout after cleanup.

## GitHub Asynchronous Merge for PR Stacks

First detect a native stacked pull request or the standard merge endpoint's stacked-merge rejection; ordinary pull requests use the normal merge path. Read current stack membership, order, heads, and bases before selecting a target: the asynchronous operation includes **all open downstack PRs**, not only the numbered PR. Authorize that exact merge scope and verify its applicable review/check gates; permission for one PR is not permission to merge a higher child and its downstack.

Under the [GitHub REST API version 2026-03-10 contract](https://docs.github.com/en/rest/pulls/pulls?apiVersion=2026-03-10#merge-a-pull-request-asynchronously), submit `PUT /repos/{owner}/{repo}/pulls/{pull_number}/merge-async` with `sha` set to the exact reviewed head and the authorized merge method/action. Default rule enforcement remains in place. Only an explicitly requested, actor-permitted bypass may use `merge_action: "direct_merge"` and the JSON boolean `bypass_rules: true` (with `gh api`, typed `-F bypass_rules=true`, not string-valued `-f`). A CLI/admin rejection does not authorize bypass or a broader stack merge.

For a `pending` operation, poll `GET /repos/{owner}/{repo}/pulls/{pull_number}/merge-async/{uuid}` using its `details.uuid` to a terminal status with a bounded timeout. An existing-operation `409` is not a new acceptance: inspect its expected head and merge options before following its UUID. `enqueued` confirms queue entry, not merge completion; `failed`, timeout, unexpected head change, or uncertain status never establishes a successful merge.

Independently re-read every affected PR after reported merge success, confirming merged state, merge commit, and base branch; fetch and inspect the corresponding remote refs before deleting agent-owned branches. Reconcile stack retargeting and preserve unaffected open/draft children. Operation acceptance or polling alone is not final-state evidence.

## Keyed Frontend Request Coalescing

Time-window request aggregation shares one equivalent operation; it is not response caching. Define equivalence with a canonical argument key, not a hash that can collide or hide argument normalization.

Return independently owned fulfilled values to consumers when the value is mutable. Mutations that invalidate the repeated-GET assumption need targeted invalidation for the affected canonical key.

Caller-owned `AbortSignal` handling is a separate cancellation policy. Decide whether an individual caller stops only its own delivery or the shared operation; do not accidentally encode that choice in the aggregation key.

## Request Cancellation Boundaries

For request-owned cancellable work, carry the same request signal through controllers, direct query/count calls, downstream services, and the actual supported network/database I/O boundary. When cancellation is a required service contract, migrate every caller; do not hide missing propagation with an optional signal or no-op default. Accepting a signal in a wrapper or racing its promise does not prove the underlying work stops. Check the installed transport/ORM version's public contract; preserve transaction and connection ownership when it lacks cancellation support rather than inventing a private hook. For example, [Node.js HTTP cancellation](https://nodejs.org/api/http.html#httprequesturl-options-callback) documents `AbortSignal` handling at the request boundary; it does not establish ORM query support.

Recognize genuine request cancellation before the controller's ordinary catch logging and error-response path. If the request transport has ended, exit without an ordinary application-error log or response attempt. `headersSent` alone is not a cancellation classifier. Do not broadly suppress unrelated errors because a signal happens to be aborted, classify every timeout as cancellation, or return successful data for cancelled work. Preserve the existing error path when the failure is not request cancellation, and the application's explicit timeout response contract when the transport remains usable.

Include final ORM/cache writes in the audit: decide whether they remain cancellable or intentionally complete after abort, with ownership and consistency preserved. Cancellation does not prove a write was rolled back or never applied.

When the existing UI design owns a request timeout, bind it to request identity/sequence rather than only loading state or filter values. Clear the replaced request's timer, give its replacement a full fresh deadline, and prevent stale timeout/completion callbacks from affecting the replacement. This does not require adding timers to every request or choosing a universal deadline.

Focused proof should distinguish real transport abort from ordinary failures, confirm signal identity at direct and downstream I/O, and account for the final-write policy. For an existing timeout design, cover a same-input replacement receiving its full deadline and an old timer/completion being unable to affect it; unchanged loading/filter state must not conceal a missing reset.

### Justifying a Timeout Budget

Decide first whether the operation needs its own timeout: identify the wait the caller needs bounded, what stays occupied while it waits, and any independently enforced deadline that already bounds it. Then justify the duration for that stage. Distinguish a client's response wait from connection acquisition, lock wait, and server execution. Compare the current and proposed budgets against representative timings for the stage under normal and busy conditions, the cost of cutting off useful work, and the time left before any outer deadline. If evidence is missing, say why the tradeoff is acceptable provisionally and what observation would change it. Keeping an inherited default can avoid an unsupported change; it does not validate the number.

- **Repeatable read:** Compare shorter and longer budgets against the observed response times. A shorter wait lets the user recover sooner but may reject reads that would have completed; a longer wait keeps the caller pending and may occupy capacity longer. Only credit early release of downstream resources when cancellation actually reaches them.
- **Synchronous write holding a lock:** Separate the caller's waiting budget from the server's lock and transaction limits. Increasing only the client duration does not extend a shorter server deadline, and decreasing it does not by itself release the lock. A timed-out write may already have committed. Reconcile the outcome or use the existing safe retry contract rather than assuming rollback and submitting again.

## Real Async Runtime Barriers in Integration Tests

Synchronize against an observable runtime condition, not a guessed delay. Keep bounded polling and diagnostics in stable test support, then wait for the condition that proves the system reached the intended lifecycle point.

Use a unique marker per test so parallel execution cannot satisfy another test's barrier. The marker belongs in the observed request, query, job, or other runtime record—not only in test-process memory.

## Debug Traces and Operational Logs

Before adding suppression across tests, ask whether operators need the message at the ordinary logging level. When successful lifecycle activity is useful only while troubleshooting, keep it at debug and remove redundant routine test filters. For example, successful listener registration and removal counts can stay visible at debug while a failure to register remains at error.

Preserve normal-level events that operators rely on and keep genuine failures at the appropriate severity. If a test deliberately triggers a failure, [match that expected diagnostic in the scenario](code-organization-reference.md#scenario-oriented-verification) rather than lowering its severity or suppressing unrelated errors.

## Background Job Diagnostics

Reduce redundant event emission separately from diagnostic content. When reducing job-log noise, preserve useful existing serialized job arguments on retained completion events; a request to avoid duplicate messages does not by itself authorize removing that context or switching to failure-only logging. If a removed duplicate event carries unique useful context, retain that permitted context in the surviving event rather than losing it.

For existing completion and failure callbacks whose `serializedArguments` already satisfy the project's disclosure policy, retain the completion call:

```typescript
logger.info("Job completed", { jobId, data: serializedArguments })
```

In the existing failure callback, consolidate duplicate failure reports into one event retaining useful permitted context. Here `safeErrorDetails` contains only fields approved for the log sink:

```typescript
logger.error("Job failed", {
  jobId,
  error: safeErrorDetails,
  data: serializedArguments,
})
```

These are separate callback excerpts, not two events to emit for every outcome. Use the actual existing logger API, messages, fields, severity, and lifecycle points; preserve error identity/propagation and job behavior. Do not introduce new events or a logging framework for this preference.

This is not permission to log every raw payload, credentials, tokens, personal data, or otherwise restricted content. Preserve existing sanitization, redaction, retention limits, and stronger security policies; serialized does not mean safe. Separately authorized payload changes remain valid. Preserve useful permitted diagnostics, not unsafe data merely because it was previously logged.

Keep user-visible job status distinct from this diagnostic event under [Internal Errors, Public Messages, and Logs](operations-and-control-flow-reference.md#internal-errors-public-messages-and-logs).

## Intermediary Responses to JSON Requests

Classify responses at the HTTP transport boundary before consuming expected JSON, on both successful and rejected statuses. Inventory authenticated and public routes, startup, health/status, and release-note consumers; a `/api` prefix does not identify every JSON request. Preserve intentionally requested downloads and other non-JSON contracts.

Recognize a Cloudflare challenge only when `cf-mitigated` is exactly `challenge`; the documented challenge response is HTML regardless of requested resource type. A 403, `server: cloudflare`, or Ray ID alone is insufficient. Other unexpected HTML must fail visibly through the existing application-error path without retaining or displaying its body. Preserve ordinary JSON authentication, permission/validation, cancellation, transport, and unknown-error semantics; neither HTML nor JSON parse failure may masquerade as successful data.

Recover at the UI boundary through the existing application/framework error path. Preserve safely loaded forms or drafts where feasible, and offer an explicit reload or normal-browser verification route with an unsaved-changes warning. Startup failure must reach a terminal recovery state rather than an endless loader; protected views must not mount before account readiness. An interrupted response does not establish whether the origin applied a write: never automatically replay it. Check current server state before an explicit manual retry, and do not promise that reloading clears a challenge or block.

Trace awaited callbacks, catches, and rethrows before adding another error bus, interceptor subscription, or recovery channel. Background refreshes, detached editors, and socket/event listeners must forward synchronous exceptions and rejected listener promises through the existing boundary. Remove lifecycle-owned listeners on teardown so remounts do not duplicate requests or error delivery. Preserve intentionally synchronous callback contracts and intentional concurrency.

Use application-owned messages and safe minimal diagnostics, such as method, sanitized path, status, and Ray ID. Exclude credentials, cookies, query secrets, and response bodies from routine logs and support reports.

### Optional Diagnostic Previews

Metadata-only recovery is the simpler default; a diagnostic preview is not a baseline feature. If an evidenced product need warrants one, accept only bounded content from a marked challenge. Require acknowledgement followed by a separate reveal action, and keep a persistent trusted warning outside the preview.

Reuse a compatible existing sanitizer with the stricter preview-specific policy, not permissive defaults. Remove complete hidden, metadata, control, and media subtrees rather than exposing fallback text. Render sanitized content only in an inert opaque-origin sandbox with restrictive CSP and no referrer; permit no scripts, controls, navigation, or external resources. Sanitization does not make persuasive content trustworthy, and a static preview cannot complete verification or establish clearance.

The [Cloudflare marker contract](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/challenge-pages/detect-response/), merged [WRAP #699](https://github.com/icefoganalytics/wrap/pull/699) and [WRAP #718](https://github.com/icefoganalytics/wrap/pull/718), and [WRAP's recovery architecture](https://github.com/icefoganalytics/wrap/blob/fd3c59824e88158db86adad9e6591ff78502e801/docs/architecture/Docs%2C%20API%20Response%20Error%20Recovery%2C%202026-10-21.md) are design evidence, not a shared runtime or proof of another application's behavior. Preserve local architecture and protection policy; do not add automatic retries, weaken WAF/authentication, or copy an application's implementation wholesale.

## TypeScript Declaration Ownership and Loading

Keep library augmentations with their owning module. Expose real global augmentations through package-shaped `typeRoots` entries rather than an arbitrary declaration file that a runtime loader may miss.

Use explicit imported intersection types for local lifecycle contracts instead of widening ambient globals. Verify the owning TypeScript project and its lazy runtime entrypoints in addition to a full-project `tsc` check; editor and test compilation alone can miss runtime loader discovery.

## Evidence-Backed Upstream Limitations

Inspect the installed dependency source and version before proposing a private monkey patch. Record the missing public API, the unsafe alternatives considered, and the behavior intentionally preserved.

Prefer an existing upstream issue over filing a duplicate. A private field, a promise race that leaks later work, or a workaround that weakens a transaction or lifecycle invariant is not a safe substitute for an absent public API.

## Sources

- [GitHub REST API: Merge a Pull Request Asynchronously](https://docs.github.com/en/rest/pulls/pulls?apiVersion=2026-03-10#merge-a-pull-request-asynchronously) — request, polling, and terminal-status contract.
- [Issue #390](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/390) — curated cross-project evidence and acceptance boundary.
- [WRAP PR #583: Workflow Search Cancellation](https://github.com/icefoganalytics/wrap/pull/583) — request-coalescing review, runtime-barrier test, and declaration-loading evidence.
- [Sequelize issue #14247](https://github.com/sequelize/sequelize/issues/14247) — current query-cancellation limitation context.
