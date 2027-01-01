# Domain Modeling Workflow

Use when a feature, bug fix, or refactor needs clearer domain concepts, invariants, lifecycles, boundaries, or behavior before implementation.

## Intent

**WHY this workflow exists:** Domain-shaped names and abstractions are useful only when they make user-visible behavior, owned invariants, and change boundaries clearer.

**WHAT this workflow produces:** A small, evidence-backed domain model and an implementation handoff that can be checked without prescribing DDD or a layered architecture.

**Decision Rules:**

- Start from the user-visible action, outcome, or invariant. Do not start from a preferred class, folder, or framework pattern.
- Read project-local guidance and existing sibling conventions before naming a domain boundary.
- Reuse [`code-organization-reference.md`](../references/code-organization-reference.md) for vocabulary and pattern-fit criteria, and use the plan workflow when the design has unresolved tradeoffs.
- Before materially extending an existing pattern, use [Pattern Fit and Non-Fit](../references/operations-and-control-flow-reference.md#pattern-fit-and-non-fit) to identify what fits, what does not, and the actual owner of the remainder.
- Select [Execution Mode by Pattern Fit](outcome-first-planning-workflow.md#choose-execution-mode-by-pattern-fit): known-fit requirements need precise implementation planning, not domain rediscovery; model-breaking or uncertain requirements need bounded runnable experiments before committing to a new model. Keep stable and exploratory portions separate.
- Treat repeated nouns, churn, conditionals, or boundary crossings as hypotheses to investigate, not proof that a new module or abstraction is needed.
- Keep code co-located until a real change axis, invariant boundary, duplicated behavior, or volatile dependency justifies a split.
- Do not prescribe full DDD, Clean Architecture, hexagonal, onion, or framework-specific layering.

## Process

1. State the **success condition**: the user-visible action or domain invariant that must remain true. Record non-goals and the complexity ceiling.
2. Inspect the target topology, cohesive concepts, lifecycles, repeated change clusters, varying dispatch dimensions, owned invariants, dependency direction, and sibling-domain conventions.
3. Name the smallest useful domain concepts and actions. Prefer intention-revealing names over generic `manager`, `processor`, `helper`, or `utils` names.
   Apply [Accepted Domain Meaning](../references/types-modules-and-naming-reference.md#accepted-domain-meaning): implement an explicitly accepted interpretation with a precise name, keep unverified external facts in evidence notes, and preserve source-schema names at direct integration mappings. Reopen the decision only for new contradictory evidence or a distinct unresolved safety-sensitive contract.
4. Classify each boundary and its owner. Use [Operation Ownership](#operation-ownership) when designing an operation boundary or revisiting a coupled correction.
   - **Data-shape validation:** parse and validate untrusted input once at the request, file, or API boundary.
   - **Domain invariant:** protect a rule that remains true regardless of transport, UI, persistence, or external API shape.
   - **Aggregate/transaction boundary:** keep one domain cluster's invariant-owned state consistent together; do not make a transaction span unrelated aggregates just to preserve a pattern.
   - **Application service/use case:** coordinate one user- or operator-visible action, its authorization, transaction, side effects, and result.
   - **Persistence access:** use the existing model/query/repository convention; add a repository only for real duplication, heavy query construction, or a mapping boundary.
   - **External adapter/gateway:** isolate provider, filesystem, clock, subprocess, framework, or SDK details behind narrow domain-shaped inputs.
5. Fit-check every proposed helper, service, class, value object, repository, adapter, folder, or module against at least one current reason: invariant, named action, boundary/volatility, real duplication, explicit validated handoff, useful change grouping, findable public API, one-way dependency, or safer side-effect/transaction ownership.
6. Validate examples before implementation:
   - **Good:** a repeated date-range rule is parsed once into a value with behavior, and the domain action consumes it without knowing the request format.
   - **Bad:** a one-line local handoff is wrapped in a `PreparedResult` object only to avoid multiple assignment; use named locals or direct values.
   - **Ambiguous:** a repository around an ORM may isolate duplicated, heavy queries, but is unnecessary when the existing model/query rail is already clear and unique.
7. Record the chosen boundary, owned responsibilities, exact values crossing it, dependency direction, and the smallest safe implementation step. If no current reason survives, keep the code together or delete the proposed abstraction.
8. Implement the smallest model that satisfies the success condition. Make the owning behavior checkable at the narrowest evidence layer, then run that check before broad cleanup or reorganization.

## Operation Ownership

Start with the outcome the owner must prevent. For example, if saving twice must create only one order, check whether the existing transaction and uniqueness constraint already guarantee that result. If they do, keep them; there is nothing to retry or reconcile. If a supported path can still create two orders, close that path at the owner before it produces the duplicate effect. Do not reject a valid save or remove recovery for an external failure in the name of prevention.

Trace call paths when first designing a new or changed operation boundary. Repeat the trace **before the next edit** if a correction changes ownership on a related path or exposes a regression to an already corrected boundary. An isolated mechanical edit that leaves call paths and responsibilities unchanged does not need a flow review.

For each affected entry point, trace the proposed path to its decisions and effects. Name who authorizes the action, chooses the response, determines notification behavior, and owns the atomic writes. Compare the paths together against the project's entry-point pattern and all still-applicable corrections. If these cannot all hold, name the concrete conflict before editing rather than moving a decision to another owner.

Keep central entry points predictable: where the project uses controller actions and use-case services, each action calls its corresponding service. Follow dependencies toward narrower decisions and effects. Share a plain leaf for a common invariant or effect, not because two files look alike. Do not route one use case through another public operation just to reuse its last write. This is about dependency direction, not a fixed layer count or a ban on service calls.

When callers can race, the protection must still hold under overlap. Choose the smallest mechanism that provides that guarantee. Narrowing caller-visible behavior requires an accepted design decision; keep stale-result checks where admitted work can still become obsolete.

When evidence traces a failure to a preventable invariant or lifecycle violation, fix it at the owner rather than teaching one consumer to tolerate the symptom. Trace each relevant exit, including partial setup, and distinguish resources the operation owns from shared or third-party resources. Keep recovery for failures the owner cannot prevent. Check the contract of existing protections before removing them.

### Example: Withdrawal and Send Back

- **User withdrawal:** The Withdraw action checks its policy for the caller and selected response before calling the Withdraw service. The service checks current workflow state under lock, commits the transition and withdrawal record together, and determines withdrawal notifications. The action selects the HTTP response.
- **Administrative Send Back:** The Send Back action checks its administrative policy before calling the Send Back service. That service checks current state and commits its own transition and send-back record together. It determines Send Back notifications; its action selects the HTTP response.

Both services can call the same finished-step → pending transition inside their own transactions. The shared transition enforces the state rule, not caller permission. If a repair routes the authorized Withdraw action to the Send Back service, a check for `pending` alone can pass even though withdrawal permission never authorized administrative effects. Check the operation-specific record and notification decision on each path. Keep each action’s policy and service paired; share only the transition.

### Example: Checkout Verification

Consider a hypothetical checkout verifier: setup allocates a temporary network, then fails before starting the child process. If the network outlives the failed run, letting lint start without a network helps that consumer but does not prevent the leak. The following is a proposed design for that case, not a description of an installed verifier.

Suppose the accepted contract allows one verification run per checkout. The verification entry point claims the idle checkout before creating a network or starting a process. It returns “busy” to a competing request instead of launching both runs and reconciling their resources afterward. An idle checkout still runs verification, including a deliberate retry after the previous run has finished cleaning up. Separate checkouts can still run independently.

The admitted run tracks the exact network it creates and releases it on success, failure (including partial setup), or cancellation. Cleanup does not remove a pre-existing network, a network owned by another run, or a shared network. If the host terminates the process before cleanup or refuses removal, report that cleanup remains outstanding and retain the ownership record for scoped recovery. Recovery must confirm the owning run is no longer using the network before removing it; it must not prune the host. A genuine shortage from other workloads still needs a clear error and a safe retry once capacity is available.

## Verification Gate

The design is ready when a maintainer can answer, from the model and its public API:

- What user-visible action or invariant does this own?
- What exact values cross each boundary, and where are they parsed or validated?
- Which side effects, transaction, persistence, and external details have one visible owner?
- Why is each new abstraction needed now, and what simpler option was rejected?
- What focused runnable check proves the success condition and catches a plausible modeling mistake?
- Which reachable transition could violate the invariant? Show that the owner prevents its unwanted effect and still permits valid work. Where the operation acquires resources, check the relevant failure exit without disturbing resources it does not own.

## Output Contract

```text
Purpose: <user-visible action or invariant>
Concepts: <domain nouns, actions, and lifecycles>
Boundaries: <owners, inputs/outputs, and dependency direction>
Decision matrix: <candidate structure, current reason, simpler alternative, decision>
Implementation gate: <smallest runnable check>
Residual risk: <named uncertainty or none>
```
