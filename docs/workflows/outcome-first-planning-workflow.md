# Outcome-First Planning Workflow

Use when a request has a material design choice and needs a bounded implementation path before coding.

## Intent

**WHY this workflow exists:** Design work drifts when implementation choices arrive before the desired end state, evidence, and constraints are explicit.

**WHAT this workflow produces:** A concise outcome-first plan with fit-checked examples, project-pattern alignment, a bounded tool/rule map, and named residual risk.

**Decision Rules:**

- Start from the user-visible success condition or invariant, not from a preferred implementation.
- Treat non-goals and constraints as binding boundaries.
- Separate the user-visible outcome and binding constraints from the chosen mechanism. Label performance proxies as proxies; report measured user benefit only when it was measured.
- Validate examples and counter-examples before choosing an interface.
- Read project-local guidance and existing patterns before selecting package assets or tools.
- Prefer the smallest existing workflow, rule, skill, or template that can satisfy the success condition.
- Select the current request's [Work Level](hands-off-agentic-coding-workflow.md#work-levels) before planning. Do not use this workflow for an obvious mechanical quick tweak: read the needed context and references, make the behavior-preserving edit, then stop without agent-initiated post-edit verification. Normal work needs bounded planning only for material choices; rearchitecture warrants bounded design across the affected whole.
- Stop planning when the residual risk is named and the next implementation step is runnable.

