# Module Boundary Reference

Use for module ownership, public surfaces, and semantic module-boundary verification. Broader authoring and review guidance remains in the [Code Organization Reference](code-organization-reference.md).

## Module Decomposition

**Goal:** Make each implementation's primary responsibility, state owner, and useful public contract apparent to the next maintainer. Review responsibility accumulation in touched implementations even when no export, file, or import boundary was added.

**Bounded caveat:** Cohesion is not a literal one-function or one-export quota. Preserve local helpers, supporting types/constants, same-invariant lifecycle operations, and evidenced language/framework or project-local conventions. A small cohesive module does not need a feature folder or barrel.

A useful module, file, or folder boundary should satisfy at least one of these checks:

- **Changes together:** files in the module usually change for the same product or domain reason. A normal feature change should not require unrelated directories just to follow one concept.
- **Hides volatility:** the module hides a decision likely to change, such as an external API, storage mechanism, parser format, platform branch, or authorization rule, behind the smallest useful public surface.
- **Keeps domain behavior findable:** exported names and filenames reveal ownership, such as `approveTravelAuthorization` or `eligibleRecipientsForDigest`, instead of generic mechanism names such as `manager`, `processor`, `helper`, or `utils`.
- **Preserves one-way dependencies:** outer or infrastructure code may depend on inner domain/application contracts, but domain decisions should not import framework clients, HTTP requests, CLI subprocess wrappers, or database plumbing unless the local architecture explicitly does that.
- **Avoids cycles:** a split that creates mutual implementation dependencies or requires a cyclic binding during initialization is worse than keeping the code together. A verified [sibling service through its owning barrel](types-modules-and-naming-reference.md#sibling-services-through-the-owning-barrel) is not a mutual dependency between the implementations.
- **Keeps a small public API:** callers get a few intention-revealing operations; they do not reach through the module to manipulate internals.

Co-locate code until there is a real change axis, invariant boundary, duplicated behavior, or volatile dependency to isolate.

Give a reusable, named opt-in composition its own fixture module when it combines independent base fixtures. For example, put `pausedWorkerWithLogSuppression` in a module that imports the independent paused-worker and log-suppression fixtures. The composite declares the dependency that makes worker teardown run before the logger is restored; each base remains usable without the composite. Re-export the composite at the project's existing test-support entrypoint so callers need not know its file layout. Keep per-scenario setup in the test and helpers with their own fixture. Do not split cohesive fixtures merely to give each declaration a file.

Where the project uses `lib` for reusable mechanisms, reserve it for code meaningfully usable outside the application, not merely code shared by two screens. A generic type parameter or multiple callers does not establish project independence: application models, status policy, and persisted-order mappings remain with their domain owner. A pure contiguity algorithm can belong in `lib` even with one caller. Keep an already-clean generic mechanism separate from domain mappings, but do not build adapters, a framework, or speculative genericization solely to qualify for `lib`. Stronger project-local directory conventions win.

For a private forwarding step, apply [Service Orchestration Readability](operations-and-control-flow-reference.md#effect-oriented-method-slices). Compare the enclosing caller with the helper and with the collaborator call inline. Keep the helper when the domain step it names makes the sequence clearer enough to justify the extra hop, without shifting ownership or changing effect order, meaningful results, awaiting, or rejection handling. Flag vague aliases or wrappers around already-clear calls with no such benefit; neither a one-line body nor a descriptive name settles the decision. When the task preserves or restores a flow, compare against the actual PR base before classifying the boundary as new. Keep useful composition local; do not add a generic participant contract, registry, or public wrapper to justify it.

For implementation-file layout, library barrels, lifecycle APIs, and component-owned support modules, follow [Implementation File Boundaries](code-organization-reference.md#implementation-file-boundaries). Those existing policies remain part of the review alongside the module-ownership criteria here.

When reviewing a replaced entry point or name, apply [Clean Cutovers Through the Last Consumer](types-modules-and-naming-reference.md#clean-cutovers-through-the-last-consumer). Distinguish actual migration constraints from old imports that are still in scope to change.

### Ownership Before Extraction

Apply the canonical implementation-file policy above by identifying one primary operation or class and its supporting implementation, not by counting declarations. Before extending or splitting a touched module:

1. **Inventory responsibilities and invariants.** Name the domain operation, persistence, concurrency, validation, presentation, and integration decisions actually present. Identify which must change together and which have independent reasons to change; shared vocabulary alone does not establish one owner.
2. **Trace state and lifetime.** Locate mutable module state, caches, locks, request/session identities, initialization, cleanup, and failure recovery. Identify their owner, lifetime, mutation paths, and callers. Keep an atomic transition and its lock/cleanup together; extraction must not create duplicate caches, shorter-lived locks, or an unprotected read-modify-write.
3. **Separate policy from effects at meaningful seams.** A request-store owner may own private paths, integrity checks, locking, and atomic persistence, while pure assessment validation or presentation has its own change axis. Keep genuinely operation-local helpers local; do not export them merely to test them. Preserve evaluation order, errors, cancellation, and lifecycle semantics.
4. **Choose dependency direction and the consumer contract.** Show which operation depends on which owner before moving code. An operation may call a state owner and pure validation; neither should import that operation back. Avoid cross-import cycles and a catch-all facade that still makes every concern know every other concern.
5. **Expose only useful feature operations.** When several implementation owners form a feature folder, follow the project's entrypoint conventions and expose a small intention-revealing public surface. Keep storage primitives, validators, and presentation bookkeeping internal unless actual consumers establish an independent public contract. An intentional lifecycle API may expose prepare/read/complete operations without exporting every helper.

Reject a touched implementation that accumulates independent owners behind private helpers or hidden state just as you would an incoherent new boundary. Passing function/file-size checks, adding a barrel, or dividing the same coupling into `part-one`/`helpers` files does not resolve that failure. Explain the concrete independent change axes, coupled effects, or state-lifetime risk; size alone is not evidence. See [Cohesive Module Review](../../examples/cohesive-module-review.md) for contrasting layouts and a pinned consumer assessment.

### Established Local Responsibility Boundaries

When a change introduces or moves a responsibility with an established local pattern, compare the changed operation with a functionally comparable sibling at the reviewed revision. Start with the governing project guidance. Compare what each operation owns, receives, and hands off, including its failure paths; similar names or nearby files alone do not establish precedent. Cite the changed lines and the pinned sibling implementation that shows the owner. Use unchanged siblings as evidence, not finding targets.

Follow the established owner unless the accepted task or a concrete contract requires a different allocation or handoff. For example, a controller-local builder can prepare the policy subject like its sibling while returning a subject without the association so the action can still respond with its required `404`, rather than copying the sibling's exception. Flag an unexplained shift in ownership, not a justified adaptation or a difference in helper spelling. Report `BLOCKED` if material pinned source or accepted scope is unavailable, or if competing precedents cannot be resolved with the governing guidance. See [Local Resource Builders](../../examples/cohesive-module-review.md#local-resource-builders).

### Controller Record Loader Ownership

Where the local controller pattern gives a named loader responsibility for single-record lookup and preloading, review what the action passes, not just whether it calls a loader. Compare the changed call site and loader with a comparable local implementation, such as a sibling controller whose loader owns the lookup predicate and association graph. Cite both locations and explain the leaked decision: for example, an action that supplies association names, selected columns, or separate-query flags owns query construction even if a named helper executes it. Moving those options to a local variable in the action does not restore ownership.

For actions with the same record-loading contract, prefer one readable loader with a fixed association graph. Pass meaningful inputs as needed, such as a record ID or an already-loaded parent; keep the missing-record and authorization decisions explicit in the public action. Use separate named loading paths when an actual semantic or visibility requirement warrants them, such as an authorized recovery action that can see records hidden from ordinary readers. Preserve those scopes and decisions; don't widen visibility to share a loader.

Favor the simpler shared path over per-action wrappers or configurable includes that only promise speculative speedups. This preference extends beyond database queries: don't make ordinary work harder to read for hypothetical micro-optimizations. When optimization is explicitly the core task, use measurements to choose the tradeoff; real correctness, security, or material performance evidence still matters. Don't prescribe a universal loader framework or flag ordinary policy-scoped collection queries by ORM syntax alone.

### Single-Item Lookup Results

Name a lookup for the operation its caller needs and return that operation's result directly. A lookup for eligible users of one workflow step takes that step's ID and returns its list, including the agreed empty list when the query succeeds without matches. Do not require a single-item caller to make a one-element batch, read back its own key, and apply the shared no-match default.

Before, the caller handles the batch result shape:

```js
const eligibleUsersByStep = await listEligibleUsersByStep([stepId])
const eligibleUsers = eligibleUsersByStep.get(stepId) ?? []
```

After, the caller receives the promised list:

```js
const eligibleUsers = await listEligibleUsersForStep(stepId)
```

The single-item lookup can adapt an existing batch lookup without duplicating its query or eligibility rules. In this example the batch lookup returns a `Map` of step IDs to lists and omits keys with no matches:

```js
async function listEligibleUsersForStep(stepId) {
  const eligibleUsersByStep = await listEligibleUsersByStep([stepId])
  return eligibleUsersByStep.get(stepId) ?? []
}
```

The empty list is a successful result, not a recovery path for a rejected query. Keep rejections visible to the existing failure owner. Genuine batch consumers can still call `listEligibleUsersByStep(stepIds)` and use the keyed result; there is no need to wrap every batch API or replace one batch query with a call per item.

Caller-specific filtering is still useful after the lookup. For example, a picker can hide users already selected in that picker without redefining step eligibility:

```js
const selectableUsers = eligibleUsers.filter((user) => !selectedUserIds.has(user.id))
```

### Semantic Module-Boundary Review

Module-boundary alignment is semantic review, not a size or count check. The package supplies its policy through the `marlens-rules:module-boundary-alignment` agentic verification contract in `package.json` and `verifications/module-boundary-alignment.json`. This reference's Module Decomposition guidance and the Code Organization Reference's [Review Structure](code-organization-reference.md#review-structure-not-metrics), [Service Orchestration](operations-and-control-flow-reference.md#service-orchestration-readability), and [Pattern Fit and Non-Fit](operations-and-control-flow-reference.md#pattern-fit-and-non-fit) guidance remain authoritative. The contract asks the existing verifier model to assess ownership within touched implementations as well as changed or introduced boundaries. An unchanged export list is not an exemption. It does not make every extraction suspect: retain short modules when they own a meaningful invariant, domain action, volatile dependency, independent change axis, or genuinely reusable behavior.

Treat selected paths as review candidates, not interchangeable implementation targets. Review changed Vue single-file component logic, including script and template bindings that shape an API request, hand off form state, or delegate an action. Trace ownership across the changed call chain, including route registration, controller delegation, policy decisions, and service moves. Use ordinary test scenarios and assertions as caller or behavior evidence where they illuminate that chain. Review a test-support module, such as a factory or shared setup module, as a target when the change affects its own ownership, public surface, dependency direction, or state lifetime. A test-directory path alone does not decide its role.

OMP Verifier 1.29 discovers candidates by matching positive `pathTriggers` globs against changed paths. The `.vue` trigger does not inspect SFC blocks before selection, and JavaScript and TypeScript triggers still select matching test files. Make the distinction between implementation targets and behavior evidence in the assessment; it is not a conditional path exclusion.

For a changed production dependency use, apply [Project-Root Imports and Paths](types-modules-and-naming-reference.md#project-root-imports-and-paths). Verify the caller's core domain path, the dependency's owning domain path, and the supported public exports. Prefer short names such as `CreateService` or `Errors.Closed` when the caller already supplies their domain. Where the paths diverge, retain the public member path from the first distinct segment, such as `Items.Errors.InvalidQuantity` in an orders controller, even without a name collision. An import between services through their owning barrel still requires the [verified initialization rule](types-modules-and-naming-reference.md#sibling-services-through-the-owning-barrel). Do not invent bundles or widen exports, and preserve explicit project-local exceptions.

When a new import changes how a caller identifies a write failure, inspect both the caller's match and the producer's existing contract and changes. Apply [Write Failure Meaning Belongs to the Use Case](operations-and-control-flow-reference.md#write-failure-meaning-belongs-to-the-use-case). A catch moved to the right caller still leaks ownership if the producer had to change or export diagnostic wording so the caller could compare it. Check that changing copy alone cannot change classification. A supported structured identity or a shared constant that intentionally names an invariant can be a valid dependency. This is a check of the changed boundary, not an audit of unrelated dependencies. See [Shared Write Failure Ownership](../../examples/cohesive-module-review.md#shared-write-failure-ownership).

The standard requires changed code and applicable project guidance, with material state, caller, import and sibling relationships needed to establish responsibility and dependency direction. Project-specific architecture and naming take precedence over generic guidance.

For commit and final hunk review, compare all supplied before/after changes, including removed or moved responsibilities. If a hunk fully shows an operation's local calculation with its inputs and return, assess whether it adds a responsibility, dependency, state, or effect without concluding that the rest of the module is cohesive. For a cache write moved across a lock, the actual acquisition/release path or shared-cache caller can be decisive. Name the exact missing relationship and report `BLOCKED` if the supplied evidence cannot establish it. Binding guidance interprets the changes; it is not extra implementation to audit.

For an explicitly requested whole-file review, inspect the complete relevant touched implementation and trace material state/import/caller relationships. Recover bounded ranges or continuation as needed without dropping the original review scope. A wider audit is separate from hunk review; it is not a way to quietly fill in that review's evidence. In either scope, attribute findings to the actual responsibility and explain the mechanism; do not infer ownership from unchanged declarations, line counts, or structural checks.

For a finding, identify the actual changed location and the specific quality-standard requirement it fails, then correct the boundary or use an allowed reasoned bounded suppression. Re-run a fresh evaluation after correction; earlier assessments do not prove the changed code. This is advisor-assisted review, not a hard completion veto: final enforcement depends on OMP's native advisor behavior, as described in the [OMP Verifier scope and manifest contract](https://github.com/klondikemarlen/omp-verifier/blob/main/README.md).
