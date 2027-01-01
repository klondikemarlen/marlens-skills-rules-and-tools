# Code Organization Reference

Use this when a change needs clearer names, files, modules, service boundaries, data handoffs, or dependency direction. This reference is intentionally stack-neutral: project-local architecture and naming conventions still win. Apply its preferences as [contextual defaults](guidance-precedence-reference.md#contextual-defaults), not universal rewrites.

For a one-page introduction to these tradeoffs, see [Choose Well](../choose-well.md).

For type contracts, imports and state names, see [Types, Modules, and Naming](types-modules-and-naming-reference.md). For error handling, services, guards and pattern selection, see [Operations and Control Flow](operations-and-control-flow-reference.md).

## Core Idea

Code organization is not more folders, more layers, or more pattern names. It is arranging names, files, modules, boundaries, and dependencies so the next maintainer can answer locally and quickly:

1. What domain action or user-visible operation is happening?
2. What invariant, side effect, or external dependency is owned here?
3. What values cross this boundary, and were they parsed or validated once?
4. What changes together, and what should remain isolated?
5. Which dependencies point inward or outward, and are there cycles?
6. Does this abstraction solve a current problem, or only prepare for an imagined future?

Use the smallest structure that makes ownership, change axes, data handoffs, and volatile decisions obvious.

## Human Readability

Human readability is an ordinary engineering standard, not an optional cleanup phase. Optimize for the next maintainer's effort to understand, change, and trust the code while preserving correctness and the project's conventions.

When choosing a design, prefer the simpler correct flow over concurrency added only for presumed speed. For two independent reads, `const account = await readAccount()` followed by `const orders = await readOrders()` makes the steps explicit. Start them together when overlap is required behavior or representative measurements show that waiting in sequence causes a meaningful delay for users. A behavior-preserving refactor is different: do not serialize existing concurrent starts or change which work runs on rejection.

**Goal:** Make each meaningful operation readable in execution order. Prefer one statement per line, descriptive names, and visible logical steps over semicolon-packed statements, compressed callbacks, or expressions that hide effects. Human comprehension takes precedence over token savings.

**Caveat:** This is not one function call per line or a ban on an idiomatic expression, fluent query, or simple projection. Preserve meaningful expressions and the specific exceptions below; do not manufacture one-use variables, trivial helpers, or unrelated formatting to satisfy a visual quota.

The [Zen of Python](https://peps.python.org/pep-0020/) informs explicit, simple, readable choices; the [Rails Doctrine](https://rubyonrails.org/doctrine/) informs useful conventions and cohesive integrated systems. Apply their intent pragmatically, not as permission to impose Python syntax, Rails architecture, or abstraction for its own sake on another project.

- Choose explanatory function and variable names that reveal domain purpose and effects, not vague mechanisms or unnecessary abbreviations.
- Keep an adequate variable name even on a line being edited. If `position` still means the same thing, changing it to `itemPosition` adds noise. If a reorder fix distinguishes a displayed position from a stored sort key, keep the names that make those roles clear. In review, explain the distinction a rename buys or revert it. Requested naming work and binding project conventions still apply.
- In production code, name an integration instance for the dependency the caller invokes. If sibling services call `sharePointIntegration.getFolderByName()`, use `sharePointIntegration` for that same dependency: `graph` suggests the underlying SDK client, and `folder` names the resource being looked up. Keep `graph` for a binding that really is the Graph client. Follow the established role name rather than mechanically copying the class name.
- When binding a newly constructed named domain error, prefer the full error name in the language's local identifier style. `sharePointFolderCopyError` keeps the provider and resource visible where the value is logged or thrown; `copyError` does not. Use the same name in analogous changed branches and test setup. An unclassified catch binding or a cause passed through unchanged can still be `error` or `cause`; do not introduce a same-value alias just to rename it. See the [worked remote copy flow](../../examples/scoped-readability-review.md#remote-copy-failure-ownership).
- Keep responsibilities cohesive and related steps together. Make dependencies, state ownership, side effects, and failure paths visible.
- Make invocation-specific lifecycle policy visible at the call site. For example, a lock wrapper owns acquisition, work, and release; a copy that can tolerate release failure after successful work can pass an `onReleaseFailureAfterSuccess` callback. Do not use a broad promise catch that also absorbs acquisition or work failures. Keep an inherited hook when the policy belongs to every use of the subtype, not just one invocation.
- Prefer straightforward sequences, guard clauses, and shallow nesting when they clarify control flow. Use explicit intermediate steps instead of dense expressions when they reduce mental reconstruction. For optional inputs whose absence selects a return or fallback, follow [input-object guards](operations-and-control-flow-reference.md#guard-clauses-and-exceptional-responses) before deriving property locals.
- Use consistent formatting and blank lines to separate meaningful logical steps; follow [Whitespace Matters](../../rules/whitespace-matters.md).
- Extract when a name and boundary make an operation, shared invariant, or meaningful repeated work easier to understand or change. A real boundary can help even with one caller; a repetition count does not justify another layer.
- Before sharing code, types, or values, ask: **Should a change for one consumer propagate to the other?** Similar branches can have independent owners. Keep an optional upload-failure message and a required sign-in message with their own branches even if both currently offer “Try again.” Let either change without tracing or editing the other. If two entrypoints enforce the same attachment eligibility rule, reuse the decision at its owner so a rule change reaches both. Judge the cost of the extra hop against the clarity or common contract it buys, not the number of lines saved.
- Explain non-obvious constraints and decisions in comments, not behavior already expressed clearly by the code.
- Avoid repeating generic extraction history or assurances that licensing and attribution were preserved in source headers; use the repository's standard license and central attribution material for general provenance. Retain concise per-file notices required by the applicable license and useful technical rationale. Apply an accepted correction to analogous headers within the authored or requested review scope, not a repository-wide sweep. Uncertainty about license choice does not authorize changing licenses or removing required notices; leave unclear obligations intact pending clarification.

When a `for` loop follows another statement in the same block, normally leave one blank line before it. This makes distinct steps visible, such as [running a batch of copies and then inspecting the results](https://github.com/icefoganalytics/wrap/pull/918/commits/c80668caa9):

```typescript
async function copyDocuments(documents: Document[]) {
  const copyResults = await Promise.allSettled(documents.map(copyDocument))

  for (const result of copyResults) {
    recordCopyResult(result)
  }
}
```

When the loop is the first statement of a method or nested block, start it immediately after the opening brace, even when more work follows the loop:

```typescript
function recordCopyResults(copyResults: PromiseSettledResult<void>[]) {
  for (const result of copyResults) {
    recordCopyResult(result)
  }

  updateCopySummary()
}
```

Apply this as a readability default in code being edited, not a lint requirement or a reason to reformat unrelated code.

Lint cleanup and refactoring must distinguish current behavior from the intended contract. An ineffective declaration, guard, or configuration can still express a purpose; no current runtime effect is not evidence that it is obsolete. Inspect surrounding code, callers, relevant documentation, tests, and accepted maintainer corrections before choosing repair or removal. Ask whether to repair or remove only when that intent remains genuinely ambiguous. Once the intended contract is established, repair its enforcement rather than deleting the construct merely to clear a diagnostic. Remove genuinely obsolete code when its retirement is established; do not ask a question solely because the code is ineffective.

For example, Ruby `private` before `def self.…` does not make those singleton methods private. If the accepted intent is private class helpers, `private_class_method` for the relevant methods or visibility inside a singleton-class body are contextual repair options, not a universal rewrite. Check the actual helper callers and preserve the intended public entrypoints; an existing external caller may reveal a contract conflict to resolve, not permission to silently discard accepted privacy.

Verify the accepted intended contract, not just unchanged broken behavior or a clean linter. For the private-helper example, check that ordinary external calls cannot invoke the helpers while the supported public operation still works. Do not freeze the defect into expectations. An explicitly requested behavior change instead defines the new contract to implement and verify; preserving current behavior is not a reason to reject that change.

When a boolean flag selects distinct actions, prefer intention-revealing operations such as `enableFlightMatching()` and `disableFlightMatching()` over internal calls to `updateFlightMatching(true)` and `updateFlightMatching(false)`. Move each existing branch into its named operation; keep shared mechanics in their existing owner rather than copying the implementation. An adapter may still dispatch an actual boolean control payload:

```typescript
function enableFlightMatching(): void {
  if (!availableFlight.value) return

  applyAvailableFlight(availableFlight.value)
  nextTick(refreshValidation)
}

function disableFlightMatching(): void {
  restoreOriginalFlight()
}

function updateFlightMatching(isEnabled: boolean): void {
  if (isEnabled) {
    enableFlightMatching()
  } else {
    disableFlightMatching()
  }
}

// Internal work requests the action directly; the control uses the adapter.
watch(delayedFlight, enableFlightMatching)
```

This excerpt assumes the existing enable branch owns the availability guard, matching effect, and deferred validation, while disable owns restoration. Preserve the actual branches' guards, effects, evaluation order, deferred timing, and failure behavior when extracting them; do not add or remove work to fit the example. Ordinary boolean data, predicates, and framework payloads remain valid, and this does not require trivial wrappers for every boolean parameter.

For independent behavioral settings of one cohesive operation, make option names visible at the call site with an options object or language-supported keyword arguments. Naming positional parameters only in the implementation does not explain `validateDestinations(destinations, false, false)`. Prefer:

```typescript
validateDestinations(destinations, {
  isActual: false,
  requireSelection: false,
})
```

First reassess the operation: these flags may legitimately select the data representation and required-selection validation for one destination validator. Preserve that single owner when cohesive; if flags instead conceal distinct actions, use intention-revealing operations rather than mechanically wrapping them in an object. Migrate all in-scope callers and signatures together, retaining requiredness, defaults, validation branches, errors, and evaluation behavior. Ordinary boolean data, predicates, and framework-defined payloads do not require wrappers. During review, inspect the caller's readability and the operation's responsibility, not just whether parameter names exist in its definition.

Before adding an option, check what the owning API does when the caller omits it. This applies to first-party APIs and components as well as installed libraries and frameworks. For example, send the requested page number but omit page size when the endpoint's default meets the list's needs. This lets the endpoint own the default instead of making each client repeat today's value. Keep an explicit option when the caller's contract requires it; removing an override must preserve required behavior, including timezone and security, without changing other callers.

In Bash configuration, prefer the readable `source path` keyword over `. path` for newly added or modified source commands. Keep POSIX `sh` scripts portable with `.` and do not rewrite unrelated lines.

Before explaining an initialization or import-order workaround with a comment, check whether a simpler supported arrangement can remove the workaround itself. For example, prefer a directly imported mock module over asynchronous hoisted helper initialization when it preserves the required registration order and isolation. Rebuild the arrangement and verify affected consumers rather than merely deleting its explanation. Retain rationale for genuine framework constraints and non-obvious invariants when no simpler correct arrangement exists; this is not a universal mocking pattern or permission to refactor unrelated tests.

### Human-Facing Command Modes

For new or changed human-facing commands, prefer a plain word for a distinct mode when its position makes the meaning clear. Keep flags for independent modifiers or value-bearing settings. Use a flag if a bare word would be ambiguous with a target or value; do not rename unrelated commands or change behavior just to adopt this default.

For example, prefer `ompi control restart all now` to `ompi control restart all --now`: `now` follows the `all` target and selects the interrupting mode instead of an ordinary restart. By contrast, in `ompi control list --profile work --json`, `--profile work` sets the scope and `--json` selects the output format; neither changes listing into a different action. These examples explain command design, not permission to interrupt sessions or a request to change restart behavior.

Make completion follow the grammar that accepts the command on each supported interactive surface. In this example, `ompi control restart all n` in the shell and `/ompi restart all n` in OMP should complete to `now`. Do not offer `now` where a target is still required, after selecting a mode, or where the current command or target does not allow it. Offer flags separately where valid, including value completions where supported. Exercise a real completion keystroke on each supported surface with both a valid prefix and an invalid position; a help entry or a suggestion on only one surface is not proof for the other.

### Mirrored Contract Comments

When separately owned implementations intentionally mirror a contract, document synchronization reciprocally at both locations, identifying the counterpart file and function. For query encoders, name the operation when it provides a useful boundary and keep a test-only helper module-private:

```typescript
// frontend/api/query.ts
// Keep encodeQuery in sync with tests/support/request.ts#encodeTestQuery.
export function encodeQuery(query: Query): string {
  return stringify(query, queryEncodingOptions)
}

// tests/support/request.ts
// Keep encodeTestQuery in sync with frontend/api/query.ts#encodeQuery.
function encodeTestQuery(query: Query): string {
  return stringify(query, queryEncodingOptions)
}
```

These excerpts assume each boundary's existing serializer/options and caller; preserve exact encoding behavior rather than adopting new options. The test helper is not exported. Reciprocal references expose intentional synchronization without forcing a runtime dependency across boundaries. Extract only a meaningful operation, not every callback, and do not annotate coincidental duplication.

### Function Calls Before Construction

By default, evaluate function calls into descriptive named variables before constructing an array or object, including calls in property values, computed keys, spreads, and array elements. This applies to synchronous computations and asynchronous factory/query calls, not just expensive work. Keep meaningful operations inspectable; do not add placeholder aliases for already-available values. The [simple message formatting](#simple-message-formatting), [linear test expectations](#linear-test-expectations), [simple serializer projection](#simple-serializer-projections), and [existing policy allowlist](#existing-policy-allowlists) exceptions permit contextual inline construction when extraction adds no meaning.

Keep each evaluation within its original execution scope: a branch, loop iteration, callback invocation, lazy getter, or transaction must still own its work. Preserve evaluation count and left-to-right order, conditional/short-circuit execution, receiver binding, async/concurrent starts and awaits, rejection ownership, spread precedence, and returned identity. Capture intervening effectful property/index reads at their original evaluation points when needed; do not hoist a later call ahead of an earlier getter or turn concurrent starts into sequential awaits.

```typescript
function buildPreview(rows: Row[], container: Container, isVisible: boolean) {
  if (!isVisible) return null

  const gaps = captureGaps(rows, container)
  const bounds = container.getBoundingClientRect()

  return {
    gaps,
    bounds,
  }
}
```

The calls still run only for a visible preview, in the original order, and the returned object contains the exact computed values. A function body defined inside an object or array remains deferred: extract a call inside that body at invocation time, never into construction-time setup. For native test factories, apply the same rule within each scenario's Arrange scope; factory API and association choices remain owned by [Scenario-Oriented Verification](#scenario-oriented-verification).

For a meaningful computed result consumed by another nested call, also prefer a descriptive local when it makes the processing step inspectable and gives a useful debugger breakpoint. Preserve short-circuit execution and avoid trivial aliases or wrappers; the general construction rule above does not make every other nested expression a violation.

Let the reader see where a value comes from. In a log context, `sourceSharePointFolderId: sourceSharePointFolder.id` distinguishes the source from the destination at the point of use. Introducing `const sourceSharePointFolderId = sourceSharePointFolder.id` just to use object shorthand makes the reader look elsewhere without explaining anything new. Keep a local when its name explains a decision or when taking a snapshot before a mutation matters.

Prefer a short qualified property read when its receiver answers “whose value is this?” In a policy, keep `this.user.id === this.record.ownerId` even when another guard also reads `this.user.id`. A local called `userId` removes the actor from view without adding meaning. Repetition alone does not justify an alias. Bind a local when it clarifies a distinct role, names a computation, narrows a checked association, or deliberately captures a value before it changes. Destructuring is a way to write a useful binding, not a reason to introduce one.

Resolve fallback expressions into descriptive `const` bindings before assembling an object or array, then use property shorthand where names match:

```typescript
const passengerName = item.passengerName ?? null

return {
  passengerName,
}
```

This replaces `passengerName: item.passengerName ?? null`, not a direct property read that had no fallback. Null and undefined still yield null; an empty string remains an empty string. Preserve the original operator (`??` versus `||`), fallback laziness, execution scope, property-read order, and evaluation count. Capture earlier effectful reads before preparing a later fallback; never hoist it across a guard or callback. This does not authorize adding/removing fallback behavior, redundant aliases for direct reads, or extracting simple literal options.

Name a lookup that selects a payload value by a runtime key before assembling the object. The local names the selected value; a direct property read such as `item.id` or a literal can stay inline:

```typescript
const label = labelsByState[state]

publish({
  label,
  id: item.id,
})
```

This replaces `label: labelsByState[state]`, not a fixed-property read spelled with brackets. Keep the lookup in the branch or callback that needs it, preserving its evaluation count and its order relative to surrounding reads and effects. If extracting it would move it ahead of an earlier getter, capture that earlier read at its original evaluation point.

#### Simple Message Formatting

Prefer interpolating named values or direct property reads, such as in `` `Downloaded ${artifact.name}.` ``; do not introduce an alias for a direct read. If an expression chooses a fallback or prepares a value for a protocol, name its result before building the string. Keep that preparation in the branch that needs it, preserving fallback laziness and the original evaluation order and count. For example, encode a key only in the branch that builds the download URL:

```typescript
if (artifact.isDownloadable) {
  const encodedArtifactKey = encodeURIComponent(artifact.key)

  return `/downloads?key=${encodedArtifactKey}`
}
```

In contrast, a short, pure formatting call on an already-available value may stay in a readable message interpolation when its result is used only there. This includes messages in object properties and decorator options. Keep shared inputs named, and keep formatting results named when reused or clearer as a separate step.

```typescript
const allowedOutcomes = ["approved", "rejected"]

class OutcomeInput {
  @IsIn(allowedOutcomes, {
    message: `Outcome must be one of: ${allowedOutcomes.join(", ")}.`,
  })
  outcome!: string
}
```

`allowedOutcomes` remains the named source used by both the validator and the message. Only the display join is inline; the validator still checks the same values and the message still reads `Outcome must be one of: approved, rejected.` This exception does not cover validation, lookups, or effects. Preserve evaluation scope, timing, count, and order, as well as error behavior and exact rendered text. Keep the local if moving the call would cross a guard, a lazy boundary, or an order-sensitive operation.

When rendering history events in application code, separate **which event happened** from the steps needed to render that event. A rejection might read `event.data.reason`, choose the missing-reason message when absent, and otherwise escape the reason for the output context. Delegate that branch to `renderRejectedStep(event)`. If completion owns a different combination of fields and fallback wording, give it its own `renderCompletedStep(event)`. Share the existing escaping primitive, not a helper that takes a label and switches between the two policies. A branch that only returns `"Submitted"` and a simple default can stay inline; one method per case is not the goal. For server-side markup templates, [prepare display data outside the template and escape it at output](express-light-rail-backend-concepts-reference.md#server-rendered-approval-report).

#### Linear Test Expectations

Prefer linear top-to-bottom code wherever it reduces reconstruction, not only in assertions. Retain meaningful domain boundaries, necessary branches, lazy work, and reusable abstractions. In tests, keep a simple actual-value query and its expected shape together; inline one-use asymmetric matchers rather than aliases without domain meaning. This is an explicit exception to the construction default, including matcher calls inside expected arrays and objects:

```typescript
expect(
  await TravelSegment.findAll({
    where: {
      travelAuthorizationId,
    },
    order: [["position", "ASC"]],
  })
).toEqual([
  expect.objectContaining({
    position: 1,
    departureLocationId,
  }),
  expect.objectContaining({
    position: 2,
    arrivalLocationId,
  }),
])
```

Do not require `savedTravelSegments` or one-use `expectedTravelSegment` matcher aliases solely for construction guidance. Preserve exact values, ordering, matcher strength, query options, and execution count. Follow [Expected Object Layout](#expected-object-layout). Keep meaningful setup, reused actual results, complex computations, timing/snapshot locals, and behavior-specific assertions. Do not hide assertions in helpers or synthetic bundles, weaken coverage, or inline arbitrary factories/effects under this exception.

#### Existing Policy Allowlists

When extending an established policy attribute allowlist, retain its inline inherited spread and nested permission calls rather than extracting one-use locals solely for the construction default:

```typescript
permittedAttributes() {
  return [
    ...super.permittedAttributes(),
    "actualPrimaryDestinationId",
    {
      travelSegmentActualsAttributes: this.travelSegmentActualsPolicy.permittedAttributesForBulkReplace(),
    },
  ]
}
```

Here the accepted change adds the permitted scalar field; the nested bulk-replace permission API remains required. Use the actual policy and permission contract, not these illustrative identifiers. Review accepts the inline shape without demanding `inheritedAttributes` or `travelSegmentActualsAttributes` aliases. Retain meaningful computations, sequencing/snapshot locals, or reused results when needed to preserve permission behavior and evaluation order/count. This exception is bounded to the existing policy-allowlist idiom, not a universal preference for inline calls.

The action gate decides whether the caller may act and denies by default. The allowlist decides which client fields the action accepts; it neither calls the gate nor repeats its role and ownership branches. If both an administrator and an owner independently qualify to update a project, list `title` once when both may submit it. Check a role in the allowlist only for a deliberate field-level grant, such as adding an administrator-only `billingContact`. Always enforce the action gate separately.

Declare independently owned field groups in their standard action methods; incidental overlap doesn't need a shared getter or `fields(isCreate)` builder. When a create method deliberately inherits future changes to the standard list, use the established spread convention: `return [...this.permittedAttributes()]` for the same fields, or `return [...this.permittedAttributes(), "category"]` to add a create-only field. Don't add an override just to show the spread. Preserve evaluation order and existing permissions.

#### Simple Serializer Projections

A simple field projection such as `...pick(record, [fields])` may stay inline in a serializer response when it makes the output shape clearer and a one-use temporary adds no meaning. Do not introduce an `attributes` alias solely because the projection is a function call. Preserve expanded field lists and existing local conventions; this exception does not justify compacting or rewriting unrelated serializers.

For example, inside a serializer with an existing `serializeDepartureTime` helper:

```typescript
perform() {
  const departureTime = this.serializeDepartureTime(this.record.departureTime)

  return {
    ...pick(this.record, [
      "id",
      "departureOn",
      "arrivalLocationId",
    ]),
    departureTime,
  }
}
```

The projection selects unchanged fields; `departureTime` names a meaningful transformation. Keep meaningful transformation/serialization stages, reused results, effectful operations, asynchronous work, and required sequencing explicit. This is not permission to inline every synchronous call, nested serializer, factory, or query. The inline projections in [Repeated Serializer Normalization](operations-and-control-flow-reference.md#repeated-serializer-normalization), [Serializer Timestamp Conversion](operations-and-control-flow-reference.md#serializer-timestamp-conversion), and [Private Helper Inputs](operations-and-control-flow-reference.md#private-helper-inputs) use this same exception.

Preserve evaluation count and order, selected fields, and spread precedence. The example assumes the time transformation already precedes the projection; do not move it across the projection merely to match the example. A projection can read getters or proxies: when those reads are effectful or order-sensitive, retain their original evaluation points and any meaningful sequencing locals.

For the ownership decision behind those field lists, compare [Shared and Independent Projections](express-light-rail-backend-concepts-reference.md#shared-and-independent-projections).

### Simple Construction and Values

Keep straightforward, call-specific option literals inline when their fields already explain their meaning: use `{ arrayLimit: 1000, parameterLimit: 1500 }` rather than one-use `MAX_QUERY_ARRAY_LENGTH` and `MAX_QUERY_PARAMETER_COUNT` aliases. These values illustrate preserved inputs, not parser limits to adopt elsewhere.

Matching literals at two call sites are not, by themselves, a reason to extract a binding. Mutually exclusive archive and restore branches can each pass `where: { collectionId, recordId }` when it simply identifies the target of that write; a generic `where` binding would hide the target without naming a separate decision. Name options or predicates when the name explains a domain rule or when callers are meant to change together. For example, keep one named retry policy when scheduled and manual deliveries must obey the same limits.

Retain meaningful computed intermediates and deliberate snapshots. When inlining options or predicates, preserve spread precedence, property-read timing, and evaluation order and count.

For a simple value constructed from already-available fields solely to assign it to state and return it, prefer direct construction at the owning property rather than a staging local:

Before:

```typescript
const statistics = { centreCount: totalCount, communityCount: summaries.communityCount }
state.statistics = statistics
return statistics
```

After, when `state` is a plain object with unchanged read/write semantics:

```typescript
state.statistics = { centreCount: totalCount, communityCount: summaries.communityCount }
return state.statistics
```

Retain a local for meaningful computation or a required snapshot. Return the property only when getters, setters, reactive wrapping, intervening mutations, and identity semantics cannot change the original return contract; a reactive proxy read is not necessarily the constructed object's identity. Preserve property-access timing and evaluation count rather than introducing a new state read merely to remove a name.

Keep simple single-field object type annotations inline when they read well, such as `const response: { id: string } = await request()`. For an ordinary single-field object argument, judge the whole call: prefer `logger.error(message, { error })` when the call reads comfortably. When a call is harder to scan, either wrap the chain or put the field on its own line. Use nearby equivalent branches as a guide, not field count or formatter width.

For example, keep the status and response body together while wrapping the message to match adjacent error responses:

```typescript
return response.status(422).json({
  message: "The selected destination is not available for this trip.",
})
```

This is a layout choice, not a template. Preserve the status, payload, and evaluation; retain stronger project conventions and the [existing multiline treatment](#diff-friendly-configuration-layouts) for nested responses and other applicable shapes.

In named input declarations, group required members before optional members, preserving their relative order within each group where possible. This is declaration organization: preserve names, types, nullability, optionality, defaults, positional APIs, evaluation order, and runtime behavior. Do not reorder value expressions or sweep unrelated files. For Vue prop examples, see [Multiline Prop Object Types](vue-component-authoring-reference.md#multiline-prop-object-types).

For straightforward persistence payloads made only from stable, already-available fields, prefer an explicit object literal at the creation call instead of staging a trivial `attributes` object and spreading it later. Keep the creation fields visible even when the same simple fields appear in current- and future-period calls. For example, replace this staging:

```typescript
const attributes = { centreId, categoryId, amount }

await AdministrationCost.create({ ...attributes, fiscalPeriodId: currentFiscalPeriodId })
await AdministrationCost.create({ ...attributes, fiscalPeriodId: futureFiscalPeriodId })
```

With the same fields at their uses:

```typescript
await AdministrationCost.create({
  centreId,
  categoryId,
  amount,
  fiscalPeriodId: currentFiscalPeriodId,
})
await AdministrationCost.create({
  centreId,
  categoryId,
  amount,
  fiscalPeriodId: futureFiscalPeriodId,
})
```

Use the actual persistence API and fields; this is a contextual readability preference, not a ban on variables or spreads. Retain meaningful normalization, computed intermediates, shared domain payloads, and snapshots that clarify or preserve a contract. Preserve values, evaluation count/order/timing, async control flow, and rightmost spread precedence, including an explicit `undefined` override. Do not duplicate getter/computation effects or reread changed bindings merely to inline a payload; retain necessary preparation at its existing evaluation point. Do not apply this preference to duplicate shared configuration or refactor unrelated calls.

Bind an indexed element to an explanatory local before accessing its properties: `const sourceRow = rows[sourceIndex]`, then `sourceRow.workflowStepAttributes.groupIdentifier`. For optional access, retain the original short-circuit boundary, such as `sourceRow?.owner.id`; do not silently make a required nested property optional. Evaluate the index once and preserve evaluation order. Apply accepted corrections to equivalent occurrences within the requested review scope, not unrelated files or trivial helper extractions.

In attribute payloads and matching destructuring, put ordinary scalar fields first and group nested association/assignment inputs at the bottom, such as `title`, `priority`, `dueInDays`, then `tagsAttributes` and `playersAttributes`. Follow stronger local conventions and preserve values, spread precedence, getter/evaluation order, and behavior; do not mechanically reorder arbitrary configuration objects.

Complexity measurements identify places to inspect, not quality targets. Preserve a cohesive implementation when splitting would add navigation and indirection. Apply improvements within the requested scope; baseline quality does not authorize unrelated refactoring.

During feature or PR work, incidental cleanup is eligible only in an existing file where the requested work also changes effective code or a meaningful contract. Remove files whose net PR diff is solely incidental import cleanup, formatting, whitespace, or export ordering. Meaningful type, schema, and test changes count; runtime behavior need not change. Preserve explicitly requested cleanup and changes necessary for project tooling or the accepted contract.

When this scope correction is accepted, inspect the complete in-scope PR for equivalent incidental-only files, not just the selected review line. Preserve other owners' work and remove only the unrelated cleanup from the proposed change.

A legitimately touched file is not permission to relocate its unchanged setup declarations or initialization calls. Preserve their established relative placement unless requested behavior, an actual dependency/initialization order, project tooling, or explicitly requested cleanup requires a move. For example, leave an unchanged `const snack = useSnack()` beside its original form setup rather than moving it solely because the file gains store logic. Necessary new declarations and justified ordering changes remain valid; preserve initialization effects and do not impose a universal declaration order. When this correction is accepted, inspect analogous incidental moves across the complete in-scope PR, preserving other owners' changes rather than restoring only the highlighted line or sweeping unrelated files.

### Expected Object Layout

When writing a non-empty expected object, including a partial-matcher argument, default to one property per line:

```typescript
expect(result).toEqual(
  expect.objectContaining({
    id: cachedBookingEvent.id,
    deletedAt: null,
  })
)
```

In review, accept an equally clear compact expected object, including a compact multi-property object, unless an explicit binding project rule or accepted task requires a layout. Do not ask for a rewrite or an explanation solely because a clear assertion is compact. When layout obscures what the test checks, name the specific readability problem; when a binding rule applies, cite it. Preserve exact expected values, property order, and matcher strength regardless of layout. Do not weaken a behavior-specific assertion or reformat unrelated tests.

### Scoped Readability Review

Compare every ordering or formatting change with the accepted task and baseline, including computed-property moves and destructuring reorderings within otherwise legitimately changed files. Require a concrete task, dependency/initialization, or binding-convention reason; a touched file alone does not justify churn. Preserve justified normalization, explicit cleanup, and necessary formatting without diff-size quotas or a blanket refactoring ban. [Whitespace Matters](../../rules/whitespace-matters.md) owns whitespace/import scope. Apply [Diff-Friendly Configuration Layouts](#diff-friendly-configuration-layouts) and [Expected Object Layout](#expected-object-layout) to their respective scopes.

Distinguish a preference among readable designs from a finding. Explain the concrete tradeoff and honor the maintainer's in-scope choice when both options satisfy the applicable contracts. For example, a consistent shared record loader for PATCH and DELETE may do more preloading than those handlers consume, but it also lets readers follow one loading path. Selective preloading is an optional recommendation unless evidence shows a material impact, such as request traces showing extra queries causing an accepted latency limit to be exceeded. Investigate and report evidenced correctness, security, and material performance risks and violations of binding requirements; the choice of a readable design does not waive them. Do not treat missing evidence needed to assess a required contract as proof that the design is safe.

For changed locals, guards, and helper boundaries, compare the original and proposed operation from the caller through the effect. Explain what the reader learns from each name or call boundary, and assess async checkpoints together. Use [Identity Across Awaits](#identity-across-awaits) and its worked examples; neither fewer locals nor more helpers proves an improvement.

For a forwarding helper, compare the enclosing caller with the helper and with the delegated call inline. Apply [Service Orchestration Readability](operations-and-control-flow-reference.md#effect-oriented-method-slices): weigh the domain step made visible against the extra hop. When the task preserves or restores an existing flow, inspect the actual PR base as well as the reviewed change; a helper restored by a fixup is not necessarily a new design.

Apply the [indexed-element guidance](#simple-construction-and-values) to meaningful values selected inside chains, including expressions moved into a named helper. For example, replace `line.split(":", 1)[0].trim().toLowerCase()` with `const [rawFieldName] = line.split(":", 1)`, `const trimmedFieldName = rawFieldName.trim()`, then `const fieldName = trimmedFieldName.toLowerCase()`. Keep evaluation count, order, the split limit, and any optional-access boundary. A direct `fieldName.toLowerCase()` needs no extra binding. In the authorized scope, follow restored write calls into the payload construction too; use [Function Calls Before Construction](#function-calls-before-construction) without extending review to unrelated payloads.

The supplied `marlens-rules:scoped-readability` contract reviews these decisions alongside construction and operation clarity. Missing accepted-task, baseline, changed-code, or governing guidance evidence is `BLOCKED`, not permission to infer intent or approve from formatter/typecheck success. Cite specific changed locations and their justification or violation, assess the complete supplied scope, and request a fresh assessment after correction. See the contrasting [scoped readability scenarios](../../examples/scoped-readability-review.md); Verifier owns capture, execution, and native result delivery, not this policy document.

### Operation Calls and Completion

Generally avoid unary `void` used only to discard an operation's result. Use a plain expression statement when no result is needed, `await` when completion must precede the next step, or a meaningful binding when the result or pending operation has an owner. Do not introduce unused placeholder bindings merely to replace `void`. TypeScript `void` return types remain valid; this preference concerns the unary operator, not the type.

```typescript
// Pending-state test: the operation owns its rejection through the existing
// application error boundary; the controlled save has not settled.
wrapper.vm.commitEdit()
expect(wrapper.vm.isSaving).toBe(true)
```

```typescript
// Completion test: wait for the existing successful save to finish.
await wrapper.vm.commitEdit()
expect(wrapper.vm.isSaving).toBe(false)
```

These excerpts assume the existing test setup supplies the controlled operation and error boundary. Preserve intentional concurrency, pending observations, deferred callbacks, and established rejection handling; neither removing `void` nor adding it handles a rejected promise. Awaiting a pending operation can hang the test or erase the state being tested. Where a caller owns rejection, preserve its meaningful returned/awaited promise or existing explicit handler rather than silently dropping it.

For an intentionally concurrent operation that already owns the whole error decision, see [Detached Operation Failure Forwarding](operations-and-control-flow-reference.md#detached-operation-failure-forwarding) before removing a launch-site wrapper.

### Mutually Exclusive Alternatives

Use one flat `if`/`else if`/`else` chain or `switch` when outcomes are peer answers to the same question. Predicates may overlap; the chain makes the priority that selects one outcome visible. Use a guard to exclude an input or circumstance from the decision entirely. Keep independent checks independent when more than one can apply. Returning from a branch does not make it a guard.

For example, a missing workflow step cannot have a completion explanation. For a present step, checklist completion takes priority when both rules apply:

```typescript
function explainCompletion(step: WorkflowStep | null) {
  if (step === null) return null

  if (step.dependsOnChecklist) {
    return "Complete every required checklist item."
  } else if (step.requiresAllPlayers) {
    return "All assigned players must complete the step."
  } else {
    return "One assigned player can complete the step."
  }
}
```

For transactions whose amounts are nonnegative bigint minor units and whose supported types are Sale, Refund, and Void, a clear loop and `switch` suffice; no reduction or `sumBy` rewrite is required:

```typescript
let total = 0n

for (const transaction of transactions) {
  switch (transaction.type) {
    case "Sale":
      total += transaction.amount
      break
    case "Refund":
      total -= transaction.amount
      break
    case "Void":
      break
  }
}
```

This groups the decision without changing bigint arithmetic or the no-op Void behavior. Preserve the actual sign convention and handling of unsupported types; this is not a blanket ban on early returns or `continue`.

When a producer already selects distinct presentation cases using domain selectors such as mode and outcome, keep the template's cases aligned in one flat branch structure. The template can use the same selectors or consume a variant key assigned by the producer instead of repeating the selection logic. Neither the presence of a label nor the length of a list determines the variant; check optional content inside the case that displays it. Cases with identical presentation can share a branch. Keep domain policy with its existing owner and share formatting in the data-preparation owner or markup through the renderer's existing partials, not functions declared in the template. See the [producer and template example](express-light-rail-backend-concepts-reference.md#server-rendered-approval-report).

### Diff-Friendly Configuration Layouts

For extensible configuration/defaults objects, prefer one entry per line with trailing commas where supported, even when there is currently one entry. Apply the same layout to nested non-empty response objects and multi-property decorator option objects such as `@Attribute` options. An addition should not rewrite an existing entry or its delimiters:

```typescript
const defaults = {
  loading: false,
}

// Adding a setting changes only the new entry:
const extendedDefaults = {
  loading: false,
  disabled: false,
}
```

```typescript
const response = {
  summaries: {
    communityCount,
  },
}

class TravelOrderEvent {
  @Attribute({
    type: UtcSqlServerDateTime,
    columnName: "HostEventTimeStamp",
    allowNull: true,
  })
  declare eventTimestamp: Date | null
}
```

Keep import/destructuring conventions distinct from value-object layout. Check objects authored or meaningfully changed by the accepted task, plus any explicitly requested normalization scope; an import-only correction does not authorize response/decorator reformatting elsewhere.

This applies beyond Vue defaults. Preserve multiline extensible layouts rather than compacting them solely because a formatter permits it, subject to project formatting constraints. Small self-contained types and call arguments may remain inline as above; this is not a mandate to expand every expression or sweep unrelated formatting.

A binding local layout rule can also cover production call arguments. For example, in a project that requires one property per line, expand the compact second argument in this changed call even if the formatter accepts it:

<!-- prettier-ignore -->
```typescript
throw new ExportError(
  "Could not build the report export.",
  { reportId, cause }
)
```

Use the same arguments and order in the required layout:

```typescript
throw new ExportError("Could not build the report export.", {
  reportId,
  cause,
})
```

Where the project permits compact objects, the compact argument is not a finding on its own. Review newly authored or meaningfully changed arguments; leave unrelated calls alone.

In test Arrange, put each property of an explicit multi-property scenario record on its own line, whether the record is passed to an individual factory call or appears in a collection. These named inputs explain the case, even when the object could fit on one line. Keep record values, property and record order, and factory calls and lifecycle unchanged; review the scenario being authored or changed, not unrelated tests. An ordinary small call argument is still eligible for the compact layout above.

Keep existing multiline lists of meaningful scenario records readable even when the argument fits on one line. Use one entry per line (expanding the properties of a record where needed), including lists passed directly in Act. For example:

<!-- prettier-ignore -->
```typescript
await reassignReviewers([
  { reviewerId: firstReviewer.id },
  { reviewerId: secondReviewer.id },
])
```

The two reviewers are useful to compare independently. A simple argument such as `await reassignReviewers([])` may remain inline. Preserve record order and values, follow required project formatting, and do not reformat unrelated calls.

#### Worked Review: Invoice Fee Selection

Review an invoice creation change and its scenario for rejecting two selected fees with the same document number. In the service, the booking-source loader produces two values that the caller uses; the other two calls only enforce conditions:

```typescript
const { bookingReference, sourceAirSegmentNumbers } = await LoadInvoiceBookingSourceService.perform(
  externalBookingEventIdentifier
)

TravelDeskInvoiceItems.AssertInvoiceItemsMatchSourcesService.perform(
  travelDeskInvoiceItemsAttributes,
  sourceAirSegmentNumbers
)
await this.assertSelectedFeesCanBeInvoicedTogether(
  bookingReference,
  sourceServiceFeeEventExternalIdentifiers,
  currencyCode
)
```

Accept the loader's result-oriented name, even though a missing booking can make it reject. Reject `ValidateInvoiceItemsMatchSourcesService` and `validateSelectedFeesCanBeInvoicedTogether` for these two guards: the standalone service throws and the awaited private method rejects on failure, with no result to consume from either on success. Preserve their owners, inputs, failure behavior, and position before the write. A Sequelize model's `validate()` is a different boundary; leave that name and its rejection contract intact.

In Arrange, the booking and its flight segment are already present, and `duplicateFeeTransaction` is the explicit fee payload with document number `"FEE-314"` shared by both records. If the proposed setup already uses the factory's supported `createMany`, review this layout without changing the collection API:

```diff
 await travelDeskBookingEventFactory
   .params({
     serviceFeeTransaction: duplicateFeeTransaction,
   })
   .createMany([
-    { externalTravelPortIdentifier: 920002, bookingReference: "INV001" },
-    { externalTravelPortIdentifier: 920003, bookingReference: "INV001" },
+    {
+      externalTravelPortIdentifier: 920002,
+      bookingReference: "INV001",
+    },
+    {
+      externalTravelPortIdentifier: 920003,
+      bookingReference: "INV001",
+    },
   ])
```

Accept the expanded records: two distinct fee events still belong to the same booking and carry the same document number. The Act still selects both, and the assertion still checks for `"Multiple versions of a service fee document cannot be selected."` Keep the input values, order, and creation behavior. Neither the guard names nor the layout calls for an extra service, a factory refactor, or changes to unrelated tests.

### Intentional Unbounded Loops

Prefer `while (true)` over an empty `for (;;)` header when termination is intentionally inside the loop:

```typescript
while (true) {
  const batch = await readNextBatch()
  if (batch.length === 0) break

  await processBatch(batch)
}
```

Preserve the body, internal exits, and execution behavior; ordinary counted and conditional loops keep their meaningful conditions. If constant-condition lint rejects this form, inspect the installed rule's supported scoped loop option rather than obscuring the loop to pass. Keep constant-condition checks outside loops enabled. Disclose when an available option such as `checkLoops: false` exempts all constant loop conditions, not only literal `true`; do not disable the rule wholesale or require a dependency upgrade.

### Shared Environment Defaults

When environment configurations repeat common settings, express the shared defaults once and keep environment-specific overrides explicit in the project's existing format. A simplified Rails-style defaults-and-overrides structure does not require YAML, a new parser, or a configuration framework. Reuse a common override when environments intentionally share the same differences rather than copying complete configurations.

Resolve environment-string parsing and fallback defaults in the existing configuration layer, exporting appropriately typed values for consumers to use directly. Preserve distinct consumer-specific defaults, accepted invalid/absent-value behavior, and configuration loading/reload timing rather than imposing a new framework or one universal default.

When reporting a missing or invalid setting, follow [Input Diagnostics at the Owning Boundary](operations-and-control-flow-reference.md#input-diagnostics-at-the-owning-boundary): distinguish the configuration key this layer reads from the inputs its consumers receive.

For example, when the existing `parseIntWithFallback` contract and the established request-timeout default are already accepted:

```typescript
// config.ts
export const DB_REQUEST_TIMEOUT_MS = parseIntWithFallback(
  process.env.DB_REQUEST_TIMEOUT_MS,
  15 * 60 * 1000
)
```

```typescript
// db-client.ts
import { DB_REQUEST_TIMEOUT_MS } from "@/config"

const options = {
  requestTimeout: DB_REQUEST_TIMEOUT_MS,
}
```

The parser keeps its existing owner/import; the configuration layer chooses its fallback, and the database client does not parse or default again. The illustrative 15-minute default is not a recommendation for another client. Check absent, valid, and invalid environment inputs and the actual consumer units. Ordinary domain-input parsing still belongs at its domain boundary.

For duration constants, show the human scale with clear conversion arithmetic or a useful human-unit comment: `15 * 60 * 1000` or `900_000 // 15 minutes` when the API accepts milliseconds. Either is sufficient; do not require both, annotate ordinary numbers, or add a duration utility. Preserve the numeric value and timeout scope—a per-query timeout is not an entire-job deadline.

For example, suppose existing flat queue options retain 100 completed and failed jobs, with one attempt in tests and three in development/production:

```typescript
const defaults = {
  removeOnComplete: 100,
  removeOnFail: 100,
  attempts: 1,
}
const retryOptions = { attempts: 3 }

const queueOptions = {
  test: { ...defaults },
  development: { ...defaults, ...retryOptions },
  production: { ...defaults, ...retryOptions },
}
```

The example preserves those assumed values; it does not prescribe retention or retry policy for another project. Preserve actual override precedence, connection behavior, nested merge semantics, and mutable-object ownership; a shallow spread is not a deep merge and must not silently drop nested settings or introduce shared mutable state. Retain distinct configurations when their settings genuinely differ, follow stronger local conventions, and do not use this preference to change runtime values or migrate unrelated configuration.

### Optional Integration Configuration

Keep the ordinary base usable without the optional integration. Put settings used only when it is enabled—such as external routing, connection requirements, or integration-specific startup—in an existing opt-in overlay, adapter, or equivalent extension point. Select it at the composition boundary, where the application or command assembles its dependencies. This keeps standalone users from needing to configure or understand an integration they do not use. Prefer the smallest change at that boundary over scattering integration conditions through base definitions.

Separate independent concerns: lifecycle coordination need not activate routing. Keep a setting in the base when it belongs to ordinary behavior or is small shared metadata needed by existing base-only consumers on an enabled path and inert when disabled. Do not introduce a second file, a generic selector, or an extension framework merely to move such metadata. Follow the existing [integration initialization boundary](operations-and-control-flow-reference.md#error-ownership-and-local-recovery) for validating required connection inputs on the path that uses them.

Exercise the base with the integration unavailable and each enabled path through its real entrypoint. Verify what is required, what remains private or unchanged, and what becomes active; a configuration merge alone does not prove that the application works. See the [standalone, lifecycle-only, and routed examples](../../examples/organization-decisions.md#optional-integration-configuration).

### Independently Mutable Nested Copies

When nested mutable data must be editable independently of its input, prefer Lodash `cloneDeep` over array spread or shallow row/property copies. Clone once at that ownership boundary, then edit the owned copy instead of rebuilding the same rows with redundant shallow spreads. Follow the project's existing Lodash variant and import conventions; this guidance does not add a dependency to every project.

In a project already using Lodash, also prefer `cloneDeep` when copying shared defaults into independently mutable state, even if the defaults happen to be flat today. Initialize with `let draft = cloneDeep(DEFAULT_FILTERS)` and reset with `draft = cloneDeep(DEFAULT_FILTERS)` to give each draft its own copy. Use spread to compose a payload or replace selected fields when independent deep ownership is not needed.

With an existing `cloneDeep` binding:

```javascript
const sourceRows = [{ assignees: [{ name: "Original" }] }]
const editableRows = cloneDeep(sourceRows)

editableRows[0].assignees[0].name = "Updated"
```

Verify isolation by editing nested output data, such as an assignee, and asserting that the original nested input remains unchanged. A different outer array alone does not prove independence. Keep reference sharing when intentional, including immutable/shared values; do not deep-clone every array or arbitrary identity-bearing resource. Choose the copy boundary from the actual ownership and data-type contract.

#### Cloning for New Persisted Records

A clone used to create a new persisted record receives its own primary key. Exclude the source's persisted identity from the clone allowlist **and** the final caller-composed creation payload; do not restore it with `id: source.id` after spreading clone attributes:

```typescript
const PERMITTED_ATTRIBUTES_FOR_CLONE = ["departureOn", "arrivalLocationId"]

const cloneAttributes = pick(sourceItinerary, PERMITTED_ATTRIBUTES_FOR_CLONE)

await Itinerary.create({
  ...cloneAttributes,
  travelRequestId: destinationTravelRequest.id,
})
```

The source `id` is absent, while legitimate association identifiers remain. Use the actual primary key, including composite identity where applicable, and inspect subsequent assignments/spreads for reintroduced identity. Do not strip every field ending in `Id`. Identity-preserving editor snapshots and ordinary deep copies are not new-record creation; preserve their identity and independent-copy contracts.

### Optional Collections Before Transformations

Distinguish defining a collection from consuming one that is already optional. When defining a metadata object you own, use `{}` at its owner if omitted input means exactly “no entries.” Match the type and the value that is stored or serialized to that choice. Keep a meaningful `null` (unknown, unloaded, or explicitly cleared); a reader’s convenience does not change an existing contract.

For example, suppose a new record’s optional `data` input has that empty meaning. Creating it without `data` produces `{ data: {} }`. A reader can check `record.data.reason` directly: the dictionary exists, but the entry need not.

When absence already means an empty collection, bind optional properties with defaults before transforming them. Replace:

```typescript
const positionIds = new Set(user.positions?.map(({ id }) => id))
const teamIds = new Set(user.teams?.map(({ id }) => id))
```

With:

```typescript
const { positions = [], teams = [] } = user
const positionIdValues = positions.map(({ id }) => id)
const teamIdValues = teams.map(({ id }) => id)
const positionIds = new Set(positionIdValues)
const teamIds = new Set(teamIdValues)
```

Destructuring defaults handle `undefined`, not `null`. This example assumes optional non-null collections and stable plain properties; if null is accepted as empty, retain explicit null handling such as `const positions = user.positions ?? []`. Do not change a null rejection into acceptance. Preserve evaluation scope, property-read effects/order, and lazy work; effectful getters may require preparing each collection immediately before its original transformation rather than grouped destructuring. Keep simple optional output access; do not add wrappers or sweep unrelated code. Domain projections deserve meaningful names; this is not a shorthand ban on arbitrary input fields.

### Named Helper Results

When a helper returns a small set of independent computed values, prefer destructuring its named object result into explanatory locals at the use site when that makes subsequent steps clearer. Pass the values each functional helper needs rather than forwarding a wrapper solely as a packet. Keep named object returns; do not require positional tuples or flatten a meaningful domain object whose identity, invariants, or lifecycle belong together. Preserve evaluation order, property-access behavior, and the requested scope rather than mechanically destructuring every result.

For example, retain the placement helper's named result while exposing the three inputs to the grouping step:

```javascript
const { sourceIndex, destinationIndex, orderedWorkflowSteps } = locatePlacement(
  workflowSteps,
  sourceId,
  destinationId
)
const groupedSteps = groupSteps(sourceIndex, destinationIndex, orderedWorkflowSteps)
```

When expected absence fits the same result, have the helper return its required keys on that path too. For example, `resolveAccess()` can return `{ grant: null, source: null }` when no access path exists. The caller uses `const { grant, source } = await resolveAccess()` without `?? {}` and denies creation if `grant` is null. Do not catch an unexpected lookup failure and return this empty result. A lookup that returns a single optional record or an operation with genuinely different outcomes can keep its own contract.

The same principle applies to independently consumed fields of awaited API results in resource composables:

```typescript
const { childrenWithDiverseNeedsFundingRecord, policy } = await api.get(id)
state.childrenWithDiverseNeedsFundingRecord = childrenWithDiverseNeedsFundingRecord
state.policy = policy
```

Keep the domain record intact rather than flattening its fields. Preserve result names, policy updates, return values, and property-access behavior (including getters and conditional reads); destructuring is not an API response redesign or permission to evaluate previously unread properties.

Decide whether a local earns its name before choosing its syntax. Default to direct reads of live instance state, even when repeated: use `this.workflowStep` and `this.currentUser`, not `const { workflowStep, currentUser } = this` merely to shorten references or pass the fields back to instance-bound methods. Keep IDs qualified where the owner gives them meaning: compare `this.workflowStep.ownerId` with `this.currentUser.id`, not an `id` or `userId` alias introduced just for the comparison. If a functional helper already receives `currentUser`, use `currentUser.id` there; see [Private Helper Inputs](operations-and-control-flow-reference.md#private-helper-inputs).

Getter syntax and repetition alone do not justify a local: for a cheap, stable, side-effect-free getter, prefer `renderHtml(this.label)` and `renderText(this.label)` to either `const { label } = this` or `const label = this.label`. Keep a local when it preserves an earlier value or the required timing and count of an effectful read. For example, capture `const subscriptionsToClose = this.subscriptions` before clearing `this.subscriptions`, then close `subscriptionsToClose`, not the new collection.

Prefer `const { workflow } = this.workflowStep` when the associated workflow is what the operation works on. Keep that local and its guard when an optional association needs narrowing. A same-name binding from a returned object, such as the API result above, is likewise useful when its fields are consumed independently. These bindings name values the operation needs rather than unpacking the receiver for brevity. Preserve deliberate [operation snapshots](#identity-across-awaits).

When a same-name local is useful, prefer `const { table } = model` over `const table = model.table`, even for one property. Preserve meaningful computed intermediates and deliberate snapshots. Extract only the fields needed, preserve when and how often they are read, keep receiver-dependent methods attached to their object, and keep live reactive reads live.

Destructure useful runtime values, not enum members. For example, `const { status, startedAt } = transfer` can give a retry decision its inputs. Compare `status === TransferStatus.FAILED`, not `status === FAILED`. Keep the enum name visible even when comparing several members: it tells the reader which set of states they belong to.

Keep a named constant or shared definition qualified when the owner identifies the target, even if the path is long and repeated. For example, pass `Catalog.SearchIndex.indexName` to both the reset and rebuild calls; an extracted `indexName` used only for brevity hides which index each call targets. A local can still name a selected destination, a transformation, or an intentional snapshot. A runtime value such as `const { signal } = requestContext` is useful on its own when passing cancellation to another operation. Do not duplicate a getter, reorder property access, or turn a snapshot into live reads just to restore qualification.

### Identity Across Awaits

Keep the simplest version that lets the reader see which identity an operation uses and when it must still be valid. In the [refresh example](../../examples/scoped-readability-review.md#refreshing-the-original-target), `targetAtStart` beside the `await` makes the original target and the live target visibly distinct. A `refreshTarget(activeTarget)` hop introduced only to remove that local puts a call boundary between the capture and the reason it matters. Permission to use an adapter is not a reason to extract one. Keep a helper, even a short one, when it owns a distinct operation or contract. A snapshot of a reference preserves its identity, not a copy of its mutable contents; when the operation needs live state instead, read it at the point of use.

Review validity checks as one flow: identify who captures the original identity, what each continuation needs, and when it checks live state before the next effect. Express one invariant consistently when multiple checkpoints enforce it. In the [capture example](../../examples/scoped-readability-review.md#checking-capture-continuations), successful work requires the original session and window, but reporting a failure needs only the original session. A shared predicate can give the repeated compound check one owner; a single obvious condition can stay inline. Share the predicate, not a cached result. Keep checks at their respective checkpoints rather than hoisting them across an `await` or imposing the same condition on effects with different validity requirements.

### Grouped Model Hook Registration

For related Sequelize hooks initialized together for one model, prefer `hooks.addListeners({ ... })` over repeated `hooks.addListener(...)` calls. Keep blank lines between entries so each callback remains distinguishable:

```typescript
Position.hooks.addListeners({
  afterCreate: async (position) => {
    await refreshPositionIndex(position.id)
  },

  afterDestroy: async (position) => {
    await removePositionIndex(position.id)
  },
})
```

The names illustrate existing callbacks and owning operations, not APIs or services to introduce. Preserve literal callbacks, registration order, awaiting, and accepted lifecycle behavior. Grouping is not permission to substitute bulk hooks for instance hooks, change before/after semantics, or consolidate independently owned or conditionally registered listeners. Use the installed ORM's supported API; do not generalize this preference into batching every event subscription or refactoring unrelated files.

### Explicit Ruby Workflow Results

In Ruby `#call` orchestration, return intermediate results and pass named locals between steps, following [Ruby Callable Actions](operations-and-control-flow-reference.md#ruby-callable-actions). A command with a different name should not hide its result by writing an orchestration instance variable, including from a parallel callback. Keep parallel work parallel: collect its results through the existing execution primitive rather than introducing hidden shared state or serializing the workflow.

Before, the callback owns an otherwise invisible output:

```ruby
def call
  authorization = Thread.new { @authorization_deadline = acquire_authorization }
  rows = prepare_rows
  authorization.value
  export(rows, @authorization_deadline)
end
```

After, the orchestration owns the result handoff:

```ruby
def call
  authorization = Thread.new { acquire_authorization }
  rows = prepare_rows
  authorization_deadline = authorization.value
  export(rows, authorization_deadline)
end
```

The example uses Ruby's standard thread result; reuse the project's actual parallel primitive and preserve start/wait order, overlap, error propagation, and external effects. It does not prescribe threads or a new client framework.

A [lazy memoized reader](#lazy-memoized-readers) exposes the value it names; it is not an unrelated command storing a result for a later step. Do not hide side-effectful authorization acquisition behind a reader. Preserve legitimate object-owned lifecycle state and caches; apply this distinction within requested authoring and review, not a repository-wide instance-variable rewrite.

When a caller prints several required values from a small, known hash, bind the keys once before formatting. For example, `WriteExport.call` returns `{ report_path: report_path, manifest_path: manifest_path }`. On Ruby versions that support hash pattern assignment:

```ruby
WriteExport.call => { report_path:, manifest_path: }
puts "Report: #{report_path}"
puts "Manifest: #{manifest_path}"
```

The pattern requires both keys and binds their values to same-name locals; a missing key fails before either line prints. Keep ordinary lookups for optional or dynamic keys and keep the hash when the next caller needs the whole result.

### Lazy Memoized Readers

Compute the named value on first access, store it on the object that owns it, and reuse it on later reads. This pays off when setup is nontrivial, some instances never need the value, and the inputs and result stay valid for the owner's lifetime. Prefer plain calculation for cheap work or when each read must be fresh. The pattern is lazy reuse, not a particular operator.

In Ruby, name the reader for its value. A filter can compile its fixed pattern on demand and reuse the same matcher for subsequent lines:

```ruby
class LineFilter
  def initialize(pattern)
    @pattern = pattern.dup.freeze
  end

  def matcher
    @matcher ||= Regexp.new(@pattern)
  end
end
```

Use `begin … end` for a sequence of statements, not just because an expression spans several lines. The final expression is the value stored and returned. An applicability guard is independent of memoization: it runs on every call, including cache hits.

```ruby
class NameBadge
  def initialize(name)
    @name = name.strip.freeze
  end

  def initials
    return nil if @name.empty?

    @initials ||= begin
      words = @name.split
      initials = words.map { |word| word[0].upcase }
      initials.join.freeze
    end
  end
end
```

Ruby's `||=` retries both `nil` and `false`. A nil check can reuse `false` if only `nil` means “not computed.” If either can be a completed result that must be reused, check whether the instance variable has been set with `return @value if instance_variable_defined?(:@value)` before computing and assigning it. Leave that variable unset until the computation completes.

In JavaScript or TypeScript, `return (this.cachedFormatter ??= new Intl.NumberFormat(this.locale))` is a compact reader expression when the locale is fixed for the instance and the result is never nullish. `??=` treats only `null` and `undefined` as misses; `||=` also treats results such as `0`, `false`, and `""` as misses. For several setup steps, an explicit cache-hit guard keeps the normal path readable:

```typescript
class LocalizedSorting {
  private cachedCollator?: Intl.Collator

  constructor(private readonly languageTag: string) {}

  get collator(): Intl.Collator {
    if (this.cachedCollator !== undefined) {
      return this.cachedCollator
    }

    const locale = this.languageTag.trim() || "en"
    this.cachedCollator = new Intl.Collator(locale, {
      numeric: true,
    })
    return this.cachedCollator
  }
}
```

Callers read `sorting.collator`. The cache skips locale preparation and collator construction on later reads; it does not cache comparisons made with the collator. The backing field starts `undefined`, which is not a valid collator result. If `undefined` is a valid result, use a distinct sentinel or a separate initialized flag instead. A fallback such as `input || defaultValue` alone remembers nothing, and retaining metadata from successive responses does not cache the requests that produced it. Identify the work skipped on a later read and the object that retains the result.

See [Ruby assignment syntax](https://docs.ruby-lang.org/en/3.3/syntax/assignment_rdoc.html) and [Memoization in Ruby](https://michaeljherold.com/articles/memoization-in-ruby/) for Ruby's truthiness and instance-variable checks.

## Libraries for Generic Mechanism

**Goal:** Keep application code focused on product-specific policies and behavior. For generic parsing, traversal, tokenization, serialization, or equivalent plumbing, compare the standard library, existing framework facilities, installed dependencies, an established maintained library, and bespoke code. Prefer the option that lowers net owned complexity, including compatibility, security, maintenance, and the adapter code the project still owns. Keep project-specific policy and result models explicit at the boundary.

For authentication, prefer a platform credential check or a maintained standard protocol that verifies the required identity across the trust boundary. A standard signature primitive alone doesn't make a custom handshake a standard protocol. The application still decides consent, membership and what the verified party may do.

**Caveat:** Neither avoiding all dependencies nor adding a package for every small operation reduces ownership. A small clear local implementation can be preferable when its contract is simple and the alternatives add more risk or integration work. Do not replace a working dependency or impose a new framework without an evidenced need.

For a new third-party candidate, verify package identity and provenance, established adoption, maintenance and release history, relevant security advisories and response, transitive dependencies, license, and runtime/API fit. Prefer mature, widely used projects; low stars or sparse adoption are reasons to avoid a candidate by default unless concrete suitability and review evidence justify an exception. Stars and downloads are screening signals, not security guarantees or numeric admission quotas. A stable, mature library need not release frequently. Record the consequential tradeoff and a representative integration check in the existing task evidence; unavailable material evidence is uncertainty, not a clean security assessment.

Before selecting an overlapping dependency, inspect the application's existing libraries across frontend and backend. Prefer the existing library when it supports the target runtime and required safety contract; verify concrete compatibility risks rather than assuming a server-used library cannot run in a browser. A demonstrated runtime or security incompatibility justifies a different library. Keep runtime-specific configuration and security policy separate: shared library choice does not imply permissive shared defaults or require a cross-layer wrapper. Use [Scenario-Oriented Verification](#scenario-oriented-verification) for the actual integration risk.

For security-sensitive output encoding or sanitization, use an established, maintained library or the framework's safe rendering primitives rather than handwritten character maps, regular-expression sanitizers, or a homegrown escaping utility. Match the mechanism to the sink: HTML text and quoted attributes need output encoding; intentionally accepted rich HTML needs a sanitizer with an explicit policy; JavaScript, CSS, and URLs have different contracts. Keep plain-text inputs as text rather than introducing rich HTML, and validate allowed URL schemes separately from encoding. Library adoption does not certify untrusted content or destinations; verify the actual rendering boundary, not a copied test of the library's API.

Before implementing domain-specific retry or recovery loops, inspect the installed client and queue capabilities and their configuration. Prefer supported native retries/backoff for the failure layer they actually cover. Distinguish connection retry, execution retry, and durable handoff failure: reconnecting a client does not retry failed job execution, and execution retries do not recover work that was never durably handed off.

Do not silently reset exhausted attempts by removing and recreating jobs or resetting domain status. Necessary recovery for an uncovered delivery gap belongs at the existing shared infrastructure owner with an explicit policy, not duplicated in domain scheduling code. Preserve accepted attempt limits and delivery requirements; this is not a universal retry-forever or terminal-failure policy.

### Nontrivial Traversal and Core Processing

When traversal has an independent contract and separation makes the operation easier to follow, use a supported iterator or a focused local helper for page or batch advancement, termination, and traversal-specific checks. Keep resource-specific filters, selection, and mapping at their existing owner. Use the installed SDK's iterator when it can honor the request contract; prefer a local helper if it cannot. Keep a direct loop when it is already easy to read, such as mapping an already-loaded collection. Do not require a generator, split trivial loops, or introduce a generic traversal framework for one caller.

For example, a file integration must send the same folder filter and selected fields on every page, disallow redirects, and reject continuation links outside its configured endpoint. The installed SDK iterator cannot enforce those constraints for subsequent requests. The integration's local helper below uses its existing HTTP client instead. The caller chooses which files and fields to request and maps each page without knowing how continuation works:

```javascript
async function listFolderFiles(filesApi, folderId) {
  const files = []
  for await (const page of folderFilePages(filesApi, folderId, "id,name")) {
    for (const file of page) {
      files.push({
        externalIdentifier: file.id,
        name: file.name,
      })
    }
  }

  return files
}

async function* folderFilePages(filesApi, folderId, fields) {
  const endpoint = new URL(filesApi.getUri({ url: "/Files" }))
  let pageUrl = endpoint

  while (true) {
    const params = new URLSearchParams(pageUrl.search)
    params.set("folderId", folderId)
    params.set("fields", fields)
    const { data } = await filesApi.get("/Files", {
      params,
      maxRedirects: 0,
    })
    yield data.items

    if (!data.nextLink) return

    pageUrl = new URL(data.nextLink, endpoint)
    if (pageUrl.origin !== endpoint.origin || pageUrl.pathname !== endpoint.pathname) {
      throw new Error("File continuation points outside the configured endpoint")
    }
  }
}
```

The example preserves sequential requests and page/item order. An empty page with a continuation still advances; a missing continuation ends traversal. An out-of-scope link fails before another request, and an HTTP failure still rejects the operation rather than returning partial results. Preserve the real integration's request options, trust boundary, and failure behavior; the example is not a transport or error-handling policy to copy into other clients.

## Domain Discovery Checkpoint

Before proposing a reorganization, discover the domain boundary from evidence rather than waiting for someone to name it. Inspect:

- folder and module topology, including new or growing subtrees and sibling-folder conventions;
- cohesive nouns, lifecycles, and concepts that recur together;
- repeated change clusters and code churn;
- dispatch conditions and dimensions that vary;
- invariants owned by the candidate domain and the direction of its dependencies.

Repeated churn, growing conditional branches, context-heavy helpers, and changes that repeatedly cross module boundaries are signals to investigate, not proof that a new abstraction or folder is warranted. Check each hypothesis against existing sibling-domain conventions and allow a domain to emerge incrementally as new evidence accumulates.

Record every candidate before choosing an action:

```text
Candidate domain: <working name derived from evidence>
Evidence: <topology, cohesive concepts, churn, conditionals, or boundary crossings>
Owned responsibilities: <invariants, lifecycle, dispatch, and side effects>
Boundary: <folders/modules and the allowed dependency direction>
Smallest safe next action: <observe, rename, co-locate, extract, or split one seam>
```

Keep the candidate as a hypothesis when evidence is weak. Do not reorganize based on folder names or churn counts alone.

## Organization Tests

Before adding a helper, service, class, repository, value object, adapter, folder, module, interface, factory, or registry, require at least one current reason:

- It protects a domain invariant.
- It names a user-visible or domain action.
- It isolates an external dependency or volatile implementation detail.
- It removes real duplication without hiding behavior.
- It keeps values crossing a boundary explicit and validated.
- It groups code that changes together and separates code that changes independently.
- It keeps domain behavior findable through intention-revealing public APIs and filenames.
- It preserves one-way dependencies and avoids circular imports or cross-calling services.
- It makes review safer by making side effects, transactions, permissions, or platform branches visible.

If none apply, inline it, delete it, or follow the existing local pattern.

When designs are equally clear, prefer one-way dependencies and control flow. Trace imports and runtime calls separately. A dispatcher selects a state policy and delegates to it. Specialized policies can inherit defaults from a shared base without depending on the dispatcher. The dispatcher needn't inherit from a policy it selects, but that alone wouldn't prove a cycle. Look for a policy sending the same decision back to the dispatcher. Preserve useful callbacks, events, recursion, and framework contracts; don't add layers or rewrite unrelated code to straighten the graph.

Judge cohesion by what changes together over time, not just today's similar code. Keep create and edit forms, their workflow-owned sections, and state transitions independently owned by default: create may become reduced or multi-step while edit changes separately. Do not merge them into a mode-driven form or shared schedule section merely to remove current duplication. Share stable domain facts, calculations, data retrieval, and low-level controls when their semantics genuinely evolve together.

## Known Application Types

For application data with an available model, serializer, snapshot, or domain contract, use that existing type rather than widening parameters or intermediate values to `Record<string, unknown>`. Both a broad annotation and `as Record<string, unknown>` can erase an already-known shape; an indexing error is a reason to correct the key or transformation's typing at its owner, not bypass the contract. Preserve meaningful key/value relationships through transformations, using the actual allowed keys and their corresponding value types rather than an unrestricted dictionary.

For example, when the application already exports `WorkflowSnapshot`, avoid discarding its title contract:

```ts
function snapshotTitle(snapshot: Record<string, unknown>): unknown {
  return snapshot.title
}
```

Use the existing snapshot contract instead of copying it into a local alias or asserting a broad record:

```ts
function snapshotTitle(snapshot: WorkflowSnapshot): WorkflowSnapshot["title"] {
  return snapshot.title
}
```

Keep genuine generic dictionaries generic and genuinely unknown external input unknown until the established validation boundary proves its shape. Do not assert an unvalidated payload as a model, ban necessary assertions, add a generic wrapper to avoid an indexing error, or turn this correction into an unrelated type rewrite.

When a typed API rejects an option or shape, inspect its declared contract and the owner of the required behavior before adding an assertion. Correct option placement or the owning implementation instead of asserting an intersection solely to admit the rejected input. For example, `as IncludeOptions & Pick<FindOptions, "rejectOnEmpty">` does not establish that a separately loaded association supports that option. If root-level `rejectOnEmpty` incorrectly propagates to optional associations, repair the existing root loader, rather than merely deleting rejection:

```typescript
const record = await scopedRecords.findOne({
  where: { id },
  include: [{ association: "itineraries", separate: true }],
  transaction,
})
if (record === null) throw new RecordNotFoundError()

return record
```

This illustrates the existing `reloadWithScope` behavior owner using its established not-found error: a missing root still fails, an authorized root with an empty itinerary succeeds, and database/association failures still propagate. Preserve its real policy predicates, preloads, transaction, returned shape, and error/status contract. A justified assertion remains valid when independently established runtime behavior is not representable by installed declarations; document that limitation rather than using an assertion as evidence of support. Do not add dependencies or rewrite unrelated types.

For a concrete function contract shared with callers, prefer a meaningful named input or result type to a positional or inferred projection. Reuse an existing domain type if it already describes the contract; otherwise define the type with the function and expose it through the same public entrypoint. For example, a callback that receives a report selection can use `Reports.Selection` rather than `Parameters<typeof Reports.buildReport>[0]`; the callback depends on the selection contract, not on the builder's argument order. The same applies to a public result hidden behind `ReturnType<typeof concreteFunction>`.

Keep signature derivation in generic adapters and tests that intentionally track a signature. Leave unrelated local inference alone and do not create a new barrel or a duplicate domain type just to name a contract.

For flat immutable metadata with primitive values, prefer `Object.freeze({ ... })` when it supplies the required readonly literal inference and runtime immutability. Freezing is shallow: it does not protect nested mutable objects. Use an existing meaningful enum or explicit type when that is the actual contract, verify exact literal inference where required, and retain legitimate const assertions rather than treating this as a blanket ban.

### Machine Enum Values and UI Labels

Prefer snake_case string enum values for application storage and API identifiers; enum member identifiers and numeric enums are separate concerns. Presentation belongs to the existing UI translation/formatting owner:

```typescript
enum InvoiceSaleType {
  Sale = "sale",
  Refund = "refund",
  Void = "void",
}

// UI-owned labels; use the project's established translation pattern.
const invoiceSaleTypeLabels = {
  [InvoiceSaleType.Sale]: "Sale",
  [InvoiceSaleType.Refund]: "Refund",
  [InvoiceSaleType.Void]: "Void",
}

// Integration boundary: preserve the upstream representation at its source.
const invoiceSaleTypeFromProvider = {
  Sale: InvoiceSaleType.Sale,
  Refund: InvoiceSaleType.Refund,
  Void: InvoiceSaleType.Void,
}
```

Multiword machine values follow snake_case too. Inspect affected producers, stored data/migrations, validators, API consumers, UI labels, and integration conversion together. Preserve unknown-value handling and map only supported provider values at the application boundary. Do not rename upstream contracts or raw snapshots, silently change persisted/public values without migration, or initiate a repository-wide enum rewrite.

When adding or directly editing a model's enum reference, prefer `static readonly Statuses = WorkflowStepResponseStatuses` (for example, on `WorkflowStepResponse`). TypeScript prevents reassignment through the class property; `readonly` does not freeze the enum at runtime or change stored/API values. Keep intentionally reassignable enum statics mutable. Leave unrelated declarations and non-enum statics outside this default.

When defining a named closed set of field keys consumed both as a type and at runtime, prefer one string enum. Preserve the exact field names already accepted by the property, storage, or API contract, even when they use camelCase:

```typescript
enum EditableField {
  DisplayName = "displayName",
  Notes = "notes",
}

type EditableItem = Pick<Item, EditableField>

const editableFields = Object.values(EditableField)
configureFieldPicker(editableFields)
```

Use the values for a runtime picker and the enum for type-level selection. Derive a string-literal union only if a consumer needs ordinary string literals; keep ordered tuples and runtime-only lists where those are the actual contract.

For backend-rendered documents, use the project's existing translation owner when it already serves that output; do not create a parallel catalog. Otherwise, when in-scope labels need to be localization-ready, group their wording by locale and message namespace and look it up by stable keys at the presentation boundary. Keep the catalog independent of renderer syntax. A layout-only change preserves stored and transmitted machine values, emitted wording, and unsupported-value behavior. It does not require a translation library, more locales, or a rewrite of unrelated strings. See the [approval report's English catalog](express-light-rail-backend-concepts-reference.md#server-rendered-approval-report).

Use a named TypeScript string enum with snake_case values when a helper and its callers share a fixed decision vocabulary. Keep the enum with the decision owner and private when no external consumer needs it. Use the same qualified members to return and consume the decision. This is not a blanket rule for literal unions or permission to change public, persisted, or provider-defined values.

```typescript
enum CopyDeliveryDecision {
  RETRY_LATER = "retry_later",
  DELIVER_NOW = "deliver_now",
}

function classifyCopyDelivery(hasActiveCopy: boolean): CopyDeliveryDecision {
  if (hasActiveCopy) {
    return CopyDeliveryDecision.RETRY_LATER
  }

  return CopyDeliveryDecision.DELIVER_NOW
}

const copyDeliveryDecision = classifyCopyDelivery(hasActiveCopy)
if (copyDeliveryDecision === CopyDeliveryDecision.RETRY_LATER) {
  enqueueRetry()
}
```

Name the local for what it decides when readers meet it again in another branch or must distinguish it from another operation's result. In review, point to the use site that loses the subject, not merely the presence of a short name. Keep `outcome` beside `notifyUserOfSyncResult(outcome)` when the producer and consumer supply its meaning; a generic callback's `result` can stay short next to the distinct `lockResult`. Do not add suffixes or rename unrelated locals.

### Serialized Transport Type Names

For a frontend type representing the same serialized transport payload as a backend serializer, inspect that serializer's exported type and actual fields first, then retain its type name in the frontend. Reuse a compatible shared transport declaration when available; otherwise define the corresponding frontend type in the resource API module or a cohesive nearby type file. Channel and UI consumers import that named contract rather than maintaining independently named local copies.

For example, if the backend serializer already exports an `id`-only `WorkflowStepAsChannel` representation, its frontend counterpart in the existing workflow-steps API module keeps that name and shape:

```typescript
export type WorkflowStepAsChannel = {
  id: number
}
```

The channel consumer imports it from that owner:

```typescript
import type { WorkflowStepAsChannel } from "@/api/workflow-steps-api"
```

Use the project's actual serializer fields, supported paths, and type-sharing boundary; the minimal example does not prescribe a new payload or module. Do not force imports across incompatible frontend/backend builds, introduce a shared package solely for naming, or rename deliberately transformed projections and local view models as if they were the transport contract. Preserve serialization, validation, and behavior. Apply an accepted correction to affected transport declarations and consumers within the requested scope, not unrelated types.

When an accepted requirement calls for an exact API-response snapshot, preserve the response's data shape and reuse its owning response type. Snapshot necessity is a separate decision; this does not require introducing snapshots. Given the existing API-owned `BookingEventResponse` contract:

```typescript
// Before: a projected duplicate is not an exact response snapshot.
type InvoiceBookingSnapshot = Pick<BookingEventResponse, "id" | "startsAt">
type ProjectedInvoice = {
  bookingContext: InvoiceBookingSnapshot
}

// After: retain all response fields and the existing contract owner.
type Invoice = {
  bookingContext: BookingEventResponse
}
```

Capture the actual serialized response using the project's established isolation/copy mechanism when mutable data needs isolation, not an ORM instance or a field-picked substitute. Preserve nested fields, omission/null distinctions, and capture timing. A deliberately transformed `InvoiceBookingRecord` may have its own type/projection, but name it as an application record rather than an exact response snapshot. Reuse the application API owner; do not force integration-owned types or incompatible cross-build imports.

When the application owns a producer, inspect its serializer and the actual transport representation before choosing consumer parsing. A source `Date` type alone does not establish the wire format: follow serialization through JSON or the relevant transport. Parse the verified representation directly instead of detecting hypothetical formats or testing inputs that producer cannot emit. Keep required invalid-input handling and independently evidenced external or multiple-format contracts.

For example, suppose inspection confirms a nullable `Date` passes through ordinary JSON serialization as an ISO string such as `"2026-11-13T14:25:30.000Z"` or `null`. The existing display contract preserves the supplied zone, returns `null` for absence, formats as `yyyy-MM-dd HH:mm`, and throws `Error("Invalid timestamp.")` for an invalid timestamp. Do not invent a branch such as `value.endsWith("Z") ? parseIso(value) : parseSql(value)` for a SQL-style format the producer never emits. With the project's existing Luxon import and `Settings.throwOnInvalid` already disabled, the consumer can retain that contract directly:

```typescript
function displayTimestamp(value: string | null): string | null {
  if (value === null) return null

  const timestamp = DateTime.fromISO(value, { setZone: true })
  if (!timestamp.isValid) throw new Error("Invalid timestamp.")

  return timestamp.toFormat("yyyy-MM-dd HH:mm")
}
```

Here the sample displays as `"2026-11-13 14:25"`. Preserve the actual null versus omission contract, parser settings (including Luxon's throw-on-invalid behavior), error path, output format, precision, and zone policy when applying this pattern; neither UTC nor ISO is a global requirement. A verified external feed accepting both ISO and SQL timestamps still needs both formats and their focused cases. Date-only values retain their separate calendar-date semantics.

### Request Transport Type Names

When a named backend input describes a request's wire payload, trace the route and request validation to check the accepted fields, envelope, and omission/null semantics. Use the corresponding name and wire shape in the frontend resource API, or reuse a compatible shared declaration. A backend type that also contains server-supplied fields or ORM values is not a browser contract: match the actual request, not everything a service eventually receives.

For example, if the backend PATCH route accepts `ItemUpdateAttributes` under `item`, define that input alongside the existing web API method:

```typescript
export type ItemUpdateAttributes = {
  title?: string
  ownerId?: number | null
}

export function updateItem(itemId: number, attributes: ItemUpdateAttributes) {
  return http.patch(`/api/items/${itemId}`, { item: attributes })
}
```

A composable that forwards the same attributes can import the type rather than extract it from `Parameters<typeof updateItem>`:

```typescript
import { updateItem, type ItemUpdateAttributes } from "@/api/items-api"

function saveChanges(attributes: ItemUpdateAttributes) {
  return updateItem(itemId.value, attributes)
}
```

Here omitting `ownerId` leaves the owner unchanged; sending `ownerId: null` clears it. The endpoint's update policy or schema determines the writable set, including any nested keys. Do not use `Partial<ItemResponse>` when response fields such as `id` or `updatedAt` are not writable. Reuse `ItemUpdateAttributes` for pending edits when they already have the same shape:

```typescript
const pendingEdits: ItemUpdateAttributes = { title: "Revised" }
updateItem(42, pendingEdits)
updateItem(42, { ownerId: null })

// @ts-expect-error Server-owned timestamps are not writable.
updateItem(42, { updatedAt: "2026-06-10T12:00:00Z" })
```

The client type is not runtime authorization or validation. It also does not strip extra keys from an object; map a different editor representation to the permitted fields before sending it. A snapshot with an owner's display label instead of their ID is a different contract; name it at its producer:

```typescript
type ItemEditSnapshot = {
  title: string
  ownerLabel: string | null
}
```

Map a view snapshot to permitted wire fields where it becomes a request; sharing a field such as `title` does not make the entire snapshot a valid payload. A type annotation does not strip extra keys when the client serializes an object. Forward the named input through consumers that handle it unchanged. Re-export it through an existing public entrypoint when that fits the project; direct imports and simple inline types for local-only inputs remain valid. Do not add a barrel, shared package, or duplicate contract solely to make two names match.

## Simplification After Scope Changes

When a feature is deferred or removed, remove its supporting abstractions if accepted work no longer needs them. Prefer restoring the original simple code shape over retaining a behavior-equivalent refactor solely from the deferred feature. Keep refactors required by accepted work and preserve unrelated changes.

When a computed or similar reactive wrapper no longer reads reactive dependencies, remove it and now-unused imports if the existing consumer supports a plain value. Pass a fixed literal directly rather than keeping a one-use wrapper or alias. Retain reactivity when inputs still change or the consumer requires a ref; preserve type checking and the consumer's value/identity contract.

### Intermediate Values

Avoid assigning an existing value to a new name solely to attach a type assertion when the alias adds no domain meaning or transformation. Prefer the original value and accurate narrowing from the existing validation boundary where available. Keep intermediates that clarify meaning, are reused, or represent real transformations; this is not a ban on necessary assertions or intermediate variables.

Keep the source visible when forwarding a short, familiar property unchanged. For example, compare these two versions of a controller call from [WRAP #595](https://github.com/icefoganalytics/wrap/pull/595):

```typescript
// Before: the aliases hide where the paging inputs come from.
const { limit, offset } = this.pagination
const page = await IndexService.perform(sharePointFolder, limit, offset)
```

```typescript
// After: the call shows that it uses the controller's standard paging inputs.
const page = await IndexService.perform(
  sharePointFolder,
  this.pagination.limit,
  this.pagination.offset
)
```

The same judgment applies to a property that holds an object: prefer `new WorkflowsPolicy(this.currentUser, workflow)` to `const user = this.currentUser` followed by `new WorkflowsPolicy(user, workflow)` when the local adds nothing. It also applies to named options, such as `limit: this.pagination.limit`. This is not a reason to pass the whole request or to avoid useful destructuring.

Keep a local when it exposes a real change (normalization, narrowing, or a different domain role), gives a dense call a readable name for an input, or captures a value once when repeated reads are costly or may differ. In the same paging flow, a provider request size that includes an extra row is worth naming; see [Application Paging](#application-paging).

For module ownership, public surfaces, and semantic verification, use the [Module Boundary Reference](module-boundary-reference.md).

## Implementation File Boundaries

### Primary Operations and Local Implementation

Prefer one primary operation or independently named builder per implementation file, using a descriptive filename and the existing import/barrel/export conventions. Keep distinct operations separate rather than consolidating them merely because they are related. This is an ownership preference, not a one-function quota: retain a primary operation's local implementation steps, cohesive supporting types, and constants, as well as documented framework requirements and genuinely cohesive multi-function modules.

**Goal:** A reader can name the file's primary responsibility and find its inputs, result, state lifetime, and failure behavior without reconstructing several unrelated workflows. Before expanding it, sketch the responsibilities, supported public API, mutable-state owner, and dependency direction in the existing task record. Separate independently changing responsibilities at named semantic seams, not at a line boundary. After extraction, trace an ordinary caller and a failure/cleanup path: fewer lines in the original file are not an improvement if understanding now requires more indirection or duplicated state.

**Caveat:** One responsibility may need several cooperating functions or lifecycle operations. Keep helpers that share its invariant local; preserve framework entrypoints, initialization order, locking, transactions, cancellation, and error ownership. A mechanical edit does not require an architecture document. See [Module Decomposition](module-boundary-reference.md#module-decomposition) for the boundary review.

### Feature-Level Public APIs

**Goal:** Group a feature's cooperating implementation modules behind its smallest useful public operation or class. Consumers use that supported surface; internal modules normally use explicit inward dependencies. A service may use its existing owning service barrel for a sibling collaborator under the [verified initialization rule below](types-modules-and-naming-reference.md#sibling-services-through-the-owning-barrel). Name files for their actual responsibilities, such as `request-store` or `validate-assessment`, not `helpers-2` or `misc`. Export what real consumers need, not every internal function merely to test it.

Before adding an option to a shared interface, trace the affected caller and one unaffected sibling to where their behavior diverges. Who decides, and who merely forwards the option? For example, both preview and publish may need the same pinned revision to ensure they use the reviewed content. Carry that revision in their common contract. If only publish decides whether to notify subscribers, keep that choice at the publish boundary; preview should not have to pass a null notification flag.

In review, ask which shared fields, flags, or branches would disappear if the variant disappeared. Trace those dependencies before deciding what belongs together; a generic field name is not evidence of shared policy.

**Caveat:** A folder or facade must reduce ownership and navigation cost, not add a forwarding layer to one already-clear function. Several intentional lifecycle operations can form one public API; cohesive small modules can stay flat. Follow language/package visibility and local conventions, preserve legitimate shared domain APIs, and avoid mutual implementation dependencies, initialization-dependent cycles, or new registries. A re-export list alone does not establish encapsulation: inspect actual consumer imports and mutable-state access.

For an operation-specific response, prefer a flat operation-named serializer beside the owning resource's other serializers when a new folder would only wrap that representation. For example, use `workflow-templates/clone-serializer.ts` exporting `CloneSerializer`, with `WorkflowTemplateAsClone` and the established `AsClone` barrel alias, rather than `clone/create-serializer.ts` and a generic creation name. Keep ordinary `IndexSerializer` and `ShowSerializer` contracts distinct and unchanged. Reuse an existing serializer when the representation and its contract are identical. Retain meaningful multi-module operation namespaces and stronger local/framework conventions. Update every affected in-scope caller and supported barrel/type export without changing response fields, loading, or error behavior; naming does not authorize a response redesign or unrelated flattening.

For example, suppose reference inspection in a search feature establishes these consumers:

| Query Builder File             | Observed Consumer Locations                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------- |
| `active-workflow-ids-query.ts` | `resolve-workflow-ids-service.ts` and `synchronize-workflow-search-service.ts`        |
| `workflow-player-ids-query.ts` | `resolve-workflow-player-ids-service.ts` and `synchronize-workflow-search-service.ts` |

Keep both reused SQL builders in their own descriptive files and import each where needed; their common synchronization consumer is not a reason to combine them into `workflow-queries.ts`. The locations above illustrate the decision, not a claim about a particular project's files. In an actual review, identify the real importing files or call sites when explaining reuse instead of implying that a request to find consumers means the user wants consolidation.

An implementation helper owned by an already-existing service is a different boundary: keep it private in that service under [Service Orchestration Readability](operations-and-control-flow-reference.md#service-orchestration-readability). A genuinely independent function or definition retains its own owner even with one caller; do not use caller count alone to choose between these homes or reorganize unrelated code.

### Service Runtime Exports

A service implementation module exposes the service, not independently callable runtime helpers or error classes alongside it. Keep implementation-only helpers private. Put shared domain behavior on its appropriate model, or in a dedicated owning module when it needs a public entrypoint; put shared errors with the project's existing error owner. Update all affected imports without compatibility re-exports from the service.

For example, `synchronize-bookings-service.ts` can keep its orchestration helper `normalizeBookings` private while retaining supported named and default exports of the same `SynchronizeBookingsService`. If normalization is instead shared booking behavior, callers import it from the booking model or its dedicated normalization module, not from the synchronization service. Likewise, consumers import `BookingConflictError` from its owning error module rather than reaching through that service.

This runtime boundary does not prohibit a service's cohesive input/result types, change companion public-type or barrel conventions, or require extracting private helpers merely to give them a file.

### Public Class Methods Before Private Helpers

Put a class's public methods above its private implementation methods so readers see what callers can do before how it works. This applies to ordinary classes, including errors and integration clients, and to both static and instance methods. Keep methods on their existing receiver and preserve their visibility, signatures, and behavior.

Group an ordinary error's explicit instance fields, such as its stable name and status, at the top of the class. Leave a blank line before the next member group. Put an existing constructor above protected helpers, including protected static helpers. A subclass that can inherit the constructor does not need to declare one just for layout.

For example, the concrete `RequestError` can represent a generic failure. Its subclass adds a classification that callers can act on. This excerpt uses Lodash's `get` to read diagnostic metadata:

```typescript
class RequestError extends Error {
  override readonly name: string = "RequestError"

  constructor(message: string, cause?: unknown) {
    super(message, { cause })
  }

  protected static statusFrom(cause: unknown): unknown {
    return get(cause, "statusCode")
  }
}

class RequestConflictError extends RequestError {
  override readonly name = "RequestConflictError"
  readonly status = 409

  static fromCause(cause: unknown) {
    if (!this.isConflict(cause)) return undefined

    return new RequestConflictError("The request conflicts with current state.", cause)
  }

  private static isConflict(cause: unknown): boolean {
    return this.statusFrom(cause) === 409
  }
}
```

These layout defaults do not override initialization dependencies among fields and static blocks, framework-required layouts, or stronger project-local ordering. Apply them within the requested authoring or review scope, not by reordering unrelated classes.

For service-specific helper ordering and Ruby callable layouts, see [Service Orchestration Readability](operations-and-control-flow-reference.md#service-orchestration-readability) and [Ruby Callable Actions](operations-and-control-flow-reference.md#ruby-callable-actions).

### Constructor Initialization

Use the constructor to initialize the instance and establish its invariants. Keep direct assignments and straightforward defaults inline. Give nontrivial parsing, branching, or derived-state assembly a named owner: use a private synchronous helper with explicit inputs when the derived value must exist as soon as the instance is constructed. Do not call overridable instance methods before initialization is complete.

For example, a `PageWindow` constructor can assign a prepared `pageSize` directly and delegate the required derivation of its bounds to a private static `deriveBounds(pageSize, startIndex)` helper. If a caller supplies a URL query string instead of those prepared inputs, use a named conversion such as `PageWindow.fromQuery(query)` so parsing and validation are visible at the boundary. A load or write belongs in a named action, not in a helper called by the constructor merely to shorten it. Preserve field initialization order, invariants, and error behavior.

### Class Operation Lifetimes

When a class owns an operation that does not need state shared across calls, prefer exporting the class with a class-level entrypoint rather than exporting an instance constructed at module load. Create a fresh instance inside that entrypoint if the implementation needs instance methods or per-operation instance state. If the operation needs no instance, implement it directly as a class method; do not allocate a receiver just to forward a call.

**Before:** Importing the report reader constructs a shared wrapper even though each read already creates its own operation object and decoder.

```typescript
class ReportTextRead {
  private readonly decoder = new TextDecoder()

  readChunks(chunks: Iterable<Uint8Array>): string {
    let reportText = ""

    for (const chunk of chunks) {
      reportText += this.decoder.decode(chunk, {
        stream: true,
      })
    }

    return reportText + this.decoder.decode()
  }
}

class ReportTextReader {
  read(chunks: Iterable<Uint8Array>): string {
    return new ReportTextRead().readChunks(chunks)
  }
}

export const reportTextReader = new ReportTextReader()

// Caller: reportTextReader.read(chunks)
```

**After:** `ReportTextReader.read(chunks)` takes the same chunks and returns the same text. Its instance owns the decoder for that read, including any partial UTF-8 sequence carried between chunks. Importing the class does not create a reader.

```typescript
export class ReportTextReader {
  private readonly decoder = new TextDecoder()

  private constructor() {}

  static read(chunks: Iterable<Uint8Array>): string {
    return new ReportTextReader().readChunks(chunks)
  }

  private readChunks(chunks: Iterable<Uint8Array>): string {
    let reportText = ""

    for (const chunk of chunks) {
      reportText += this.decoder.decode(chunk, {
        stream: true,
      })
    }

    return reportText + this.decoder.decode()
  }
}
```

By contrast, if the implementation can keep all its state local, put the work directly in the class method. For example, an existing `ReportLabel` class can format a report number without constructing a `ReportLabel`:

```typescript
export class ReportLabel {
  static format(reportNumber: number): string {
    return `Report ${reportNumber}`
  }
}
```

Do not move locals into fields merely to justify an instance or turn an ordinary standalone function into a class to follow this default.

**Caveat:** Keep eager initialization when startup must establish readiness or surface failures before requests run. Keep a shared instance when callers genuinely depend on its identity or lifecycle, such as a process-owned connection pool with coordinated shutdown. Follow [Boot-Owned Process Resources](operations-and-control-flow-reference.md#boot-owned-process-resources) for resources acquired at startup. Preserve required initialization order, failure timing, and cleanup ownership; do not make an existing shared resource lazy or recreate it per call merely to match this example. Apply the default to in-scope code, not as a blanket no-singletons policy or a reason to refactor unrelated consumers.

### Integration Model Contracts

Keep external-system data contracts with the owning integration's models, following established sibling integration layout. This includes normalized nested records and saved snapshots that still describe that integration's data. Application persistence models and serializers import those contracts rather than declaring duplicates. Application-owned records and genuinely transformed response/view types retain their own owners; using external data does not make every consumer type an integration model.

Prefer a descriptively named file for each independently named integration model contract. Aggregate snapshot models import their constituent contracts rather than collecting all declarations under the snapshot's filename. Keep supporting raw shapes with their owning model when that matches local conventions; this is not one file per type declaration.

For example, an established integration-model layout could contain:

```text
integrations/reservations/models/
  booking.ts
  guest.ts
  booking-snapshot.ts
models/
  reservation.ts
```

The integration's `booking-snapshot.ts` imports `Booking` and `Guest` from their model files. The application's persistence model imports the integration-owned snapshot:

```typescript
import type { BookingSnapshot } from "@/integrations/reservations/models/booking-snapshot"

export type ReservationAttributes = {
  id: number
  bookingSnapshot: BookingSnapshot
}
```

Use the project's supported aliases, ORM declaration shape, and barrel conventions; this example does not prescribe a new integration layer. Migrate affected declarations and consumers together, preserving contract names, fields, optionality, validation, and runtime behavior. Remove obsolete duplicate declarations and compatibility re-exports rather than leaving two owners.

Beside a descriptively renamed or normalized integration attribute, retain a concise reference to its verified remote table and exact column spelling, including schema when known:

```typescript
/** Source: dbo.TravelOrderEvent.PnrCreationDate. */
passengerNameRecordCreatedAt: Date | null
```

Inspect the actual source mapping before writing the reference; do not guess provenance. Apply this to comparable normalized attributes in scope, not every unchanged field or mechanical casing conversion. Keep descriptive local names rather than restoring source acronyms or copying the external schema.

#### Application Paging

Start with the project's established paging contract when it can express the required traversal. The caller forwards application inputs, as in [Intermediate Values](#intermediate-values). The integration translates those inputs into the provider's request and any continuation mechanics and returns the application-facing page, not the vendor's raw page or next link. Keep the translation in the existing integration; do not add a forwarding layer just for pagination.

In the WRAP recycle-bin example, the service forwards `limit` and `offset` to `listFilesInFolder`. The integration requests an extra row in the same folder and uses it to determine `hasMore`. This excerpt shows the mapping:

```typescript
const limitWithLookahead = limit + 1
const { data } = await this.recycleBinApi.get<SharePointRecycleBinResponse>("/RecycleBin", {
  params: {
    $filter: folderFilter,
    $select: "Id,LeafName,DeletedDate,Size",
    $orderby: "DeletedDate desc,Id asc",
    $skip: offset,
    $top: limitWithLookahead,
  },
  maxRedirects: 0,
  signal: AbortSignal.timeout(RECYCLE_BIN_REQUEST_TIMEOUT_MS),
})

const hasMore = data.value.length > limit
const sharePointRecycleBinFiles = data.value
  .slice(0, limit)
  .map(({ Id, LeafName, DeletedDate, Size }) => ({
    externalIdentifier: Id,
    name: LeafName,
    deletedAt: DeletedDate,
    size: Size,
  }))

return {
  sharePointRecycleBinFiles,
  hasMore,
}
```

The integration normalizes wire fields such as `DeletedDate` to `deletedAt`; the caller receives the rows and `hasMore` and can request the next application page. This mapping is specific to the example. Before adopting it, verify that the actual endpoint honors the filter, offset, requested size (including the extra row), and full order (newest deletion first, then ID to break ties). Verify what happens at page boundaries, including ties and the final page. If the provider caps page size or supplies its own continuation, handle that inside the integration; a short wire page alone need not mean the result is exhausted.

Do not require offsets when the application needs a different traversal. For example, an application-owned cursor can mark the last `(deletedAt, externalIdentifier)` in a stable order when the provider can resume after both keys. The integration still owns the provider-specific filters or tokens. Check the required behavior under inserts and deletes; a tie-breaker or cursor alone does not promise a snapshot.

### Provider Addressing for Files and Folders

- **Known item ID:** Prefer the provider's supported ID endpoint for an existing file or folder. Keep the ID in its provider scope (such as its drive), and do not rebuild a path from the item's display name.
- **Known parent ID, unknown item ID:** List children by parent ID and compare returned names as data only if the listing preserves the lookup contract. Keep the same caller and visibility rules without broadening permissions. Preserve name comparison rules (including case and normalization), the expected item type, and how ambiguous matches are handled. Follow the provider's pagination until the result is established: a no-match result requires a complete listing, and a unique match requires enough evidence to rule out other candidates. Do not turn a denied or failed page into absence or pick an arbitrary first match. Keep the supported lookup if listing cannot preserve these semantics.
- **Name required by the provider:** Pass the name in the field the provider requires. If that field is a URL path segment, encode the name once at request construction using the provider's path rules, not by encoding the whole URL or storing the escaped name as data.

For example, Microsoft Graph v1.0 [gets a file or folder by ID](https://learn.microsoft.com/en-us/graph/api/driveitem-get?view=graph-rest-1.0) at `GET /drives/{drive-id}/items/{item-id}`. For an exact-name file lookup in a OneDrive Personal folder when only the drive and folder IDs are known, [list the folder's children](https://learn.microsoft.com/en-us/graph/api/driveitem-list-children?view=graph-rest-1.0) at `GET /drives/{drive-id}/items/{folder-id}/children`. Compare each returned `name` to the literal `Report #1%.docx` and follow each returned `@odata.nextLink` as supplied. A match on page two with a non-null `file` facet (even `{}`) is a file candidate; a same-name item with only a `folder` facet cannot satisfy the lookup. Once the lookup confirms a unique file, use its returned `id` for subsequent operations.

By contrast, [starting a Graph upload session for a new file](https://learn.microsoft.com/en-us/graph/api/driveitem-createuploadsession?view=graph-rest-1.0) requires both the parent ID and the new name in the path. For `New Report #1%.docx`, the request is `POST /drives/{drive-id}/items/{folder-id}:/New%20Report%20%231%25.docx:/createUploadSession`; if the JSON includes `item.name`, keep the literal name there. Apply [Graph's path encoding and filename rules](https://learn.microsoft.com/en-us/graph/onedrive-addressing-driveitems) for the target drive. An existing file's upload session can use `POST /drives/{drive-id}/items/{item-id}/createUploadSession` instead.

When an existing provider mutation accepts only an item ID, carry the scope established by server-side authorization into the integration. Derive it from authorized server context, not a request-supplied scope, and look up the requested ID within that scope. Before the write, check that the returned item has the requested identity, the expected category, and the required scope. Stop without calling the mutation if the lookup fails, yields no item, or cannot establish all three. This verifies the target of the write; it does not repeat the entry point's decision about who may act. Keep the established failure and disclosure behavior.

For example, an authorized workspace passes its collection ID and the selected document ID to the integration. The integration reads that ID in the authorized collection and archives only a matching document in that collection. An absent item, a folder, a different document ID, or a document in another collection leaves the archive untouched, even if the lookup reports success. If identity or membership can change between lookup and write, an earlier match is not enough: use the provider's supported scoped or conditional write when needed to preserve the authorization boundary. Do not perform an ID-only write if that boundary cannot be guaranteed.

### Workflow-Owned Executables

For an extracted executable owned by one GitHub Actions workflow, prefer `.github/workflows/<workflow-name>/` beside that workflow's YAML. For example, a `test` workflow's disk-reclamation program belongs at `.github/workflows/test/reclaim-runner-disk.sh`, with an explicit descriptive invocation:

```yaml
- name: Reclaim Runner Disk
  run: bash .github/workflows/test/reclaim-runner-disk.sh
```

This example assumes an existing Bash program and repository-root working directory. Preserve the original program logic, interpreter and shell options, arguments, environment, working directory, permissions needed by its invocation, and exit/failure behavior; adjust the invocation to the actual execution contract rather than silently substituting shell defaults. A path example such as `wait-for-mssql.sh` establishes placement, not permission to copy its recovery logic into another program.

Keep genuinely shared developer commands with their existing shared owner rather than moving them into one consuming workflow's folder. Apply this preference within the requested extraction or review scope, not as a repository-wide relocation, a mandate to extract every inline command, a script-length threshold, or permission to redesign executable behavior.

### Library Index Barrels

Use application-library `index` files for bundling and re-exports; put implementations in descriptive named sibling modules. Keep named functions and their matching default exports in those implementation modules under the existing export convention. A barrel may re-export values/types, import named/default/namespace bindings and re-export them, or default-export a static object of imported bindings. Do not hide functions, classes, locally computed values, side-effect imports, or executable initialization in a library barrel.

When a frontend API barrel groups clients by parent, show that parent at the call site even for one child client. Prefer `projects.membersApi.create(projectId, attributes)` over a direct nested import that leaves only `membersApi.create(...)`. Use the existing `projects` export or `api.projects` style; don't add another qualifier. Standalone clients can stay direct. Keep endpoints, payloads and unrelated imports unchanged.

For export ordering, follow the owning barrel's established logical groups; the [service-barrel convention](operations-and-control-flow-reference.md#service-orchestration-readability) below preserves CRUD/controller order before alphabetizing other exports. Alphabetization is a default within the applicable group, not a global sort or permission to move initialization-sensitive imports.

When a TypeScript library barrel mixes direct exports with exports of nested namespaces, place `// Bundled Exports` above the namespace group, even for a single namespace. For example, a test-factory barrel can export `buildUser` directly, then label the group containing `export * as Sdk from "./sdk"`. Do not add a namespace or an empty section just for the heading, or copy service-specific CRUD groups into a general library barrel.

For a single-purpose TypeScript function module, declare the primary named exported function before supporting function declarations and supporting runtime constants, then put the matching `export default someName` statement last when initialization semantics permit. Keep imports and supporting types in their established positions, and preserve required initialization order. Its barrel re-exports the named symbol with `export { someName } from "./some-name"`, not `export { default as someName }`. Preserve intentional framework entrypoints and cohesive multi-function modules; do not create one default per secondary function or reorganize unrelated modules.

For example, the primary operation precedes its supporting function and the matching default export ends the module:

```typescript
type WorkflowStep = { position: number; title: string }

export function formatWorkflowStepLabel(step: WorkflowStep): string {
  return `${formatStepPosition(step.position)}: ${step.title}`
}

function formatStepPosition(position: number): string {
  return String(position + 1).padStart(2, "0")
}

export default formatWorkflowStepLabel
```

A cached formatter is a supporting runtime constant too; keep the primary operation visible before it:

```typescript
export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount)
}

const currencyFormatter = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
})

export default formatCurrency
```

The function body reads `currencyFormatter` only when called after module initialization; the declaration order does not allocate a formatter per call. Do not move a constant below a top-level call or initializer that invokes the function before that constant initializes. Preserve declarations needed by top-level evaluation, initialization cycles, and other early accesses; a hoisted function declaration does not make a later `const` safe to read before initialization.

When the project owns both a shared client module and its barrel and follows a named-binding convention, define the stable public name in the module that owns the instance and forward that name unchanged. If the existing instance is local, export that same binding rather than constructing a second client or exporting the class under the instance name. Keep an existing direct default export pointing to the same instance:

```javascript
// client.mjs, after the Client class is defined
export const client = new Client()

export default client
```

```javascript
// index.mjs
export { client } from "./client.mjs"
```

Direct named and default imports and the named import from the barrel all resolve to the same object:

```javascript
import assert from "node:assert/strict"

import defaultClient, { client } from "./client.mjs"
import { client as barrelClient } from "./index.mjs"

assert.strictEqual(defaultClient, client)
assert.strictEqual(barrelClient, client)
```

Before suggesting a rewrite of `export { default as client }`, inspect the owning module and nearby barrels to see where the public name belongs. Preserve intentional adapter aliases and third-party or framework default-only entrypoints. Do not widen unrelated package APIs or add defaults where consumers do not need them.

An actual runtime or package initialization entrypoint can legitimately contain implementation; being named `index` or listed in package exports alone does not establish that exception. Preserve documented project-specific entrypoint responsibilities. The deterministic `marlens-rules:barrel-only-indexes` check covers library barrel structure within its configured scope, with reasoned entrypoint exclusions; see [Library Index Verification](rules-and-verifications-reference.md#library-index-verification). Both `export { client }` and `export { default as client }` are valid static re-export forms. A structural pass does not establish that the name comes from the right owner, that imports resolve to the same instance, or that the exports are semantically cohesive. Review those contracts separately.

### Owner-Defined Constant Projections

When multiple consumers need the same projection of stable module constants, compute it once beside the source in its owning implementation module and export it. Do not make consumers repeatedly convert the same catalogue or put executable initialization in a barrel. For a string-valued report-header enum owned by `report-serializer.ts`:

```typescript
export enum ReportHeaders {
  Reference = "Reference",
  Amount = "Amount",
}

export const REPORT_HEADERS = Object.values(ReportHeaders)
```

```typescript
import { REPORT_HEADERS } from "@/serializers/report-serializer"

csvWriter.writeHeaders(REPORT_HEADERS)
```

This consumer excerpt uses the application's existing writer contract; retain its real method and supported mutable/readonly input type.

Both CSV services import `REPORT_HEADERS` from the supported report-serializer module and pass it to their existing writer instead of repeating `Object.values(ReportHeaders)`. Preserve the exact values and enumeration order; numeric enums have reverse mappings and need their actual projection contract, not a blind copy of this example. Consumers must not mutate the shared projection; use a compatible readonly API or copy at a genuinely mutating boundary.

Replace equivalent in-scope consumer conversions together. Keep request-dependent, reactive, mutable, or lazily required computations with their actual lifetime; this is not a blanket cache rule. Tests that protect header values/order keep independent literal expectations rather than deriving their expected outcome from this production export.

### Default-Safe Lifecycle APIs

When failure isolation or lifecycle cleanup is required for ordinary callers, make it part of the normal operation rather than a parallel safe/unsafe or `WithErrorHandler` entry point. Optional callbacks express genuinely optional policy responses, not enabling baseline safety. Migrate all in-scope callers and remove the superseded unsafe path. Preserve domain recovery policy and error propagation; required safety does not mean swallowing errors, adding retries, or mandating a subscription API.

For a small framework-like subsystem, keep familiar explicit lifecycle operations and put wrapper bookkeeping and cleanup in the mechanism owner. Prefer a minimal `subscribed()`/`unsubscribed()`-style interface over expanding a shared base class or requiring callers to manage cleanup handles merely to obtain ordinary safety. A Rails-like interface illustrates simplicity, not a universal Rails layering rule or permanent compatibility promise. Choose the smallest coherent diff meeting accepted behavior; retain a handle or richer interface when an evidenced consumer contract actually needs it.

Give a reusable poller one bounded scheduling behavior by default. The poller owns how often it checks and any backoff the operation's contract permits. Callers supply the work and the condition or deadline that ends it, not a delay callback that merely reproduces the default.

```typescript
// Before: the caller repeats the poller's ordinary delay policy.
await pollUntil(readExportStatus, {
  isDone: isExportReady,
  deadline,
  signal,
  delayForAttempt: defaultPollDelay,
})

// After: the poller owns cadence; this caller still defines completion and the bound.
await pollUntil(readExportStatus, {
  isDone: isExportReady,
  deadline,
  signal,
})
```

This is a call-site example, not a prescribed poller API or timing constant. Keep feature eligibility, cancellation, and deliberate immediate refresh visible where they are decided. A user-triggered status read or an explicitly immediate first check need not expose the delay between automatic attempts. Preserve the deadline when resuming the same polling window; allow a one-off read after expiry only if the operation already supports it. Keep existing cancellation behavior. Add a cadence input only for a demonstrated caller requirement, such as a provider-directed minimum interval that the poller cannot derive from the response itself.

### Component-Owned Support Modules

For a pure TypeScript helper that operates on component/editor-specific concepts owned by that component, prefer a descriptive sibling `.ts` module in the component directory over a global `utils` module. Such a support module need not define a Vue component. Keep the helper pure and test its behavior separately from rendering using the project's test layout; do not introduce a model class or composable solely to relocate it.

Choose the home by concept ownership, not single-caller count: a generic or domain-owned helper keeps its actual owner even with one component caller. Promote component support code to a shared feature/domain home when genuinely shared ownership emerges, not merely because another caller appears. Preserve project-local directory conventions; real reactive state or lifecycle needs remain independent reasons to use a composable.

This preference extends to a component family: related editors may share plain TypeScript DOM-interaction helpers and types beside that family, in a Vuetify-style organization without requiring Vuetify itself. Component directories are not restricted to component files. Keep pure domain rules with their domain, genuinely project-independent algorithms in libraries, and reactive lifecycle coordination in composables. Existing project conventions still win; do not move unrelated code to manufacture a uniform tree.

For optional live-update behavior around an existing editor, follow [Optional Live-Update Composition](vue-component-authoring-reference.md#optional-live-update-composition): preserve the established base-component home and keep the capability's wrapper below the routed page.

## Self-Contained Migrations

Keep each database migration self-contained. Do not import or invoke another migration's `up` or `down` implementation; keep the schema definitions, SQL, and rollback definitions that this migration needs local to it so execution does not depend on another migration file. Apply this when authoring or reviewing migrations, not as permission to rewrite historical migrations or add tooling.

Do not rewrite released history or migrations already applied to databases that must retain that history. Add a forward migration that supersedes or reverses their effects, following the project's rollback and data-preservation contract. An actively reviewed, unreleased migration may still be edited when its deployment state permits.

If an earlier draft is recorded in a development database, use the project's migration runner with the original files still in place to roll back the affected draft migrations in reverse dependency order. Confirm the target database and authorization for the rollback and any expected loss first; an unreleased PR does not authorize rolling back a shared database or discarding its data. Only after returning to the pre-draft baseline should you replace the files and apply the revised chain. Verify the replacement with its own matching `up` and `down`; its `down` must not try to repair the superseded draft. If a safe rollback is unavailable or data must be preserved, follow the project's forward-migration or recovery contract instead.

A draft `down` should not refuse solely because it finds feature data the maintainer has authorized discarding. If such a guard already blocks rollback, correct it in the draft's matching `down` without changing which schema it undoes. State exactly what rollback will lose, undo only the draft's schema changes in reverse dependency order, and leave the database and unrelated records intact. Keep safeguards where ownership or permission is uncertain or preservation or recovery is required. Let genuine database failures propagate.

For new or actively reviewed unreleased migrations, separate meaningfully distinct schema/table introduction, dependent SQL objects, independently owned data conversions, and obsolete-schema removal when they have distinct responsibility or rollback boundaries. Keep table-local constraints with their table and cohesive schema/backfill work together when they share one responsibility. Order forward dependencies and backfills before dependent conversion or removal, and undo them in reverse dependency order. Choose cohesive boundaries, not a universal file count or line threshold.

### Replacing an Applied Development Draft

For example, an unreleased PostgreSQL draft stored `draft_response` on `workflow_steps` and added an index in a dependent migration. With the original files still in place, run their `down` migrations in this order:

```sql
DROP INDEX workflow_steps_draft_response_idx;

ALTER TABLE workflow_steps
DROP COLUMN draft_response;
```

With the maintainer's authorization, this removes the draft response values even when populated. It retains the existing workflow steps and all their other data. Do not reset the database to get back to the baseline.

The revised `up` creates the final response table directly, then adds the reference from the existing steps after both tables exist:

```sql
CREATE TABLE workflow_step_responses (
  id bigint PRIMARY KEY,
  response_text text NOT NULL
);

ALTER TABLE workflow_steps
ADD COLUMN response_id bigint,
ADD CONSTRAINT workflow_steps_response_id_fk FOREIGN KEY (response_id) REFERENCES workflow_step_responses (id);
```

The revised `down` removes the dependency before the referenced table. It discards the revised draft's response links and rows, not the workflow step rows:

```sql
ALTER TABLE workflow_steps
DROP CONSTRAINT workflow_steps_response_id_fk,
DROP COLUMN response_id;

DROP TABLE workflow_step_responses;
```

Exercise the original rollback with populated draft responses, then exercise the revised `up` and `down` from the pre-draft baseline with populated revised responses. Check that the existing rows and their unrelated values survive both rollbacks and that the revised foreign key is enforced before rollback. No draft-to-draft conversion is needed when no supported database needs that transition.

### Migration Definitions and Verification

Prefer the application's established seeding system for built-in reference-data initialization. For example, a migration introducing a product-category table owns its schema and constraints; the built-in product-category records belong in the existing seed system, rather than inserts inside that create-table migration. Follow the project's seed ordering and repeat-run contract so required reference records are available before their consumers run.

Distinguish initial reference records from transformations of existing persisted data. A schema-dependent conversion or cohesive backfill can still belong in a migration; not every data write is seed data. This preference does not decide whether a domain should use a table or an enum, require a new seeding framework, or authorize moving data out of applied or released migrations.

When authoring or reviewing a new or unreleased data-conversion migration, name the operation and both source and destination storage representations, following [Function Action Names](types-modules-and-naming-reference.md#function-action-names). Prefer `migrate-diverse-needs-from-shared-lines-and-worksheet-json-to-categories-and-records.ts` over the source-only `migrate-diverse-needs-from-worksheet-json.ts` when those are the actual inputs and destination.

Preserve the runner's required timestamp/sequence prefix, casing, separators, and extension. Do not rename already-recorded historical migrations solely for style. Creation-only and cleanup-only migrations need no invented destination, and directional naming does not require splitting a cohesive migration.

Prefer the project's existing schema builder for ordinary changes when it supplies the required database semantics. Inspect the installed dialect implementation or exercise the production-shaped case before duplicating constraint discovery/removal in custom SQL. Retain narrowly scoped raw SQL for dependencies or identifier semantics the builder demonstrably cannot preserve.

For version-qualified Knex/PostgreSQL partial-index creation, rollback, and embedded SQL highlighting, use [Knex PostgreSQL Partial Unique Indexes](express-light-rail-backend-concepts-reference.md#knex-postgresql-partial-unique-indexes). Keep reusable builder mechanics there and project-specific schema decisions with the project.

Keep simple, one-off cleanup writes in the migration entry point. Show the affected tables, row predicates, and dependency order together so a reviewer can tell what will be deleted without following a helper. Use the project's query builder or inline SQL, whichever makes the write clear. Keep cohesive helpers for genuinely complex work; use the same responsibility and rollback boundaries above to decide whether cleanup belongs in a separate migration at all.

For example, suppose an unreleased migration already owns deletion of retired search sessions and their results. Before, the dependent write is hidden behind a helper:

```typescript
import type { Knex } from "knex"

export async function up(knex: Knex): Promise<void> {
  await deleteRetiredSessionResults(knex)
  await knex("search_sessions").where("status", "retired").delete()
}

async function deleteRetiredSessionResults(knex: Knex): Promise<void> {
  await knex("search_results")
    .whereIn("session_id", knex("search_sessions").select("id").where("status", "retired"))
    .delete()
}
```

After, both writes and their unchanged predicates are visible:

```typescript
import type { Knex } from "knex"

export async function up(knex: Knex): Promise<void> {
  await knex("search_results")
    .whereIn("session_id", knex("search_sessions").select("id").where("status", "retired"))
    .delete()

  await knex("search_sessions").where("status", "retired").delete()
}
```

The first write deletes only results linked to retired sessions, while the parent rows needed by the subquery still exist. The second deletes only retired sessions, not all sessions. An unfiltered parent delete would delete every parent row; do not add or remove a predicate just to make the statements look alike. Only `up` is illustrated: preserve the existing transaction, approved data-loss and recovery contract, and any required `down` behavior.

Put exported `up`/`down` entry points before local implementation helper functions; keep those helpers at the bottom of the migration. Preserve behavior, initialization dependencies, and migration-local definitions rather than extracting helpers into another migration or rewriting unrelated released history.

For TypeScript migrations whose runner supports named module exports, prefer a type-only `Knex` import and named async entry-point declarations:

```typescript
import type { Knex } from "knex"

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("categories", (table) => {
    table.increments("id")
  })
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable("categories")
}
```

The table is illustrative, not a schema change to adopt. When correcting declarations, preserve migration bodies, SQL, rollback, and runner loading; retain framework-required module conventions. Apply only while authoring or explicitly reviewing migrations, not as a historical sweep or a universal CommonJS ban.

Use migration-specific checks/tests and dedicated fixtures as disposable implementation verification. After proving the checked migration's contract, retain focused commands and observed outcomes in the task's existing evidence, then remove check files and fixtures created solely for that migration before committing. Keep application-behavior tests, shared fixtures, and any required recovery/audit artifacts. This does not waive correctness, database-failure, rollback, or accepted-loss/recovery proof under [Best-Effort Backfills](#best-effort-backfills), authorize a historical test sweep, or make stale results valid after a change.

Where soft-delete exclusion is the routine convention, omit `Active` and `DeletedAtNull`/`deleted_at_null` from index names, decorator identifiers, and matching filenames. Preserve the deleted-at-null predicate and uniqueness semantics, and align model and migration index names. Continue naming other meaningful filter conditions under the project's convention; do not rename unrelated historical indexes.

### Best-Effort Backfills

If an application owns a stored invariant, repair the records **and the writers**, not just the screen that revealed the defect. Suppose a list promises consecutive stored positions. Displaying the loop index hides gaps from one view; an export still sees them, and the next reorder can recreate them. Where the intended order is recoverable, backfill positions without changing relative order, fix the insert, delete, or reorder paths that can leave gaps, and render the stored positions. Test a gapped list, an already valid list, and the write that previously broke the sequence. [Read back the complete relevant collection](test-alignment-verifier-reference.md#assertion-quality-requires-review), including the rows expected not to change.

First establish that the sequence really must be consecutive. External ranks, intentionally sparse sort keys, and ties whose intended order is unknown do not justify renumbering. Preserve validation, error reporting, and any display fallback the legitimate states still need.

For new or actively reviewed unreleased backfills, prefer converting usable legacy records and skipping known unusable inputs when the project's data-preservation contract permits. Define the tolerated anomaly explicitly, such as an invalid cross-section reference, rather than treating every failure as corrupt data. Skipping conversion does not authorize deleting source records; deletion requires explicitly accepted cleanup scope. Preserve usable neighboring records and unrelated data. Financial, audit, or other mandatory reconciliation requirements take precedence: unresolved records may require blocking completion rather than discarding them. Before dropping legacy storage, establish the accepted disposition of skipped records.

If the new constraint means the affected rows cannot be skipped, backfill the explicitly known legacy gap before enforcing it when the domain provides a safe fallback. Update only the affected rows and preserve valid values. For ownership or another sensitive field, the fallback must represent unresolved data without granting privileges; never substitute an unverified owner. Use it for the migration, not as a standing database default unless the domain independently calls for one. If no safe fallback exists or reconciliation is mandatory, do not silently proceed.

Keep tolerated input validation separate from database execution. Prefer an explicit migration-local anomaly check before conversion; if a known validation exception must be handled, bound that handling to the affected input and proven exception. Propagate unexpected conversion errors and SQL, schema, constraint, or connection failures through the existing transaction/error contract. A catch around the whole backfill that returns success on any error is not best effort.

Prove the boundary with valid records on both sides of a known anomaly: valid records keep their intended values, only the accepted anomaly is skipped or backfilled, and source/unrelated data remains intact unless its cleanup was authorized. For a required field, verify the new constraint and any authorization invariant, not just that all rows have a value. Inject a genuine database failure and verify migration failure and the project's required rollback behavior, not a successful partial run. For accepted data deletion or lossy conversion, state the loss and verify the required backup/recovery path before discarding originals; a `down` that recreates schema cannot reconstruct discarded values. Do not rewrite released migrations to apply this policy.

For example, suppose `documents.owner_department_key` is nullable, references `departments.key`, and has no database default. Here `NULL` is the known legacy gap, and the domain already has a reserved `unresolved` department that represents no owner. In the project's migration transaction, backfill only missing values before making the key required:

```sql
UPDATE documents
SET
  owner_department_key = 'unresolved'
WHERE
  owner_department_key IS NULL;

ALTER TABLE documents
ALTER COLUMN owner_department_key
SET NOT NULL;
```

The migration does not set a database default. An insert omitting the key must still fail. The authorization policy must exclude `unresolved` regardless of membership; the following illustrates the ownership predicate for authenticated account `7`:

```sql
SELECT
  documents.id
FROM
  documents
WHERE
  documents.owner_department_key <> 'unresolved'
  AND EXISTS (
    SELECT
      1
    FROM
      department_memberships
    WHERE
      department_memberships.department_key = documents.owner_department_key
      AND department_memberships.account_id = 7
  );
```

Exercise documents owned by two real departments with a missing-owner document between them. Confirm that only the missing value changes and that an account belonging to one real department gets ownership access only to that department's document, even if a membership row exists for `unresolved`. Check that an insert with no owner is rejected rather than silently defaulting.

## Oversized Responsibility Clusters

Make [meaningful steps](#human-readability) and [nested fields](#diff-friendly-configuration-layouts) visible before judging file size. Even if a formatter accepts this compact setup, fewer lines don't simplify it:

<!-- prettier-ignore -->
```typescript
await seedOrder({ buyer: { role: "member", active: true }, delivery: { rush: true, region: "north" } })
```

The same call, expanded:

```typescript
await seedOrder({
  buyer: {
    role: "member",
    active: true,
  },
  delivery: {
    rush: true,
    region: "north",
  },
})
```

Both versions ask the reader to track four choices. If this setup repeats, ask which choices explain the scenario. In a rush delivery test, keep the delivery inputs visible; reuse existing buyer defaults only if they match and membership is incidental. More lines reveal work, not a reason to extract a helper. Keep simple expressions, imports, and destructuring concise.

Inspect whether the file combines independently changing responsibilities such as boundary parsing, state/persistence, external adapters, policy decisions, orchestration, and CLI or transport wiring.

For service files, generally prefer staying under roughly 500 lines as a soft organizational guideline. Weigh cohesion and readability when choosing whether to inline or extract helpers; do not pad, compress, or mechanically fragment code to meet a size target. Crossing that rough bound prompts responsibility review, not an automatic split or rejection of an otherwise cohesive service.

When the signal is present, record:

- the concrete responsibility clusters and invariants each owns;
- the side effects and dependencies that cross between clusters;
- the smallest cohesive extraction seam, or the evidence for keeping the file together;
- the behavior check that must remain unchanged across any move.

Do not split mechanically by line count, create generic `helpers` or `utils` buckets, or add layers that leave the same ownership and dependency tangles intact. The `marlens-rules:no-oversized-source-files` verification is a backstop for review; responsibility and boundary evidence determines the design decision.

## Review Structure, Not Metrics

Readability is a delivery condition, not a post-hoc style preference. Before reporting `PASS`, identify each independent responsibility and its side effects. Flag a block that accumulates independent scenarios or hides its contract behind repeated mechanics.

Use structure as evidence, not a numeric proxy. Do not impose line-count, function-count, or complexity quotas. Preserve a cohesive block when its ownership remains clear; extract only the smallest named seam that makes one responsibility or side effect easier to find.

## Scenario-Oriented Verification

**Name the behavior and its owner.** Name files and scopes for the subject whose result is asserted, not a rendered child. Estimated and actual travel workflows can change independently even when setup matches. Share established factories, infrastructure and tests of genuinely shared invariants, not a generic builder or one parameterized suite per component family. No file-per-source quota.

In controller suites retain outer source-path scopes, then the bare class (`SyncController`), then `#action - METHOD - /url-pattern`, e.g. `#create - POST - /api/travel-desk-travel-requests/:id/sync`. Verify the method, verb and pattern against the controller and router. Apply accepted corrections across equivalent changed suites in scope, not production names or unrelated tests. See [Structured Controller Query Inputs](#structured-controller-query-inputs).

Keep each test's meaningful Arrange, Act, and Assert visible, rather than moving the same scenario choices behind a helper or flags. Share the harness and other repeated infrastructure where useful. See the [contrasting scenario examples](../../examples/test-assertion-focus.md#meaningful-scenarios-and-independent-ownership).

**One rule or separate scenarios?** Follow [Naming Test Scenarios](../../rules/human-readable-code.md#naming-test-scenarios). Separate missing associations, commit versus rollback, and a server refusal versus a network fallback. Name the concrete relationship or failure and assert literal outcomes, even if the click and snackbar look identical. Avoid scenario flags, conditional Acts and computed expectations.

Use a table for multiple inputs to one rule. Interpolate actual inputs, not title-only prose. For a private table reduced to one whitespace case, write a plain test: “when the reference has surrounding whitespace, trims it”, with `"  BOOK-7  "` in Arrange and `"BOOK-7"` expected. Keep genuinely shared tables and independently meaningful data named. Inline single-use literal tables at the runner call (including `describe.each`); preserve typing, order, titles, callback identity, evaluation and registration timing. Keep valid `test.each` and `test.for` uses.

**Environment and time.** Call the supported fixture directly: `vi.stubEnv("CACHE_DIRECTORY", "")` shows why memory mode is expected; `stubCacheEnvironment()` hides the blank default. Distinguish absence, blank, reset and omitted overrides. Share application and restoration of overrides, not scenario choices. Improve shared support only when multiple callers need clarity.

Control the clock explicitly in time-dependent tests rather than relying on wall time or fixed fixture dates alone. With Vitest, use `vi.useFakeTimers()` and `vi.setSystemTime(...)`; use `await vi.advanceTimersByTimeAsync(...)` when scheduled callbacks are the behavior. Restore real timers through the suite's cleanup owner. For integration tests needing only application-date control while network/database timers must progress, use `vi.useFakeTimers({ toFake: ["Date"] })`. This does not freeze the database server's clock; choose fixtures or a supported database-time mechanism for that separate boundary.

For daylight-saving gap/fold regressions, use established historical transitions rather than assuming a future date will still observe daylight saving time. Verify the chosen zone/date against the supported runtime's timezone data and retain the parser's nonexistent-time, ambiguous-time, and explicit-offset contracts. Keep future-date scheduling tests separate from historical transition tests; neither a frozen clock nor an expected calendar rule guarantees future timezone policy.

Every authored or modified test file must contain at least one meaningful successful scenario and one meaningful negative scenario for its subject. When two tests are counterparts, exercise the same operation and assert contrasting outcomes of the same contract. For a validator whose entire promise is acceptance or rejection, explicitly check that a meaningful valid input completes successfully and that an invalid input fails with the relevant error. Do not pin an incidental return value or object identity. If the operation promises a result, identity, or side effect, assert that observable on success; merely checking that nothing threw is insufficient. Paired tests need not use identical fixtures or matchers, and this does not require a one-to-one matrix.

Before adding a missing counterpart, check what the subject owns. If a model file only retests Sequelize’s built-in `NotNull` behavior, remove the redundant tests rather than forcing `null` past the type checker. Keep HTTP coverage for omitted and null fields and focused model tests for custom validation or other application behavior.

A rejection-only file can pass with universally broken setup. A test named “positive,” an unrelated token success, or positive coverage only in another file does not establish that the subject can succeed.

Recheck the complete file after removing overlapping tests. For example, deleting a rollback test may leave a bulk-create service with only successful batches. Keep the deletion, but test that the service rejects a mismatched source with a native rejection matcher. Controller coverage doesn't replace that check. If a meaningful service rejection survives, add nothing.

Inspect the complete file and needed subject/setup/helpers, not test names or positive/negative counts. Reuse qualifying scenarios already in that file; do not add redundant tests or an exhaustive matrix. Preserve native assertion frameworks, including `node:assert`. If source or setup needed to establish relevance is missing, report the exact review limitation rather than claim compliance. Authoring and review use this same rule; the [semantic assertion-focus check](test-alignment-verifier-reference.md#semantic-assertion-focus-check) assesses it, not a syntax counter.

For example, a final-destination service file with only missing-departure and missing-arrival rejection tests lacks a successful setup control. Add an independently arranged complete two-leg itinerary and assert the exact final location while retaining both association regressions. The successful result demonstrates usable fixtures; the rejections protect the same subject's invalid-input behavior.

For SQL `LIKE` escaping, include literal input containing the production dialect's metacharacters and a plausible wildcard-shaped distractor. Assert the intended literal match and exclusion of the distractor through the actual query boundary; ordinary input alone cannot detect missing escaping. Preserve the query's case, collation, and escape-character contract.

For access filters, arrange membership and assert the member sees the category. Separately give only someone else membership and assert the requester sees none. The latter catches a query that ignores the user.

**Expected logs.** Inject the failure at the collaborator, keeping real delivery and reconciliation. Avoid incidental loader messages, paths or require stacks. Register test-scoped filters first in Arrange, together, one blank line before subsequent setup, none before a closing brace. Prefer equality or anchored escaped literals; constrain only genuinely variable fields:

```typescript
// Arrange
suppressExpectedLog("Directory connection failed.")
suppressExpectedLog(/^Directory job job-[0-9]+ exhausted retries\.$/)

const directoryJob = await directoryJobFactory.create()
```

Use the existing helper's matching and cleanup contract. An incidental wrapper may vary around a unique injected cause, not a broad phrase like “connection failed”. Match contractual wording in full and assert it separately; suppression is not proof. If teardown emits the message, keep suppression alive through fixture dependencies while registering the message locally. Check that the expected teardown log is suppressed, nearby unexpected diagnostics remain visible and normal logging resumes.

**Permanent coverage.** Identify the user behavior or maintained invariant, check existing consumer coverage and weigh uncovered risk against setup, runtime and upkeep. Drive a replacement action and verify its outcome, not merely the old control's absence. Retain meaningful negatives (denial, cancellation, prohibited writes, empty states). Keep investigation probes disposable. Explain what a technical proxy such as request count protects; update nonbinding assertions when the mechanism changes without weakening binding contracts. See [workflow actions](../workflows/outcome-first-planning-workflow.md#example-current-workflow-actions-without-duplicate-reads).

Test application behavior, not standard dependency mechanics like factory sequence progression. Keep checks for local hooks, permissions, adapters and observed integration regressions; imports alone never justify deletion. For unchanged logic, prefer consumer tests plus a disposable compatibility check if sufficient. Upstream proof applies to its tested version, not a newly installed version or the application's database and custom integration. Keep a focused regression for an uncovered local risk, not a duplicate upstream suite.

Ask what production change would break the test. Supply a gateway rejection and assert the copy service attributes HTTP 502 to destination listing; don't wrap the error in the test. Keep real library behavior when it exercises application wiring: an aborted signal with an otherwise successful isolated response should yield Axios `ERR_CANCELED` only if the client forwards the signal.

For component tests, drive application-owned behavior through user actions and assert the resulting visible content or records, rather than merely reasserting framework model props, pagination arithmetic, or built-in widget behavior. Keep integration assertions for a concrete application-owned contract; component props and accessibility assertions remain appropriate when they express one. If sensitivity is uncertain, use the bounded diagnostic in [Bounded Mutation Spot-Checks](#bounded-mutation-spot-checks); mutation testing is not required for every scenario.

An absence assertion for a conditional child inside a named slot is meaningful only if the test renders that slot. Use the real host or a narrow slot-rendering stub, and establish a positive child-visible scenario before trusting the negative case. A shallow stub that discards the slot can make every absence assertion pass; do not copy the parent's condition into the stub or substitute a child-only test for the parent condition.

Keep component mount options and scenario-specific API response setup visible in each test's Arrange section. Use owned or inferred API types; do not add scenario-local mount or response-envelope wrappers that hide inputs or copy response contracts into test-only aliases. Retain shared environment/infrastructure setup, including [typed default-plugin mount support](#typed-default-plugin-mount-support), and established entity factories; build each test's scenario-specific overrides inline. A factory build in Arrange does not justify extracting the mount or response setup.

Share router construction if useful, but default to declaring only the route records a scenario needs in Arrange. For a routed page with route-derived inputs, use real parameter-to-prop forwarding rather than static props that bypass the binding. Register real destinations whose resolution the scenario asserts; unrelated navigation UI need not require its destinations in every test. A shared route fixture is valid when scenarios exercise the same multi-route flow and sharing makes that flow clearer. See [Scenario-Owned Router Records](../../examples/factory-traits-and-service-shape.md#scenario-owned-router-records).

**HTTP setup.** Reuse matching project handlers or place repeated interception, configuration and authentication mechanics at the shared support boundary. Keep the typed responses, queries, deferred timing and failures in Arrange. For example, register populated and empty `GET /widgets` responses in their respective tests. Retain isolation and live acceptance checks.

Prefer [additive routes](../../examples/factory-traits-and-service-shape.md#composable-http-get-routes) over replacing the client with a URL ladder. Support single routes and maps where needed. Return payloads; only the transport adds an envelope. Define exact matching, duplicate precedence, unmatched behavior and reset lifecycle. Preserve unrelated mocks and propagate errors. A URL map cannot distinguish [same-URL queries](../../examples/factory-traits-and-service-shape.md#query-deferred-and-failure-scenarios): register distinct matcher/response pairs rather than branching in the scenario handler. Shared matchers may branch.

Control external I/O, not the behavior being asserted. Feed literal responses to the real grouping operation and assert independent literal groups. Rebuilding grouping in a mock misses production ordering regressions. If the boundary prevents testing, expose only an already cohesive operation, not a wrapper solely for tests. Preserve consumer coverage.

**Asynchronous work and discovery.** Inspect installed synchronization helpers before writing waits. Reuse a helper that actually relays work and drains both queue and outbox; retain real workers and explicit assertions. An intentional failure may need its own wait if successful drainage cannot expose it.

For ongoing suites use supported globs or metadata, not individual path catalogs. Exclude service-free tests from the complementary integration suite; preserve service setup and isolation. Use disposable matching and nonmatching probes to confirm each is discovered exactly once with appropriate services, then remove them. Fixed lists suit bounded one-off checks.

Apply the shared [exactly-one-expect non-controller default](test-alignment-verifier-reference.md#assertion-quality-requires-review) without synthetic assertion-summary objects. Preserve meaningful native matchers, direct real-result comparisons, [direct assertions for one spy delivery sequence](test-alignment-verifier-reference.md#direct-assertions-for-one-spy-delivery-sequence), the explicit controller exception, and native `node:assert` tests. Give independent saves focused tests with API spies and concrete payloads; keep required transition, race, and rollback setup in each scenario that needs it. Do not hide assertions in Arrange, Act, hooks, or helpers or bundle independent effects to meet the count. Report genuine project-local policy conflicts in their owner.

For a straightforward lookup used only to select the final assertion target, keep the lookup and selection together in one readable declaration rather than naming a single-use intermediate collection. Retain an intermediate when it is reused, directly asserted, or clarifies genuinely complex selection. This is not a preference for dense chains: keep selection outside `expect` and expected values literal.

When the user explicitly designates another project as the testing reference, inspect its current test guidance, representative tests, runner setup, and shared helpers before implementing or correcting tests. Follow the applicable established harness and assertion patterns rather than inventing a parallel rendering or parsing harness. Apply them within the consuming project's actual runtime and higher-precedence constraints; report an unavailable reference or concrete incompatibility instead of claiming alignment by guesswork. Keep project names and framework-specific details in the consuming project, not as universal mandates.

Use a fresh fixture when a scenario needs a different starting state. A failing scenario must not be mutated into a clean scenario, because that couples independent behavior and obscures the clean contract.

**Persisted fixtures.** Use project factories and opt-in traits in each Arrange, even for identical records. Keep explicit preloads, identities and relationships. Avoid unrelated production services except in feature tests or when testing that service. Share environment hooks, not scenario records. Where local rules permit, a hook may create and sign in a fresh user if every test needs the same incidental authentication baseline. Keep actors local when identity, role, ownership or state determines the result.

For 25 interchangeable records, a short local loop can show the count, associations and varying attributes, then collect selected IDs. Preserve selection, order and awaited sequential creation; don't introduce concurrency or async `forEach`. Keep expected business results independent. For records distinguished by access, deletion or ordering, show named attributes rather than positional tuples. Existing collection APIs are fine when those distinctions and factory lifecycles remain clear.

### Test Doubles

#### Smallest Necessary Replacement

Replace only the part of a dependency needed to control the scenario. When construction is safe and only one operation needs a controlled result, keep the real class and stub that operation. Do not copy library validation into a fake constructor: the test can pass even if the real library rejects the application's inputs. Use a constructor or module double when construction or import itself has an unwanted effect, or when constructor selection is the contract under test. Keep external effects isolated and restore doubles through the suite's existing cleanup.

For example, keep the real Azure credential constructor so it still validates the application's inputs, and stub only `getToken` to avoid real authentication. By contrast, a credential factory test can double the constructor and assert that the factory selected the certificate credential and passed the configured certificate path.

When the test uses a real composable, arrange server-backed state through its normal load entrypoint. Give the API double a named fixture, pass its identifier to the loader, and wait for that path to establish the record and any related state the scenario needs. Do not assign a server record directly to a writable ref to simulate a completed load. Editing through a public writable binding is valid when the edit is the behavior under test; a consumer test may still double the whole composable when its loading behavior is outside scope. See [Loading Server-Backed Fixtures](../../examples/factory-traits-and-service-shape.md#loading-server-backed-fixtures).

#### Declarative Mock Outcomes

Arrange literal success or failure outcomes for each scenario using the existing mock API. A controller pagination test can supply pages directly instead of branching on the folder URL, slicing records, or recalculating continuation in a mock callback:

```typescript
const foldersApiListPageSpy = vi.spyOn(foldersApi, "listPage")
foldersApiListPageSpy
  .mockResolvedValueOnce({
    items: ["agenda.pdf"],
    nextPageToken: "page-2",
  })
  .mockResolvedValueOnce({
    items: ["minutes.pdf"],
    nextPageToken: null,
  })
```

For a separate provider-failure scenario, arrange the rejection directly rather than adding another branch to the same setup:

```typescript
const foldersApiListPageSpy = vi.spyOn(foldersApi, "listPage")
foldersApiListPageSpy.mockRejectedValueOnce(providerUnavailableError)
```

Use the real collaborator's result and rejection shapes and retain the existing mock lifecycle. Ordered outcomes prescribe call order, not which arguments the calls must receive. If the folder URL or continuation token is an independent contract, check it in a focused boundary test or use an existing declarative argument matcher where the scenario depends on it. Keep the controller's response assertions about the response; do not hide assertions or provider logic in a ternary, dispatch helper, or mock callback. This is an authoring default, not a syntax rule or a ban on protocol simulators when the scenario genuinely requires protocol behavior.

For a paginated success, make the rows and total describe the same request and matching population. [`totalCount`](express-light-rail-backend-concepts-reference.md#useful-lists-for-count-consumers) counts all authorized, filtered matches before pagination, not the page length. For example, in [Arrange](test-alignment-verifier-reference.md#scenario-inputs-in-arrange), build the step the test will select and its one eligible user. When the UI requests the first page with `perPage: 1`, return that user even if the UI only reads the count:

```typescript
const workflowStep = workflowStepFactory.asShow().build({ id: 2, workflowId: 1 })
const eligibleUser = userFactory.build({ id: 4 })
vi.spyOn(Api.WorkflowStepPlayers.potentialUsersApi, "list").mockResolvedValueOnce({
  users: [eligibleUser],
  totalCount: 1,
})
```

In a separate scenario with two eligible fixtures for the selected step, the same first page can return `{ users: [eligibleUser], totalCount: 2 }` when `eligibleUser` sorts first. Neither scenario should return an empty first page with a positive total: the request can return a matching row. Keep each response literal in its own scenario rather than implementing pagination in the mock, and omit the lookup stub if the scenario makes no request. Preserve legitimate empty pages, such as a request past the last page if the API supports it. Arrange an intentionally malformed response only in a scenario that explicitly exercises error handling.

#### Names That Identify the Replaced Dependency

Name a binding that holds a spy, mock, or fake so the reader can identify both its role and the dependency or operation it replaces at the use site. Before, `getWorkflow` reads like a real getter:

```ts
const getWorkflow = vi.spyOn(workflowsApi, "get")
expect(getWorkflow).toHaveBeenCalledExactlyOnceWith(37)
```

After, the same setup and assertion identify the API method and the spy:

```ts
const workflowsApiGetSpy = vi.spyOn(workflowsApi, "get")
expect(workflowsApiGetSpy).toHaveBeenCalledExactlyOnceWith(37)
```

Choose names that fit the project; there is no required suffix. This applies to bindings that hold doubles, not to production operations, fixtures, or results returned by a call.

#### Shared Baseline Owned by Test Support

When the runner does not restore all of a stateful mock's defaults and owned state, put baseline restoration behind one named operation in the owning test support. Use the existing lifecycle and the narrowest scope that shares that baseline. Before, a shared hook must know the mock's internal socket registry and connected default:

```ts
beforeEach(() => {
  mockChannelManager.sockets.clear()
  mockChannelManager.setInitiallyConnected(true)
})
```

After, the support owns both details and the shared hook just calls the initializer:

```ts
// In channel-manager test support, alongside the fake that uses this state.
const sockets = new Map<string, FakeSocket>()
let initiallyConnected = true

export function mockChannelManager() {
  sockets.clear()
  initiallyConnected = true
}

export function setInitiallyConnected(connected: boolean) {
  initiallyConnected = connected
}
```

```ts
// In the suite's existing setup.
beforeEach(() => {
  mockChannelManager()
})
```

Keep a non-default scenario explicit and configure it **before** the application subscribes or otherwise captures the affected state. Ordinary tests should not call the initializer again to obtain a handle: resetting after subscription can leave the application listening on the old instance while the test emits on a new one. In this example, the fake captures the connection default when it creates a socket on first access and reuses that socket by channel:

```ts
test("when configured to start disconnected, returns a disconnected socket", () => {
  // Arrange
  setInitiallyConnected(false)

  // Act
  const socket = channelManager.socket("/workflows")

  // Assert
  expect(socket.connected).toBe(false)
})

test("when using the shared baseline, returns a connected socket", () => {
  // Arrange uses the suite's existing setup.

  // Act
  const socket = channelManager.socket("/workflows")

  // Assert
  expect(socket.connected).toBe(true)
})
```

After the disconnected override, the later test starts with an empty registry and the connected default. In this sequence, restoring only the default would return the cached disconnected socket, and clearing only the registry would create another disconnected socket. Within either test, two callers asking for the same channel get the same instance. If that identity needs its own support test, assert `expect(channelManager.socket("/workflows")).toBe(firstSocket)` after obtaining `firstSocket` through the same API, with no initialization between calls.

Reuse the project's setup idiom; this example requires neither a particular reset method or module layout nor a new global mock or hook. Rely on [runner cleanup](operations-and-control-flow-reference.md#cleanup-necessity) for what it already restores, and keep necessary disposal of live resources.

#### Public API for Driving the Scenario

Before adding a test-only getter, registry, or wrapper, write the consumer's Act using the dependency's existing public API. If the fake can implement that small contract faithfully, keep its bookkeeping private and remove the redundant accessor and caller-side guards. Before, the test reaches through test support to emit an event after the application has mounted:

```ts
const socket = mockChannelManager.getSocket("/workflows")
if (!socket) {
  throw new Error("Expected workflow socket")
}

socket.emit("updated", { status: "Approved" })
expect(status).toHaveTextContent("Approved")
```

After, use the public create-or-get API to drive the same behavior:

```ts
const socket = channelManager.socket("/workflows")
socket.emit("updated", { status: "Approved" })
expect(status).toHaveTextContent("Approved")
```

The fake must return the same socket for the same channel to application and test callers, without replacing it during the scenario; the next test starts fresh. The observable status change proves event handling. Calling a create-or-get method does **not** prove that the application had already subscribed. If subscription itself is the contract, check actual registration or an observable response that depends on it. Keep an explicit test control when the public API cannot provide the required stimulus.

**Review question:** Looking at the consumer diff, can the Act use the dependency's public API on the same instance the application uses, and does the assertion still prove the intended behavior rather than just successful lookup or creation? This is authoring and review guidance, not a ban on fakes, a syntax rule, or a line-count target.

The [baseline extraction](https://github.com/icefoganalytics/wrap/pull/881/commits/9bc30ff48d) and [public API cutover](https://github.com/icefoganalytics/wrap/commit/99f1ffafdd) are examples of these distinct decisions.

### Typed Default-Plugin Mount Support

For ordinary Vue component tests, use the project's existing default-plugin mount helper, such as `mountWithDefaultPlugins(Component, options)`. This is one example of the [default test harness](test-alignment-verifier-reference.md#default-test-harness) preference. Use direct Vue Test Utils (VTU) `mount` when the project provides no helper or when the scenario cannot use the default environment, such as testing without a normally installed plugin.

Default-plugin installation is infrastructure, not a scenario helper. Create fresh stateful default instances inside every call; never share a store, router, or other mutable default instance across mounts. This does not require Vuetify, a new dependency, or migration of unrelated tests.

Keep scenario data, props, slots, stubs, error handlers, router creation/navigation, actions, and assertions explicit in the test. Append caller plugins after defaults, preserving plugin object/function identity and `[plugin, ...options]` tuples. Retain all other mount options without modifying caller inputs or recursively merging identity-bearing resources.

In a project already using Lodash, prefer its existing `mergeWith` import convention over handwritten merging. Scope merging to the plugin-bearing option objects: ordinary Lodash merging combines arrays by index and can descend into plain plugin objects. The customizer below handles the whole `plugins` array before recursion, appending references without merging plugin internals. Other options are forwarded with shallow copies of the outer options and `global` containers, so props, stubs, `provide`, plugin arguments, component definitions, and configuration callbacks retain their original values and identities.

This self-contained infrastructure example uses a tiny stateful plugin to make lifetime visible, not to prescribe an application plugin. Its mount signature follows the public declarations in **Vue Test Utils 2.5.1** (`dist/src/mount.d.ts`, `dist/src/types.d.ts`), with **Vue 3.5.45**, **Lodash 4.18.1**, and **@types/lodash 4.17.27**. Inspect the consuming project's installed declarations before adapting it; preserve VTU's conditional component inference, props and wrapper types rather than widening to `Component`, `MountingOptions<any>`, or casting a wrapper to `typeof mount`. The `any` positions below reproduce VTU's own callable/constructor and prop-name tests.

```typescript
// tests/support/mount-with-default-plugins.ts
import { mergeWith } from "lodash"
import { mount, type ComponentMountingOptions, type GlobalMountOptions } from "@vue/test-utils"
import { ref, type DefineComponent, type InjectionKey, type Plugin, type Ref } from "vue"
import type { ComponentProps } from "vue-component-type-helpers"

export const counterKey: InjectionKey<Ref<number>> = Symbol("test counter")

function createCounterPlugin(): Plugin {
  const counter = ref(0)

  return {
    install(app) {
      app.provide(counterKey, counter)
    },
  }
}

type Plugins = NonNullable<GlobalMountOptions["plugins"]>

export function mountWithDefaultPlugins<
  T,
  C = T extends ((...args: any) => any) | (new (...args: any) => any)
    ? T
    : T extends { props?: infer Props }
      ? DefineComponent<
          Props extends Readonly<(infer PropNames)[]> | (infer PropNames)[]
            ? { [key in PropNames extends string ? PropNames : string]?: any }
            : Props
        >
      : DefineComponent,
  P extends ComponentProps<C> = ComponentProps<C>,
>(component: T, options?: ComponentMountingOptions<C, P>) {
  const defaultPlugins: Plugins = [createCounterPlugin()]
  const { plugins } = mergeWith(
    { plugins: [] },
    { plugins: defaultPlugins },
    { plugins: options?.global?.plugins ?? [] },
    (installed: Plugins, incoming: Plugins, key: string) => {
      if (key === "plugins") return installed.concat(incoming)
    }
  )

  return mount<T, C, P>(component, {
    ...options,
    global: {
      ...options?.global,
      plugins,
    },
  })
}

// Compile-time signature check, not a cast.
const checkedMount: typeof mount = mountWithDefaultPlugins
```

The type-helper import is the same public package used by VTU's declarations; reuse it only where the project's dependency resolver already supports that import. Do not add a dependency solely to copy this example. Adapt against the installed public types and verify the project's actual call forms rather than bypassing unresolved types with a cast.

A runnable consumer with a DOM-enabled test runner keeps its scenario and visible assertion local:

```typescript
import { defineComponent, h, inject } from "vue"
import { expect, it } from "vitest"
import { counterKey, mountWithDefaultPlugins } from "./support/mount-with-default-plugins"

const CounterButton = defineComponent({
  props: {
    label: { type: String, required: true },
  },
  setup(props) {
    const counter = inject(counterKey)
    if (!counter) throw new Error("Counter plugin is required")

    return () =>
      h(
        "button",
        {
          onClick: () => {
            counter.value += 1
          },
        },
        `${props.label}: ${counter.value}`
      )
  },
})

it("increments the displayed counter", async () => {
  const wrapper = mountWithDefaultPlugins(CounterButton, {
    props: { label: "Visits" },
    global: {
      stubs: { UnrelatedChild: true },
    },
  })

  await wrapper.get("button").trigger("click")

  expect(wrapper.get("button").text()).toBe("Visits: 1")
  wrapper.unmount()
})
```

For a focused disposable proof, type-check the copied helper and consumer with the project's test TypeScript command. Check `typeof mount` assignability, valid required props and typed `wrapper.props()`/`wrapper.vm`, rejected wrong prop types using `@ts-expect-error`, and representative functional, options-object, and SFC/exposed-member call forms that the project uses. Preserve VTU's actual optional-options behavior; do not claim the helper enforces required props more strictly than `mount`.

Then run the consumer in the project's existing DOM test environment and separately prove two mounts start at zero after changing the first. Observe default-then-caller installation order with distinct plugins, including an option tuple; compare plugin and tuple-argument identities, confirm caller arrays/objects are unchanged, and check retention of props, attrs, slots, `attachTo`, stubs, `provide`, configuration/error handlers, and other used options. Create and navigate any scenario router in Arrange and pass it in `global.plugins`; do not move navigation into the helper. Remove disposable probes afterward. Source/type inspection proves compatibility claims only; it is not observed runtime or application behavior.

### Varied Factory Defaults

Prefer realistic randomized defaults for ordinary factory attributes over repeatedly returning one example. Reuse the project's existing generator and domain catalogues; generate related fields together rather than independently. Keep scenario-defining values explicit, and retain intentional constants and nulls. Deterministic cycling is not a substitute for this preference.

When the model supplies a valid ordinary configuration, omit those attributes from the factory. For example, suppose a rule defaults to single approval with no quorum, and its validator requires at least two approvals for quorum mode. The same factory should support all three cases:

```ts
await ruleFactory.create() // Uses the model's single-approval defaults.
await ruleFactory.create({ mode: "quorum", minimumApprovals: 3 })
await expect(ruleFactory.create({ mode: "quorum", minimumApprovals: 1 })).rejects.toThrow(
  ValidationError
)
```

Do not switch modes because a count was supplied or fill in a count because a mode was supplied. The test chooses the scenario; the model decides whether it is valid. A named opt-in trait can provide a complete nondefault combination. Generating missing sample data or deriving a child’s foreign key from its actual parent serves a different purpose.

Declare fixed factory seed catalogues at module scope with CONSTANT_CASE names, such as `CITIES`. Select or derive each build's values inside the callback. Keep generated values, parameter-dependent choices, scenario overrides, and mutable fixture state local to their owning build or test; do not mutate the shared catalogue. Copy selected nested data when a build needs independent mutation.

For a project already using Fishery and Faker, with `Airport` and `Other` location types and a description required only for `Other`, a factory can choose a valid city/location pair:

```typescript
const DESTINATIONS = [
  { city: "Whitehorse (YT)", location: "Airport" },
  { city: "Dawson (YT)", location: "Airport" },
  { city: "Whitehorse (YT)", location: "Other" },
] as const

const bookingFactory = Factory.define<BookingAttributes>(({ params }) => {
  const destination = faker.helpers.arrayElement(DESTINATIONS)
  const pickUpLocation = params.pickUpLocation ?? destination.location
  const pickUpLocationDescription =
    pickUpLocation === "Other"
      ? (params.pickUpLocationDescription ?? faker.location.streetAddress())
      : null

  return {
    pickUpCity: params.pickUpCity ?? destination.city,
    pickUpLocation,
    pickUpLocationDescription,
    dropOffCity: null,
    dropOffLocation: null,
    dropOffLocationDescription: null,
  }
})

const airportBooking = bookingFactory.build({
  pickUpCity: "Dawson (YT)",
  pickUpLocation: "Airport",
  pickUpLocationDescription: null,
})
```

Use the actual factory's types, merge semantics, allowed locations, and generation facilities. Here the absent drop-off remains an all-null group, and the explicit airport scenario does not depend on the random choice. Fishery merges supplied params over generated attributes: overrides of dependent fields must also form a valid group; generation does not repair a contradictory explicit override. Preserve the project's seed/reproduction facilities without making assertions depend on generated defaults.

For ordinary-user defaults versus opt-in special-role traits, follow [Factory Defaults and Role Traits](../workflows/test-factory-traits-and-service-shape-workflow.md#factory-defaults-and-role-traits); scenario-defining nondefault role combinations remain explicit.

### Scenario Inputs and Assertions

Name raw fixture/input attribute collections with an `Attributes` suffix, such as `stepsAttributes`, and reserve entity collection names for the resulting persisted records. Carry the distinction through table-driven fixture fields and consumers so a reader can tell which values are creation inputs and which are model instances.

Call fixture-backed test functions by their descriptive exported names rather than aliasing them to generic `test` or `it`; the name exposes the setup/teardown context. Do not hide a fixture such as `testWithConfigOverride` behind `const test = testWithConfigOverride`.

Assert fetched or returned collections directly against literal expected arrays/objects and supported matchers such as `expect.objectContaining`. See [Expected Object Layout](#expected-object-layout). Do not put `map`, `filter`, `reduce`, or another projection inside `expect` merely to reshape the actual result; use the project's native model representation and compliant sibling patterns. Preserve legitimate async API assertions, native promise-rejection assertions, and matcher API calls.

Place queries whose sole purpose is observing persisted results in Assert, immediately above the expectation. Prefer a simple awaited ORM query over a parenthesized await followed by in-memory filtering only when isolated fixtures make that filtering unnecessary. Preserve query constraints and options that the scenario actually needs, and keep the operation under test in Act.

In ORM-backed projects, use the table's normal model API, such as `findAll`, for routine persisted-state observations instead of handwritten `SELECT` SQL. If a domain table lacks its expected model, add a schema-matching model using the actual table definition and existing project conventions rather than making raw SQL the default. Retain specialized SQL when batching, locking, version-safe acknowledgement, or another concrete database semantic requires it. Preserve needed predicates, projections, options, and Assert placement; do not impose an ORM on projects without that convention.

Prefer ordinary `findAll` model results for persistence assertions. Do not add `attributes` projections or `raw: true` only to manufacture a narrow expected shape; match meaningful persisted attributes directly through supported model matchers and literal expectations, including unchanged state relevant to the scenario. Preserve predicates, raw/projection options, and ordering when the behavior actually needs them.

When duplicate or unexpected writes are a risk, observe the complete relevant persisted collection and assert its exact membership/cardinality; `findOne` or a filtered subset can hide the regression. Keep single-record observations when only that record's state is the contract. Reuse an already-known model instance for in-memory assertions, and reload that same instance for persisted state rather than refetching by primary key solely for assertion. Retain separate instances for intentional stale-state or independent-consumer scenarios.

For isolated fixtures where exactly one updated record should exist, direct singleton matching proves cardinality without relying on retrieval order:

```ts
// Assert
const records = await Record.findAll()

expect(records).toEqual([
  expect.objectContaining({
    id: record.id,
    title: "Updated",
    ownerId: owner.id,
    status: "draft",
  }),
])
```

Here ownership and draft status are relevant unchanged state. For multi-record persistence assertions, follow [Fixture Creation Order and Application Order](test-alignment-verifier-reference.md#fixture-creation-order-and-application-order) to distinguish incidental retrieval order from an order the operation promises. Keep literal expected entries in the established operation order when it is part of the behavior. Do not infer side-effect order from an unordered persistence read.

### Structured Controller Query Inputs

For a new or explicitly revised first-party API, agree on one request shape and have the client serialize it correctly. For example, if the filter takes an array of IDs, send `{ ids: [id] }` for one ID and `{ ids: [firstId, secondId] }` for many, using the request client's existing serializer that preserves arrays through the server parser. Define omitted and empty arrays separately if they have different meanings. Validate and authorize the untrusted request at the established boundary, then pass the accepted array to the service without wrapping scalars or inferring alternate fields. Keep supported external or legacy wire forms unless the accepted change covers their migration. Verify the real request path with one and several IDs, omission and empty inputs as applicable, plus rejection of an unsupported shape.

Author structured scenario inputs as nested objects and arrays, such as `where: { id: [record.id] }` and `order: [["invoiceNumber", "ASC"]]`, not hand-indexed keys like `"order[0][0]"`. Let the existing compatible serializer produce wire syntax. Prefer the installed request client's native `.query(query)` when its actual serialization preserves the server's accepted nested filters, arrays, and ordering; do not infer compatibility from the method name.

Inspect the resolved client/version, serialization implementation or matching documentation, and existing server parser/options before migrating. Prove equivalence through real request assertions that distinguish filtering and sort direction, not status alone or a serializer round-trip without the server. Preserve values, array nesting, order clauses, escaping, and existing parser contracts.

Some Superagent versions serialize arrays with `indices: false`, flattening nested ordering arrays. Where that installed limitation applies, retain the project's existing `qs.stringify(query)` handoff to `.query(...)`; see the [controller query example and semantic scenarios](../../examples/test-assertion-focus.md#controller-query-transport-and-import-review). Do not add `qs` when native serialization is equivalent, add another dependency for style, or change server parsing solely for test convenience. Intentional raw/malformed-wire and encoding-contract tests retain their explicit keys or serialized strings.

The existing [assertion-focus semantic contract](../../verifications/test-assertion-focus.json) assesses controller scope names, query transport, and subject imports with their necessary source/client context; the [fixture contract](../../verifications/test-fixture-api-alignment.json) assesses default/trait role setup. Passing focused application tests alone does not establish those semantic review results.

## Input-Heavy Utility Tests

For input-heavy utilities, property-based or metamorphic tests can complement literal examples when they check a meaningful invariant across varied inputs. Keep the invariant independent of the implementation; use a seeded run that can be replayed, retain shrinking/minimized failures as literal regression examples, and bound the generated run budget so it remains a focused check. Preserve representative literal examples and known regressions. This is useful for utilities with broad input spaces, not a demand for exhaustive business matrices or an automatic dependency installation.

For example, if a normalizer's contract requires idempotence, `normalize(normalize(value))` must equal `normalize(value)`. That relation alone is insufficient: an implementation that always returns an empty string also passes. Retain literal examples with independently specified expected results. Prefer a straightforward input/output table when the important edge cases are small and enumerable; do not install a property-testing dependency automatically.

[fast-check's getting-started guide](https://fast-check.dev/docs/introduction/getting-started/) describes property-based generation, seeds, and shrinking. [Metamorphic testing](https://www.hillelwayne.com/post/metamorphic-testing/) is useful when a transformed input should have a related output even when a direct oracle is awkward. Choose only relations that are domain-meaningful.

## Bounded Mutation Spot-Checks

When a critical test's sensitivity is uncertain, a bounded mutation spot-check can expose a weak assertion: make one plausible fault in a controlled, disposable test copy, such as changing `>=` to `>` or removing an opt-out or permission check, then verify the intended focused test fails for that behavior rather than a setup error. Restore the clean implementation and confirm the same check passes, then discard the copy; never leave mutation edits in production source. This is a diagnostic pilot, not a global mutation-score gate. Do not chase mutants whose observable behavior is genuinely equivalent under the accepted contract; survival alone does not establish equivalence and may expose missing coverage.

See [Stryker's mutation-testing documentation](https://stryker-mutator.io/docs/) for the technique and [Equivalent Mutants](https://stryker-mutator.io/docs/mutation-testing-elements/equivalent-mutants/) for why some mutations cannot be distinguished by tests.

## Review Smells and Fixes

- Context/request object passed everywhere -> pass the minimum named values each lower operation needs.
- Primitive values repeatedly parsed or validated -> introduce a schema, parser, or value object at the boundary.
- Service method hides the action sequence behind collection plumbing -> extract named domain helpers only for cohesive decisions.
- Controller performs multi-step domain mutation -> extract a service/use case when reuse, risk, transaction ownership, or sibling conventions justify it.
- Persistence query logic is duplicated across services -> use the existing model/query/repository convention; add a repository only when duplication or mapping boundaries are real.
- Adapter/client details leak into domain or application logic -> hide them behind a small function/client that accepts domain-shaped values.
- Generic `manager`, `processor`, `helper`, or `utils` names -> rename or split by domain action.
- One-implementation interface, factory, or registry -> delete unless it isolates a real external dependency or current second target.
- Folder split mirrors technical phases but every change crosses all folders -> co-locate by feature/domain or follow the local convention.
- New folders/services/repositories leave request/context bags, cycles, or cross-module side effects intact -> simplify the dependency graph before adding more pattern names.

## Non-Goals

Do not prescribe full Clean Architecture, DDD, hexagonal, onion, Rails, or Express layering for every repo. Do not add framework or dependency recommendations. Do not copy downstream project conventions into shared guidance. Do not cargo-cult service, repository, or value-object names while leaving tangled dependencies intact.

## Sources

- Fowler, Service Layer: https://martinfowler.com/eaaCatalog/serviceLayer.html
- Fowler, Value Object: https://martinfowler.com/eaaCatalog/valueObject.html
- Fowler, Repository: https://martinfowler.com/eaaCatalog/repository.html
- Fowler, DDD Aggregate: https://martinfowler.com/bliki/DDD_Aggregate.html
- Parnas, modular decomposition: https://dl.acm.org/doi/10.1145/361598.361623
