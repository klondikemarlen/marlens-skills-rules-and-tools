# Hands-Off Agentic Coding Workflow

Use when a user wants an agent to complete a feature or bug fix with minimal active steering.

## Intent

**WHY this workflow exists:** Hands-off coding fails when agents plan before understanding, skip proof, or stop at "looks done." This workflow makes autonomy depend on context, delegation, and runnable evidence.

**WHAT this workflow produces:** A verified outcome and scoped implementation path, with a bounded plan or context handoff only where needed, and final `PASS`/`FAIL`/`BLOCKED` evidence.

**Decision Rules:**

- Project-local issue, release, contribution, and setup docs win over this generic workflow.
- Before new implementation, apply [Checkout Selection](worktree-creation-workflow.md#checkout-selection): default to an appropriate separate worktree, reuse a registered continuation, and honor explicit checkout/boundary instructions. This applies outside feature-labeled work too; use the existing creation/setup procedure rather than duplicating it.
- When starting or resuming actual ticket work, apply [Ticket Lifecycle](feature-workflow.md#ticket-lifecycle) for the intended person's assignment and active-work status; reconcile the ticket again at review, merge, and delivery. Read-only triage does not claim ownership.
- Start from the success condition: name the desired behavior, invariant, or regression risk before planning or editing.
- Apply [Work Levels](#work-levels) first. For normal or rearchitecture work, establish the smallest verification path before implementation continues: targeted test, build/typecheck, browser scenario, fixture diff, or a documented `BLOCKED` reason.
- Prefer an established relevant suite when one exists. For a one-off tooling change without a relevant suite, use a focused disposable smoke check rather than creating a permanent bespoke runner or assertion API solely for that change; remove temporary scripts and recording fixtures afterward, and preserve reviewer-reproducible commands and truthful evidence. Keep permanent regression coverage when it fits established conventions, and intentionally establishing test infrastructure remains valid when it is accepted scope. Do not replace runnable behavioral proof with source-text assertions or inspection alone.
- Choose focused checks or a relevant affordable full suite under [Full-Suite Cost](#full-suite-cost), without a routine approval prompt. Preserve independently documented test/release gates; an `npm test` script alone does not mandate a full-suite run. Run an installed verifier only when its declared contract directly covers a changed acceptance criterion; a generic repository-hygiene check is not relevant merely because a source file changed, especially when a required test gate already exercises it. Record unrelated or already-covered verifiers as `N/A`, not `BLOCKED`. If a required relevant verifier is unavailable, record `BLOCKED` with the missing prerequisite.
- Use [Process](#process) to choose the execution shape, establish proof, iterate, and transfer context only when needed.
- For initial scope and follow-up priorities, use [Simple-First Delivery](#simple-first-delivery).
- For work requiring verification, report final evidence in `PASS`, `FAIL`, or `BLOCKED` terms. Quick tweaks use the stopping rule below; unrun checks are not a fabricated `PASS`.
- Keep this repo's role to workflow, rule, skill, and prompt assets. Do not build a task runner, dashboard, queue, or orchestration runtime here.
- For design-heavy tasks, run `docs/workflows/outcome-first-planning-workflow.md` before implementation planning.

## Work Levels

Choose the level for the **current request**, not the size or age of the original PR. The user can say “rearchitecture,” “normal work,” or “quick tweak”; equivalent plain-language requests work too. Default ordinary implementation to normal and recognize an obviously mechanical tweak without asking for a mode. An initial request is not automatically architectural. Keep normal code-quality and style standards at every level.

For material user-facing decisions at the selected level, use [Design Inspection](../../rules/solve-real-user-needs.md#design-inspection).

| Level              | Use It For                                                                                       | Work and Stop Condition                                                                                                                                                                                                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Rearchitecture** | The current design no longer fits; accepted changes to ownership, boundaries, or core contracts. | Use bounded outcome-first design, inspect affected callers and invariants, implement the coherent change, and exercise relevant integration and failure paths. Complete review of the affected design and applicable delivery gates, then stop. “Full effort” does not mean unrelated audits or exhaustive hypothetical cases. |
| **Normal**         | Features, bug fixes, and cleanup with meaningful behavior or integration risk.                   | Reuse established patterns, review the affected change, and run the smallest relevant behavioral check. Follow-up proof covers changed contracts and invalidated evidence, not an automatic whole-PR restart. Stop when that proof and applicable requested delivery gates are satisfied.                                      |
| **Quick tweak**    | A clear behavior-preserving local rename, declaration move, or minor mechanical restructuring.   | Read the necessary context and references before editing, make the complete requested change, and report it briefly. Do not initiate post-edit tests, lint, builds, verifier runs, repeated reads/diffs, a second review, or a “verify the verification” loop. No plan, delegation, or verification report is needed.          |

### Switching and Escalation

Move naturally from rearchitecture to normal cleanup to quick tweaks as the request narrows; move upward when the next request warrants it. Do not require a confirmation form, persistent mode setting, or classification announcement on every turn. State the reason briefly only when changing an explicitly requested quick tweak to normal.

Before a quick edit, resolve its actual scope using available context and symbol-aware references where needed. A rename must update all affected uses. A declaration move qualifies only when evaluation order, scope, initialization, and side effects stay unchanged. Unknown dynamic references, exported/public contract changes, persistence, authorization, concurrency, or altered control flow require normal work when they materially affect the requested change. A small diff is not proof of low risk; hypothetical risk alone is not a reason to inflate an understood edit.

For example, moving a pure local function declaration or renaming a local binding is a quick tweak; moving an initializer across a side effect or renaming a serialized field is normal work. Redesigning transaction ownership is rearchitecture. If an edit tool reports a failed or partial edit, repair that operation rather than claiming completion; this does not require a broader verification campaign.

### Follow-Ups and Delivery

During active implementation or PR feedback, investigate a specific concern even when the user phrases it as a question. If the evidence confirms an in-scope defect, fix it in the same turn at the applicable work level; don't stop at a recommendation or expand into adjacent cleanup. If the implementation is correct, explain why and leave it alone. An explicit review-only or no-edit request takes precedence.

For example, a maintainer asks, “Does this input type duplicate the model fields?” Inspect the declaration and its callers. If the input repeats fields that must track the model, derive those fields from the model and update the affected caller. If the input instead represents unvalidated wire data, explain why the separate type is correct. If asked to “check, but don’t edit,” report the finding without changing either type.

When the maintainer asks for a policy-level assurance, answer at the boundary that owns the guarantee. Identify the shared resource and its owner, trace its effective lifecycle (including abandoned work), and look for an enforced bound on aggregate use. Separate what is guaranteed today from gaps and proposed policy. Do not substitute a local fix for the assessment.

For example, “Can this staging cache keep growing?” is not answered by proving that each successful operation deletes its entry. That proves cleanup on completion, not that concurrent producers are bounded or that abandoned entries are reclaimed. If no aggregate limit or reclaim owner is established, report those gaps without changing the PR. A separately requested in-scope fix to delete entries on cancellation can still proceed; its proof covers cancellation cleanup, not the cache's aggregate bound.

For a scoped follow-up, treat paths the maintainer explicitly accepted as fixed inputs unless the maintainer revises that scope. Read their contracts and adapt the requested files to fit them; do not include incidental cleanup in accepted paths. If the fix cannot work within that boundary, explain which accepted path must change and why, and get the maintainer's approval before editing it. A GitHub Viewed marker is personal review progress, not acceptance or a limit on edit scope; follow the actual request regardless of marker state.

Reuse the existing ticket, actual PR head, registered worktree, accepted decisions, and valid evidence. A narrow follow-up does not create another issue, branch, worktree, design exercise, or release cycle merely because it edits code. A request to tweak code alone does not authorize merging or publishing it.

Normal fixups review the changed portion and affected contracts, rerunning only evidence invalidated by that change. Expand review to the whole affected design when the fix invalidates earlier architectural assumptions or a broader review is explicitly requested. Complete initial PR self-review remains part of delivery; do not repeat it from scratch after each mechanical correction.

The quick-tweak exemption concerns agent-initiated code verification, not authorization, safe editing, truthful remote-mutation readback, independently mandated CI, or explicit merge/release requirements. Do not disable automatic checks or claim skipped checks passed. When a required delivery gate actually applies, perform that gate without adding optional duplicates. A completed quick tweak can simply say what changed; if verification status is requested, say it was not run for the mechanical tweak, not `PASS` or `BLOCKED`.

These levels are guidance, not model selectors, reasoning-effort settings, or advisor scheduling controls. Keep configured providers, models, fallback routes, and final-yield advisor cadence unchanged. An independently scheduled advisor may require support in its owning runtime to consume request-level scope; do not claim this document disables it.

## Communication During Implementation

- **Actionable work:** Proceed with permitted implementation. Do not start or repeat policy discussion the user did not ask for.
- **Material blocker:** If a boundary prevents or materially narrows requested work, briefly name the affected action and the specific limit or missing prerequisite. Continue any independent permitted work and report what was completed separately from what remains blocked.
- **Direct question:** If the user asks about the boundary, answer directly within applicable limits. An explanation is not authorization to cross it.

This is a communication preference, not a change to permissions, approval requirements, or safety safeguards. Do not hide material blockers or risks, or imply that blocked work was completed.

For example, if an export fix and staging deployment are requested but deployment requires release-owner approval, say so briefly, then fix and test the export locally without repeating the rationale. Report: “Fixed and tested the export locally. Staging deployment is still awaiting release-owner approval.” If the user asks why approval is needed, explain that the project gates changes to the shared staging environment.

## Relative Capability Roles

Choose delegation by task requirements and observed results, using provider-neutral roles rather than permanent model-family ranks:

- **Lightweight:** bounded mechanical changes or data collection with an explicit procedure and little ambiguity.
- **General-purpose:** ordinary implementation with several interacting decisions and established patterns.
- **High-capability:** ambiguous causes, difficult invariants, or independent design/review judgment where deeper capability is relevant.

These are relative task-fit descriptions, not runtime aliases or an automatic router. Capability differs from thinking effort: raising reasoning effort on the current model can help a demanding task without selecting a different model, and a mechanical task does not become high-capability merely because it is large.

Keep concrete selectors and provider permissions with their configuration owners. A replaceable mapping example is: “For this bounded task, configured selector A performed mechanical renames reliably, B handled ordinary feature integration, and C resolved an ambiguous lifecycle race.” Record actual selectors, date, and observed evidence when making such a local mapping; reclassifying/replacing A, B, or C does not change these delegation criteria. Do not assume a model family has a permanent rank.

Honor explicit session choices and existing provider authorization. Capability fit never authorizes another provider, silently changes model assignments/routing/fallbacks, or overrides configured role ownership. Inspect the actual configured selectors when a task legitimately requires selection; this guidance creates no configuration changes.

For new authorization grants or handoffs, apply [Least Privilege and Continuing Authority](../references/authorization-preview-reference.md#least-privilege-and-continuing-authority): inspect effective scope before consent, prefer bounded action-specific authority, and do not reacquire revoked access or silently expand task approval into reusable grants. Reuse already approved access within its accepted scope without routine duplicate prompts.

## Full-Suite Cost

Use focused checks for changed behavior; run a relevant affordable full suite when useful or independently required, without a separate approval prompt. Base restrictions on known local-development cost, not repository ownership or the command name. Reuse documented or recently observed timings; do not add recurring cost audits or run a full suite merely to benchmark it. An `npm test` script alone does not create a mandatory full-suite gate.

Do not automatically launch a full suite known to be too heavy for local development. Use focused local tests and observe existing CI instead; request explicit direction only when an expensive full run is actually needed, including a manually dispatched remote run. Routine release-workflow language does not authorize that expensive launch. WRAP is the currently identified example: the maintainer reports five roughly 15-minute CI shards or about an hour locally. This does not classify all Ice Fog Analytics or personal projects as expensive.

Preserve project wrappers, independently required release checks, and automatic CI. If an independently required expensive run lacks permission, name the unrun prerequisite and request direction rather than silently waiving it or claiming it passed. Otherwise continue with relevant verification without a repeated permission check. Do not disable CI to evade a required gate.

### Full-Suite Attempt Budget

Budget 1–5 full-suite CI attempts per applicable PR, targeting one at review readiness—not five as a quota or a minimum run for documentation-only changes with no applicable suite. Count readiness-triggered launches, manual full-suite dispatches, failed/cancelled launches, and rerun attempts across the PR. A workflow run's matrix shards are one attempt, not separate attempts. Inspect existing run history and attempt numbers before another launch; keep the count in the existing evidence location, not a new accounting runtime.

Use focused checks during development, batch fixes, and reuse applicable queued, running, or successful current-head checks. Where the repository already provisions CI on readiness, finish focused local QA and self-review before initial readiness or restoring an agent-temporary draft; let that transition provision CI once. Do not manually dispatch first and then trigger the same-head checks again through readiness. Preserve intentional draft status; neither a full-suite completion ritual nor a desire to obtain CI authorizes making an intentionally draft PR ready.

Reserve manual dispatch/rerun for an explicit maintainer request or a diagnosed CI failure needing another remote attempt. Inspect logs, address the cause, and verify it with focused checks first. Rerun only failed jobs when sufficient and still applicable; never rerun an old revision after pushing a fix. These attempts consume the same PR budget and remain subject to the expensive-run authorization above.

Before a sixth attempt, stop automatic launches and seek explicit maintainer direction. Do not waive required merge checks, disable triggers, or claim missing/failed/cancelled/stale checks passed to stay within budget. Respect project-local readiness, approval, and path-filter rules and preserve independently required release checks and automatic post-merge CI. This is agent guidance, not server-enforced accounting or a mandate to reconfigure workflow triggers.

## Simple-First Delivery

Deliver the smallest complete change that provides the requested user value. Apply [Solve Real User Needs](../../rules/solve-real-user-needs.md) before adding technical capabilities: future scale or extra robustness is not automatically part of the requested feature. Prove the core path, agreed requirements, and known material security or data-integrity risks; defer speculative edge cases, optional extensibility, and polish.

Ship small, coherent increments once their acceptance criteria and required checks pass. Prioritize follow-up from observed use, reported failures, and concrete risk instead of expanding scope before release; do not turn hypothetical improvements into automatic tickets or blockers. If an agreed requirement needs deferring, obtain explicit agreement rather than declaring unfinished work complete.

### Requirements Alignment Checkpoint

Run this checkpoint after the first runnable slice, when scope materially expands or a reviewer requests optional defenses, and before making the PR ready. Inspect the actual accumulated diff and observed behavior against the latest accepted user need, requirements, and non-goals—not just the original plan or passing checks. Identify both missing required behavior and agent-invented defensive requirements.

Apply [Solve Real User Needs](../../rules/solve-real-user-needs.md): check whether the problem is worth solving, belongs in this change, and is already covered before choosing a mechanism for the gap. Keep required behavior and safeguards. Defer unrelated work and correct owned scope drift without reverting other owners’ changes.

Before making a review correction in a shared component, compare the planned diff with the closest working precedent. A request to register a model-update event covers its registration and required callers, not transport startup, message parsing, or reconnection. A failure introduced by an optional redesign is a reason to revisit that redesign, not authority to extend it. If the narrow fix cannot preserve a binding requirement, explain the conflict and get scoped approval before broadening the change.

Reuse the issue, plan, or session evidence and labeled assumptions for material decisions; no new artifact, automatic backlog item, per-tool checklist, telemetry requirement, or numerical risk threshold is needed.

### Plan Reviewable PR Slices

Before implementing broad work, consider several focused PRs rather than one large patch. In the existing bounded plan, name each useful slice's outcome, implementation boundary, verification, and dependencies. Prefer coherent, safely mergeable increments with their required callers and tests; make dependent slices' merge order explicit.

Use the first consequential slice's review and QA feedback before extending its design across the remaining work. Merely partitioning an already-written patch does not provide that early feedback or establish reduced churn.

Recommend at most **30 changed files per PR** as a global reviewability default. Reassess the slice plan before broad implementation, as a PR approaches or grows beyond 30 files, when distinct responsibilities accumulate, and before readiness. Count each PR against its actual review base, including its tests, documentation, and supporting changes; a stacked child is reviewed against its immediate parent, not the cumulative trunk diff. A smaller file count is not proof that a PR is cohesive.

Prefer multiple cohesive GitHub stacked PRs for dependent slices; keep independent work in independent PRs rather than inventing dependencies. Follow [PR Size and Stack Planning](pull-request-management-workflow.md#pr-size-and-stack-planning) for stack creation, publication, native stack registration, and merge order; a stack keeps the overall task visible while each PR stays small. Treat 30 as a recommendation, not a hard gate: a uniform mechanical change may remain together, and coupled contract cutovers stay atomic when splitting would break intermediate states, introduce unused abstractions, or repeatedly rewrite the same contract. When a contract change would otherwise exceed the recommendation, prefer gradual deprecation over a permanent shim: ship a wrapper or adapter that defers to the old or new implementation, mark the old path deprecated, and name its removal as a later slice. Record a useful exception rationale in the existing plan or review discussion. Keep isolated fixes ceremony-free and all agreed requirements in scope; one finished slice does not complete the overall request.

Focused diffs can make change amplification and recurring change clusters easier to see. During slice review, inspect disproportionate fan-out, repeated coordinated edits, and duplicated policy; distinguish necessary cross-cutting changes from avoidable coupling. Use the existing [Domain Discovery Checkpoint](../references/code-organization-reference.md#domain-discovery-checkpoint) to investigate ownership and the smallest useful organization or abstraction change before extending that pattern. Churn alone does not justify an extraction or new folder, and smaller PRs are not evidence of a measured reduction in total churn.

## Process

1. Choose the current request's [Work Level](#work-levels):
   - **Quick tweak:** read the affected context, apply the complete mechanical edit, report it briefly, and stop. The verification steps below do not apply unless an independent required gate applies or concrete risk moves the request to normal.
   - **Normal:** inspect the affected boundary and use focused proof. Make a bounded plan only for unresolved decisions; reuse the existing issue and still-valid evidence.
   - **Rearchitecture:** establish the revised contracts and bounded design before implementation. For broad work, apply [Plan Reviewable PR Slices](#plan-reviewable-pr-slices).
2. Establish the outcome once for non-trivial work:
   - `Goal`: the user-visible outcome.
   - `Success condition`: the behavior, invariant, or regression risk that proves success.
   - `Evidence`: the smallest runnable check that can prove the success condition.
   - `Non-goals`: scope the user did not ask for.
   - Fill only gaps in the existing issue or plan; do not copy these fields into a second execution record.
3. Gate implementation on verification:
   - name the command or scenario before coding;
   - if no runnable evidence is reachable, record `BLOCKED` with the exact missing prerequisite before changing behavior.
   - when checking configuration prerequisites, use [Safe Configuration Diagnostics](#safe-configuration-diagnostics) rather than broad value dumps.
4. Delegate only where it buys coverage:
   - keep work inline when a separate agent would only repeat context gathering or perform a small local edit;
   - use independent substantial slices or a specific design, test, or review risk to justify delegation; do not require tester, reviewer, or competing-design agents merely because they are available;
   - use [Relative Capability Roles](#relative-capability-roles) for task fit without treating providers or concrete selectors as permanent capability tiers;
   - before transfer or resumption, provide the recipient's scope, ownership, relevant observed context, proof, remaining work, and next action;
   - preserve required self-review and repository review gates whether or not a separate reviewer is useful.
5. Implement the first runnable prototype:
   - before changing policy, use [Verify Existing Behavior Before Policy Changes](#verify-existing-behavior-before-policy-changes) to establish the actual gap; an already-satisfied request may need no production-policy diff.
   - reuse existing project patterns; for explicitly requested exact alignment, apply [Exact Reference Alignment](#exact-reference-alignment);
   - apply [Organization Before Authoring](#organization-before-authoring) when the change introduces or materially changes module ownership or data flow;
   - keep tests focused on one observable contract, assert real returned values/persisted records directly, and split independent outcomes rather than inventing assertion bundles. HTTP status and body together form one response contract; prefer a native or meaningful matcher such as [`toHaveHttpResponse`](../references/http-response-matcher-reference.md), and use two direct assertions only as a narrow, reasoned fallback where no suitable matcher exists and local policy permits it. Keep independent persistence effects separate. Preserve framework-native matchers and use [Assertion Quality Requires Review](../references/test-alignment-verifier-reference.md#assertion-quality-requires-review) for examples and verifier limits;
   - before adding or retaining permanent tests, apply [Scenario-Oriented Verification](../references/code-organization-reference.md#scenario-oriented-verification) to identify the uncovered user behavior or maintained invariant, existing consumer coverage, and setup/runtime/maintenance cost. Preserve cheap exhaustive utility tables and choose feature or lower-level coverage by the distinct risk protected, not one suite per source file;
   - for each authored or modified test file, use that same canonical Scenario-Oriented Verification owner to establish meaningful success and a relevant negative control, actual-subject filenames/`describe` scopes, and independent scenario ownership. Keep distinct causes and outcomes in separately named tests even when setup or assertions look alike; use tables when interchangeable inputs clarify one rule. Preserve native assertions;
   - when writing or changing spies or fakes, apply [Test Doubles](../references/code-organization-reference.md#test-doubles) to binding names, stateful mock baseline ownership, and the consumer's Act;
   - delete obsolete paths instead of adding compatibility shims;
   - avoid new abstractions, options, dependencies, or runtime machinery unless the current task needs them.
6. Exercise the proof and iterate:
   - run the predeclared check;
   - use its result to make the next smallest change; when it fails, fix the root cause and rerun the smallest failing check;
   - re-plan only when evidence invalidates the requested outcome, scope boundary, chosen approach, or verification path; ordinary test failures are iteration, not a new plan;
   - run broader checks only when the changed surface warrants them; apply [Full-Suite Cost](#full-suite-cost) without adding routine permission checks for affordable suites.
7. Preserve the required completion evidence in the session or existing designated record, including changed files and links, final `PASS`/`FAIL`/`BLOCKED` results, required review/QA and current-head checks, learner or tracker outcomes, and residual risks or missing prerequisites. Do not omit or relabel a required gate.
8. Give the user the relevant outcome, proof, link, or blocker. Choose useful details for the reader and destination; do not turn internal execution bookkeeping into a mandatory public schema or repeat evidence already available in the linked record or CI. If there is no useful reader-needed information beyond the existing record, do not add a separate public report. Honor any explicitly requested report format. Apply [Workflow Outputs and Publication](../references/guidance-precedence-reference.md#workflow-outputs-and-publication): this workflow specifies evidence to retain, not permission to publish.
   Apply [Concise Closeout](wrap-up-workflow.md#concise-closeout) when finishing; it owns final-response readiness and completion bookkeeping.

## Exact Reference Alignment

When the user designates an implementation as the exact pattern, inspect that actual source before authoring. Prefer copying the closest applicable file and adapting it rather than regenerating an approximation. General inspiration and ordinary nearby precedent do not require exact source fidelity.

Preserve the reference's naming structure, declaration order, whitespace, and line wrapping outside necessary adaptations. Apply resource renames consistently. Respect stronger local constraints and actual application contracts; do not copy unsupported APIs or unrelated features. Compare the adapted implementation directly with the reference before the first push, separating required contract differences from accidental stylistic drift. Formatter success alone does not prove fidelity.

For example, adapting a designated funding-period picker into a category picker may require category-specific names, resource fields, supported API calls, and different selection behavior. Keep the corresponding naming structure and unaffected layout; those adaptations do not authorize copying an unrelated chip menu. This applies within the requested change, not as a mandate to adopt WRAP across projects or rewrite unrelated files.

## Organization Before Authoring

Before implementing a change that introduces or materially changes module ownership or data flow, identify the operation, its existing owner, a comparable local implementation, and the values crossing each proposed boundary. Trace the affected caller-to-result path before adding a helper, service, include/hydration step, state store, or watcher. Name any behavior that does not fit the existing pattern and its actual owner using [Pattern Fit and Non-Fit](../references/operations-and-control-flow-reference.md#pattern-fit-and-non-fit); do not force the remainder into that pattern.

Sketch the primary responsibility of each proposed file, the feature's supported public operation/class, internal helpers, mutable-state lifetime, and dependency direction before writing the slice. Compare the existing standard-library/framework mechanism and installed libraries before bespoke infrastructure; screen a new dependency under [Libraries for Generic Mechanism](../references/code-organization-reference.md#libraries-for-generic-mechanism). Keep the sketch proportional to the decision, not a mandatory diagram or separate design document.

Keep these decisions in the existing plan or session, not a new checklist artifact. Reuse established rails when they fit; preserve a demonstrated exception, such as an ORM pagination limitation, with its concrete reason and behavior proof. A small local edit that does not change ownership or data flow follows [Work Levels](#work-levels), not an organization report.

When HTTP response ownership or recovery is in scope, apply [Intermediary Responses to JSON Requests](../references/engineering-techniques-reference.md#intermediary-responses-to-json-requests) to expected-JSON consumers, UI recovery, uncertain writes, event propagation, and optional-preview trust. Reuse the existing application boundaries rather than introducing a parallel recovery mechanism.

Choose [Execution Mode by Pattern Fit](outcome-first-planning-workflow.md#choose-execution-mode-by-pattern-fit) at this checkpoint. Plan known-fit work through its contracts and proof before coding; use short hypothesis-driven runnable iterations only for uncertain or model-breaking seams. Reassess the mode when evidence contradicts the assumed fit, not after accumulating patches or speculative planning.

During implementation, make the operation readable top-down, keep meaningful computed values inspectable, and give each side effect or state transition one visible owner. Follow [Human Readability](../references/code-organization-reference.md#human-readability), [Module Decomposition](../references/module-boundary-reference.md#module-decomposition), and [Service Orchestration Readability](../references/operations-and-control-flow-reference.md#service-orchestration-readability) rather than extracting by size or inventing parallel conventions.

Before the first push, trace the changed path again and compare new or materially reorganized files with relevant siblings: do their names, locations, exports, and contents describe the same responsibility? Check the actual caller and consumer contracts, not just formatting or passing tests. After accepted organization feedback, inspect equivalent occurrences across the in-scope PR while preserving unrelated code and the reference's per-file cleanup boundary.

After extraction, compare total ownership and navigation cost, not just the original file's length. Trace a normal call and a failure/cleanup path through the proposed public API. Reject chunk-named modules, exported implementation details, duplicated locks/caches, and cycles; retain a small cohesive module when a folder or facade adds no useful boundary. Apply [Feature-Level Public APIs](../references/code-organization-reference.md#feature-level-public-apis), with its explicit exceptions.

### Behavior-Preserving Refactors

Before moving or splitting code, identify the pre-refactor revision and the original source and test paths. Move or copy the actual methods and affected tests from that revision; change only what the new boundary requires, such as imports, ownership wiring, or setup that belongs to the old owner. Do not rebuild an equivalent implementation or test suite from memory.

Compare each destination directly with its source at the named revision, not just the latest intermediate rewrite. Preserve method structure and names, mappings, guard order and layout, test scenarios and suite scopes, and formatting outside the necessary adaptations. Explain differences by the boundary, binding project conventions (including required formatting), or an explicitly accepted redesign. Keep deliberate redesign distinguishable from the move so it can be reviewed against its own intent. Passing tests prove exercised behavior, not source fidelity.

## Verify Existing Behavior Before Policy Changes

For a review request that could change defaults, fallback behavior, precedence, or opt-outs:

1. Trace the accepted outcome through the existing branch, relevant callers, and selecting configuration. Distinguish a selection/catalog change from a missing policy implementation.
2. Name the actual behavioral gap. If the distinction is uncertain, run the smallest existing or throwaway scenario that separates the relevant paths; do not require a truth table or broad rerun for a mechanical edit.
3. If the current path already satisfies the request, preserve it and explain the source and observed result. Do not add stricter-looking gates, renamed helpers, or tests merely to bless an unrequested semantic change.
4. If the maintainer intends a genuine policy change, state the changed default, precedence, or opt-out contract and verify it explicitly. Resolve ambiguous intent from source, the issue, and maintainer review instead of inferring a stricter default.

For example, removing an event from a configuration catalog may select an existing unconditional default branch. A small scenario with disabled global settings and empty channel selection can show that the original path already delivers. Retire the catalog entry without adding channel/global guards unless that policy change was accepted. Add a permanent regression only for a real consumer-visible gap; an unchanged accepted contract keeps its original expectations.

## Safe Configuration Diagnostics

Use when diagnosing local configuration or environment prerequisites:

1. Prefer the project's documented wrapper and selective runtime queries. Inspect structure/key names without values by default; do not read an arbitrary env-file range, run unrestricted `printenv`, or dump complete Compose configuration into tool output.
2. Retrieve only the settings explicitly needed and confirmed safe to disclose in this context. Hosts, usernames, URLs, and database names are not inherently public. If a needed value is sensitive, return an appropriate comparison/status without echoing it.
3. For credential availability or validity, emit presence or verified status only—not values, fragments, hashes, or connection strings. Presence is not proof of validity; preserve the actual probe outcome.
4. Keep sensitive output out of the initial tool result and subsequent transcripts, memories, issue/PR reports, and screenshots. Necessary local access is not permission to echo credentials. This is selective inspection, not a blanket ban on env files or a new redaction runtime.

For example, a synthetic fixture containing mode/port settings and a token can emit only the context-approved mode and port plus `tokenPresent: true`. Do not include the token or assume that those key names are always safe in a real project. Existing public-report privacy and environment-example rules retain their separate boundaries.

## Smoke and Cleanup Control Targets

Before a mutating smoke check or cleanup command, identify both its filesystem target and any controlling service or session, and confirm every resource it can mutate belongs to the QA scope. A temporary `HOME`, profile, working directory, or unset connection variable does not prove service/session isolation. Use a genuinely isolated service or session with its target observed; otherwise stay with non-mutating checks and state the unexercised boundary. Keep verification proportional: a documentation-only install check does not authorize uninstalling an existing personal installation. Ordinary file-only temporary fixtures need no extra service-isolation ceremony.

If an agent causes a live side effect, disclose it promptly, restore only the evidenced affected resource, and distinguish restored files from restored active behavior. Check supported recovery paths before declaring a disruptive logout or restart mandatory. Do not reproduce destructive behavior against a personal desktop session.

## Context Handoff Template

Use this only for an actual delegation or resumption. Include the observed context the recipient needs to act without the parent transcript; omit fields that add no actionable information. A completed solo task needs a result and proof, not a handoff packet.

When relevant work is already owned by an independently running OMP session, use [Peer Messaging](peer-messaging-workflow.md) for one addressed handoff or deliberate correction. Reuse the context fields below; do not turn solo work into mandatory peer discovery or treat a message as new task authority.

When the user must open, copy, or run a delivered file outside OMP, provide an ordinary accessible filesystem path, not only an internal `local://` URI. Copy only the intended deliverable to an appropriate accessible location (a scoped `/tmp` directory suits temporary diagnostics), verify the copy's contents and required permissions, and give the user that path and exact invocation. Keep internal session artifacts internal; this does not require exporting every artifact or using one mandatory directory.

For a generated document, including the final PDF, use a private, task-specific directory under `/tmp` by default. Give the user the actual verified path (for example, `/tmp/report-7H2p/summary.pdf`) and leave saving a permanent copy to them. If they specify a destination, use it instead. Do not apply this document default to repository changes or exports of restricted data.

These handoff fields adapt Tura's documented task-status and context-management practices: [task status](https://github.com/Tura-AI/tura/blob/main/docs/core/task-status.md) and [context management](https://github.com/Tura-AI/tura/blob/main/docs/core/context-management.md). They preserve actionable execution state without importing Tura's runtime architecture or claiming that any benchmark result is caused by one feature.

```text
Goal: <requested outcome>
Success condition: <behavior/invariant/regression risk that proves success>
Evidence: <smallest runnable check or BLOCKED reason>
Ownership: <recipient's slice, integration owner, and shared boundaries>
Relevant files/docs: <paths and why they matter>
Commands: <setup/test/release commands already observed>
Constraints: <non-goals, compatibility, security, release rules>
Links/artifacts: <issues, PRs, screenshots, logs>
Open questions: <only what tools cannot answer>
Completed: <finished work and deliverables>
Remaining: <unfinished work or none>
Validation: <checks run, outcomes, and affected dimensions not run>
Blockers: <user decision, credential, environment, or none>
Next action: <exact next tool call or user action>
```

## Output Contract

```text
Goal: <what was delivered>
Success condition: <behavior/invariant/regression risk that proves success>
Changes: <files and behavior>
Evidence: PASS/FAIL/BLOCKED <commands, scenarios, artifacts>
Links: <issues/PRs/releases>
Residual risk: <none or specific gap>
```