For HTTP-response and recovery design, apply [Intermediary Responses to JSON Requests](../references/engineering-techniques-reference.md#intermediary-responses-to-json-requests) when fit-checking failure outcomes, loaded-state preservation, uncertain writes, existing error boundaries, and optional-preview trust.

## Required Inputs

Capture these before planning:

- **User story:** who needs what and why.
- **Success condition:** the observable end state or invariant that proves success.
- **Non-goals:** explicitly excluded behavior, integrations, and abstractions.
- **Constraints:** repository rules, compatibility, security, ownership, and release boundaries.

If any input is missing, record the missing decision as a question or choose the narrowest conservative interpretation before editing.

When the person needs help articulating these inputs, use [Shape](shape-workflow.md) to develop the feature spec collaboratively first. Reuse a confirmed spec here; do not repeat its interview. A shaping draft alone does not authorize implementation planning or delivery.

## Choose Execution Mode by Pattern Fit

After a brief read of local guidance, a comparable implementation, and the affected caller-to-result path, choose the mode from evidence rather than task size or a preference for planning:

| Evidence                                                                                                                  | Execution Mode                                            | Next Step and Stop Condition                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The outcome is clear and existing domain concepts, ownership, lifecycle, and dependency rules cover it.                   | Plan first, then implement precisely.                     | Resolve affected contracts, placement, callers, and focused proof before coding; stop planning when the patch is executable and remaining risk is named. Obvious local changes retain the mechanical-change exemption.                     |
| A requirement contradicts an invariant, crosses an unsupported boundary, or leaves the concept/owner genuinely uncertain. | Minimal framing, then short runnable modeling iterations. | State the accepted outcome, existing constraints, one uncertain hypothesis, and the smallest experiment that distinguishes candidate models. Observe the result, revise the model or boundary, and repeat only for unresolved uncertainty. |

For mixed work, plan the known-fit portion normally and isolate exploration to the uncertain seam; do not redesign stable rails because one part does not fit. Switch from plan-first to exploration when source or a runnable result contradicts the assumed fit, rather than extending the plan to defend it. Switch back to precise implementation when evidence establishes the owner, invariant, handoff, and runnable acceptance check.

Exploration is not permission for random patches, weakened accepted behavior, or speculative shared abstractions. Keep each iteration small and reversible; record the hypothesis, result, and resulting decision in the existing plan or session. Retain a cohesive local solution until shared meaning warrants a pattern. Stop iterating when the accepted outcome and boundary are proven; do not keep experimenting to manufacture a new domain concept. Both modes retain the same review, verification, and release gates.

## Process

### 1. Frame the Outcome First

Write the desired end state in user-visible terms. Name the unacceptable outcome and the complexity ceiling. Do not name implementation files yet.

Before turning an imagined failure into a requirement, apply [Solve Real User Needs](../../rules/solve-real-user-needs.md): assess whether prevention is necessary under realistic use, project scale, quality expectations, likely harm, and maintenance cost before choosing a mechanism. Use available evidence and labeled assumptions; do not demand new telemetry or numerical thresholds. Preserve explicit requirements, supported behavior, and concrete material security/data-integrity safeguards. A useful improvement can still belong outside this PR.

Apply that rule to the actual consumer's first-use and ongoing journey: name the native entrypoint, what the product can safely manage, and which consequential choices or prerequisites remain human-owned. Reuse known requirements; resolve only material unknowns. Fit-check activation, reuse/update, status, and recovery alongside backend behavior, including an already-sufficient CLI and unavoidable authorization where relevant; do not create a separate questionnaire.

#### Example: Current Workflow Actions Without Duplicate Reads

- **Plan:** The workflow screen must show the actions available under the current assignment and should avoid unnecessary load. Reusing only pending reads is a design choice, not an acceptance condition.
- **Commit rationale:** “Keep actions current after reassignment and avoid duplicate requests by sharing pending reads instead of caching settled responses that can go stale. Revisit a settled-response cache if repeated reads remain costly and reliable invalidation can keep actions current.” See [commit guidance](../../skills/commit/COMMITTING.md#format).
- **Tests:** After reassignment, assert that the screen shows the newly available actions. Separately, assert one GET on normal render to catch duplicate reads from concurrent consumers. That count is evidence about request load, not proof of faster rendering. A replacement that keeps actions current and avoids unnecessary load can deliberately revise the request-count test without weakening the reassignment test. See [Scenario-Oriented Verification](../references/code-organization-reference.md#scenario-oriented-verification).

### 2. Fit-Check Examples

List representative good examples, bad examples, and one missing or ambiguous example. For each, state the expected result and the rule it exercises. Resolve counter-examples before committing to an interface; when evidence requires an experiment, use the exploratory mode above rather than speculating through a complete design.

#### Interaction-Contract Activation

Revisit the whole relevant interaction contract **before the next gesture patch** when a correction changes coupled interaction behavior, or when corrective UX feedback shows that adjacent behaviors were conflated or missed. Do not plan extensively for isolated wording or another obvious mechanical change; use the mechanical-change exemption above.

Fit-check a small intent matrix, not a generic interaction framework. Keep the dimensions distinct; these example outcomes illustrate a possible accepted contract, not a mandatory product policy:

| Source → target relationship      | Pointer/drop location    | Operation                         | Visual feedback                                             | Persistent effect          | Cancellation / no-op              |
| --------------------------------- | ------------------------ | --------------------------------- | ----------------------------------------------------------- | -------------------------- | --------------------------------- |
| Same group → member               | Between existing members | Internal reorder; keep membership | No external-regroup highlight; reorder preview per contract | Reorder on commit          | Cancel or unchanged drop: no save |
| Other group → valid target        | Inside target            | Join or regroup per contract      | External-grouping preview                                   | Membership/order on commit | Invalid target: no save           |
| First item → outside group        | Before start boundary    | Extract first item                | Boundary target feedback                                    | Membership/order on commit | Cancel: no save                   |
| Last item → outside group         | After end boundary       | Extract last item                 | Boundary target feedback                                    | Membership/order on commit | Cancel: no save                   |
| Any → invalid or unchanged target | No accepted change       | None                              | Clear preview                                               | None                       | No save                           |

Include first and last boundaries when ordering is involved, and fit the example to the accepted product contract. A visual-feedback restriction must not silently disable a separately accepted operation. State cancellation and no-op outcomes explicitly, including whether either persists a change.

Name existing owners rather than adding layers by default: presentation renders the affordance and feedback; interaction state/lifecycle tracks pointer, drag, and cancellation; geometry and policy resolve the target and permitted intent; pure data transformations apply reorder/extract/group changes; persistence commits accepted changes. Keep these seams composed and decisions pure where practical; prefer composition over class hierarchies or framework machinery. See [Outcome-First Planning](../references/outcome-first-planning-reference.md), [Code Organization](../references/code-organization-reference.md), and [Project Knowledge Base](project-knowledge-base-workflow.md). Record durable UX requirements and acceptance scenarios in the product repository's existing product/QA knowledge owners; keep transient execution history in the issue, PR, or session.

Preserve adjacent accepted behaviors unless the user changes them. Fit-check the matrix against the correction and neighboring cases before implementation, then keep the focused acceptance scenarios with their product knowledge owner.

When replacing or intercepting a library's interaction lifecycle, inventory the affected input methods the feature already supports and preserve each begin, move, release, and cancel path unless the product explicitly narrows support. Native DOM drag/drop events do not cover every touch, pointer-capture, or fallback sensor path. Normalize input at the sensor boundary and reuse the existing domain target and commit rules rather than duplicating them per device.

For example, a sortable list that supports mouse and touch can pass native mouse-drop tests while a custom handler listening only for `drop` never commits touch release. Fit-check a real supported touch/fallback release through the shared target rules, cancellation, and release outside a valid target; prove the resulting persisted/user-visible order and no-save invalid/cancel behavior. Synthetic mouse events labeled as touch do not establish sensor parity.

Keep this conditional on the changed lifecycle and affected supported inputs. Do not require an exhaustive device matrix, a new interaction framework, or unrelated keyboard/accessibility scope expansion.

### 3. Align with Project Patterns

Read, in order:

1. `AGENTS.md` and nearer project guidance.
2. Project setup, test, contribution, and release documentation.
3. Existing workflows, skills, references, templates, and rules serving the same concern.
4. Existing callsites and verifiers that establish naming, file shape, and compatibility.

Record which existing pattern is reused and why a new asset is necessary.

For material extensions, use [Pattern Fit and Non-Fit](../references/operations-and-control-flow-reference.md#pattern-fit-and-non-fit) to name fitting responsibilities and the owner of non-fitting behavior in the existing plan; do not broaden a shared pattern for one outlier.

### 4. Map Tools and Rules

Choose the smallest applicable set from:

- `skills/` for discoverable entrypoints.
- `docs/workflows/` for authoritative procedures.
- `docs/references/` for durable background and guardrails.
- `docs/templates/` for copyable output shapes.
- `rules/` for reusable always-on constraints.
- Existing hands-off, self-improvement, testing, and feature workflows for cross-links.

Do not add runtime orchestration when guidance assets satisfy the success condition.

### 5. Bound the Interface

Prefer a simple, predictable interface. Name the public inputs, outputs, and stop conditions. Reject speculative options, duplicate procedures, and abstractions without a current caller. Confirm the complexity ceiling still holds after integration links and verification are included.

For broad work, bound the delivery sequence with [Plan Reviewable PR Slices](hands-off-agentic-coding-workflow.md#plan-reviewable-pr-slices) before implementation, using the existing plan rather than a separate artifact.

### 6. Iterate Until Risk Converges

For material ambiguity in either execution mode, use a bounded modeling loop within the existing plan or session:

1. Briefly explore plausible terms, concepts, diagnostic hypotheses, or design alternatives; include no change or an existing sufficient solution.
2. Organize the viable ideas into coherent responsibilities and relationships. Prune choices that do not serve the accepted outcome or violate its constraints.
3. Refine only an uncertain subproblem: name its parent requirement and the smallest evidence check or runnable experiment that can resolve it. Repeat locally only while a consequential uncertainty remains.
4. Reassemble the pieces and check their interactions, coherence, and coverage against the whole accepted need. Locally sound pieces are not enough if their combination misses the outcome or expands scope.

Backtrack when evidence changes an assumption rather than defending the first plan. Keep only the hypothesis, relevant evidence or labeled assumption, and resulting decision in the existing record—not a hidden reasoning transcript or second planning ledger. There is no required depth, branch count, exhaustive option tree, or brainstorming step for mechanical work.

Stop at a runnable next action with named residual risk: implement when the examples and whole-outcome check support a focused verification gate; run the smallest experiment when the remaining uncertainty is empirical. Do not continue planning solely to remove all uncertainty.

## Plan Lifetime

Give a saved implementation plan an execution lifetime, not permanent ownership of domain or architecture knowledge. At completion of its owning PR or execution scope, apply [Plan Retirement](../plans/README.md#plan-retirement); preserve active multi-phase plans and intentionally valuable historical records.

## Output Contract

```text
Purpose: <user-visible outcome and success condition>
Constraints: <non-goals, compatibility, security, ownership, release boundaries>
Decision matrix:
| Option | Success condition fit | Complexity | Existing pattern | Decision |
|---|---|---|---|---|
Chosen tools/rules: <skills, workflows, references, templates, rules, and why>
Verification gate: <smallest runnable proof>
Residual risk: <named remaining risk or none>
```

## Related Assets

- Reference: [`../references/outcome-first-planning-reference.md`](../references/outcome-first-planning-reference.md)
- Template: [`../templates/outcome-first-plan-template.md`](../templates/outcome-first-plan-template.md)
- Skill: [`../../skills/plan/SKILL.md`](../../skills/plan/SKILL.md)

## Verification Checklist

- The success condition is observable and not an implementation preference.
- At least one good, bad, and ambiguous example was fit-checked.
- Local guidance and sibling patterns were read before adding assets.
- Non-goals and complexity ceiling are explicit.
- The chosen interface reuses existing assets where possible.
- The verification gate can fail on a plausible design mistake.
- For material ambiguity, alternatives were pruned against the accepted need, only uncertain seams were refined, and the reassembled outcome was checked for coherence and coverage.
- Residual risk is named before implementation begins.
