# Evolve Workflow

Evolve runs one delivery cycle per selected outcome. Use the existing stage workflows; do not build a runner or duplicate their procedures.

Start with [Scope and Shared Evidence](#scope-and-shared-evidence) through [Working Flow](#working-flow). Then read the linked sections at the stage or decision that calls for them. If your reader does not open heading links as sections, locate headings and read the corresponding line ranges. Read the full selected procedure when it does not define a bounded path or when you cannot isolate its required sections.

## Scope and Shared Evidence

Resolve project-local guidance and the user's target, constraints, and exit intent before the first stage. Preserve that scope and authorization throughout the cycle. Reuse the existing issue, plan, or session for accepted decisions, relevant observations, verification results, delivery state, and stage outcomes; do not create another ledger.

Choose the scope from the current request first. A follow-up such as “as you see fit” about a specific audit delegates the choice of improvement within that audit; it does not select unrelated tickets. Follow an explicit change of scope, and preserve limits such as “assessment only.” Apply a checkout default only when neither the request nor the work it clearly continues supplies a scope.

Without a project-specific default, select one bounded improvement.

**MSSRT checkout only.** For an unscoped invocation targeting `klondikemarlen/marlens-skills-rules-and-tools`, select all issues open when the pass starts and use [the backlog procedure](#continue-through-a-selected-backlog). Report a disposition for every selected ticket, including deferred and keep-open reviews. Installing this skill does not select that backlog in another project.

Carry guidance forward only when the required text is still visible and known current for the same source and scope. If the guidance changes, the task moves into a new target or scope, or the necessary text is no longer visible (for example, after compaction), resolve the applicable source again and read the affected sections before acting. A stale read or a handoff summary is not a substitute. If required guidance is unreachable, name the source and stop the affected action; continue independently authorized work.

Reuse checks only while their relevant inputs and acceptance requirements remain unchanged. Later changes that invalidate earlier proof require focused revalidation before claiming the cycle complete. No-change stages require evidence, not an assumption that earlier work covered them.

## One Outcome, One Delivery Lifecycle

Each cycle composes the skills around one accepted outcome rather than running several independent shipping campaigns. Before applying each skill that matches the work, read its entrypoint and select its project-local workflow or packaged fallback. The shared links below identify the owning sections; they do not replace skill selection or local instructions. Keep the same scope, acceptance criteria, issue, branch/worktree, draft PR, and evidence as work moves between skills.

Advance selects and progresses the outcome; Improve and Simplify refine that outcome before final delivery. Feature owns the required review, QA, merge, release, and install gates. Do not merge merely to finish an Advance checkbox. Standalone invocations retain their own complete-delivery contracts; a stage handoff inside Evolve is not a claim that the feature has shipped.

## Working Flow

1. **Select and frame.** For ticket selection, read [Ticket Triage Within the Cycle](#ticket-triage-within-the-cycle) before Advance; for a selected backlog, also read [Continue Through a Selected Backlog](#continue-through-a-selected-backlog). Use [Advance](../../skills/advance/SKILL.md) to select and progress one valuable, cohesive outcome; do not reselect an outcome the user already supplied. Use [Scope and Task Planning](#scope-and-task-planning) when setting up the cycle. Use [Shape](../../skills/shape/SKILL.md) for unresolved product behavior and [Plan](../../skills/plan/SKILL.md) for material design choices. For material interaction or layout choices, read [UI Design Review and Implementation](#ui-design-review-and-implementation), using [Prototype](../../skills/prototype/SKILL.md) when a preview will answer a concrete question.
2. **Build a working version.** Select [Feature](../../skills/feature/SKILL.md) before starting delivery. In the shared workflow, start with [Reading the Delivery Path](feature-workflow.md#reading-the-delivery-path), then load the sections that apply to the current step. Carry accepted decisions into the smallest runnable implementation, run the relevant incremental checks, and open or continue the same draft PR. An intermediate version is not permission to ship stubs or omit accepted behavior, correctness, or safety.
3. **Refine and simplify.** Use [Improve](../../skills/improve/SKILL.md) to reassess observed behavior and useful knowledge against the accepted need and [Simplify](../../skills/simplify/SKILL.md) to reduce evidenced maintenance burden while preserving behavior. Record an evidenced no-change result rather than inventing work. When feedback, a failed check, or a changed requirement calls for iteration, read [Feedback and Respecification](#feedback-and-respecification); return only to the affected step.
4. **Verify and ship.** Return to the active Feature steps for final review, focused QA, feedback resolution, required current-head checks, and project release and installed-artifact proof. Load the applicable sections before performing each gate; reuse still-visible, unchanged instructions instead of restarting Feature. When delivery authorizes merge, Feature selects [Autonomous Merge](../../skills/autonomous-merge/SKILL.md); Evolve does not invoke the operator `review-and-merge` command or add its post-fix hold.
5. **Wrap up.** Read [Transitions and Completion](#transitions-and-completion) for stop, blocked, or exit decisions. Use [Wrap-Up](../../skills/wrap-up/SKILL.md) to reconcile acceptance and delivery evidence, handle owned resources, and route warranted insights. Carry forward the [merge-and-retire checkpoint](wrap-up-workflow.md#retiring-a-merged-worktree) dispositions. Preserve review sources before cleanup, honor explicit exit intent, and treat other worktrees as inventory requiring their own ownership and disposal decisions.

Apply the [Requirements Alignment Checkpoint](hands-off-agentic-coding-workflow.md#requirements-alignment-checkpoint) after the first runnable slice, on material scope expansion or reviewer-requested optional defenses, and before PR readiness and delivery gates. Compare the accumulated diff and observed behavior with the latest accepted need and non-goals. Review and checks may happen throughout; final QA establishes readiness of the completed outcome, not the first opportunity to find defects.

Prototype acceptance does not authorize implementation, and a design-only or assessment-only request stops at its authorized handoff. Do not add an interview, prototype, or approval ceremony when requirements are already clear. A required project-local gate or separately authorized action cannot be deferred merely to fit this flow.

## Ticket Triage Within the Cycle

When selecting work from tickets, load [Triage](../../skills/triage/SKILL.md) and its selected project-local workflow or packaged fallback before advance chooses an outcome. Establish the authoritative tracker, bounded selection/query, retrieval limits, and capture time; assess readiness, blockers, relationships, and coherent grouping within that selection. The user does not need a separate triage invocation.

Apply the triage workflow's supported updates under the cycle's existing authority, including reconciliation of evidenced blockers with supported tracker-visible markers. Preserve explicit assessment-only, dry-run, no-write, and narrower exclusions; report missing vocabulary or authority rather than inventing markers. An assessment-only cycle evaluates and proposes stage outcomes without implementation or other writes. Triage itself does not claim tickets, authorize implementation, or expand repository scope.

Before advance selects ticket work, run triage's [Approval Decision Handoff](ticket-triage-workflow.md#approval-decision-handoff) to check which decisions genuinely remain. Do not seek repeat acceptance of the maintainer's own requests or routine low-risk external contributions. For external contributions with concrete security implications, explain the concern and offer scoped approve/reject/defer choices. Ask unresolved product or policy questions using their actual alternatives, not a ticket-approval prompt. Reuse existing decisions and carry each response into selection. Eligibility is not automatic backlog draining; unanswered or deferred decisions do not block independently authorized work.

Carry the resulting evidence, grouping, applied/unapplied dispositions, and unresolved prerequisites into Advance and later relevant stages using the existing issue, plan, or session. Reuse current triage supplied with the request. Refresh only the affected ticket states, prerequisites, or acceptance decisions when evidence changes.

When no tickets are available or relevant for ordinary single-outcome selection, continue Advance's selection from accepted direction, plans, or evidenced blockers without manufacturing a backlog for triage. Preserve any ticket creation required by the selected outcome's actual delivery workflow.

## Continue Through a Selected Backlog

1. **Fix the selection.** For an explicit backlog pass, record the authorized tracker and repository or project, the selected ticket identities (or the result of the bounded query at the start), and any supplied order. Keep that set fixed; related tickets and new arrivals do not join it. Preserve the requested mode and limits. A priority order or triage result alone does not authorize implementation or delivery.
2. **Choose the next eligible outcome.** Use [Triage](ticket-triage-workflow.md#process) to distinguish priority from readiness. Take the first independently actionable, authorized outcome in the supplied order; when none is supplied, use Triage's ranking guidance. Group tickets only when they share an outcome and proof. Preserve the priority and exact missing prerequisite or decision for skipped higher-priority work rather than treating it as resolved or lowering its rank.
3. **Finish or record what blocks the current cycle before selecting again.** Keep each outcome in [its own Feature delivery lifecycle](#one-outcome-one-delivery-lifecycle) with all applicable gates. Use its observed disposition to refresh only affected states and prerequisites, then select again from the same set without a new prompt. A gate still blocks that outcome and any dependent work; it does not block authorized independent work.
4. **Stop at the selection boundary.** When no selected authorized outcome remains independently actionable, including when every remaining path needs an approval or prerequisite, report which outcomes shipped and the disposition and next action for each remaining ticket. Do not substitute other work or claim delivery for a blocked or deferred outcome.

See the [worked backlog example](../../examples/outcome-skills.md#explicit-evolve-backlog).

## UI Design Review and Implementation

When an interaction or layout choice materially affects the outcome, recommend a design grounded in the current app's relevant screen, controls, and states. Explain why it fits the user task and which tradeoff or question needs review. When a preview helps answer that question, use [Prototype's reviewer handoff](ui-prototyping-workflow.md#completion-and-handoff): share the verified artifact through an entrypoint the intended reviewer can actually open, preferably without starting a server. A prose recommendation or a screenshot alone does not let someone exercise an interaction.

Record the chosen behavior, relevant states, and any remaining limits in the existing issue or plan. In authorized implementation, use that decision as the acceptance target, not the prototype's visual resemblance alone. Select [Browser QA](../../skills/browser-qa/SKILL.md) for the required in-app proof; exercise the relevant user actions and states and record observed outcomes against that decision. Keep preview evidence separate from in-app evidence; if the app path cannot be exercised, report the blocked prerequisite and unverified behavior rather than substituting the preview. A clear UI change can go straight to implementation and applicable QA.

## Feedback and Respecification

The working flow allows bounded iteration, not a rigid one-pass staircase. When a runnable result, user feedback, review, or QA contradicts the current approach, return to the smallest affected step: tweak the implementation for a local defect, simplify a confusing responsibility, or revisit the relevant specification/design when the behavior or model is wrong. Ask only for consequential unresolved product decisions; use existing evidence for ordinary implementation choices. Do not wait until after merge to reconcile a known design problem.

For a changed requirement, update the acceptance criteria and design decision in the existing issue or plan, identify affected callers and proof, then implement and revalidate those affected contracts. Preserve unrelated accepted decisions and still-valid evidence. A broader behavior change is not a simplification, and optional polish is not a new acceptance requirement. Pause for the required scope decision when a proposed change exceeds authorization.

Stop iterating when the accepted behavior is complete, relevant review findings are resolved, and required proof supports delivery. Do not cycle through every skill after each tweak, restart discovery, polish indefinitely, or look for more tickets to fill a phase. A failed check sends work back to its affected owner; it does not authorize weakening the contract or substituting easier work.

## Scope and Task Planning

Use outcome-oriented task phases: design where needed; working implementation; refinement; final verification and delivery; wrap-up. Put pending shipping work after refinement rather than under Advance ahead of Improve and Simplify. Keep the existing plan and mark a refinement phase no-change when supported; do not create a second ledger or a task for every skill invocation.

Unrelated opportunities remain outside the selected delivery. Record their disposition without implementing or filing elsewhere unless authorized. If the accepted scope genuinely needs independently useful PR slices, follow the feature workflow's slice and dependency rules; each slice completes its own applicable gates. Do not combine unrelated outcomes to save releases, or require one giant unreleased branch for an explicitly phased rollout.

## Transitions and Completion

- Continue reachable authorized work when implementation, review, QA, or installation fails; a merge alone does not finish delivery. Do not start a new improvement campaign to bypass a failed gate.
- If selection establishes no authorized actionable outcome, report that evidence-backed result and wrap up without manufacturing design, implementation, or refinement work.
- If an external prerequisite genuinely blocks completion, preserve unreleased work and uncertain resources. Complete independently reachable required work, then use wrap-up for truthful incomplete-status closeout with the exact prerequisite and attempted path. Do not claim success, expand external authority, or exit.
- Finish an ordinary invocation after the selected outcome's iteration and applicable delivery gates. For a bounded backlog pass, use the selection and stopping rules above. Give one concise result with relevant decisions, evidence, and residual risks; retain the disposition and next action for approved-but-unselected, rejected, deferred, and unanswered decisions. No automatic backlog draining or mandatory change quota.
- Bare `evolve` does not authorize exit. If the user explicitly requested “evolve, then exit,” follow wrap-up's supported exit scheduling only after successful completion. An unavailable exit mechanism is reported, not replaced with process killing. Authorized installed-plugin restarts follow the feature and wrap-up handoff; they do not begin another evolution cycle.
