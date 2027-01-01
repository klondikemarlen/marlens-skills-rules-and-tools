# Outcome-First Planning Workflow

Use when a request has a material design choice and needs a bounded implementation path before coding.

## Intent

Outcome-first planning starts with the user-visible success condition or invariant, validates examples and constraints, aligns with project patterns, and derives the smallest predictable implementation choice.

This packaged fallback preserves the local workflow contract when a target project does not provide its own `docs/workflows/outcome-first-planning-workflow.md`.

## Required Inputs

- **User story:** who needs what and why.
- **Success condition:** the observable end state or invariant that proves success.
- **Non-goals:** explicitly excluded behavior, integrations, and abstractions.
- **Constraints:** repository rules, compatibility, security, ownership, and release boundaries.

When the person needs help articulating these inputs, use [Shape](../shape/workflow.md) to develop the feature spec collaboratively first. Reuse a confirmed spec here; do not repeat its interview. A shaping draft alone does not authorize implementation planning or delivery.

Select the current request's [Work Level](../autopilot/workflow.md#work-levels) before planning. Do not use this workflow for an obvious mechanical quick tweak: read the needed context and references, make the behavior-preserving edit, then stop without agent-initiated post-edit verification. Normal work needs bounded planning only for material choices; rearchitecture warrants bounded design across the affected whole.

