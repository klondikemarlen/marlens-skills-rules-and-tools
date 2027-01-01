# Code Review Workflow

## Intent

Find defects, regressions and missing proof before style issues. Read through Output Contract, then read only the sections selected below. If heading navigation is unavailable, locate the headings and read their line ranges.

## Process

1. Start from the success condition in the request, issue or PR. Separate binding constraints from the chosen mechanism. Inspect the actual comparison, affected callers, local rules and sibling precedent. Do not block on undocumented project preferences.
2. Apply [Work Levels](hands-off-agentic-coding-workflow.md#work-levels) to this request: full initial PR or requested assessment, affected contracts for fixups, whole affected design for rearchitecture. A quick tweak stops after the informed edit without agent-initiated checks; independent delivery gates still apply.
3. Trace behavior through success and failure. Check access, data integrity, side effects and recovery. Apply [Invariant-Preserving Mutations](../references/operations-and-control-flow-reference.md#invariant-preserving-mutations): preserve unrelated valid state; distinguish ordinary operations from authorized repairs. Under [Solve Real User Needs](../../rules/solve-real-user-needs.md), don't require hypothetical robustness or infer user benefit from a proxy.
4. Select **every** applicable section by behavior, not file extension. Follow affected contracts across files and revisit selection as evidence changes. For example, a job queued before deletion needs Jobs and Migrations, not just a review of its controller. Check the matching standards before judging the change.
5. Require focused proof of the affected behavior and meaningful failure cases. Reuse still-current evidence. Check that PR testing instructions match user-visible behavior. For required [lint](../references/rules-and-verifications-reference.md#project-linting-verification), use the project's wrapper and warning policy, not formatter or typecheck results.

Make readability an explicit delivery gate: before reporting `PASS`, name each independent responsibility and its side effects. Flag unstructured accumulation of independent scenarios or repeated mechanics that hides the contract; review structure rather than numeric readability proxies, preserve literal scenario data locally, and do not require mechanical splits or generic fixture builders. Use the scenario guidance in [`code-organization-reference.md`](../references/code-organization-reference.md) when reviewing verification code.

## Select Checks

- Any implementation, naming, guards, helpers, imports or ownership: [Code Structure and Readability](../references/code-review/code-structure-and-readability.md).
- Types, inputs, errors, logs, validation, configuration, notifications, retained history or state changes: [Contracts and Failures](../references/code-review/contracts-and-failures.md).
- Moves, renames, policy revisions, cleanup, alignment or scope changes: [Refactors and Replacements](../references/code-review/refactors-and-replacements.md).
- Ruby, services, models, controllers, queries, routes or serialization: [Services and Data](../references/code-review/services-and-data.md).
- Delayed execution, settings upgrades, schema or data changes: [Jobs and Migrations](../references/code-review/jobs-and-migrations.md).
- Vue, interaction, navigation, reactive state, request aggregation or JSON recovery: [Frontend Behavior](../references/code-review/frontend-behavior.md).
- Consumer installation, commands, wrappers, generic mechanisms, libraries or upstream work: [Tooling and Dependencies](../references/code-review/tooling-and-dependencies.md).
- Test changes, proposed coverage, fixtures, hooks, doubles or verifier contracts: [Tests and Verification](../references/code-review/tests-and-verification.md).
- PR review, commit scope or editing a fix: [Pull Requests and Corrections](../references/code-review/pull-requests-and-corrections.md).
- Changed documentation or guidance: [Documentation Purpose and Placement](#documentation-purpose-and-placement). Explicit organization or standards audit: [Organization Assessment Scope](#organization-assessment-scope).
- Changed styles or email markup: [CSS Diagnostics for Style Changes](#css-diagnostics-for-style-changes) or [Compiled MJML Output](#compiled-mjml-output) as applicable.
- Selected PR paths: [Optional Selected-File PR Review and Viewed State](#optional-selected-file-pr-review-and-viewed-state). Human-facing comments: [maintainer voice](#comments-in-the-maintainers-voice). Late feedback: [Findings Delivered After Completion](#findings-delivered-after-completion).

## Output Contract

Report evidence-sensitive checks as `PASS`, `FAIL`, or `BLOCKED` using the shared vocabulary in `AGENT_RULES.md`. Missing required evidence is not approval. Lead with findings by severity: location, concrete risk and one fix. Separate recommendations from blockers. State assumptions, gaps and residual risk even when there are no findings; say explicitly when none were found.

Respect the maintainer’s choice between valid alternatives. For edge cases, give the supported trigger sequence, visible impact, recovery and lasting harm. Explain severity using both consequence and exposure. Distinguish observed counts (population and time window) from estimates or unknown incidence. A forced race proves possibility, not frequency. For timing claims compare the actual window between competing events with ordinary user action time, not the whole operation. Rare irreversible loss can still block delivery.

## Organization Assessment Scope

Use this procedure when the request explicitly includes assessing code organization or compliance with project standards, including during improvement or simplification. The **assessment boundary** is the area the user asked to evaluate; the **delivery scope** is the bounded change selected afterward. Do not silently reduce the former to the latter, or turn an ordinary small task or diff review into a repository-wide audit.

1. Name the requested area and its relevant modules, public entrypoints, local rules, and exclusions. Resolve its boundaries from the request and project evidence; identify genuinely unresolved scope rather than implying whole-project coverage.
2. Read the complete in-scope implementation modules, their public-export paths, and the related type owners and callers needed to understand ownership. Apply this workflow's existing criteria and the [Implementation File Boundaries](../references/code-organization-reference.md#implementation-file-boundaries) and domain-discovery guidance. Trace responsibilities, state and side effects, initialization ownership, and dependency direction; check local import/export conventions as well as runtime behavior. Passing tests or formatting does not establish this structural coverage.
3. Before selecting a change, record each material finding with its location, governing rule, concrete ownership or maintenance risk, and disposition: selected for delivery, deferred with a reason, already covered, or unresolved pending named evidence. Keep hypotheses distinct from supported findings. Name unassessed files or boundaries and missing evidence; they are not clean results. Use the existing review/session record, not another inventory or automatic issue-filing campaign.
4. Select the smallest coherent delivery under the calling workflow. Preserve public contracts, precise types, supported imports, shared initialization, and behavior. At closeout, distinguish corrected findings, remaining findings and their next action, and unassessed scope. A successful bounded fix is not a clean assessment of the remaining area.

For example, a factory facade that also implements context lifecycle, association handling, and attribute construction needs an ownership review of those responsibilities and any shared adapter state. If the package barrel obtains unrelated errors, constants, and types through that facade, assess that export coupling too. Moving adapter recognition policy alone does not dispose of either concern; record any deliberate deferral and preserve supported root imports when proposing a split.

Conversely, parsing, validation, and formatting functions that serve one cohesive value contract may remain together. Several functions or classes, file length, and a generic SOLID label are not sufficient reasons to split a module; show the actual ownership or change-boundary problem.

## Documentation Purpose and Placement

For changed documentation, apply [Selecting Documentation Content](project-knowledge-base-workflow.md#selecting-documentation-content): identify the durable reader question and its existing owner. Judge the content against applicable project rules, not the pathname. Keep temporary review notes in the PR. Check a candidate changelog summary against the change; verify publication claims and release dates against the release record when claimed or at release, not from a candidate heading alone.

For a discovery index, distinguish “where can I learn about this?” from “what must the implementation do?” A short synopsis may name the feature; a sentence specifying schema nullability, validation by phase, migration behavior, or a serialized field belongs with the subject contract unless local guidance assigns it here. Cite the actual destination before crediting the index with a link to its owner. Linking to an owner does not make a duplicate specification authoritative.

Source-directory READMEs may teach when and why to use a layer or pattern, how to author within it, and its boundaries, with small usage examples. Flag passages that merely inventory implementation behavior or repeat another layer's instructions. Identify the affected passage, governing rule, and concrete correction: explain the authoring decision, link to the existing owner, or retain implementation-local rationale beside code. Use the knowledge base for an actual durable domain or architecture question, not as a destination for displaced implementation summaries. Do not ban source READMEs or force new documentation when an existing owner already answers the question.

Use the actual diff to find changed source-directory README passages, then compare each proposed paragraph with the project's documentation-purpose rule and its existing owner before reporting review completion. Check mixed passages sentence by sentence: legitimate layer-boundary advice does not make an adjacent event-field catalog or client reconciliation description appropriate. A finding must cite the concrete passage and governing rule and name the existing owner or smallest correction, not merely repeat the general policy. Keep this evidence in the existing review record; do not create a documentation inventory or claim an automated verifier assessed the passage without an observed result.

Separate an example's assumptions from its claims. “Suppose pagination adds an invalid sort” asks whether the proposed fallback works under that condition. “This ORM adds that sort” requires implementation evidence, even inside an example.

Compare material claims with current implementation and supported configuration, including execution order, parallel prerequisites, retries versus reruns, partial failure, and the meaning of success when relevant. In a separate whole-file review, recover complete changed passages, material implementation and existing owner documents into the request before assessment. Unavailable required evidence is `BLOCKED`, not approval based on formatting, links, or author assertions.

For agent guidance, apply [Readable Agent Instructions](../references/guidance-precedence-reference.md#readable-agent-instructions). Preserve authority, triggers, safety, recovery and termination. In a current file, distinguish an illustration from a required step: can the reader act without it? A self-contained decision needs no history to rule out a hypothetical move. Don't certify what changed without a comparison.

When comparing revisions, verify a new extraction or redirected procedure through the supported loader. Preserve self-contained instructions where retrieval is unavailable. Exercise a changed missing-source response with the source unavailable, not by repeating successful loads of unchanged routes. Wording alone doesn't require another installation. Keep separate release checks intact. Examples: [installed skill edits](../../examples/documentation-purpose-review.md#installed-skill-edits) and [organization decisions](../../examples/organization-decisions.md).

The supplied `marlens-rules:documentation-purpose-alignment` contract selects changed root/nested Markdown and MDX through OMP Verifier. In a commit or final hunk review, assess the complete selected before/after comparison, including deleted passages and renamed paths, with citations. A self-contained index line that directs readers to an evidenced owner can be assessed when the index role and destination are captured. A new sentence promising automatic retries cannot be approved without the material implementation path that distinguishes retry from a manual rerun. For an incomplete passage, name the specific surrounding text, owner, or implementation that is missing and why it matters. Governing guidance is evidence, not additional documentation to audit; do not fetch missing passages into a hunk review or certify unseen sections.

A clean subsection or empty selection does not establish semantic coverage. The provider supplies policy, while Verifier owns capture, evaluation, and native blocker delivery; this contract does not add a hard completion veto or unattended reassessment.

For main README capability and usage claims, apply the [released-artifact boundary](release-notes-workflow.md#shared-release-history-default). An `Unreleased` label does not make a source-only capability preview appropriate in the main README.

Report documentation-purpose coverage separately from formatting, link validity, behavioral tests, and code-module verification; none proves the others. If the required rules or source are unavailable, name the missing prerequisite rather than claiming semantic coverage. Exercise the contrasting [documentation-purpose examples](../../examples/documentation-purpose-review.md) when verifying this review path.

## CSS Diagnostics for Style Changes

When style declarations change, inspect the project's configured CSS diagnostic provider for the changed standalone CSS files and supported embedded Vue `<style>` blocks, in addition to formatting, type checks, and rendered behavior. A Vue script/template-only change or another unrelated change does not acquire CSS-only verification work.

`css(vendorPrefix)` identifies a CSS language-service diagnostic. Establish coverage from the project's actual linter/parser/plugin/provider configuration and output: ESLint can support additional languages through suitable integrations, but a script-only ESLint, type-check, or browser PASS does not establish that CSS diagnostics are clear. Add supported standard equivalents where appropriate while retaining browser-required vendor-prefixed fallbacks; for example, supported `line-clamp: 3` can accompany `-webkit-line-clamp: 3`. Do not require an unprefixed twin for every prefixed property.

Reuse project-configured tooling and respect its supported syntax, dialects, custom CSS data, and settings; validate embedded style blocks with their supported service rather than parsing the entire Vue file as CSS. Report unavailable required diagnostic coverage as `BLOCKED` with the missing provider or block/dialect support. Do not silently add project dependencies, weaken checks, or substitute rendered behavior for diagnostic evidence.

## Compiled MJML Output

In MJML templates, prefer supported native styling mechanisms over an HTML wrapper added solely for CSS. Use supported direct attributes where available; where a component such as `mj-text` lacks the required attribute, use `css-class` with rules in `mj-style inline="inline"`. Do not invent unsupported attributes or remove structurally necessary wrappers. Run the project's strict MJML validation/compilation, inspect generated inline CSS and preserved content, and verify the relevant rendered behavior.

MJML ending components such as `mj-text` can treat their contents as HTML. Nesting another MJML component there, such as `mj-raw`, does not guarantee it is compiled away; strict compilation and a plausible browser preview can still leave literal component elements in delivered HTML. Validate the supported hierarchy and prefer direct interpolation of already-sanitized HTML where supported. Preserve escaping, sanitization, and structurally necessary wrappers.

Inspect the resulting DOM at the affected boundary for leaked component elements while preserving intended paragraph breaks, formatting, links, and inline whitespace styles. Distinguish actual elements from escaped user-visible text; do not add a blanket substring verifier or ban all wrappers. Keep strict-compilation, browser-preview, and actual email-client compatibility evidence separate; none alone proves the others.

## Findings Delivered After Completion

A delivered review finding requires disposition even after a completion response or while a separate design discussion continues. Reopen the affected part of the already-authorized work; disclosure alone is not disposition, and an unrelated unresolved decision does not defer independent corrections.

- Compare each finding with current source, the reviewed revision, accepted scope, and applicable project precedence. Correct current, applicable findings in owned scope without requiring another user prompt, then run the affected verification and obtain corrective review through the supported review path. Reuse unchanged evidence rather than restarting the entire audit.
- Reject stale or incorrect findings with source-backed reasons; do not blindly apply them or manufacture Arrange setup in a parameterized test. For work outside authorization, an explicit user pause, or a genuine prerequisite, record the precise boundary or blocker and continue independent authorized corrections. Findings do not authorize another repository, broader implementation, merge, or installation.
- Distinguish actual delivered findings from an empty automatic-command result. Neither an empty array nor merely listing outstanding findings establishes `PASS`. If findings invalidate an earlier completion claim, correct that status and finish their disposition before claiming completion again.

## Comments in the Maintainer's Voice

For human-facing PR comments written in the maintainer's voice, state the concern and a concise direction. Retain concrete behavioral risks and why they matter; cut unsolicited helper signatures, parameter lists, guard clauses, intermediate variable names, and step-by-step implementation designs. Keep that detailed analysis in the existing review evidence unless the maintainer asks to include it.

- **Readability:** “Could we extract this into a function? The conversion logic makes the submit handler difficult to follow.” Suggest the useful boundary without designing the function's internals.
- **Correctness:** “Falling back to the browser's timezone could save the wrong cutoff for someone in another timezone. An invalid conversion could also reach the save request. Could we keep the configured timezone and reject invalid values before saving?” Preserve the risk explanation rather than reducing the comment to “fix the timezone.”

These examples illustrate comment scope, not findings to paste without evidence. This preference does not limit technical investigation, full review reports, or explicitly requested implementation suggestions.

## Optional Selected-File PR Review and Viewed State

Use this mode when the request names a pull request and one or more repository-relative changed paths. Confirm the GitHub API identity is the intended account. Reuse the review process above, inspecting enough PR/base, relevant source, caller/test, and project-local context for each selected file; record the exact reviewed `headRefOid` and focused verification.

Preserve existing Viewed markers: do not clear or toggle them, even if a fresh review finds a problem. Only when explicitly requested, mark a selected file viewed if it has no finding and sufficient review evidence. Do not mark files with findings, missing relevant context, unresolved verification, or absent exact paths. Follow [Pull Request File Viewed State](../references/github-tooling-reference.md#pull-request-file-viewed-state): require the current head to match the reviewed OID immediately before the mutation, then freshly read back both the head and exact file's viewed state. Claim success only for a matching head and `VIEWED`; changed heads require fresh review, not a stale success claim. These checks are not an atomic revision-conditioned mutation.

GitHub can dismiss a Viewed marker when the file changes. Do not restore it automatically after an edit; marking the new revision still requires an explicit request and a fresh review.

If the intended viewer or the file's state cannot be verified, report Viewed state as unavailable, do not assume Viewed or Unviewed, and do not attempt a marker update. If readback fails after a write, report the outcome as unconfirmed. Continue the source review when the revision and necessary context can be established independently; do not skip a path or required check based on unknown progress.

Report selected paths, reviewed revision, findings or verification limits, and observed viewed state. Keep marker-state limitations and mutation failures separate from review conclusions. Viewed state does not establish maintainer acceptance, PR approval, or merge readiness. This mode does not authorize source edits, commits, pushes, approval, merge, or marking unrelated files. For separately authorized edits, follow [Follow-Ups and Delivery](hands-off-agentic-coding-workflow.md#follow-ups-and-delivery).