For HTTP-response and recovery design, apply [Intermediary Responses to JSON Requests](../../docs/references/engineering-techniques-reference.md#intermediary-responses-to-json-requests) when fit-checking failure outcomes, loaded-state preservation, uncertain writes, existing error boundaries, and optional-preview trust.

## Choose Execution Mode by Pattern Fit

Read local guidance, a comparable implementation, and the affected caller-to-result path. When existing concepts, ownership, lifecycle, and dependencies fit the accepted outcome, plan the contracts, placement, callers, and focused proof, then implement. When an invariant contradicts the requirement or an owner/boundary is genuinely uncertain, use minimal framing and short runnable modeling iterations. For mixed work, isolate exploration to the uncertain seam; do not redesign stable rails. Switch modes when evidence changes the assumed fit, not to defend a preferred plan. Both modes keep the same review, verification, and release gates.

## Process

1. **Frame the outcome.** State the success condition, unacceptable outcome, and complexity ceiling before naming implementation files.
   Before turning an imagined failure into a requirement, apply [Solve Real User Needs](../../rules/solve-real-user-needs.md): assess necessity under realistic use, project scale, quality expectations, likely harm, and maintenance cost before selecting a mechanism. Available evidence and labeled assumptions suffice; new telemetry and numerical thresholds are not prerequisites. Preserve explicit requirements, supported behavior, and concrete material security/data-integrity safeguards. Useful adjacent work need not belong in this PR.
   Apply that rule to the actual consumer's first-use and ongoing journey: name the native entrypoint, what the product can safely manage, and which consequential choices or prerequisites remain human-owned. Reuse known requirements; resolve only material unknowns. Fit-check activation, reuse/update, status, and recovery alongside backend behavior, including an already-sufficient CLI and unavoidable authorization where relevant; do not create a separate questionnaire.
2. **Fit-check examples.** Record good, bad, and ambiguous examples with expected results; resolve counter-examples before choosing an interface.
3. **Align with local patterns.** Read project guidance, setup/test/release docs, sibling workflows, skills, references, templates, rules, callers, and verifiers before adding assets.
   For material extensions, use [Pattern Fit and Non-Fit](../../docs/references/operations-and-control-flow-reference.md#pattern-fit-and-non-fit) to name fitting responsibilities and the owner of non-fitting behavior in the existing plan; do not broaden a shared pattern for one outlier.
4. **Map tools and rules.** Choose the smallest applicable existing skills, workflows, references, templates, or rules. Do not add runtime orchestration for a guidance problem.
5. **Bound the interface.** Name public inputs, outputs, stop conditions, and rejected speculative flexibility. For broad work, bound the delivery sequence with [Plan Reviewable PR Slices](../autopilot/workflow.md#plan-reviewable-pr-slices) before implementation, using the existing plan rather than a separate artifact.
6. **Converge through bounded modeling.** For material ambiguity in either execution mode, briefly explore plausible concepts, diagnostic hypotheses, or alternatives, including no change or an existing sufficient solution. Organize viable ideas into coherent responsibilities and relationships; prune against the accepted outcome and constraints. Refine only an uncertain subproblem, naming its parent requirement and the smallest evidence check or runnable experiment. Reassemble the pieces and check interactions, coherence, and coverage against the whole accepted need; locally sound parts are not sufficient.
   Backtrack if evidence changes an assumption. Record only the hypothesis, relevant evidence or labeled assumption, and resulting decision in the existing plan or session; do not create a second ledger or require a hidden reasoning transcript. No fixed depth, branch count, exhaustive option tree, or mechanical-task brainstorm is required. Stop at a runnable next action with named residual risk: implement when examples and the whole-outcome check support a focused verification gate, or run the smallest experiment when uncertainty is empirical. Ask only when an unresolved decision materially changes ownership, security, compatibility, or the public interface and available context cannot resolve it.

### Interaction-Contract Activation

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

Name existing owners rather than adding layers by default: presentation renders the affordance and feedback; interaction state/lifecycle tracks pointer, drag, and cancellation; geometry and policy resolve the target and permitted intent; pure data transformations apply reorder/extract/group changes; persistence commits accepted changes. Keep these seams composed and decisions pure where practical; prefer composition over class hierarchies or framework machinery. See [Outcome-First Planning](../../docs/references/outcome-first-planning-reference.md), [Code Organization](../../docs/references/code-organization-reference.md), and [Project Knowledge Base](../../docs/workflows/project-knowledge-base-workflow.md). Record durable UX requirements and acceptance scenarios in the product repository's existing product/QA knowledge owners; keep transient execution history in the issue, PR, or session.

Preserve adjacent accepted behaviors unless the user changes them. Fit-check the matrix against the correction and neighboring cases before implementation, then keep the focused acceptance scenarios with their product knowledge owner.

When replacing or intercepting a library's interaction lifecycle, inventory the affected input methods the feature already supports and preserve each begin, move, release, and cancel path unless the product explicitly narrows support. Native DOM drag/drop events do not cover every touch, pointer-capture, or fallback sensor path. Normalize input at the sensor boundary and reuse the existing domain target and commit rules rather than duplicating them per device.

For example, a sortable list that supports mouse and touch can pass native mouse-drop tests while a custom handler listening only for `drop` never commits touch release. Fit-check a real supported touch/fallback release through the shared target rules, cancellation, and release outside a valid target; prove the resulting persisted/user-visible order and no-save invalid/cancel behavior. Synthetic mouse events labeled as touch do not establish sensor parity.

Keep this conditional on the changed lifecycle and affected supported inputs. Do not require an exhaustive device matrix, a new interaction framework, or unrelated keyboard/accessibility scope expansion.

## Plan Lifetime

Give a saved implementation plan an execution lifetime, not permanent ownership of domain or architecture knowledge. At completion of its owning PR or execution scope, apply [Plan Retirement](../../docs/plans/README.md#plan-retirement); preserve active multi-phase plans and intentionally valuable historical records.

## Output Contract

```text
Purpose: <user-visible outcome and success condition>
Constraints: <non-goals, compatibility, security, ownership, release boundaries>
Decision matrix:
| Option | Success condition fit | Complexity | Existing pattern | Decision |
|---|---|---|---|---|
Chosen tools/rules: <skills, workflows, references, templates, and rules>
Verification gate: <smallest runnable proof>
Residual risk: <named remaining risk or none>
```

## Verification Checklist

- The success condition is observable.
- Good, bad, and ambiguous examples have expected outcomes.
- Local guidance and sibling patterns were read.
- Non-goals and the complexity ceiling are explicit.
- The chosen interface is bounded and reuses existing assets.
- The verification gate can fail on a plausible mistake.
- For material ambiguity, alternatives were pruned against the accepted need, only uncertain seams were refined, and the reassembled outcome was checked for coherence and coverage.
- Residual risk is named.
