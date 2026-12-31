# Code Organization Reference

Use this when a change needs clearer names, files, modules, service boundaries, data handoffs, or dependency direction. This reference is intentionally stack-neutral: project-local architecture and naming conventions still win. Apply its preferences as [contextual defaults](guidance-precedence-reference.md#contextual-defaults), not universal rewrites.

For a one-page introduction to these tradeoffs, see [Choose Well](../choose-well.md).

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
- Prefer straightforward sequences, guard clauses, and shallow nesting when they clarify control flow. Use explicit intermediate steps instead of dense expressions when they reduce mental reconstruction. For optional inputs whose absence selects a return or fallback, follow [input-object guards](#guard-clauses-and-exceptional-responses) before deriving property locals.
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

The projection selects unchanged fields; `departureTime` names a meaningful transformation. Keep meaningful transformation/serialization stages, reused results, effectful operations, asynchronous work, and required sequencing explicit. This is not permission to inline every synchronous call, nested serializer, factory, or query. The inline projections in [Repeated Serializer Normalization](#repeated-serializer-normalization), [Serializer Timestamp Conversion](#serializer-timestamp-conversion), and [Private Helper Inputs](#private-helper-inputs) use this same exception.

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

For a forwarding helper, compare the enclosing caller with the helper and with the delegated call inline. Apply [Service Orchestration Readability](#effect-oriented-method-slices): weigh the domain step made visible against the extra hop. When the task preserves or restores an existing flow, inspect the actual PR base as well as the reviewed change; a helper restored by a fixup is not necessarily a new design.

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

For an intentionally concurrent operation that already owns the whole error decision, see [Detached Operation Failure Forwarding](#detached-operation-failure-forwarding) before removing a launch-site wrapper.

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

When reporting a missing or invalid setting, follow [Input Diagnostics at the Owning Boundary](#input-diagnostics-at-the-owning-boundary): distinguish the configuration key this layer reads from the inputs its consumers receive.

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

Separate independent concerns: lifecycle coordination need not activate routing. Keep a setting in the base when it belongs to ordinary behavior or is small shared metadata needed by existing base-only consumers on an enabled path and inert when disabled. Do not introduce a second file, a generic selector, or an extension framework merely to move such metadata. Follow the existing [integration initialization boundary](#error-ownership-and-local-recovery) for validating required connection inputs on the path that uses them.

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

Decide whether a local earns its name before choosing its syntax. Default to direct reads of live instance state, even when repeated: use `this.workflowStep` and `this.currentUser`, not `const { workflowStep, currentUser } = this` merely to shorten references or pass the fields back to instance-bound methods. Keep IDs qualified where the owner gives them meaning: compare `this.workflowStep.ownerId` with `this.currentUser.id`, not an `id` or `userId` alias introduced just for the comparison. If a functional helper already receives `currentUser`, use `currentUser.id` there; see [Private Helper Inputs](#private-helper-inputs).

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

In Ruby `#call` orchestration, return intermediate results and pass named locals between steps, following [Ruby Callable Actions](#ruby-callable-actions). A command with a different name should not hide its result by writing an orchestration instance variable, including from a parallel callback. Keep parallel work parallel: collect its results through the existing execution primitive rather than introducing hidden shared state or serializing the workflow.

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

**Goal:** Group a feature's cooperating implementation modules behind its smallest useful public operation or class. Consumers use that supported surface; internal modules normally use explicit inward dependencies. A service may use its existing owning service barrel for a sibling collaborator under the [verified initialization rule below](#sibling-services-through-the-owning-barrel). Name files for their actual responsibilities, such as `request-store` or `validate-assessment`, not `helpers-2` or `misc`. Export what real consumers need, not every internal function merely to test it.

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

An implementation helper owned by an already-existing service is a different boundary: keep it private in that service under [Service Orchestration Readability](code-organization-reference.md#service-orchestration-readability). A genuinely independent function or definition retains its own owner even with one caller; do not use caller count alone to choose between these homes or reorganize unrelated code.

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

For service-specific helper ordering and Ruby callable layouts, see [Service Orchestration Readability](#service-orchestration-readability) and [Ruby Callable Actions](#ruby-callable-actions).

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

**Caveat:** Keep eager initialization when startup must establish readiness or surface failures before requests run. Keep a shared instance when callers genuinely depend on its identity or lifecycle, such as a process-owned connection pool with coordinated shutdown. Follow [Boot-Owned Process Resources](#boot-owned-process-resources) for resources acquired at startup. Preserve required initialization order, failure timing, and cleanup ownership; do not make an existing shared resource lazy or recreate it per call merely to match this example. Apply the default to in-scope code, not as a blanket no-singletons policy or a reason to refactor unrelated consumers.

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

For export ordering, follow the owning barrel's established logical groups; the [service-barrel convention](#service-orchestration-readability) below preserves CRUD/controller order before alphabetizing other exports. Alphabetization is a default within the applicable group, not a global sort or permission to move initialization-sensitive imports.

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

When authoring or reviewing a new or unreleased data-conversion migration, name the operation and both source and destination storage representations, following [Function Action Names](#function-action-names). Prefer `migrate-diverse-needs-from-shared-lines-and-worksheet-json-to-categories-and-records.ts` over the source-only `migrate-diverse-needs-from-worksheet-json.ts` when those are the actual inputs and destination.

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

Reuse the project's setup idiom; this example requires neither a particular reset method or module layout nor a new global mock or hook. Rely on [runner cleanup](#cleanup-necessity) for what it already restores, and keep necessary disposal of live resources.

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

## Tagged Unions for Exclusive States

Represent mutually exclusive states with one status, not independent flags that can describe impossible combinations. Use a discriminated union when consumers need typed, state-specific data. For example, a successful load has data that no other state can supply:

```ts
type LoadState<T> =
  { status: "loading" } | { status: "success"; data: T } | { status: "failure"; error: Error }

function renderLoadState(state: LoadState<string[]>): string {
  switch (state.status) {
    case "loading":
      return "Loading"
    case "success":
      return state.data.join(", ")
    case "failure":
      return state.error.message
  }
}
```

The `status` tag narrows each branch to the fields valid for that state, so no value can simultaneously be loading and failed or claim success without data. Use an exhaustive check when it improves safety as the union grows. This is a small type-modeling technique, not a framework or class requirement, and it does not replace runtime validation of untrusted input. See the [TypeScript narrowing handbook](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions).

A private polling deadline is not a recovery mode. When one owner decides whether recovery is needed and schedules automatic retries, keep a named mode and a separate optional deadline. Read the mode to choose a recovery action; read the deadline only to decide how long polling can continue.

```ts
type RetryMode = "none" | "manual" | "automatic"

let retryMode: RetryMode = "none"
let pollingDeadline: number | null = null

function startAutomaticRetry(now: number, windowMs: number) {
  retryMode = "automatic"
  pollingDeadline ??= now + windowMs
}

function requireManualRecovery() {
  retryMode = "manual"
  pollingDeadline = null
}

function finishRecovery() {
  retryMode = "none"
  pollingDeadline = null
}
```

Repeated automatic retries share the original window. Manual recovery and success both clear the deadline, but only manual recovery still needs attention. Keep these writes together at the owner. If other consumers need a guarantee that a particular mode carries required data, expose a tagged union instead; for example, a manual-recovery variant can require a reason. The [retry refresh example](#explanatory-comments) shows why a clock value is not the identity of a view across an `await`.

When a read-only view only branches on status and optionally displays explanatory text, prefer a scalar status and a read-only message derived by the status owner. There is no second writable value for callers to reconcile. For example, an archive index composable can expose `status` and a computed `failureMessage` together:

```ts
const failureMessage = computed(() => {
  if (status.value === "failed") {
    return "The archive index could not be rebuilt."
  }
  if (status.value === "unavailable") {
    return "The current indexing status could not be checked."
  }

  return null
})
```

In the consuming template, compare `status` directly: `status === "failed"` offers **Retry indexing**, while `status === "unavailable"` offers **Check indexing status**. Both can display `failureMessage`, but only the first starts another indexing attempt. When the status moves from `"failed"` to `"indexing"` or `"ready"`, the message becomes `null` without a separate reset; if it moves to `"unavailable"`, it shows the status-check message instead of stale failure text. Keep a tagged union where consumers rely on a branch's data guarantees; this display shape is not a reason to flatten an existing union.

## Initialization Safety

Prefer initialization that TypeScript can verify over definite-assignment assertions such as `let callback!: () => void`. For asynchronous coordination, use directly initialized values or appropriate standard synchronization primitives supported by the project runtime. Do not replace the assertion with casts, dummy callbacks, or optional calls that conceal missing initialization or silently discard a signal. Preserve pending-state behavior, signal delivery, ownership, lifecycle, and failure behavior. This is not a requirement to use `EventEmitter` everywhere or a blanket ban on unrelated TypeScript syntax.

Likewise, avoid postfix expression-level non-null assertions such as `nth(values, index)!` or `record!.id`: they erase a possible absence without checking it at runtime. Prefer a supported type-safe API whose contract guarantees the needed value, or narrow explicitly and preserve the actual missing-value behavior. For a required fixture selection that should fail when the index is absent:

```typescript
const value = nth(values, index)
if (value === undefined) throw new Error("Required fixture value is missing.")

useFixture(value)
```

This example assumes `nth` returns an element or `undefined` and elements cannot themselves be `undefined`; preserve the actual selection semantics, including negative indices. Use the project's meaningful error or test-failure mechanism, not an invented fallback. If absence is valid, handle it through that existing optional-result contract instead. Do not substitute a cast, a dummy/default value, or `value?.perform()` to hide a required value's absence. Boolean negation such as `!isReady` and runtime guards such as `if (!record) throw ...` are legitimate when they match the value's actual missing/falsy contract; they are not non-null assertions. This guidance requires neither Faker nor randomized selection, new dependencies, or a repository-wide rewrite.

## Whole-Family Normalization

When asked to normalize related code, identify the complete requested family and compare every member before choosing a pattern. Inspect their callers and accepted contracts, then select the clearest existing patterns across the family rather than treating the first implementation as authoritative or patching each independently. Align or rebuild all in-scope members around one coherent structure for equivalent responsibilities, retaining stronger project-local conventions.

Compare declaration and method ordering, parameters and return values, state transitions, side effects and their order, error behavior, and lifecycle ownership side by side. Trace each equivalent action from the caller through its effects; matching names, reactive types, or signatures does not establish equivalent behavior. Preserve accepted product behavior, authorization, data integrity, and required initialization/cleanup ordering rather than changing them for visual symmetry.

For example, consider four related stores in a requested normalization:

| Members                      | Compare and Align                                                                                                                                                                                                                                                                   | Preserve the Role Difference                                                                                                                                 |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Two editable model stores    | Put equivalent load/edit/save/reset actions in a consistent relative order; compare returned refs/results, dirty/pending transitions, persisted effects, error propagation, and disposal. Select the clearest existing approach to each responsibility across both implementations. | Keep each model's accepted validation, relationships, and persistence contract; consistent layout does not authorize changing effects.                       |
| A read-only collection store | Align comparable load, refresh, pending/error, returned-collection, and disposal responsibilities with the family's conventions.                                                                                                                                                    | Do not add unused edit/save/reset methods or make read-only refs writable to match the editable stores.                                                      |
| A consumer-scoped editor     | Compare shared lifecycle responsibilities and the accepted edit/Cancel/save contract with its model owner and consumers.                                                                                                                                                            | Keep editor-scoped state and disposal at their accepted lifetime; do not turn it into an application-global store or introduce another canonical model copy. |

Complete normalization only after every requested member is compared again against the selected structure and contracts. Resolve unexplained in-scope differences; state the contract or role that justifies retained differences. Run focused behavior checks for the affected paths, but do not treat a passing suite as proof of structural consistency. This is a bounded authoring/review procedure, not a mandate for identical internals, one universal method sequence, unused APIs, a generic framework, or an unrelated normalization sweep.

## Return Annotation Consistency

Within a cohesive TypeScript module, class, or comparable method family, consistently follow the established local choice of explicit `void` annotations or inferred returns. Correct equivalent in-scope methods rather than arbitrary unrelated files; this is not a global always-omit or always-require rule. Preserve callback/function-type contracts, type predicates, and other semantically necessary annotations.

## TypeScript Declaration Annotations

When consumers need only an existing type, annotate the binding directly. For example, `const fields: readonly Field[] = ["name", "status"]` checks both values against `Field` and rejects an unsupported member; it does not need `as const satisfies readonly Field[]`. Keep `satisfies` or `as const` where a consumer actually needs the inferred keys, literal values, or tuple positions. Use the type the consumer needs, not a blanket assertion ban.

## SDK Configuration Types

When an SDK configuration object's intended contract is the SDK type, prefer a named constant with an explicit type annotation over an inline `satisfies` expression. If the configuration is nested in an application wrapper, type that configuration constant itself and retain the wrapper's own fields; do not annotate the whole wrapper with the nested SDK type or add `Partial` without an actually partial contract. Preserve `satisfies` when narrower inferred literals or keys are required by a real consumer; this is not a blanket ban on it.

## Domain-Oriented Modules and Tests

Split a growing module by the domain action or external integration it owns—not into generic `helpers`, `utils`, `services`, or `tests` buckets. Each module should have one narrow responsibility: parse or validate a boundary, make a policy decision, coordinate one action, or adapt one external system. Keep parsers and policies pure where practical; let orchestration depend on those decisions; keep filesystem, HTTP, database, framework, and extension state at the outer adapter boundary. Classes earn their cost only when they own meaningful state or a lifecycle; otherwise use a function.

When an operation belongs to a child **in the context of its parent**, use the project's existing parent/child namespace. For example, an audit that checks a line item against its order’s terms needs both records: in a project using domain service folders, place it under `orders/line-items/audit-service` and preserve that hierarchy in the public bundle, if there is one. An order-wide audit belongs under orders; formatting a line item's description independently belongs under line items. An acting user or an incidental lookup does not earn another path segment. This is a placement decision for the operation at hand, not a reason to move unrelated services.

Co-locate focused unit tests with the pure policy, parser, or small domain operation they protect. Use a boundary integration test for the adapter contract. Keep request payloads, inputs, and expected output local to each test; intentional duplication is clearer than a helper that hides those facts. Follow [Scenario-Oriented Verification](#scenario-oriented-verification) for persisted-record setup; shared environment mechanics or fixed literal data must not hide scenario inputs. Before a structural move, run the existing behavior check; after the move, rerun the same check and add only the smallest missing behavior test. A folder split that cannot name its owned action or preserve that check should stay a module.

Test layout follows ownership; it is not a one-suite-per-source-file mandate. A small pure utility with a finite, important input space often deserves a cheap exhaustive input/output table: keep the literal cases and independently specified outputs, without database, framework, or cross-module setup. For a cross-module workflow, prefer representative feature or boundary scenarios that prove the consumer-visible outcome over redundant per-file forwarding tests, mocks that echo the same behavior, or checks of incidental defaults. Keep focused lower-level tests where they cover a distinct, otherwise-uncovered risk—such as an authorization policy, concurrency invariant, security property, data-integrity rule, compatibility edge, or meaningful error contract. Consolidate or remove tests only when evidence shows the retained checks still protect those risks; this is not a blanket deletion rule or a preference for all-E2E suites.

For source-aligned suites, follow the project's established source-to-test layout where it helps readers locate ownership; do not infer that every source file needs a dedicated behavioral suite. Keep a dedicated suite aligned with its source owner when it protects distinct behavior not already covered by consumer or boundary scenarios. Do not split one source owner's tests into ad hoc topic-suffixed files. A genuinely distinct production responsibility may have its own matching suite, but a test category alone is not a reason to extract a subservice or use case, impose a file-size quota, or add an abstraction.

Before moving, splitting, or combining file-specific tests, trace the behavior each scenario protects to the implementation that owns it. A real source path for the destination suite is not enough: a facade can expose an operation without owning its internal decisions. Import the owning implementation directly in its focused suite where the project permits, without expanding the public barrel for tests. Keep facade tests that protect its public contract, and keep cross-module feature scenarios at the feature boundary.

In [WRAP #972](https://github.com/icefoganalytics/wrap/pull/972/commits/37f05972b7), neither a topic-suffixed upload-recovery shard nor putting all its cases in `folder-integration.test.ts` matched ownership. `folder-upload-integration.ts` implements upload recovery, so put the recovery cases in `folder-upload-integration.test.ts` and group them under the upload operation there. Leave tests of the folder facade's own behavior in `folder-integration.test.ts`.

Keep test-only helpers, fixture models, and environment setup under the project's existing test-support owner, such as `tests/support/`. Executable verification runners remain at their command owner and consume that support. For a standalone package, `scripts/verify-package.mjs` can launch a disposable consumer using models and setup from `tests/support/package-consumer/`, without requiring an application checkout. Preserve dependency resolution, consumer isolation, and setup lifecycle; these paths are examples, not a universal layout or a relocation mandate for production models.

Preserve behavior-oriented feature suites when the project supports them: these protect a feature or domain behavior independently of any single source file. Organize them by feature/domain/behavior rather than forcing a source-file owner. Choose the style by the contract protected, not merely by whether the test runs real collaborators. Do not extract production code solely to give a feature test a matching source unit.

For example, these illustrate the two styles under a project's existing test conventions:

```text
Source-aligned:
  source: src/checkout/discount-service.ts
  suite: tests/checkout/discount-service.test.ts
  nesting: checkout/discount-service.ts -> DiscountService -> apply

Feature-oriented:
  suite: tests/features/checkout/discount-application.test.ts
  nesting: checkout -> discounts -> when eligible, applies the discount
```

The paths and nesting are illustrative, not a required framework or layout. If a project reserves `features` for testing, keep production grouping names distinct using its existing conventions; do not impose a global production namespace or migrate unrelated code. Both styles follow [Scenario-Oriented Verification](#scenario-oriented-verification) for visible outcomes and scenario-local inputs.

## Project-Root Imports and Paths

Prefer the configured project-root convention for ordinary internal imports, including immediately co-located sibling runtime and type dependencies. Require every supported compiler, test runner, bundler, and editor/language server to resolve it consistently. Use the project's supported root spelling, such as `@/…` for a configured source-root alias or the native Node package-import convention described below; do not impose `@/…` on an incompatible runtime. Co-location alone is not a reason to prefer a relative import.

Use the caller's core domain path as context for production dependencies. When the caller already identifies the dependency's owning domain, prefer short names from the matching supported entry point. For example, an orders controller directly imports `CreateService` from `@/services/orders` and calls `CreateService.perform(...)`, not `Orders.CreateService.perform(...)`. An owning-barrel import between services in the same domain still follows the [verified initialization rule below](#sibling-services-through-the-owning-barrel).

When the dependency's domain path diverges from the caller's, qualify the use from the first distinct segment exposed by an existing supported named bundle. Omit the shared prefix when the matching entry point exposes the distinct bundle, but retain the remaining member path even when no name collides. For example, an orders caller uses `Items.Inventory.ReserveService.perform(...)` if `@/services/orders` exports `Items` with that member path. A caller outside orders uses `Orders.Items.Inventory.ReserveService.perform(...)` when the root services barrel exports `Orders`.

Keep that ownership path at the use site rather than shortening it with an alias or an implementation-level namespace-star import. For application-domain bundles, reserve `import * as ...` for assembling exports in existing bundle index files, such as `index.ts`, not service implementation imports. Preserve third-party API export shapes and stronger project-local conventions.

When restoring a qualified cross-domain call, check nearby consumers and the owning barrel for both the operation and its companion type. If the services barrel exports `Projects`, use `Projects.UpdateService` and `Projects.UpdateAttributes` from that import rather than importing the resource directory and type separately. A short local type alias is fine where conventional. Keep direct same-domain imports; don't introduce namespaces where the project doesn't use them.

When an existing owning namespace already supplies the domain name, prefer concise public type aliases at its barrel: `WorkflowStepPlayers.CreationAttributes` rather than `WorkflowStepPlayers.WorkflowStepPlayerCreationAttributes`. The implementation may retain its descriptive type name when that remains useful independently:

```ts
export {
  CreateService,
  type WorkflowStepPlayerCreationAttributes as CreationAttributes,
} from "./create-service"
```

This aliases the public type member, not the owning namespace at call sites. Keep the complete namespace ownership path above; do not introduce new namespaces or shorten domain projection helper names. Apply the preference within requested authoring/review scope, not as an unrelated type/import rewrite.

The same distinction applies to errors. In an orders controller, if `@/services/orders` exposes its own `Errors` and the `Items` bundle exposes its own `Errors`, import both from the orders entry point:

```ts
import { Errors, Items } from "@/services/orders"
```

Refer to the controller's own `Errors.Closed` and the other domain's `Items.Errors.InvalidQuantity`. Keep `Items.Errors` even if no local error has the same name.

Retain direct named imports from supported entry points or leaves for base classes and module-local definitions without a matching bundle. Domain qualification does not change model/enum import ownership.

When an application component imports a bundle only to unpack a static export, prefer importing that binding by name from the capability's supported public entry point. For example, if `@/printing` exposes the `PrintJobStatuses` enum directly as well as through `PrintJobs`, prefer:

```ts
import { PrintJobStatuses } from "@/printing"
```

over splitting the dependency between the import and the component body:

```ts
import { PrintJobs } from "@/printing"

const { PrintJobStatuses } = PrintJobs
```

If the enum is not public by name, keep the supported access path rather than reaching into a private file or widening the API for style alone. Keep meaningful qualification such as `Items.Inventory.ReserveService`, and keep destructuring runtime results and state. A direct import does not require removing bundle exports used elsewhere.

Reuse the project's actual export shape and module resolution. This preference concerns import declarations, not barrel re-exports; relative specifiers such as `export { itemsShareGroup } from "./items-share-group"` remain valid. Do not create bundles, widen unrelated exports, introduce mutual implementation dependencies, or reorganize unrelated imports solely to satisfy the preference. Explicit project-local conventions remain authoritative.

In tests, prefer owning bundle/barrel imports for dependencies and a direct default import for the primary subject under test when its concrete module supports that export. Preserve supported resolution, public package/export boundaries, named-only or third-party export contracts, and explicit project-local conventions, including coupled-fixture import exceptions; a deeper private implementation path is not automatically a valid subject import. The production service-collaborator preference does not override those explicit test conventions.

Give the actual primary subject-under-test import its own group after factory/test-support imports, separated by one blank line. When its supported module has a default export, use that default import rather than a named subject import from a bundle. Preserve explicit project-local ordering overrides, supported paths, and initialization-sensitive order. Apply an accepted correction across the authorized changed-test scope without unrelated cleanup.

Assess dependency groups even when a test exercises the subject through a router or public entrypoint and never imports it directly. Apply the explicit local grouping for the file. For example, when the local test guide puts domain dependencies first and factories and request support together, separate model imports from that test-support group and do not split factories from request helpers. Cite the governing guide and the specific imports that should move. Do not infer this grouping from a project name or alias, apply it elsewhere without applicable guidance, or add an unused subject import.

Identify the subject from its Act and assertions, not just a filename or import spelling. Inspect the actual export and applicable local conventions before reporting an exact import/location and concrete correction. Supporting named imports, named-only subjects, and mixed-subject tests without evidence of one primary subject are not violations. Missing necessary source/export or local-guidance context is a review limitation, not permission to invent a default export. For example:

```typescript
import { FundingCategory } from "@/models"

import { fundingCategoryFactory } from "@/tests/factories"

import DestroyService from "@/services/children-with-diverse-needs-funding-categories/destroy-service"
```

In a frontend test that mounts `EditAllocationDialog` and checks its submit behavior, `QuantityInput` and `ProjectPicker` are collaborators even when the test imports them to locate their components. Group them with production dependencies, before test support. The component alias alone cannot distinguish those roles:

```typescript
import QuantityInput from "@/components/QuantityInput.vue"
import ProjectPicker from "@/components/ProjectPicker.vue"

import { mountWithPlugins } from "@/tests/support"

import EditAllocationDialog from "@/components/EditAllocationDialog.vue"
```

Checking only the last import would miss a collaborator placed after test support. Preserve a documented local grouping or a required initialization order.

Do not add a default export to a third-party module or rewrite unrelated dependency imports to fit this example.

When a helper intended for reuse belongs to an established test-support entry point but is missing from its exports, add a named export there instead of importing the implementation file in ordinary consuming tests. Import from the entry point even when a test needs only one helper, and combine compatible named imports from that entry point in a single declaration. Follow the project's supported paths, export shape, and import groups. Do not create a barrel just for this convention or expose private helpers. A test of the helper itself can still import its supported concrete module as the subject. Setup and mock registration can keep direct imports where required to preserve initialization order.

For example, suppose `@/tests/support` already exports `buildJsonResponse`, but ordinary tests also need the reusable `buildErrorResponse`. Before, a test mixes the entry point and a leaf:

```typescript
import { buildJsonResponse } from "@/tests/support"
import { buildErrorResponse } from "@/tests/support/build-error-response"
```

Add the missing named re-export to the existing `tests/support/index.ts`, following [Library Index Barrels](#library-index-barrels):

```typescript
export { buildErrorResponse } from "./build-error-response"
```

After, that test imports both helpers from the same entry point:

```typescript
import { buildErrorResponse, buildJsonResponse } from "@/tests/support"
```

A separate test that needs only the error response uses the same entry point:

```typescript
import { buildErrorResponse } from "@/tests/support"
```

Model barrels are an exception to the dependency-bundle preference: export models only. Import a model-owned constant or enum directly from that model's module instead of expanding the model barrel. This does not change service-barrel grouping or permit bypassing public package/export boundaries. Explicit project-local conventions remain authoritative.

Preserve the positions and order of unchanged imports when editing unrelated behavior. Do not move them merely to tidy or alphabetize a touched file; retain required new imports and intentional import changes. Review the full PR diff for equivalent incidental moves and remove them. Explicitly requested import cleanup and changes required by project tooling remain valid.

Group intentionally changed imports by conceptual distance and responsibility, following the project's existing sections rather than imposing a universal alphabetical order. Mark genuine type-only declarations, such as attribute types and interfaces, explicitly with `type` and keep them together within the established groups. Generally keep model classes as ordinary imports even when this file currently uses them only in type positions; do not convert models to `import type` or inline `type` solely for that local usage. Required compiler/runtime contracts still win, including actual runtime model uses in association decorators. Apply an accepted import correction across the in-scope review diff without moving unrelated imports.

For the order of frontend dependency groups, follow [Frontend Import Groups](../../rules/whitespace-matters.md#frontend-import-groups).

Alphabetize new or intentionally changed imports within their established logical groups, not across groups. Insert a new `AdministrationCost` import before `BuildingExpense` without mechanically sorting untouched groups. Preserve initialization-sensitive order and stronger project-specific ordering; this preference does not authorize runtime import-order changes or repository-wide cleanup.

For a project with these supported direct model imports, the third-party dependency group remains separate:

```ts
import { isEmpty } from "lodash"

import { AdministrationCost } from "@/models/administration-cost"
import { BuildingExpense } from "@/models/building-expense"
```

When raw Node runs ESM source directly, prefer Node's native `#/…` package-import namespace instead of `@/…`, which Node treats as an external package. Map it through `package.json` `"imports"` as `"#/*": "./*"`, and require Node v24.14.0 or later, which supports `#/` subpath imports. If a supported Node version cannot use `#/…`, map the package root as `#root/…` through `"#root/*": "./*"`, and map a sibling `tests` root as `#tests/…` through `"#tests/*": "./tests/*"`.

When a directory such as `tests` is a sibling of the source root, give it an explicit root-alias mapping instead of implying that it lives under source. With `@` mapped to `src`, map `@/tests` to `tests`; with Node's package-root import map, use `#/tests/…`.

Use the package name—not a project-root alias—for public package/library imports. Do not use a root import for external, generated, or vendor code. Where the language/toolchain lacks supported project-root resolution, consider adding it when recurring cross-module traversal warrants the setup and every supported environment can resolve the same root; otherwise retain the established local convention.

For runtime file paths, define one application/source root and derive paths from it instead of traversing from each caller. In Ruby/Rails, use framework-managed autoloaded constants instead of relative `require` traversal, and use `Rails.root.join` for application-root file paths. Do not treat a runtime path constant as module-resolution configuration: each environment still needs its own supported import resolver.

### Clean Cutovers Through the Last Consumer

When a change replaces an internal entry point or name, trace the old path and binding through production imports and calls, tests, and barrel re-exports before accepting a forwarding module or same-value alias. An affected caller still using the old name is work to migrate, not evidence of a compatibility obligation. Move migratable consumers to the supported owning entry point and remove the obsolete export and forwarder in the same change. Verify the affected behavior through that entry point; for an error rename, for example, the thrower, handler, and tests must still refer to the same runtime constructor.

Keep an intentional public name that expresses an API contract; alias syntax alone does not make it obsolete. If documented public compatibility or a staged rollout requires the old path, preserve the supported behavior, mark the old path deprecated, and name the removal version, date, or verifiable milestone. Do not retain it indefinitely on the strength of a hypothetical caller.

Review against the accepted cutover scope and the actual before/after comparison. Cite the obsolete path or affected use and the material consumer evidence. If the supplied scope does not establish whether a material consumer can migrate or whether a compatibility obligation still applies, name that gap instead of declaring the cutover complete or widening the review. See [Clean Cutover and Public Deprecation](../../examples/cohesive-module-review.md#clean-cutover-and-public-deprecation) for contrasting cases.

### Sibling Services Through the Owning Barrel

Use the configured project-root alias to import a sibling collaborator by name from the existing owning service barrel when that is the clearer stable entry point and the evaluated dependency graph never reads a cyclic binding before initialization. A named re-export is appropriate for an independently meaningful collaborator that belongs in that service API; do not export an unrelated private helper or make every sibling an export. This exception is for service barrels only, not model barrels.

In native ESM, an import is a live binding, not a copy taken during module loading. An invoice-item `BulkCreateService` can call `ValidateItemService.perform` inside its method if nothing calls that method before the binding initializes. In contrast, a top-level assignment or call, a class `extends` expression, and a static field or static block can read the binding during module evaluation. Trace transitive startup calls as well as the import declarations: moving the read into a method does not help if an initializer invokes it.

Check the resolved entry point and exercise the affected call in a fresh process under the supported runtime and its real resolver. Test affected startup entry points separately when they can load the graph in different orders; a typecheck or a warm runner with cached modules is not proof. If the barrel path reads too early, cannot be established safe, or would export a helper that does not belong in the public service API, keep the supported direct rooted import or leave the helper private. See the [fresh-process Node ESM example](../../examples/cohesive-module-review.md#sibling-service-through-its-owning-barrel).

### Entrypoint-Owned Ruby Root Bootstrap

First reuse the project's established root convention. In non-autoloaded Ruby tooling, an executable or package loader owns the relative bootstrap once; internal helpers consume the initialized root with root-joined imports. Anchor root discovery to a known source file, never `Dir.pwd`. For a project already using `ROOT_DIR` and `File.join`:

```ruby
# bin/root.rb — existing root owner, loaded via require's once-only semantics
ROOT_DIR = File.expand_path("..", __dir__)

# bin/release/all.rb — package loader boundary
require_relative "../root"
require File.join(ROOT_DIR, "bin/lib/callable_service")
require File.join(ROOT_DIR, "bin/release/publish_service")

# bin/release/publish_service.rb — internal implementation
require File.join(ROOT_DIR, "bin/lib/release_manifest")
```

An executable can likewise bootstrap its root then require the package loader. Multiple loaders require the same canonical root file; do not use `load`, duplicate definitions, per-helper `require_relative "../../root"`, or implicit fallback discovery in internals. Direct consumers of internal files first require the bootstrap or owning loader. Names above illustrate an existing convention, not constants or a Rails-like abstraction to introduce universally.

Verify affected package/executable behavior in fresh processes from an unrelated working directory, and require relevant loaders together without constant-redefinition warnings. Preserve load order and callable behavior; apply only within requested Ruby authoring/review scope.

Before converting imports, confirm the existing module-resolution configuration and exercise the affected build and test path. Treat a deep relative path as a review signal, not an automatic rewrite: preserve a relative path when moving the dependency would be clearer than widening module visibility. Do not bulk-rewrite imports solely for style.
When the project adopts this convention, record it in project-local guidance. Configure an already-installed import-style lint rule only when it can enforce the same resolved root; do not add a dependency merely to police import spelling.

## Accepted Domain Meaning

Distinguish choosing a domain contract from verifying an external fact. When the maintainer explicitly accepts a reasonable interpretation, use a precise name expressing that meaning and implement the accepted contract. For example, use `externalCreatedAt` for the accepted external booking-event creation time; do not substitute `recordedAt` merely because the provider's timestamp semantics have not been independently verified. `recordedAt` remains appropriate when recording time is the actual domain meaning.

Record material uncertainty in the existing issue, PR, or evidence notes: identify the accepted assumption and what remains unverified without presenting either as external proof. Do not repeatedly reopen the same decision in the absence of new contradictory evidence. If new evidence contradicts the chosen meaning, explain the concrete conflict and resolve the affected contract rather than silently changing the name or behavior.

Preserve production-schema names at direct external integration mappings when they identify the actual source column or payload field. An internal `externalCreatedAt` may map from the provider's existing `created_at`; the internal name does not authorize renaming that external field, changing timestamp parsing or time-zone semantics, or claiming the provider confirmed its meaning. Retain stronger project conventions and public contracts outside the requested scope.

An accepted naming interpretation is not permission to invent security, financial, or destructive behavior. Unresolved assumptions that control authorization, money movement, or irreversible effects still require their own evidence and scoped decision before those effects are implemented.

### Names for Counterparts and Sibling Groups

Read the names together at a call site: can you tell what puts an item in each group? Use the same criterion and reference point for true counterparts. `prior` / `later` leave the reader asking “relative to what?”; `beforeCurrentSteps` / `afterCurrentSteps` describe position relative to the current steps, not completion status. If the immediate contract already supplies the reference, the names need not repeat it.

Name the middle by its actual membership too. If step 8 is selected and the focus range contains steps 6–10, `beforeCurrentStep`, `alwaysVisible`, `afterCurrentStep` mix position with visibility and use the wrong boundary. `beforeFocusRange`, `focusRange`, `afterFocusRange` describe all three groups; `currentStep` names only step 8. These are examples, not required spellings. Keep genuinely different roles distinct; do not invent a counterpart, rename persisted or external values, or sweep unrelated code for symmetry.

### Externally Owned Identifiers

Distinguish a local record's identifier from the identifier assigned by another system. For application-owned names representing external identifiers, prefer `external` or the specific provider name over generic `source`. For example, replace `source_booking_event_id` with `external_booking_event_identifier`, or use `travel_port_booking_event_identifier` when TravelPort is the relevant provider. Follow the project's casing conventions for corresponding attributes, such as `externalBookingEventIdentifier`; keep the local record's own identifier distinct.

Within an authorized naming change, update affected application-owned database columns, model/API attributes, and consumers together using the project's migration and compatibility rules. Preserve identifier values and actual provider field mappings; an external payload's `source_booking_event_id` can map to the application's `externalBookingEventIdentifier` without renaming the provider field. This preference does not authorize changing upstream schemas, unrelated public contracts, or repository-wide migrations.

Keep legitimate `source` names for other meanings, such as a source file, copy source, or a local source record's foreign key. Establish who owns the identified record before applying the convention; do not mechanically rename every `source` prefix or use a provider name that does not match the integration.

For choosing provider IDs or names in file and folder requests, see [Provider Addressing for Files and Folders](#provider-addressing-for-files-and-folders).

## State Names and Dependency-Local Ordering

Name state for the domain fact or lifecycle it represents, not the consuming control or callsite.

Use `selected` when a value directly represents a user choice and that distinction matters where it is read. In a picker, `selectedCategoryIds` distinguishes choices from `availableCategories`. Name a formatted query argument `categoryIdList`: even if it came from the picker, the name should describe what the query consumes. Do not rename genuine selection state merely because it passes through another function.

When an explicit neutral substitute takes the place of a real value (the Null Object pattern), give it a descriptive constant name. Name the builder for the result it supplies, not for the fallback:

```typescript
type CategoryPredicate = (categoryId: number) => boolean

const matchesNoCategories: CategoryPredicate = () => false

function buildCategoryPredicate(categoryIds: readonly number[]): CategoryPredicate {
  if (categoryIds.length === 0) {
    return matchesNoCategories
  }

  return (categoryId) => categoryIds.includes(categoryId)
}
```

Either result can be passed to `filter`; the neutral predicate accepts no categories rather than accidentally accepting all of them. Explain that effect if the name and implementation do not make it clear. Keep `null` when absence is part of the consumer's contract. Do not introduce a class or name every empty literal.

Prefer `isLoading` for ordinary request state when its owner makes a single in-flight request unambiguous. For example, `useRetryAttachmentCopy` exposes `isLoading`, not `isRetrying`, for the retry request:

```ts
function useRetryAttachmentCopy() {
  const isLoading = ref(false)

  async function retry() {
    isLoading.value = true
    try {
      await attachmentsApi.retryCopy()
    } finally {
      isLoading.value = false
    }
  }

  return { isLoading, retry }
}
```

Qualify the local bindings where independent requests meet, naming the request rather than the consuming control. A consumer that reads the folder status and also submits a retry can distinguish the two without renaming either owner's public state:

```ts
const { isLoading: isLoadingFolderStatus } = useAttachmentFolderStatus()
const { isLoading: isLoadingRetryRequest, retry } = useRetryAttachmentCopy()
```

The retry request can return while the server-side copy is still running. `isLoadingRetryRequest` becomes false when the request settles; a status-derived fact such as `isCopyInProgress` describes the copy's separate lifecycle. Keep names that express a distinct lifecycle or fact. This naming preference does not prescribe cancellation, concurrency controls, or request duration.

When one owner coordinates several requests and consumers only need a single busy state, expose a derived `isLoading` and keep request-specific coordination inside that owner. For example, the status reader below already tracks its pending reads; the retry command separately blocks another retry while its own submission is pending:

```ts
function useReportExport() {
  const { isLoading: isLoadingStatus, refreshStatus } = useReportExportStatus()
  const isRetryingExport = ref(false)
  const isLoading = computed(() => isLoadingStatus.value || isRetryingExport.value)

  async function retryExport() {
    if (isRetryingExport.value) return

    isRetryingExport.value = true
    try {
      await reportExportsApi.retry()
    } finally {
      isRetryingExport.value = false
    }
  }

  return {
    isLoading,
    refreshStatus,
    retryExport,
  }
}
```

A consumer can bind one `isLoading` indicator. If a status read finishes while a retry is pending, loading remains true and another retry is still blocked. A read alone does not block the retry command. Keep the read-only `refreshStatus` and the command that starts another export distinct. Expose separate state when consumers need to distinguish request lifecycles, for example to give refresh and retry controls different pending feedback, or to show background export progress after both HTTP requests have settled.

For application-owned boolean state, including props, locals, and computed values, prefer `is` over `are` and a positive domain fact where meaningful. For example, rename `workflowBusy` to `isWorkflowBusy` or `isBusyWorkflow`. Prefer `isMatchingAvailableFlightSchedule` over `areScheduleFieldsDisabled` when the existing true value already means the schedule matches; keep the same predicate and `:disabled="isMatchingAvailableFlightSchedule"` behavior. Naming alone must not invert values or controls. Retain negative wording when a positive name would obscure the condition.

Align declarations, defaults, bindings, and in-scope callers together. Preserve framework and third-party names such as `disabled`, stronger local contracts, and established public APIs outside the requested scope; this is not a repository-wide rename.

Use `failureMessage` rather than `error` for application state that holds only failure text. For example, a status check can expose `failureMessage: Ref<string | null>` while keeping `error` for the exception its handler receives:

```ts
const failureMessage = ref<string | null>(null)

try {
  await checkStatus()
} catch (error) {
  failureMessage.value = statusCheckWarningFor(error)
}
```

At a display site that also handles copy failures, bind the status-check message as `const { failureMessage: statusCheckFailureMessage } = useStatusCheck()` alongside `copyFailureMessage`. Rename the in-scope writers and bindings, not the warning formatter, displayed text, or conditions for showing and clearing it. Keep `error` or `cause` for actual errors where appropriate; leave framework fields and external payload names unchanged.

Use the established domain collection name for an ordinary resource result. Avoid a qualifier such as `loaded` when it merely restates the result's normal availability. For an existing `useWorkflowSteps` result, prefer the direct binding:

Before:

```ts
const { workflowSteps: loadedWorkflowSteps } = useWorkflowSteps(query)
```

After:

```ts
const { workflowSteps } = useWorkflowSteps(query)
```

Reserve a meaningful role name such as `displayedWorkflowSteps` for a genuinely distinct snapshot-backed display projection. Keep qualifiers that distinguish a real lifecycle state, domain filter, or separate role, and honor stronger local conventions. Update affected uses within the requested change; do not turn a collection-name correction into unrelated cleanup.

Likewise, keep the source domain field name for an unchanged pass-through computed projection, including a nullable fallback. Prefer `finalDestination` to a synonym such as `tripDestination` when no transformation or distinct role is introduced:

```typescript
function useFinalDestination(record: Ref<{ finalDestination: string } | null>) {
  const finalDestination = computed(() => record.value?.finalDestination ?? null)

  return { finalDestination }
}

const { finalDestination } = useFinalDestination(record)
// Read finalDestination.value in script; templates retain normal ref unwrapping.
```

Update the computed binding, returned member, and affected consumers together, retaining the getter's reactive read and exact null fallback. Preserve meaningful names for transformed values, distinct roles, or necessary collision avoidance. Do not rename external contracts or unrelated fields to enforce this preference.

For a derived value, inspect the expression before naming its effect: retain the full domain noun and describe the actual transformation, not merely its intended presentation. A projection formatting `subsidyRate`, `estimatedCost`, and `actualCost` on building expenses should be `formattedBuildingExpenses`, not `displayedExpenses`; its singular callback value is `buildingExpense`. Likewise, formatting administration costs yields `formattedAdministrationCosts`, not `displayedCosts`. Use filtering, sorting, grouping, or indexing names only for those actual effects; an unchanged pass-through retains its source field/domain name as above.

Usage-oriented names such as `visibleBuildingExpenses` or `displayedWorkflowSteps` remain valid for genuine visibility selection or a distinct display snapshot, not as substitutes for describing formatting. Inspect the binding, return/export, and affected consumers together and rename them consistently without a same-value compatibility alias. Preserve stronger local/public contracts, collision distinctions, reactive behavior, values, and order. This is semantic review, not a ban on `displayed`/`visible`, a requirement to prefix everything with `formatted`, or permission to rename unrelated code.

Keep each query or composable result adjacent to its direct derived state. Put broader coordination state and action handlers after their inputs, and lower-priority shared helpers further down.

For Vue inputs, normalized reactive values, watcher new values, and fixed operation snapshots, follow the distinct roles in [Reactive Identifier Roles](vue-component-authoring-reference.md#reactive-identifier-roles), not a blanket rename of `selected` or `requested` variables.

Keep independent resource queries domain-named and grouped with their consuming composables, even when their current shapes match; see [Independent Resource Query Setup](vue-component-authoring-reference.md#independent-resource-query-setup). Intentional shared configuration remains shared.

This is a review heuristic, not an alphabetical rule. Preserve an existing stronger project convention when one exists.

For related visibility props, preserve the established show/hide polarity. Beside an existing `hideOrganization`, prefer `hideUsageCount` over mixing in `showUsageCount`. When renaming an in-scope prop, update every caller, invert defaults and predicates together, and verify identical visible behavior for both values and the omitted-prop case. Do not rename unrelated established APIs solely for this preference.

Reserve relationship-style `Id`/`id` field names for record references and foreign keys. For UUID membership labels with no independently referenced record, prefer `Identifier` or `Uuid`, such as `groupIdentifier` rather than `groupId`. Preserve actual primary-key `id` fields and genuine foreign keys. Apply an accepted rename consistently across the in-scope contracts and callers rather than changing unrelated established APIs.

For model declarations, follow sibling models' meaningful groups, section-comment headings, and order. Keep persisted fields together, associations together, and lifecycle hooks distinct from unrelated static helpers where those categories exist. Preserve initialization dependencies and behavior, and do not move unrelated imports, invent empty sections, or impose one framework-specific layout everywhere.

### Model Key Declaration Order

Within the persisted field group of a model being authored or reviewed, declare its primary key field or fields first, then its remaining foreign-key fields, then ordinary fields. Identify foreign keys from the actual schema or ORM relationships, not from an `Id` suffix. An ID-valued cursor or ceiling is ordinary persisted state if it does not define a relationship. Keep association declarations in their existing section.

Apply this layout without changing constraints, field names, decorators, initialization dependencies, or runtime behavior. Preserve binding framework and project-local conventions, and do not rearrange unrelated models. See the [model template](../templates/backend/express-light-rail/model-template.md#template) for a relationship key and an ID-valued cursor in the same record.

### Sequelize Model Decorators

In Sequelize models, omit an argument-free `@Table` when existing registration and defaults already provide the same behavior and the decorator is not required for runtime metadata. Remove its now-unused `Table` import with it. Retain option-bearing declarations, such as `@Table({ tableName: "workflow_templates", timestamps: false })`, and decorators required by the installed registration/discovery path. Establish equivalence from the actual model initialization and registration conventions; uncertainty is not proof that metadata is redundant. Preserve initialization, defaults, and runtime behavior within the requested authoring/review scope.

## Function Action Names

Name functions, including event/error callbacks, for the concrete operation, effect, or result they perform rather than their caller or triggering event. Prefer `openVerificationDialog` over a vague `handleChallenge` when opening the dialog is the operation. Preserve established framework-required names and keep renames scoped to affected functions and callers; do not rename unrelated code.

Name a callback implementation for what it does, but name a wrapper's callback parameter for what the wrapper requires. A lock wrapper accepts an `operation` and might receive `rebuildIndex` from one caller and `reconcileInvoices` from another. Calling the slot `rebuildIndex` would promise more than the wrapper knows. When the invocation condition really is part of the slot's contract, name it: `onReleaseFailureAfterSuccess` runs only if release fails after successful work, not if acquisition or the operation fails.

Prefer operation-specific verbs over generic `get...` for project-owned helpers: `readResponseHeader` for reading a header and `extractCurrentGapRectangle` for extracting or deriving a rectangle from supplied state. Keep the extracted result descriptive. Preserve ordinary accessors, third-party APIs, framework names, and stronger local precedent; do not mechanically rename unrelated methods.

For resource-specific helpers and local bindings, name the actual domain resource rather than its position relative to the caller. Prefer `buildTravelDeskTravelRequestPolicy` and `travelDeskTravelRequestPolicy` over `buildParentPolicy` and `parentPolicy`: the name should remain accurate if the code moves outside its current nesting. Keep genuinely generic relationship operations and framework-required names; this does not require domain prefixes on every short-lived local or unrelated renaming.

Match a module's primary named/default export to its filename under the project's casing convention, such as `apiResponseErrorPlugin` in `api-response-error-plugin.ts`. Choose the clearer export or file rename within scope, then align exports, callers, mirrored tests, and test descriptions without changing behavior. Secondary exports and framework-required entrypoints retain their own contracts.

For domain projection helpers, prefer a parent-qualified `<Parent><Thing>` name that remains meaningful outside its containing folder. For example, use `workflowStepsAsGroups` in `workflow-steps/workflow-steps-as-groups.ts` rather than `asGroups` in `workflow-steps/as-groups.ts`. Apply the export, filename, caller, and mirrored-test alignment above when making an accepted rename. This preference concerns domain projections, not unrelated predicates or action helpers; stronger project-local naming conventions still win.

Prefer `assert<Condition>` when the operation enforces a required condition and throws or rejects if it fails. A successful check may return the confirmed resource for reuse: after a restore, `const folder = await assertFolderRestored(folderId)` gives the caller the folder that satisfied the postcondition without another lookup. In contrast, `loadFolder(folderId)` primarily retrieves the folder; the possibility of a lookup error does not make it an assertion. Keep existing return and error contracts. An existing standalone guard service can use `Assert<Condition>` with the project's usual suffix, such as `AssertInvoiceItemsMatchSourcesService`; do not extract a service solely for the name.

Keep boolean predicate names and model/framework validation names. For example, Sequelize's `validate()` may reject; validation is not required to return a boolean. Name an operation that loads or derives a result for what it provides, even when it can throw. See the [invoice fee selection review](#worked-review-invoice-fee-selection) for the distinctions at one call site.

When a callee accepts an ineligible input and intentionally skips an effect the caller would otherwise expect, name the actual condition: `deleteCachedEntryIfExpired(entry)` makes clear that a fresh entry is left alone. If the caller already says `if (isExpired(entry))`, an ordinary `deleteCachedEntry(entry)` inside the guard is clear. Avoid a vague `maybe` prefix, and do not add a condition to the name merely because the implementation branches or the operation is idempotent. Apply an accepted rename to all affected callers without changing eligibility, effects, or errors; do not extract a helper just to name the guard.

Name conversion helpers for the concrete operation and both source and destination, such as `convertPlacementToReorderRequest`, rather than a destination-only `toReorderRequest`. Apply accepted names to the affected helper and every caller while preserving framework-required names and behavior.

When helpers perform inverse conversion directions, name them as a recognizable symmetric pair using the same directional vocabulary and explicit source/destination names. For example, prefer `convertBackgroundJobIdToRedisJobId` and `convertRedisJobIdToBackgroundJobId` over an unrelated `buildRedisJobId` / `extractBackgroundJobId` pair when those are the actual conversions. Align affected filenames, named/default exports, callers, and mirrored tests together under the existing module-naming convention.

Confirm the paired responsibilities from their actual contracts before renaming: a job-scheduling operation and an ID extractor are not inverse conversions merely because both mention jobs. Symmetry describes the conversion relationship, not identical input/output types or a mathematical, lossless round-trip guarantee. Preserve each direction's accepted values, encoding, validation, errors, and side effects; do not change semantics, add a converter framework, rename third-party/framework APIs, or sweep unrelated code solely to make names symmetric. Stronger project-local naming conventions remain authoritative.

When a background job and its primary service represent the same operation, prefer the same operation vocabulary across those entry points. For example, `SyncSearchIndexJob` delegating to `SyncIndexService` makes their shared action clearer than an unexplained Sync/Reconcile mismatch; resource qualifiers and framework suffixes need not be identical. Prefer the more human-understandable verb when both are accurate. Retain different verbs when they express a real responsibility distinction; this is not a ban on `Reconcile`.

Reserve the `Enqueue` class/operation name or prefix for a job whose responsibility is to fan out into multiple other jobs. Name an ordinary service or single-job scheduling operation for its actual action rather than giving it an `Enqueue` name. This does not prohibit the verb enqueue in prose or an existing private delivery helper such as `enqueueEmailDelivery`.

Apply accepted naming changes only to the affected operation, declarations, callers, and documentation. Preserve resource qualifiers, framework-required names, and durable queued-job identities unless an explicit migration requires changing them; do not introduce compatibility aliases solely for cosmetic consistency or rename unrelated existing code.

Use [UI Navigation Handler Names](#ui-navigation-handler-names) for route changes and [Service Orchestration Readability](#service-orchestration-readability) for intention-revealing domain steps.

## UI Navigation Handler Names

Name a UI router-navigation handler after its destination and effect. Prefer `goToTemplateWorkflowsPage` or `goToCategoryWorkflowNewPage`; avoid trigger-oriented (`select...`, `open...`) or imprecise names that hide the route change. An established project convention wins.

When navigation needs only identity, accept a descriptively named resource ID and pass `item.id` at the row call site rather than the whole record:

```typescript
goToCategoryPage(item.id)

function goToCategoryPage(categoryId: Category["id"]) {
  return router.push({ name: "CategoryPage", params: { categoryId } })
}
```

Use the project's actual identifier type and route contract, without a route-building abstraction. Retain a record argument when other fields are genuinely consumed; do not add a lookup to recover data already available.

## Derived Resource Identifiers

When deriving a resource identifier from configuration, make non-obvious normalization or naming policy visible rather than embedding a transform chain inside an otherwise declarative definition. Prefer the smallest local expression of the rule, such as a descriptively named intermediate value before the definition. Preserve resulting identifiers and existing input behavior unless a naming-policy change is explicitly requested; verify representative before/after names. Do not mandate a helper or new configuration setting, or rewrite already-clear direct values.

## Boundary Vocabulary

Use these terms as review vocabulary, not as mandatory layers:

- **Controller/request boundary:** parses request context, status codes, UI route events, or command-line input and delegates domain work.
- **Application service/use case:** names one user-visible or operator-visible action and coordinates authorization, transactions, persistence, external calls, and return values for that action.
- **Domain invariant:** a rule that must stay true for the domain, regardless of UI, transport, database, or external API shape.
- **Value object/schema/parser:** a small identity-free value or boundary parser used when values carry invariants, repeated validation, equality semantics, or cross-boundary meaning.
- **Repository/model/query helper:** persistence access through the project’s existing ORM, query builder, model, or repository convention. Add a repository only when it removes real duplicate query construction or isolates a real mapping boundary.
- **Adapter/gateway:** a small boundary around an external system, platform branch, CLI, HTTP client, SDK, filesystem, or clock.
- **Aggregate/transaction boundary:** the domain cluster whose invariant must be protected together. Do not hide transaction ownership in a generic helper name.
- **Module public API:** the exported names a caller can use. They should reveal what the module owns.
- **Utility:** generic, domain-independent computation over explicit inputs and outputs. Utilities must not own database queries or model/domain knowledge; put domain-aware persistence and locking orchestration in the owning service/use case, following the project's established persistence and transaction rails.

Protected work should expose its ownership through an intention-revealing `With...` service boundary when that service coordinates the protected action. Do not extract a utility that merely acquires a lock while leaving the domain operation, persistence, and invariant ownership elsewhere. Keep the existing transaction and locking semantics; this is not a mandate for a new layer or ORM.

## Error Ownership and Local Recovery

A generic decimal parser shouldn't import and throw `ServiceValidationError`. Let it return a defined invalid result or throw its own standard error. Only the service maps a recognized invalid input to its validation failure; propagate unexpected faults. If only this operation needs the check, validate inline without extracting a parser or adding an error subtype.

### Reuse Existing Error Types for Message-Only Failures

Use the closest existing error type with an inline message when only the wording differs. For example, if `MissingExportTitleError` would only call `super("An export title is required.")` without adding a failure contract, throw `new ValidationError("An export title is required.")` at the validation site instead.

Keep short refusal text at the throw site when it explains that branch, even when a nearby branch throws the same sentence. For example, two local checks that reject a missing export title can each throw `new ValidationError("An export title is required.")`. Identical wording does not create a shared contract. Share text when it has a meaningful owner, such as a translation key or an existing error type that owns the default message across callers.

If a caller must distinguish one validation failure for recovery, keep that distinction in the project's existing structured classification. For example, a handler can direct focus to the title field for a recognized `ValidationError` with `reason === "missing_title"` and leave other failures on the established path. Do not match the message text. Keep a distinct type when it owns behavior, diagnostics, or a recovery contract that the existing type cannot express. Do not invent reason codes or restructure the hierarchy just to avoid one subclass.

### Operation-Specific Handlers and Follow-Up Work

Keep a `try` limited to the operation or cohesive steps whose failures its handler owns. The `catch` can report, translate, or propagate those failures. Put separate fallible follow-up work in the owning orchestration flow, outside that operation-specific handler. Give follow-up work a separate narrow handler only if it needs its own recovery or translation; otherwise let its failure propagate unchanged. This is not one `try` per `await`.

Return expected failure feedback from the operation that produces or translates it. Let the caller deliver that feedback to its presentation owner and coordinate any independent follow-up. Do not pass the message through an unrelated read just to get it displayed.

In this example, `copiesApi` translates expected rejections into an application-owned `RetryRejectedError` whose `message` is safe to display.

```typescript
async function retryCopy(copyId: string): Promise<string | null> {
  try {
    await copiesApi.retry(copyId)
  } catch (error) {
    if (error instanceof RetryRejectedError) {
      return error.message
    }

    throw error
  }

  return null
}

async function retryAndRefreshCopy(copyId: string) {
  const failureMessage = await retryCopy(copyId)
  if (failureMessage !== null) {
    showRetryFailure(failureMessage)
  }

  await refreshCopyStatus()
}
```

Here the retry returns a message only for a recognized rejection with a public message contract. The same status read can be used on its own or after a retry, including after an expected rejection. Keep any real inputs to the read, and preserve how unexpected retry or refresh errors already propagate. The example does not prescribe a return type, require exceptions to become text, or prevent a presentation component from receiving a message as data.

When the orchestration owns propagation and a shared helper only does bookkeeping, have the helper record the failure, not throw it on the caller's behalf. Await the record step when completion matters, then explicitly throw the selected error at the decision point. Preserve which error reaches the caller: if recording succeeds, throw the selected original failure; if the existing contract lets a failed write reject unchanged, do not relabel that database rejection or blanket-catch it to force the original error through. Ordinary returned promises and helpers or framework boundaries that genuinely own termination keep their existing contracts.

Independent follow-up is not cleanup, rollback, or intentional local recovery. Keep those at the boundary that owns the resource or recovery, with an explicit contract for any secondary failure. Preserve `finally` cleanup on all applicable paths; do not let fallible cleanup replace an earlier failure by accident. The [worked remote copy flow](../../examples/scoped-readability-review.md#remote-copy-failure-ownership) contrasts a broad `try` and a hidden throw with a narrow remote handler, explicit propagation after status recording, real local recovery, and cleanup.

For a client save with no recovery requirement, keep the explicit update attributes and ordinary error path. Do not make the dialog inspect change tracking, unpack a new result wrapper, or coordinate another layer without a concrete failure the existing owners cannot handle. Extra coordination earns its place when it protects behavior such as preventing recovery from publishing data into a different selection.

For example, this editor shows an expected conflict through its existing save feedback and refreshes the conflicted item separately. Its selection can change during either request:

```typescript
async function saveItem(itemId: number, attributes: ItemUpdate) {
  let conflict: UpdateConflictError

  try {
    await itemsApi.update(itemId, attributes)
    return
  } catch (error) {
    if (!(error instanceof UpdateConflictError)) throw error

    conflict = error
  }

  showSaveConflict(itemId, conflict)
  if (selectedItemId.value !== itemId) return

  let currentItem: Item
  try {
    currentItem = await itemsApi.get(itemId)
  } catch (error) {
    reportRefreshFailure(itemId, error)
    return
  }

  if (selectedItemId.value !== itemId) return

  applyRefreshedItem(currentItem)
}
```

Only the recognized conflict reaches the recovery read. A successful refresh does not make the failed save successful; a refresh failure adds separate diagnostics without replacing the conflict. Use the editor's existing freshness contract, including a request generation if IDs can be reused across editor lifetimes. Do not perform a speculative read to diagnose an unrecognized write failure.

### Lock Contention Policy at the Caller

When callers have different policies for the same lock, let the existing lock owner manage acquisition and release, but let each caller decide what to do about contention. Prefer a callback-last wrapper that returns the callback's result with its type intact. Hold the lock until the callback settles, including on rejection, and clean up on both paths.

Distinguish contention at acquisition using the lock provider's actual outcome, such as a documented contention code or a typed failure. Do not infer it from arbitrary exceptions, error text, or failures after acquisition. A periodic scheduler can skip a tick on that specific condition; an interactive action can surface it at its existing public boundary. Keep other acquisition, operation, and cleanup failures on their existing error paths. Do not add a skip/throw flag to the wrapper or supply a fake success result for contention. This applies when callers need different policies, not to every lock API.

Verify propagation with the real lock already held before calling the affected operation; racing two callers does not establish that contention occurred. Verify the scheduler's skip separately, including that an unrelated failure is not skipped. Also verify the typed success result and lock ownership across asynchronous completion. See the [maintenance lock exercise](../../examples/scoped-readability-review.md#maintenance-lock-contention).

### Expected Absence and Unexpected Failures

A successful lookup with no match can return the agreed empty result. For example, an initial lookup for a workflow step can return `null`, and the controller can report not found. If a reload of a previously loaded step rejects, use the original error and the facts already available. A connection failure is not a missing step. Do not query again in the `catch` just to infer why it failed: a later read sees later state and can itself fail, hiding the original error.

Handling a failure does not make the operation successful. If a folder listing rejects because the folder was deleted, its general failure status remains true. The missing-folder reason tells the view to offer “Choose another folder” **instead of** a generic error. A typed failure with that reason can express both facts; do not add another flag or change error propagation to report the status. A successful list with no entries is empty, not failed. An intentionally cancelled request is neither a missing folder nor a failed list. A flag used only to show the generic error may be narrower; name it for that presentation decision.

When an identified recovery path actually needs another read, prefer to leave the failed operation or let its transaction roll back first. Attempt that read in its own narrow `try`/`catch`. If recovery fails, preserve the original failure and keep any secondary diagnostics separate. An in-transaction read can be justified when the recovery needs it, the transaction is known to be usable, and a secondary failure cannot obscure the first. This is not a blanket ban on database work in a handler.

For example, a provenance helper can return `null` when a successful lookup yields no source record. If the lookup rejects or formatting throws unexpectedly, let that error propagate; don't catch, log, and return the same `null`. The controller or established request error boundary owns request-level reporting, HTTP mapping, and any request-level recovery. Do not add a catch when that boundary already handles the error. An identified recoverable error or necessary cleanup can still have a local handler at the layer that owns it.

### Best-Effort Metadata and Required Writes

If a decision must commit even when optional metadata is unavailable, the use case that owns the write decides which metadata failures permit it to proceed. Isolate the optional step from the atomic write and handle only its identified recoverable failures. For example, enrich the response after the decision commits if the metadata is only for display. If the metadata must be attempted inside the transaction, recover only when the existing transaction semantics support it, such as by successfully rolling back the optional step to a savepoint before continuing. If that rollback fails or the transaction is no longer usable, do not continue as if the metadata were merely absent.

Catching a rejection in the controller after rollback cannot preserve the write. Do not retry the entire decision or report success from a fallback without a successful commit. Keep required writes, commit failures, and required metadata out of the optional recovery path.

### Write Failure Meaning Belongs to the Use Case

When a persistence failure means different things to different callers, let the shared write propagate it unchanged. Translate only the recognized failure around that write in the use case that knows what it means. Rethrow unrelated failures unchanged; keep HTTP status mapping at the transport boundary. A lower layer can still recover or translate when that behavior is part of its own contract.

For example, completion and rejection can both insert a workflow-step response under the same database uniqueness rule. Completion translates a violation of that specific rule into the completion operation's already-responded error. Rejection still uses the same insert and constraint but does not inherit the completion-specific error. Keep the database constraint rather than replacing it with a preflight lookup. Identify the conflict using the structured identity actually exposed by the installed driver or ORM, such as a typed error and the specific constraint. Don't change a model's diagnostic or export it as a matching key just to move a catch. See the [write failure ownership review example](../../examples/cohesive-module-review.md#shared-write-failure-ownership).

### Input Diagnostics at the Owning Boundary

Describe missing or invalid caller-supplied values using the receiving function's input contract, regardless of where the caller obtained them. Name a concrete configuration key only at the existing boundary that reads or maps it. Use that key and the expected format to guide operators without echoing the supplied value.

- A certificate loader that accepts `keyVaultUrl` says "A Key Vault URL is required" when the input is missing, or "The Key Vault URL must be an HTTPS URL" if its contract requires HTTPS. It does not name `AZURE_KEY_VAULT_URL`: the caller could supply the URL from a configuration file or a test.
- The settings reader that maps `process.env.AZURE_KEY_VAULT_URL` to `keyVaultUrl` can tell the operator "Set `AZURE_KEY_VAULT_URL` to a Key Vault HTTPS URL" when that required setting is absent or invalid.

Do not move validation, duplicate checks, or introduce a wrapper just to change a diagnostic. Preserve the existing validation and failure contracts and apply [Shared Environment Defaults](#shared-environment-defaults) at the configuration layer.

### Internal Errors, Public Messages, and Logs

For new or corrected HTTP controllers without an intentional status contract, default to `422` for recognized validation failures with explicitly public messages and `500` with fixed, operation-specific text for unexpected failures. Don't map every exception to `422`. Preserve established denial, concealment and conflict outcomes. Reuse existing error types and middleware; no new hierarchy or unrelated retrofit. See [Mapping Expected Service Failures](express-light-rail-backend-concepts-reference.md#mapping-expected-service-failures).

Keep the original cause and relevant context on the existing internal error path for authorized debugging. At the existing HTTP or deferred-display boundary, expose only deliberately public fields and choose a safe, operation-specific message. Preserve classification, status, job failure/retry behavior, and disclosure restrictions; do not serialize errors, stacks, or causes into public output.

**Public text.** Use a recognized error type's explicitly public message unchanged. For application-owned public errors, put approved wording in `Error.message`, not a redundant `publicMessage`; preserve binding external contracts. The type and its construction contract establish provenance, not a property name or a list of approved strings. Unknown or third-party exceptions get the existing safe fallback unless explicitly translated. For deferred display, only writers that select safe text may populate the public storage path. Readers use that proven value unchanged or fall back on failed records without it. Legacy or mixed text is not public even if it matches today's wording. This does not mandate a field or migration. See the [public error message exercise](../../examples/scoped-readability-review.md#public-error-message-provenance).

Describe validation and conflicts in terms of the user's action or product rule: “You have already responded to this step,” not “Only one active response is allowed” when “active” merely means not soft-deleted. Name states that change the outcome, and give only supported recovery steps. For known temporary contention, give the exact retry interval when supplied or a useful approximation (“Maintenance is already running. Please try again in a few minutes”). Do not promise when a lock will clear or suggest retrying unexplained failures by default; respect write-retry safety. Keep external system names when useful (“SharePoint folder record not found”). Omit the application name unless it matters; use existing canonical branding, not a mutable literal or a new abstraction.

**Diagnostic safety.** For a failed SharePoint copy, keep the original cause internally; return or persist “Could not copy the attachment to SharePoint” on the existing failure path. The existing logging owner reports “SharePoint attachment copy failed” once with approved context only. Logs are their own disclosure boundary: use audience- and retention-appropriate allowlisting or redaction. When translating a provider error, build its public `message` and a separate logging view. Validate values, not just types: a documented request ID matching `/^req_[0-9]+$/u` may yield `{ "providerRequestId": "req_1042" }`; omit unrecognized values. Pass the view, never the error object, raw provider response, auth headers, or sensitive URLs. Keep causes out of the logger's and other serializers' traversal; non-enumerability alone is not proof. Check actual logs with synthetic sensitive input.

**Catch placement.** When an HTTP catch owns a diagnostic for every error it handles, log once immediately inside the catch and leave a blank line before the response guards. Keep fallback-only logging below the guards that intentionally return without logging. Do not duplicate middleware-owned diagnostics, broaden logged categories or context, or change the explicit guards, statuses, or messages. See the [contrasting response mappings](express-light-rail-backend-concepts-reference.md#mapping-expected-service-failures).

When a later check contradicts a handoff, name the operation, what the known or caller-guaranteed earlier checkpoint established, and what the later check found. Ordinary policy denial uses its existing denial path. If withdrawal passed policy but an under-lock recheck found the requester ineligible before any write, report those facts internally, not a guessed cause such as account deactivation; keep the safe public response. Do not add a check, lock, class, handler, or status to produce this diagnostic.

When writing a resource error, name the kind of resource, not a protected record. In a workflow that also handles itinerary attachments, say “Travel request attachment not found” rather than “Attachment not found.” Preserve concealment, statuses, and existing public message contracts. Errors unrelated to a resource need no added noun.

### Explicit Fixed-Family Error Types

Use a shared core base to distinguish deliberate application errors from foreign or unexpected failures, not to mark everything locally recoverable. Keep a base or intermediate class constructible if it represents a complete failure (see `RequestError` in [Public Class Methods Before Private Helpers](#public-class-methods-before-private-helpers)); make it abstract when no valid generic instance exists. Choose concrete types by classification and recovery, not wording or HTTP status: submitting a closed invoice and cancelling a settled one can both throw `InvoiceStateError` with different messages; a 409 payment conflict requiring reconciliation needs distinct identity. Throw the concrete type when an intermediate `InvoiceConflict` only classifies the family. Name the actual failure, not a vague response or unproven vendor source; do not wrap every foreign error. See [Mapping Expected Service Failures](express-light-rail-backend-concepts-reference.md#mapping-expected-service-failures).

For a small fixed family, prefer `new SearchExpiredError()` with `super("expired", "Search expired.", 410)` over `new SearchSessionError("expired")` with separate message and status tables. Migrate in-scope throw sites together; preserve the closed code set, base classification, exact messages/statuses, names, serialization, causes, and catch/translation contracts. This is not a ban on lookup tables or dynamic provider translation, nor one file per error. Remove a discriminator such as `stage: "token-acquisition"` only if consumers actually receive the equivalent `TokenAcquisitionError` identity and do not need the field. Keep useful correlation, stage context and codes used by clients, dashboards, or retry policy.

**Placement.** Group an owner's local error family in its `errors/` directory (e.g. `api/errors/`), not among endpoints or in a global bucket. Keep a cross-owner base with its actual owner; migrate affected imports and docs without requiring a directory per isolated error or a new barrel. For response-recognizing classes, use pure concrete static predicates such as `ChallengeError.isChallengeResponse(response)` and `UnexpectedHtmlResponseError.isUnexpectedHtmlResponse(response)`, not vague uniform names without a polymorphic contract. Transport calls them in explicit precedence before constructing the selected error, without storing raw responses. Shared inspection belongs in a protected helper on the narrowest response-owning base (static when needed); retain [explicit helper inputs](#private-helper-inputs), not instance state or response logic on unrelated types.

**Configuration.** Validate required connection configuration at the integration client or its existing initialization boundary, not in each service. Check the guarantee for the relevant path before removing a guard; retain initialization timing, failure contracts and optional integrations without eager connections or a new framework. A sync service using a client that already validates Sequelize configuration still owns genuine operation inputs and query-error translation; a familiar locator shape alone is not a validation contract. Check missing configuration at its owner, valid configuration reaching the operation, accepted unmatched lookups, operation invariants, and runtime connection/query propagation and recovery.

**Recovery.** Transport classifies and throws typed failures; it neither imports presentation state nor opens recovery UI. Model/data-access composables likewise do not invoke toasts or snackbars; the dedicated adapter and UI-owned calls are valid, and named instances alone prove nothing about ownership. Fix swallowed failures so they reach the owning UI or existing framework boundary. See [Model-Mirror Composables and Editor Ownership](vue-component-authoring-reference.md#model-mirror-composables-and-editor-ownership) for loading/error state, watcher awaits, cancellation and return contracts.

In a local catch, handle only positively recognized categories the operation owns, never a catch-all toast with exceptions. Forward unexpected failures to the established owner before local logging: rethrow to an observing caller/framework or use [Detached Operation Failure Forwarding](#detached-operation-failure-forwarding). Preserve `finally` cleanup. Where the catch owns reporting, name the failed operation and use [permitted structured diagnostics](#internal-errors-public-messages-and-logs). Apply accepted corrections to equivalent touched catches, not unrelated code. See [Background Job Diagnostics](engineering-techniques-reference.md#background-job-diagnostics) for duplicate job events, and [Intermediary Responses to JSON Requests](engineering-techniques-reference.md#intermediary-responses-to-json-requests) for HTML in place of JSON, metadata-only diagnostics, listener lifecycle, and uncertain writes.

- **Reads:** Cancellation stays silent with cleanup. Expected handled failures may retain needed local state and operation logs. Use the existing presentation/logging path for routine lookup failures; remove fields and inline bindings that only duplicate it, not state required for contextual retry, validation or synchronization. Preserve saved data, loading cleanup, and unexpected-error propagation.
- **Saves:** Reject to the owning form; remove log-and-rethrow catches but keep genuine local recovery, accepted error state, pending cleanup/ownership, and abort/listener lifetimes. For a routine expected failure the form can show “Save failed. Please try again” through its existing snackbar and leave Save available after cleanup. Keep edits; do not auto-retry or add persistent alerts, Reload actions, or error-state gating solely for this failure. Validation, synchronization recovery, and uncertain-write/idempotency rules still govern retry. Do not notify twice if a parent owns feedback. Common ownership does not require identical read/save behavior or new universal helpers, frameworks, or handlers.
- **Distinct misses:** A missing local `SharePointFolder` record is not a vanished remote folder. Both can return 404, but only `RemoteSharePointFolderMissingError` (`remote_share_point_folder_missing`) enables `isRemoteSharePointFolderMissing` recovery. Keep names, codes, messages, callers and recovery state distinct; verify both misses and ordinary failures. Do not qualify names without a competing resource identity.

**HTTP responses.** Keep HTTP failure decisions in the controller action or established boundary. If a CSV/PDF service cannot produce required content, it should throw its existing error, not return `undefined` so each format helper invents an HTTP response. For buffered downloads, finish fallible preparation before setting success headers; verify each format's failure reaches the boundary without those headers and both successes retain their semantics. Preserve statuses, streaming contracts, valid empty results and optional misses, as well as format validation, authorization, attribute filtering, and filename/header safety.

In navigation/auth recovery, prefer explicit `await` to `void` when clearer and valid. A framework ignoring a callback's promise does not by itself rule out `await`. Preserve synchronous callback contracts and intentional concurrency. Neither `await` nor returning a promise guarantees an external rejection handler; retain the established boundary.

### Simple TypeScript Error Tuples

When treating success/failure as values clarifies the call, Marlen prefers [`@maxmorozoff/try-catch-tuple`](https://github.com/maxmorozoff/try-catch-tuple). Mention it when asked or when it fits; keep existing conventions and `try/catch` where clearer. This is not approval to install, migrate, or use the optional compiler/editor plugin.

```typescript
const [user, error] = await tryCatch.async(() => loadUser(id))
if (error instanceof UserNotFoundError) return showUserNotFound()
if (error !== null) throw error

return showUser(user)
```

Check the error slot: `[data, null]` can contain falsy or null data; failure returns `[null, error]`. Without an optional operation name, the helper preserves existing `Error` identity but wraps non-`Error` rejections with the original as `cause`. Keep `try/catch` when callers need the raw value or when it expresses cleanup or propagation better.

If separately approved, pin the actual reviewed source: a controlled fork at the full commit SHA (not a branch/tag), or an exact npm release with its generated lockfile (e.g. `"0.1.2"`, not `"^0.1.2"`, `"~0.1.2"`, or `"latest"`; not a version recommendation). Verify resolution with the project's frozen install, e.g. `npm ci`; record the reviewed artifact or commit. Pinning preserves identity, not evidence of review. Review changed source and resolved dependencies before accepting an upgrade.

### Detached Operation Failure Forwarding

For an intentionally detached operation that already handles selected failures locally, prefer direct invocation and forward other failures from the same catch to the existing boundary. Do not await at launch when the follow-up must proceed without waiting. Deliver the original error once, unwrapped and without duplicate logging, after any cleanup that previously preceded rejection delivery.

In the polling example from [WRAP #836](https://github.com/icefoganalytics/wrap/pull/836), `setTimeout(pollFolderStatus, pollingDelay)` can replace a timer callback attaching `.catch(forwardToApplicationErrorBoundary)` only if no failures escape the operation. The poll catch reports a recognized transient failure and continues to schedule the next poll. On a terminal failure, stop polling, forward the original error, and return without rescheduling. This assumes classification, reporting, timer work and forwarding cannot throw or reject. Keep an outer guard wherever it covers failing cleanup, follow-up work or argument evaluation; do not move forwarding ahead of required `finally` work. Keep rejection observable when callers need it for recovery, sequencing or a public promise contract. Direct calls, `void`, and ignored promises are not rejection handlers.

A dispatcher with callbacks it does not own needs its broader guard: keep Vue's `callWithAsyncErrorHandling` around channel subscribers, their callback timing and teardown. One subscriber's catch establishes nothing about others. Check launch does not wait, handled failures stay local, terminal delivery happens once after cleanup with original identity, and dispatcher callbacks' synchronous throws and asynchronous rejections are both observed. Use existing classifiers and boundaries; no new class or timer helper is needed.

### Typed Provider Failures

The integration boundary orchestrates requests and decides whether to recover, translate, or rethrow. Positively identify the category before constructing the chosen error, preserving specific recovery precedence. Recognize the actual provider contract, including plain response bodies if supported; propagate unrecognized rejections unchanged.

Construct directly with prepared local values and preserve the untouched rejection using the existing cause convention. For nontrivial provider interpretation, use a source-named conversion owned by the error type or family (or a named factory that converts and constructs, or a clear constructor variant with simple initialization). Keep classification separate from conversion; do not add a factory just to pass through prepared values. Avoid unpacking or mutating causes in the catch and do not copy raw provider text or bodies into messages. Only permitted diagnostics may appear in exposed fields or formatted messages; keeping a cause does not authorize logging or disclosure.

For an SDK-only Microsoft Graph upload contract, pass non-`GraphError` rejections through. Select `GraphUploadNameConflictError` for `nameAlreadyExists` before the general `GraphUploadError`; the subtype lets callers recover. `detailsFromGraphError(message, cause)` prepares the message and retains only an integer HTTP status in `100..599` for monitoring, alongside the untouched cause. The constructor accepts those prepared details or a local `{ message, cause }` directly. Use standalone labels at each boundary (“Failed to create the Microsoft Graph upload session” vs. “Failed to send file content to Microsoft Graph”), not a stage enum used only for wording. Keep structured fields with actual recovery, monitoring, or machine-readable consumers.

Check each message alone, conflict identity, original cause identity, unchanged unrecognized rejection, and no transfer after failed session creation. Use the existing error base, diagnostics allowlist and recovery/presentation boundaries. If the existing contract logs and rethrows unchanged, preserve it as in [Effect-Oriented Method Slices](#effect-oriented-method-slices); better wording is not a reason to wrap.

## Persisted Field Validation

Before adding a custom model validator, exercise valid, excessive-scale and out-of-range writes through the supported ORM and database paths. If a decimal column already enforces the required precision, scale and error response, don't duplicate it. Rounding isn't rejection. Keep checks for uncovered paths, earlier boundary guarantees or distinct business limits such as a percentage between 0 and 100.

## Text Validation Ownership

In ORM-backed application code, keep ordinary trimming, blank-value handling, accepted character grammar, and canonical-name validation in the existing service/model validation layer; prefer model-level validators for persisted text invariants rather than reproducing that policy in elaborate SQL checks. Follow the accepted normalization-versus-rejection contract; do not invent a universal alphabet or silently normalize rejected input.

Assign canonical text normalization to one established producing boundary. Trace actual callers before removing downstream transformations: if they still forward raw input, fix the owner and test the handoff first. For an existing contract that trims and uppercases locators, the owning boundary converts `" ab12cd "` to `"AB12CD"`:

```typescript
const recordLocator = rawRecordLocator.trim().toUpperCase()
await SyncEventsService.perform(recordLocator)
```

The consumer uses `recordLocator` unchanged in its source query and downstream handoffs, rather than trimming/uppercasing again or reconstructing an equivalent locator from source attributes. This is normalization ownership, not removal of validation assertions or authorization. Keep separately owned external-input boundaries; controllers are not the universal owner. See also [Producer-Owned ID Collections](#producer-owned-id-collections).

Distinguish an accepted lookup with no matches from an invalid required value. If arbitrary strings and zero matches are supported, a parameterized lookup for `"not-a-known-locator"` returns `[]`; do not reject it with an invented six-uppercase-alphanumeric assertion. By contrast, a persisted `name` whose actual contract requires nonblank text still rejects `"   "` at its validation owner. Preserve required input types, authorization, safe query bindings, and real domain invariants. Query or connection failures remain errors, not empty successes.

An explicitly agreed caller-owned formatting guarantee also defines ownership. When a maintainer rejects backend booking-reference normalization **and** a replacement `typeof` guard, remove that guard and its obsolete guard-contract test; do not silently substitute normalization, fallback validation, or the same check downstream. Retain authorization, resource ownership checks, genuine domain validation, safe bindings, and service error handling. Required validation under an established contract still belongs at its owner, with an actionable failure message rather than an invented generic 400.

Retain relational constraints such as foreign keys, uniqueness, and nullability. Necessary narrowly scoped legacy cleanup belongs in its self-contained migration, not a mutable application-model import. This preference does not ban database constraints or remove an independently required database invariant.

For validation-only rules, including cross-field persistence invariants, prefer normal model validators or the established service validation boundary over introducing pre-validation lifecycle hooks. Choose the owner from the invariant and existing write paths: a model-owned invariant must remain enforced for supported direct model writes, not only one service route. Preserve valid, optional, and invalid input behavior, async validation, normal validation-error semantics, and existing constraints when moving enforcement. Keep genuine lifecycle side effects distinct; this is not a hook ban, mandatory service extraction, or requirement for a particular ORM decorator.

## Thin Persistence Lifecycle Handoffs

For domain-specific background work scheduled from persistence changes, reuse existing ORM lifecycle subscriptions or established event wiring rather than building parallel infrastructure. Keep the lifecycle callback thin: hand off to the owning service/job, which owns affected-record discovery and processing. Do not add domain-specific discovery, orchestration, or transaction overrides to a shared base model.

Treat installing persistent in-memory subscriptions as process-lifetime application infrastructure, not a bounded business action. Follow the project's subscriber/registration conventions rather than defaulting to a service subclass with a generic `perform()`. Make registration visible in each owning API or worker bootstrap that needs the callbacks; a separate initializer process cannot install them in another process's memory. Preserve registration timing, prerequisites, and existing callback/delivery contracts. Bounded domain work remains with its owning service/job; this distinction does not require a new framework or universal directory/class layout.

Do not introduce single-action transaction wrappers solely for lifecycle-triggered background work. When a transaction already exists, reuse the ORM's supported managed-transaction propagation; leave otherwise unwrapped operations unwrapped unless an accepted business invariant requires atomicity. Preserve real multi-write/business transactions. Verify propagation support and configuration in the installed ORM; retain explicit transaction passing where required rather than assuming every ORM behaves like Sequelize 7.

If the initiating mutation and job or durable handoff commit independently, either can succeed while the other fails. Document those consequences and reconcile them with accepted delivery requirements rather than promising atomic delivery.

Preserve the existing delivery and transaction contract. Reusing lifecycle wiring does not justify replacing required durable delivery with transient post-commit PubSub, changing transaction ownership, or mandating a particular ORM.

### Boot-Owned Process Resources

For infrastructure whose accepted lifetime is the application process, make resource acquisition explicit in each owning API or worker bootstrap. Importing a registry or calling an ordinary accessor must not create its queues, open connections, or start workers; moving acquisition from module evaluation into a first-access getter still leaves initialization outside the boot boundary. Keep access distinct from initialization.

For example, using an existing queue registry's supported operations:

```typescript
// API or worker bootstrap: initialize before starting consumers.
await jobQueues.initialize()
await startApplication()
```

```typescript
// Ordinary consumer: retrieve an already initialized queue.
const searchQueue = jobQueues.get("search")
await searchQueue.add("refresh", { workflowId })
```

Here `initialize` acquires the process-owned resources; `get` only retrieves them and never acquires them implicitly. Adapt the names and synchronous/asynchronous calls to the existing queue API, preserving startup order, failures, shutdown ownership, and delivery behavior. Tests that actually need this infrastructure own equivalent explicit setup and teardown; importing unrelated test helpers must not acquire it.

A class is useful only when it owns meaningful lifecycle state; this does not require a registry class, another initializer framework, or a universal ban on lazy clients and derived-value caches. Preserve legitimate [lazy memoized readers](#lazy-memoized-readers) when boot ownership is not required. Apply this distinction only within requested authoring/review scope; fewer connections alone do not prove faster CI.

### Child-Owned Parent Timestamp Propagation

When sibling models establish parent touching as a child persistence responsibility, keep that timestamp propagation in the child model lifecycle rather than one consuming orchestration service. Reuse the existing touch primitive and transaction conventions, covering every accepted child write path. This synchronous persistence side effect is distinct from validation-only rules and background-job handoffs.

Inspect installed ORM and database behavior before choosing instance versus bulk hooks; do not mandate instance hooks or `individualHooks` when a supported bulk hook is needed. Verify that only affected parents are touched, relevant instance/bulk writes propagate timestamps, and rollback preserves parent/child consistency under the accepted transaction contract. Do not impose hooks on projects without that established model convention or add shared-base persistence infrastructure.

### Durable Job Payload Changes

Persisted job arguments are a deployment interface even after all current source callers are migrated. Review changes to argument type, position, arity, and representation when old queued jobs can execute new handler code. Require evidence that an actual prior payload remains readable by the current handler, or an explicit verified migration, queue drain, or versioned-handler cutover before deployment. Prefer a focused prior-payload-to-current-handler regression through the existing serializer/processor; a test using only the new producer is insufficient.

Keep clean cutovers when their prerequisites are verified. Support only evidenced prior payloads while they can still exist; do not require permanent unions, aliases, compatibility shims, a queue framework, or hypothetical payload versions. A deliberate gradual-deprecation migration is the exception: a wrapper that defers to the old or new implementation with the old path marked deprecated and a named removal step may keep pull requests reviewable, but it is transitional, not permanent.

If a verified clean cutover is not yet possible, put a concrete removal date beside the retained legacy reader or type, normally about a month after the change. Name what must be checked before removal. For example, beside the old reader for the v1 export payload:

```typescript
// TODO: Remove after 2027-01-21 once queued, delayed, and retryable v1 export jobs are drained.
```

The date is a review point, not proof of a drain. If old jobs can still execute, keep the reader and revise the removal plan; an expired date alone never authorizes deletion.

## Invariant-Preserving Mutations

Maintain the domain invariant as part of an ordinary mutation instead of breaking it and running a general repair afterward. Make the intended changes explicit, preserve unrelated valid state, and name helpers for the action they perform, such as `shiftSuccessorPositionsAfterDeletion`, not a broad `repairOrder`. Use the existing transaction and concurrency contract; preserve rollback and required side-effect order. Explicit data repair or migration remains legitimate when corrupt state is the requested target.

For a collection whose accepted invariant is contiguous zero-based positions, deleting `B` from workflow W changes only the deleted row and its successors:

| Record             | Before | After   |
| ------------------ | ------ | ------- |
| W / A              | 0      | 0       |
| W / B              | 1      | Deleted |
| W / C              | 2      | 1       |
| W / D              | 3      | 2       |
| Other workflow / Z | 7      | 7       |

Delete B and shift W's successors within the existing atomic operation; do not globally renumber workflows. Check exact remaining W membership/positions, unchanged A and unrelated Z, and rollback if a required write fails. Sparse-rank collections follow their actual invariant and need not close gaps. This is an operation-specific example, not a universal renumbering algorithm or a reason to add an abstraction.

When state combinations select meaningfully different effects, let each branch perform the operation it selects. Keep common setup and independent preconditions outside the fork, rather than validating the state combinations and then branching on them again to decide what to write. Start with explicit state cases if they make the domain rule easier to see. Group cases only when they select the same operation and the combined condition remains clear. This does not prescribe `if` versus `switch` or require a helper for a trivial branch.

For illustration, suppose an open step permits withdrawing a rejected response without changing the step. A finished step permits withdrawing either a completed or a rejected response, and both withdrawals reopen the step before deleting the response. These conditions illustrate one possible rule, not a project policy to infer from status labels. The excerpt starts after independent preconditions and after loading the relevant state under the operation's existing concurrency contract:

```typescript
if (step.status === "open" && response.status === "rejected") {
  await response.destroy({ transaction })
} else if (
  step.status === "finished" &&
  (response.status === "completed" || response.status === "rejected")
) {
  await step.reopen({ transaction })
  await response.destroy({ transaction })
} else {
  throw new UnsupportedWithdrawalStateError()
}
```

Both writes in the reopen path use the same transaction so a failed deletion can roll back the reopen. Other combinations, including a pending response or an unrecognized state, reach the unsupported-state error before any write. Do not let “not completed” stand for “rejected.” If an earlier validator already guarantees the admitted combinations, do not repeat that check; a catch-all is safe only when the same operation is defined for every remaining combination. Preserve the existing authorization and error-reporting owners.

## Scheduler Declaration Readability

Keep each scheduled action and its intended business schedule visible together at the scheduler entry point. When the scheduler polls for work that becomes due in different time zones, distinguish the polling cadence from the intended local execution time there; a descriptive dispatcher name alone does not reveal what runs and when.

For example, the scheduling declaration should make this distinction inspectable, using the project's existing scheduler API:

| Scheduled Action     | Polling Cadence    | Intended Execution                             |
| -------------------- | ------------------ | ---------------------------------------------- |
| Send daily summaries | Every five minutes | 09:00 in each recipient's configured time zone |

The values illustrate two different cadences, not a required interval, framework, or callback signature. Extract discovery and due-time mechanics behind a small explicit interface while retaining the business action and schedule at the declaration, rather than relocating all schedules into an opaque background dispatcher. Preserve existing time-zone, timing, and delivery contracts; apply this within the requested authoring or review scope.

### Job Notification Ownership

A concrete job or a domain service it calls owns user-facing notifications: which business outcomes warrant a message, who receives it, and what it says. A shared worker can record generic lifecycle events or dispatch an already-supported lifecycle callback without interpreting the job's payload or result.

For example, the export job delegates to its export service to notify the requester when the export is ready. The shared worker records completion and retry state for the export job just as it does for any other job. It does not branch on the export job's name, unpack its arguments to find the requester, or interpret its result to choose notification wording.

Keep the existing notification delivery and failure handling, queue acknowledgement, and retry behavior when moving this decision to the job or service. This ownership boundary does not require a new callback API, queue, or notification framework.

## Service Orchestration Readability

When an action's return value reads like success or failure but actually tells the caller whether to take a separate action, check who owns that decision before wrapping the value. For example, `if (await repairIndex())` looks like a test of whether repair succeeded, not whether to schedule a refresh. Let the scheduling code decide from the relevant index status after repair. If no caller needs a repair outcome, `repairIndex()` need not return one. Moving the decision must preserve its prerequisites, the order of effects, any lock or transaction covering the decision, and existing error propagation or translation. In particular, do not move a status check out of the lock or schedule a refresh after a repair failure.

Keep useful outcomes of the action itself: `const { repairedCount } = await repairIndex()` tells a caller how many entries the repair changed. A boolean can also report the action's own outcome when its meaning is clear. `needsIndexRefresh(status)` is a genuine predicate and `readIndexStatus()` is a status query; neither claims to repair the index. A result object is useful for a real outcome, but wrapping `shouldScheduleRefresh` does not make a separate scheduling decision belong to repair. See [Function Action Names](#function-action-names) for the related case where the callee owns the condition for its own effect.

### Effect-Oriented Method Slices

When input selects different workflows, dispatch once after common prerequisites. In [Invoice PATCH](../templates/backend/express-light-rail/service-template.md#service-write-field-projections), `updateMetadata` owns a simple write; `replaceLines` owns validation, replacement and recalculation together. Share rules, not interleaved orchestration. A little repetition is fine. Preserve required atomicity; branch inside the transaction for decisions based on its reads. Keep trivial variations inline.

Make a multi-effect entrypoint read as orchestration: guard, derive domain values, perform effects, return the result. Extract cohesive private steps before adding services; roughly seven narrative lines is a heuristic, not a limit. Name the decision or effect (`recipientsEligibleForDelivery`, `enqueueEmailDelivery`), not the mechanics (`processList`, `finish`) or a same-value alias of `this.session`. Leave a clearer inline branch, trivial transform, or single effect such as `return this.sessions.expire(this.session.id)` alone. Do not hide unrelated queries, permissions, aggregate boundaries, or transactions behind a helper.

```typescript
async perform() {
  await this.budget.reserve(this.session.id, this.batchSize)
  return this.lease.withLock(this.session.id, async () => {
    this.signal.throwIfAborted()
    const workflows = await this.loadEligibleWorkflows()
    const matches = await this.matcher.match(workflows, this.signal)
    const retainedMatches = this.rankRetainedMatches(matches)
    const progress = await this.progress.determine(this.session, retainedMatches)
    this.signal.throwIfAborted()
    return this.publishAtomically(retainedMatches, progress)
  })
}
```

Here `rankRetainedMatches` filters and sorts a selection without mutating the input or writing; `publishAtomically` replaces results and publishes progress in one transaction. Use `extract` for simple extraction, a domain verb for richer derivation, and `capture` for an actual snapshot or recorded observation. Keep precharging outside the lock and transaction, and hold the lease through all consumers and publication. Preserve evaluation order, laziness, comparator behavior, concurrency, cancellation checkpoints, error translation/propagation, and returned promises/results using the local APIs and types.

**Failure attribution.** Check both the operation named and the error propagated. If session creation fails, log `create upload session` with the original error, rethrow it unchanged under a log-and-rethrow contract, and never start transfer. Only a failed transfer warrants `transfer upload content`. Success returns the transfer result without a diagnostic.

Keep attribution at each operation, not in mutable outer catch state. Share formatting, not wrappers solely for labels. Retain real progress state. A promise `.catch` misses synchronous throws while obtaining the promise; catch both when both are possible.

**Method order.** Put the entrypoint before private helpers, helpers in first-use order, and cohesive subhelpers directly below their caller. Likewise put an owning sibling function before its delegators (`loadPage` before `nextPage` and `previousPage`), even if public. Do not reorder independent operations, initialized bindings, constructors, or framework registration in conflict with lifecycle or stronger local conventions. Apply accepted corrections across the scoped diff, not unrelated files. For Ruby callable-base reuse and entrypoints see [Ruby Callable Actions](#ruby-callable-actions); other languages and callbacks retain their conventions.

**Construction.** Keep service/use-case constructors assignment-only. If the contract requires canonical caller input, `perform` checks the existing predicate and rejects with the existing error before locks, queries, or writes. For example, store a booking reference unchanged, reject a noncanonical reference at action entry, and pass a canonical reference unchanged to the existing import. Check the real producer sends canonical input; preserve async/error semantics and producer-owned [Text Validation Ownership](#text-validation-ownership). Do not invent a grammar, change intentional normalization into rejection, or override required framework lifecycles.

Keep implementation helpers private to their owning service (e.g. `ResolveWorkflowIdsService`'s `workflowIdsQuery(sourceIds, sourceType)`, with explicit inputs and unchanged query). Keep independently owned pure functions, shared query definitions, schemas, and domain rules with their owners even with one caller. Do not manufacture a schema abstraction, mandate classes, or move unrelated code by caller count; see [Primary Operations and Local Implementation](#primary-operations-and-local-implementation).

A direct delegate is useful if it adds domain context at the call site: `assertArrangementHasContiguousGroups(arrangement)` before `replaceArrangement(arrangement)` can forward to the shared `assertContiguousGroups(arrangement)` without relocating its rule. Preserve inputs, validation before mutation, errors, effects, meaningful returns, and asynchronous awaiting/rejection. Leave an already-clear external call inline; `runService` only adds a hop. Compare against the actual PR base before judging restored wiring as new abstraction; see [Forwarding Helpers in a Workflow](../../examples/scoped-readability-review.md#forwarding-helpers-in-a-workflow).

**Preloads.** For association serialization plus sorting or another transformation, check required preloads at the parent entrypoint, then pass narrowed inputs to a descriptive private serializer method. Use the associated model's supported collection serializer, name its result, and transform on a separate line. Preserve values, ordering, errors, and explicit inputs. Do not extract one-step fields or create shared code solely to move an expression. See [Serializer Model Ownership](express-light-rail-backend-concepts-reference.md#serializer-model-ownership).

**Write ownership.** Keep operation-specific decisions and short writes in the owning use case; matching lines or state do not imply shared ownership. Reuse independently contracted capabilities (access lookup, lock, audit), with the caller deciding when to invoke them and what stays protected. For differing recovery policies see [Lock Contention Policy at the Caller](#lock-contention-policy-at-the-caller).

For example, two ticket services both write `status: "open"` under a ticket lock. One confirms a closed ticket has a customer reply needing response; the other confirms failed verification still applies to the resolution that closed it. Each writes directly and passes its own audit reason and the lock-owned transaction to the audit writer. Neither calls the other nor extracts a generic setter. If every reopen must atomically clear the resolution and change status, share that invariant while leaving the decision to reopen with each caller.

If extracting bulk replacement, give its validation and persistence to the sub-service; keep related effects such as notification-preference transitions with the orchestrator. Preserve transaction, rollback, safety invariants, and effect order across the call. Prepare replacement data before deleting existing records, then keep delete/recreate together so preparation can fail without destruction. Prefer direct orchestration over trivial wrappers.

**Partial updates.** At the PATCH boundary omit optional association replacement keys unless requested. Do not derive them from embedded response associations on ordinary saves. Preserve absent/present/empty semantics: verify unrelated saves omit the key, explicit edits send it, and an empty list clears it. Check backend filtering and local saves before replacing a supported whole-record spread; PATCH does not always require sparse scalars.

Use `create` for required-new records; unexpected duplicates should fail via normal constraints and transaction. Do not use ORM `findOrCreate` for convenience or change an accepted unchanged-state path into creation or repair. If reuse is intentional, prefer an owning-domain `EnsureService` that looks up the record and delegates missing-record creation to its `CreateService`. Preserve lookup identity, creation policy, uniqueness, concurrency, and failure behavior; a lookup alone does not prevent a race.

**Transactions.** In Sequelize 7 projects with configured automatic propagation and nested reuse, put multi-write orchestration in `db.transaction(async () => ...)` in `perform`, not transaction parameters threaded solely for ordinary queries. Preserve standalone atomicity and enclosing rollback; inspect the installed version, settings, and neighboring services, retaining explicit passing without those guarantees. See the [CRUD service slice](../templates/backend/express-sequelize-crud/resource-rail-template.md#service-slice). Ordinary reads and single-action handoffs need no wrappers.

For commit-bound effects, the transaction-owning lock supplies its managed handle to the protected callback; pass it to the relevant helper rather than rediscovering it through ambient context. For example, inside `WithLockService.perform(record, async (transaction) => { ... })`, await the order write, then call `publishOrderAfterCommit(record.id, transaction)`, which registers `transaction.afterCommit(() => publishOrderChanged(recordId))` rather than publishing inline. Verify the hook belongs to the lock's transaction and publication occurs only on successful commit, never before it or on rollback. Use actual lock, hook, and async error contracts; do not add a lock layer or thread handles through ordinary queries for this exception. Preserve [Thin Persistence Lifecycle Handoffs](#thin-persistence-lifecycle-handoffs): a handle does not make transient publication atomic or durable.

**Cancellation.** Propagate cancellation signals to I/O that already rejects pre-abort and cancels active work, without duplicate guards. For example, WRAP passes `signal: this.options.signal` to `Workflow.findByPk` instead of duplicating SQL hook and MSSQL cancellation. Check the installed client's behavior before removing checks. Keep guards protecting non-cancellable work, caller cancellation reasons, cleanup, ownership after awaits, or race/publication boundaries; preserve lock and error-reason handling.

If the app already accepts a shared update-return default, configure it at the database-client owner. Check ORM version, production dialect, configuration, and supported lifecycle; a generic query default does not establish UPDATE behavior. Verify required generated fields materialize without reload, preserve overrides and distinct instance, bulk, and affected-count contracts, and prove relevant operations before removing call-site options/comments. Do not mandate `returning: true`, a universal hook, or a new default.

**Queries.** Where rails permit, keep ordinary collection reads in controllers using the mapped model API. Policy scoping, narrow filters, stock `count`/`findAll`, distinct joined counts, ordering, pagination, and serializer projection do not alone justify an `IndexService`. Preserve those contracts and transactions; keep meaningful domain decisions, complex search, batching, and nontrivial orchestration in services. Decide the boundary before naming it; established nested `IndexService` naming beats generic `List` only when a service is warranted. Inspect adjacent endpoints and stay in scope. See [Model Collection Queries](express-light-rail-backend-concepts-reference.md#model-collection-queries) for thin finders and bounded traversal versus total synchronization memory.

Prefer supported ORM includes and owning serializers over manual child queries, ID maps, and association assignment. Keep specialized batching where needed. For Sequelize, replace `model: User, as: "creator"` with `association: "creator"` only when `creator` is actually registered; preserve attributes, optional joins, deletion predicates, nested includes, ordering, and scopes. Remove the unused model import only if it has no remaining runtime or type use. Verify equivalent records and exclusions in the installed ORM and production dialect, including projection, authorization, optional associations, cancellation/soft deletion, complete parent pagination and counts, computed ordering, and batching semantics. A running query or shorter selector proves neither equivalence nor permission to change table mappings, unrelated behavior, or consumer contracts.

**Inputs.** Read constructor-backed inputs in `perform`; pass IDs, models, and actor context directly to private functional helpers without aliases. Stateful helpers may use state inherently bound to the object. For new or revised positional APIs, keep subject and operation data first, actor next, optional options last, matching constructor and class-level `perform`: `UpdateService.perform(workflow, attributes, currentUser)` or `NotifyService.perform(workflow, message, currentUser, { channel })`. Do not add actors/options, change fixed signatures, or migrate unrelated callers for uniformity.

In new or revised in-process contracts, reuse loaded authorized models and authenticated actors instead of reducing them to IDs and re-querying. If the existing lock supports supplied-model reload, refresh under lock before state checks. For attribution, `CreateService.perform(this.currentUser)` can persist `createdById: currentUser.id`, not the actor model. Preserve authorization, transactions, and loading contracts without forcing changes to established ID APIs or adding locks. Check required caller-loaded associations at action entry before effects, as developer preconditions distinct from business validation; inline a simple presence guard rather than naming it as an async loader.

**Results.** Return a serializer-ready mutation result. A pre-write authorization load proves presence, not freshness. If create and update promise a fresh project summary, keep `return item.reload({ include: ["project"] })` after update rather than returning the model from `update()`. Preserve the complete nested and sibling includes, options, locking, transaction, authorization and soft-delete visibility. Otherwise reuse a sufficient loaded graph; don't reload just because a write occurred. Controllers serialize directly and own HTTP status and ordinary show/collection reads; serializers do not query.

**Service names and exports.** Use accurate CRUD-style names for new or revised services (`Update...Service` rather than `Set...Service` for changing existing state), not misleading CRUD names for domain actions. Search-index lifecycle names include `Index` in class and file even inside an index directory (`UpdateIndexService`, `update-index-service.ts`); unrelated operations do not. See [Function Action Names](#function-action-names) for job/service vocabulary and `Enqueue` fan-out; names do not change scheduling or delivery ownership.

Group actual service barrels, not every `index.ts`, omitting absent groups:

1. Unlabeled basic CRUD/read in the resource's established controller order (e.g. Create, Update, Destroy), including existing reads without inventing operations. Independent read-only definitions/values stay here, alphabetized with other non-operation entries.
2. **State Management** for transitions such as approve or cancel.
3. **Special Actions** for other operations such as overview or reorder.
4. **Bundled Exports** for existing nested namespaces.

Alphabetize non-CRUD exports within groups. Export a service and its companion types together, with inline `type` markers, from their single owning module (e.g. `export { ReorderService, type ReorderRequest } from "./reorder-service"` in Special Actions). Align named exports, namespace imports, and default-object keys; use one blank line and the established labels between groups. Use the closest maintained local barrels: accept variants such as **Stateful Services**, **Special Services**, **Sub-resource Services**, serializer **Bundles**, or **Namespaced services**. Homogeneous barrels need no artificial sections. Preserve names, aliases, contracts, meaningful ordering, initialization, and stronger local conventions; do not reorganize unrelated barrels.

Scoped readability findings on grouping or labels cite the applicable local example. The executable `marlens-rules:barrel-only-indexes` check is structural: PASS does not prove semantic grouping. Missing required local evidence or unavailable tooling is `BLOCKED`, not a violation or inferred PASS.

### Create-Service Input Boundaries

Put required parent context first in a positional service signature and at its call sites, before the child attributes or IDs it scopes. Keep the existing representation: pass the parent ID when the operation only needs that ID. An ordinary ID-valued selection in the payload is not parent context. This is not an ordering rule for named attributes, a reason to load a parent record, or a reason to redesign unrelated APIs.

Take one authoritative input per fact. If a selected record determines a persisted value, take the selection's identifier, resolve the record in the authorized scope, and derive that value before downstream validation or persistence. Keep independent selections, intentional caller preconditions, and deliberate snapshots where the domain calls for them. Still enforce authorization, missing-record handling, and independent domain checks. The [scoped invoice example](../templates/backend/express-light-rail/service-template.md#scoped-creation-in-a-transaction) uses the same booking ID from the event to validate a separately selected fee and to persist the invoice.

For a backend-only policy fix, trace the actual caller's payload and fix authorization on that path. If a picker already submits one `selection` field for both known and new selections, keep that field rather than introducing parallel `existingSelectionId` and `newSelection` inputs or requiring a UI change. The picker doesn't grant authority or replace server validation. Honor expressly requested contract changes or independently required consumers.

When the whole creation payload is intentionally partial, derive its persisted inputs from the model's creation type, intersect with any service-specific fields, and apply `Partial` once to the combined type. For example, where the service already accepts `CreationAttributes<WorkflowStep>` and owns creating the nested players:

```typescript
export type WorkflowStepCreationAttributes = Partial<
  CreationAttributes<WorkflowStep> & {
    playersAttributes: WorkflowStepPlayerCreationAttributes[]
  }
>
```

Persisted properties and `playersAttributes` are optional at the top level; supplied array elements still have their original type, including any required properties. Use the actual supported subset of model attributes when the service accepts less than the full creation type, and keep service-only fields out of the model write.

If the service intentionally accepts `Partial<CreationAttributes<Item>>`, keep that type when runtime policy already filters and validates inputs and the service assigns derived values last: `{ ...attributes, publicId: generateId(), createdById: actor.id }`. A selective `Omit` list neither filters requests nor guarantees server ownership. Keep narrower contracts where the service actually restricts inputs.

When the caller must supply a field, keep that requirement outside the `Partial`. For example, if `eventId` is required in the invoice creation type and in the caller contract:

```typescript
type CreateInvoiceWithRequiredEventAttributes = Pick<CreationAttributes<Invoice>, "eventId"> &
  Partial<Pick<CreationAttributes<Invoice>, "notes">>
```

Neither type shape changes the [request field allowlist](../workflows/express-light-rail-backend-workflow.md#action-specific-permitted-attributes) or replaces runtime checks. To check the distinction, omit `playersAttributes` from a partial workflow-step payload, then supply a player missing one of its required fields: the first should type-check, but the second should not. In the required-event variant, omitting `eventId` should also fail type-checking.

Keep simple, one-use service-owned input guards directly at the top of `perform()` (or the established action), before opening its transaction when they depend only on supplied inputs. Keep database-dependent validation inside the transaction when it needs the transaction's reads, locks, or snapshot. Retain meaningful or shared validation helpers and preserve validation ownership, error behavior, and consistency; do not duplicate caller-owned checks solely to show a guard. Destructure and narrow required values instead of asserting them present. Reuse the project's error and presence semantics, preserving valid falsy values and passing supported optional attributes through to persistence. Keep blank-text handling, normalization, format validation, and constraints with their existing [validation owners](#text-validation-ownership).

Pass optional nullable creation fields directly when the actual model and database already persist omitted or undefined inputs as the accepted NULL value. In that case, `notes: notes ?? null` adds no business decision. Establish equivalence from the installed ORM, model defaults/setters/hooks, schema defaults, and production-dialect evidence before removing a fallback; a nullable column declaration alone is not enough. Keep explicit null mapping when it expresses an intentional transformation, such as a constructed annual snapshot, or when omission and null have different semantics. This creation preference does not change PATCH absence/clearing contracts.

For example, inside an existing `perform()` whose policy-filtered creation payload supports these fields and whose required-name contract rejects only null/undefined:

```typescript
const { name, ...optionalAttributes } = this.attributes

if (name === undefined || name === null) {
  throw new ValidationError("name is required")
}

return Category.create({
  name,
  ...optionalAttributes,
})
```

Use the project's existing validation error and persistence/transaction options; the example omits those options only for clarity. Compare persisted nullable fields for omitted, explicitly undefined, explicit null, and defined inputs on the supported dialect, preserving legitimate falsy values and other accepted optional fields. Check that a missing required name still fails before persistence. Preserve model validation and any meaningful default, hook effect, or output mapping rather than treating every `?? null` as removable; do not sweep unrelated services.

Apply the same partial-input contract to an existing dependent ensure service where it reuses creation attributes. Guard required lookup identity before querying and delegate missing-record creation to the create service, which retains its required-field checks. This does not mandate an ensure service, broaden accepted attributes, or require unrelated service refactors.

### Producer-Owned ID Collections

ID-producing services own uniqueness of their returned entity IDs. A consumer of that trusted internal contract should use the IDs directly, not repeat `Array.from(new Set(workflowIds))` at every handoff. If duplicates violate the contract, correct the producing boundary and cover its output with a focused regression check; do not conceal the producer defect with consumer normalization or replace it with redundant consumer uniqueness assertions.

Keep deduplication where genuine fan-out, relationship expansion, or merging introduces overlap. For example, a producer combining independently unique ownership and relationship results owns their union:

```javascript
function mergeWorkflowIds(ownedWorkflowIds, relatedWorkflowIds) {
  const workflowIds = new Set(ownedWorkflowIds)

  for (const workflowId of relatedWorkflowIds) {
    workflowIds.add(workflowId)
  }

  return Array.from(workflowIds)
}

const workflowIds = mergeWorkflowIds(ownedWorkflowIds, relatedWorkflowIds)
await RefreshSearchService.perform(workflowIds)
```

With inputs `[8, 3]` and `[3, 5]`, this illustrative producer returns `[8, 3, 5]`; the refresh consumer does not deduplicate again. Preserve the actual producer's accepted identity and ordering contract rather than sorting IDs merely to simplify a check. Verify overlap, no overlap, and empty input against explicit expected outputs at that owner. Do not impose a set contract on an ordered operation sequence where repeated IDs represent intentional separate work.

For parallel ID fields, use the receiving contract to decide how each list treats duplicates and order. Collect equivalent fields the same way. For example, collecting only `removedPlayerIds` in a `Set` and returning `[...removedPlayerIds]` hides a different duplicate policy from readers of an otherwise uniform array payload. If none of the fields requires deduplication, collect all three in plain arrays:

```javascript
function collectPlayerChanges(drafts) {
  const removedPlayerIds = []
  const addedPlayerIds = []
  const retainedPlayerIds = []

  for (const draft of drafts) {
    if (draft.id == null) continue

    if (draft.removed) {
      removedPlayerIds.push(draft.id)
    } else if (draft.added) {
      addedPlayerIds.push(draft.id)
    } else {
      retainedPlayerIds.push(draft.id)
    }
  }

  return { removedPlayerIds, addedPlayerIds, retainedPlayerIds }
}
```

The branches make the routing priority visible: removal wins over addition. The independent missing-ID guard is still an easy-to-scan exit. The lists preserve encounter order and repeated IDs. If the receiver requires unique IDs in every field, apply the same explicit deduplication to each list at the producing boundary; use a named helper such as `uniq` in a project that already uses Lodash and check that it preserves the required order. Use different handling only when the receiving contract really differs, such as a unique removal list alongside a list of ordered operations that permits repeats.

Trusting an internal producer contract does not remove validation or authorization at an untrusted request/import boundary, database constraints, or domain validation with its existing owner. Preserve those checks and any deduplication genuinely required at an aggregation boundary. Apply this distinction within the requested authoring/review scope, not as a repository-wide normalization cleanup.

## Query Names and Cohesive Projections

For SQL aliases and query variables, prefer descriptive entity-and-role names over generic or terse labels. Name the records represented (for example, SQL aliases `pending_workflow_search_document_changes` and `processed_workflow_search_document_changes`) and apply accepted naming changes consistently across the affected query scope without changing predicates or behavior.

In SQL you author or review for the current change, use distinct table names directly when aliases would only shorten or restate them. For example, a PostgreSQL update does not need `si` and `s`:

```sql
UPDATE shipment_items
SET
  dispatched_at = shipments.dispatched_at
FROM
  shipments
WHERE
  shipment_items.shipment_id = shipments.id;
```

Keep aliases where they are necessary or distinguish meaningful roles, as in a self-join:

```sql
SELECT
  employees.name,
  managers.name AS manager_name
FROM
  employees
  JOIN employees AS managers ON employees.manager_id = managers.id;
```

Name a model association after its natural plural domain collection, such as `tags` for `Tag[]`, rather than adding a generic `Records` suffix only because a primitive projection occupies that name. Give the derived values a descriptive name such as `tagNames`. Keep transport naming in the serializer contract, follow stronger project conventions, and limit renames to affected associations and callers.

Name model scopes and similar query abstractions for their filtering or projection effect, not their caller, trigger, or downstream operation, and match established sibling naming conventions. A scope that projects a search document might be `withSearchDocument`, not `forSearchIndex`; the concrete name belongs to the project. Keep a shared scope when it has real reuse; inline a one-off query when that removes needless indirection without duplicating a shared contract.

Keep closely related projections under one cohesive query scope—for example, include related organization and personal ranking projections in a suggestion-ranking scope—rather than requiring callers to compose a separate scope for each dimension. Keep genuinely different concerns, such as administrator usage analytics, separate.

For multi-property query/options object arguments, put each property on its own line even when the object fits the print width. Expand nested query/predicate objects too, even when each nested level has only one property, such as `where` → `deletedAt` → `[Op.is]`. Preserve option values and behavior, apply the correction consistently within the affected review scope, and leave unrelated objects alone. Project-local formatting conventions still win.

## Explanatory Comments

First improve names and control flow so comments don't have to decode the statements. When an operation owns a non-obvious lifecycle rule or invariant, document it on the function declaration in JSDoc or the language's equivalent. Explain the mechanism and why it matters: state what is captured, when it is captured, and what the capture gates. Describe lazy first-use behavior accurately rather than calling it startup. Keep concise inline rationale for a constraint local to one statement or call; this does not displace tooling directives or Arrange/Act/Assert markers.

Put a non-obvious caller-facing contract for an exported configured or callable constant in JSDoc immediately above that declaration, so it appears on hover. Keep initializer-only rationale beside the option it explains:

```typescript
/** Pass a whole number of minutes. Use null to display an unknown duration. */
export const renderDuration = createDurationRenderer({
  // This report's narrow duration column has room only for the short form.
  compact: true,
})
```

Do not add JSDoc to every constant or move a comment that explains only its implementation.

For a fixture composition whose teardown order is not obvious, replace `/** Keeps logs suppressed during cleanup. */` with an explanation such as `/** Declares log suppression as a dependency so the runner tears down the paused worker before restoring the logger. */` only if the runner actually orders those fixtures that way. The mechanism, not the presence of JSDoc, makes the comment useful.

Continuing the [retry example](#tagged-unions-for-exclusive-states), each reopening creates a new view instance for the selected job. The refresh uses that instance, not the job ID or retry timestamp, to decide whether its result can still be displayed:

```ts
/**
 * Reopening a retry view refreshes its job status: the retry may have
 * completed while the view was closed. Closing or reopening the view
 * during the request invalidates this refresh, even for the same job,
 * so a late response cannot overwrite a newer view.
 */
async function refreshRetryStatusOnReopen() {
  const viewAtStart = currentRetryView
  if (viewAtStart === null) return

  // A cached browser response can predate the retry finishing.
  const status = await fetchRetryStatus(viewAtStart.jobId, {
    cache: "no-store",
  })

  if (currentRetryView !== viewAtStart) return

  viewAtStart.showStatus(status)
}
```

The declaration explains why the entire refresh needs an [identity check across the await](#identity-across-awaits); `viewAtStart` and `currentRetryView` make the check readable without inline narration. The cache note belongs at the fetch call because it explains only that request's option.

Ask what a future maintainer could safely change without the comment. Omit “rename the column to preserve its values”: that is what `renameColumn` already does. Why this release needs a separate migration belongs in the PR or commit if useful there. Keep a real ordering constraint that the operation cannot express, such as “Deploy the reader that accepts both names before renaming the column; the still-deployed reader queries the old name.”

For normalized integration attributes, preserve verified remote-column provenance beside the declaration under [Integration Model Contracts](#integration-model-contracts). A concise source reference explains a non-obvious mapping; it should not repeat every unchanged field or speculate about its origin.

When a comment explains deliberately omitted behavior, name the omission before its rationale. For example: “This factory does not create the associated record because the database trigger creates it; creating both would duplicate the row.” Describe the actual mechanism without assuming the reader knows a rejected implementation. Do not add comments for obvious omissions or speculative alternatives.

When explaining an execution boundary, name the ordering relation and affected unit explicitly so the explanation remains clear if the screen layout changes. Distinguish the destination group from subsequent groups, and state whole-group effects directly rather than leaving the reader to infer them from individual members or an unqualified "before" or "after."

For example, when the accepted operation resets whole stages:

```javascript
/**
 * Reset the entire destination stage and every subsequent stage in workflow
 * execution order, preserving all other stages.
 */
```

This example describes an existing operation, not rollback policy to adopt in another product. "Before" and "after" remain useful when their ordering relation is explicit; spatial language remains appropriate for actual UI placement. Match the explanation to the real operation without changing behavior merely to fit the wording.

During edits and simplification, retain accurate comments that explain framework/library callback execution conditions, mechanisms, or rationale not obvious from nearby statements. Move them with the relevant handler when needed; remove or revise them when obsolete or misleading. Redundant comments may still be removed, and this does not require converting inline comments to JSDoc.

For the boundaries around a standalone explanatory comment and its associated code, follow [Explanatory Comment Sections](../../rules/whitespace-matters.md#explanatory-comment-sections). Keep the comment attached to that code rather than isolating it from its first statement.

Preserve existing TODOs and improvement suggestions until their requested outcome is actually implemented. Compare the suggestion's full scope with the change before removing it as completed; an adjacent fix or partial improvement is not fulfillment. Restore prematurely removed suggestions. Explicit user-directed removal remains authoritative; this does not require a TODO inventory or unrelated implementation.

When adding an explanatory comment convention, apply it consistently across comparable in-scope code or omit redundant commentary instead of leaving a one-off explanation. Preserve comments with distinct non-obvious rationale and functional tooling directives; consistency does not mean identical comments everywhere or broader cleanup.

## Shared Content and Presentation Contracts

When content requirements appear to conflict with a shared field limit or sanitizer, inspect the field's semantics, storage capacity, original constraint rationale, and sanitization contract plus all consumers before proposing an exception. Prefer a consistent contract across event types over an event-specific bypass. Distinguish stored content from compact presentation, and separate their policies when the existing model supports it. Do not assume a new field or universal UI-only truncation is required without inspecting the model and rendering surfaces.

When an initiating application service creates an event containing user-authored rich text, prepare the accepted sanitized content there before handing off the event. Notification coordinators, channels, and mailers consume that explicit prepared payload rather than owning normal-path sanitization policy or reconstructing content from raw source records. Reuse the existing sanitizer and representation contract; this does not require storing HTML universally or removing independently necessary final-boundary safety checks.

## Resource-Change Notifications

For live resource-update notifications, derive the payload from the consumer's refresh decision rather than broadcasting a full serialized resource graph. Carry resource identity, relevant change/version information, and only essential decision fields; keep full representations behind the application's authorized resource-read path. Authorization still applies to notification subscriptions and delivery; a small payload is not permission to disclose a resource.

For example, when the consumer only needs to decide whether its saved workflow needs refreshing, replace a serialized association collection:

```javascript
broadcast({
  workflowStepPlayers: WorkflowStepPlayers.IndexSerializer.perform(orderedPlayers),
})
```

with the metadata that supports that decision:

```javascript
broadcast({
  workflowId: workflow.id,
  workflowRevision: workflow.revision,
})
```

These field names are illustrative, not a new protocol. Use the application's existing identity and change contract, and verify that it reflects relevant association changes as well as resource changes. Retain any additional metadata necessary for correct synchronization; do not prescribe a timestamp/version scheme or drop information merely to make the payload smaller.

Consumers compare the notification with their observed saved resource state before deciding to refresh. Receipt alone is not proof that displayed data changed: an already-observed change need not trigger another read. Preserve existing ordering, stale-update protection, and unsaved-edit/recovery behavior when obtaining the current representation through the authorized read path.

This preference applies to resource-change signals, not every event payload. Events that genuinely deliver content may retain that content and its existing sanitization contract. Apply within the requested authoring/review scope; do not add a size threshold, new protocol, or database migration.

## Guarded Computations

Prefer explicit branches in authored or meaningfully changed code, including simple type checks, conditional extraction, and fallback selection. If one predicate gates related fields or several steps, test it once and use an early return in a named helper when that clarifies the normal path. For fuzzy expansion allowed through length 8, guard on `length > 8`, return both empty fields, and otherwise compute trigrams before transpositions. Preserve the exact boundary, result shape, single evaluation, branch laziness, order, side effects, and errors.

When one branch keeps the input and the other converts it, initialize the local with the input and assign the conversion conditionally; preserve identity and lazy conversion. A dedicated normalizer can instead guard and return directly. Keep setup outside a logical fork, but repeat the call inside its branches if they express different operations or choices. If both branches just restate the callee's default, forward the option unchanged when omission and `undefined` are equivalent. If the recipient tests key presence, omit the key for no change and send `null` to clear it where specified; a present `undefined` is not omission.

**Ternaries.** Keep a ternary only when a familiar, side-effect-free mapping is materially clearer, e.g. `return descending ? -comparison : comparison` with an already computed comparison. Shortness, a scalar result, and formatter acceptance are not reasons. Cite the expression and a concrete branch rewrite in review, or explain the exact readability gain of the exception. Honor an accepted in-scope correction. Do not extract wrappers just to remove syntax, treat `??` or `?.` as ternaries, or sweep untouched code.

## Defensive Checks and Supported Context

Locate the contract and its owner before adding, keeping, or removing a guard: supported lifecycle or concurrency, external input, invariant, or evidenced failure. Check guidance, real callers, ownership, tests, or concrete risk. Don't invent support for hypothetical states. Preserve authorization, security, untrusted-input validation at its boundary, and safeguards for supported lifecycle and concurrency. Credible security risks need no prior incident.

In [WRAP's error plugin](https://github.com/icefoganalytics/wrap/pull/836/changes#diff-539a87de5d096b2e126ac762cf2da9d598db427354097d6de740f3eb3e36c2b4R17), overlapping registrations were unsupported: clear the reference on unmount and still throw the original error without a handler. In a host that supports overlap, keep an ownership check or application-scoped state so older teardown cannot clear the newer registration. This is a host contract, not a Vue rule. Verify registration, teardown, and no-handler behavior; test survival across overlap only where supported.

**Runtime evidence.** Before removing a runtime type check, verify the configured producer, not just a generic type. Prefer the concrete type or one documented assertion at the boundary when the framework can't expose it. [WRAP's connection](https://github.com/icefoganalytics/wrap/pull/972/commits/ea12e42f25) is `MsSqlConnection` because of its configured Tedious driver; still handle `end` and remove the listener, and recheck if the dialect or driver changes. [Its lock query](https://github.com/icefoganalytics/wrap/pull/972/commits/ba50d89b4d) selects a SQL `int` decoded as a JS number, not because of `db.query<T>`; keep handling missing rows, `null`, and negative codes, and accept `0` as success. An assertion is not validation: check untrusted request JSON (`42`, not `"42"`, for a positive integer), provider metadata, and caught errors before relying on their fields.

## Guard Clauses and Exceptional Responses

Name predicates after decisions callers need to make, even for one caller: “expected empty file” and “can replace this version conditionally” are different questions. Reject a missing candidate before reading fields. Keep comparisons inline when the enclosing function already owns the question, such as checking a status range in a status extractor.

**Exit or action?** In touched JS/TS, a simple precondition and exit can share a line: `if (!input) return null`. An assignment is an action, not an exit. Keep multiline braces even for a short condition:

```typescript
if (shouldClear) {
  selectedId = null
}
```

Use multiline braces for complex conditions or exits, diagnostics, state changes, substantive results and entire action chains. A readable compound condition can stay on one line. Follow local style, attach `else` to the closing brace and omit blank lines before closing braces. Compare the ordered alternatives in [Producer-Owned ID Collections](#producer-owned-id-collections) with independent checks that must both run, such as reporting two validation problems.

**Related guards.** Combine consecutive guards that reject alternatives of one decision with the same exit into one multiline condition, preserving short-circuit order. Keep separate prerequisites separate even when they share an exit; leave a blank line after consecutive short guards before the next step. Don't move a guard across the computation it depends on. A no-change return and a missing-value error are distinct. Layout edits preserve conditions, exits, errors, and evaluation; stay in scope.

Make required-input checks visible before a collection transform: use an inexpensive `some` then `map` with the same match predicate rather than setting a validation flag inside the mapper. Keep a single pass for streaming, validation that depends on transformed values, or material cost. If Lodash is present, `get(entry, "method[0]") === "expand"` can collapse missing, inapplicable, and nonmatching entries when their outcomes agree. Check allowed shapes: a string yields its first character, so a one-character discriminator is unsafe here. Narrow explicitly for different outcomes or typed follow-on access.

**Absence.** If a missing object selects a fallback or exit, guard that object before reading its property, and keep any separate property fallback: no segment and no departure can both return `stopDate`. Preserve fallback timing and property-read effects and count. In identity/freshness checks, decide absence on each side: `startedAt?.getTime() !== scheduledAt` compares a missing start as `undefined`, not `null`. If an absent schedule disables the check, test that first; otherwise require a start and compare timestamps. Zero is present. Keep intentional absence comparisons, unambiguous literal checks, and optional chaining for simple optional output access.

**Optional work.** Use a positive conditional for optional work inside a shared operation; an inverted early return is for a precondition of the whole operation. For example, disabling search maintenance must not skip the relay or heartbeat. Preserve registration APIs, order, awaiting, and exactly what is gated.

**Type predicates.** Use established named predicates in TypeScript wherever they clarify the contract and preserve runtime values and narrowing, including helpers and response readers as well as external boundaries. When Lodash is already available, prefer `isUndefined` for undefined-only checks and `isNil` for null-or-undefined. Don't broaden a null-only check if `undefined` means omitted update, or use truthiness when `0`, `false`, or `""` is valid. Keep safe `typeof` checks for potentially undeclared bindings, ordinary boolean checks, and explicit contrary user or project guidance. Add no dependency for these preferences.

Check actual producers: Lodash `isString`, `isBoolean`, and `isNumber` accept boxed values; `isObjectLike` accepts arrays. For decoded JSON responses, check object shape (exclude arrays), property presence, string type, then emptiness. Nonempty permits whitespace; for nonblank inputs, test blankness separately and forward the original if trimming is only a test. See [Express admission](../templates/backend/express-light-rail/controller-template.md#protected-request-admission) and [Commit a Validated Field Draft](vue-component-authoring-reference.md#commit-a-validated-field-draft). For an optional JSON boolean, allow omission/`undefined`, reject `null`, and accept `false`; keep a primitive-only type check if other supported callers can supply boxed booleans and the contract rejects them.

**Emptiness and endpoints.** Where Lodash is already used, prefer `isEmpty` and `!isEmpty` for equivalent checks on known strings and collections. For a loaded array, prefer `isEmpty(results)` to `results.length === 0`. If absence matters, keep `results?.length === 0` or guard with `results != null && isEmpty(results)`. Don't present loading or failure as an empty result. Keep `=== ""` where `null` must stay distinct and `.length` for counts, indexing, and limits.

Prefer named `first`/`last` for endpoints, not genuine positions or arbitrary indexes. Follow import conventions; preserve existing missing-item behavior (both helpers return `undefined` for an empty array), including any guards. For derived completeness, name the predicate and check the actual absent value for each input (`""`, nil, or both) rather than casting joined fields to boolean. Presence isn't format validity. Apply accepted corrections to analogous in-scope cases, including relevant tests, without broadening the contract.

**Dates and times.** When Luxon already owns date parsing, use shallow type and `isValid` guards rather than a separate regex validity check. Keep independently required syntax restrictions, accepted forms, zones, parser options, and invalid-input behavior. For date/time extraction prefer parsed values and explicit formats over ISO slices. Keep calendar-date and timestamp paths distinct: for a contract accepting complete `yyyy-MM-dd` and `yyyyMMdd` dates and their ISO timestamps, use `fromISO(...).isValid` for validity and `fromFormatExplain(input, format).rawMatches !== null` for date-only syntax. The latter avoids invalid `DateTime` probes under `Settings.throwOnInvalid`; ISO validity alone proves neither time presence nor the required grammar (e.g. time-only input). Format the date explicitly and return `null` time only for date-only input, not midnight (`"00:00"`). Preserve the actual zone policy: `setZone: true` retains an explicit offset; don't change the configured zone for offset-free input or remove intentional conversion. Adapt recognition before applying this example to other accepted formats, such as reduced, expanded, week or ordinal dates or named zones. Check installed Luxon and focused cases for accepted syntax, invalid dates/times, and offsets that cross UTC dates; source inspection is not compatibility proof. See Luxon's pinned [API](https://github.com/moment/luxon/blob/4262a38ded7762e22608a9feb9f117b40d338ced/src/datetime.js), [format parser](https://github.com/moment/luxon/blob/4262a38ded7762e22608a9feb9f117b40d338ced/src/impl/tokenParser.js), and [ISO parser](https://github.com/moment/luxon/blob/4262a38ded7762e22608a9feb9f117b40d338ced/src/impl/regexParser.js).

**Error responses.** Return exceptional responses in an explicit guard and leave the ordinary error response on the normal path: e.g. return 503 with the unavailable message for `ServiceUnavailableError`, then return the ordinary 500. Don't select the status and message with ternaries in a shared response. Preserve behavior except for accepted corrections, and follow the [explicit-branch default and rare exception](#guarded-computations) elsewhere.

## Cleanup Necessity

Use at most one `beforeEach` per `describe` scope for shared setup. Put it and its matching teardown in the narrowest suite that needs them. Consolidate baseline setup in its existing execution order, including awaits and failure behavior. A nested suite may add its own hook for additional shared setup; put scenario-only data in Arrange. Leave genuine runner-wide setup at its existing owner.

For example, instead of separate `beforeEach` hooks for storage and clock stubs (or placing them above unrelated sibling suites), register both in the subject suite:

```ts
describe("draft restoration", () => {
  beforeEach(() => {
    vi.spyOn(storage, "read").mockReturnValue(null)
    vi.spyOn(clock, "now").mockReturnValue(1000)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // Subject tests and nested suites belong here.
})
```

This example assumes this suite owns both spies and its runner has no shared mock cleanup. If the runner already restores mocks, do not register cleanup again.

Register invariant component-wrapper teardown such as `enableAutoUnmount(afterEach)` once in runner-loaded shared setup, not separately in each test file. Inspect `setupFiles` and the installed test utility's lifecycle first; migrate equivalent registrations/imports together to avoid singleton duplicate-registration errors. Keep explicit unmount when disposal is the behavior under test, uncovered-resource cleanup, and scenario-specific setup. This is not permission to centralize asynchronous waits or persisted scenario fixtures.

Present setup registrations before teardown registrations in source, including indirect teardown helpers. For a shared setup that already owns fake timers:

```ts
beforeEach(() => {
  vi.useFakeTimers()
})

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.useRealTimers()
})
```

This setup-then-cleanup order aids reading; moving declarations does not change the runner's separate setup/test/teardown phases. Respect meaningful ordering among hooks in the same phase and the installed utility's behavior.

Prefer paired setup and teardown hooks for a fake clock in the smallest suite that needs it. If only one scenario needs fake time, a nested group can own the clock without changing its siblings. Preserve which APIs are faked: this expiry check needs a controlled date, not simulated timeouts or intervals. Keep the chosen instant and fixture in the test that explains them.

```ts
describe("token expiry", () => {
  describe("at the expiry boundary", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] })
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it("rejects a token at its exact expiry time", () => {
      const expiresAt = new Date("2030-06-01T12:00:00Z")
      vi.setSystemTime(expiresAt)

      expect(isExpired({ expiresAt })).toBe(true)
    })
  })

  it("accepts a token with no expiry", () => {
    expect(isExpired({ expiresAt: null })).toBe(false)
  })
})
```

The no-expiry sibling runs with real time. This preference concerns test-environment setup; when a test acquires a resource and only then has its disposal handle, register cleanup there instead.

Before retaining or relocating test cleanup, name the resource, isolation requirement, or observable invariant that requires it. An intentionally pending in-memory mock promise with no I/O or timer does not need to be settled merely to make the test body look complete, especially when existing scope teardown disposes it. Remove unnecessary settlement and its unused fixtures; do not move it to `finally` or a test hook. Keep assertions of pending state pending—do not resolve early, manufacture a snapshot, or weaken coverage.

```tsx
// The framework already tears down this view; the deferred mock has no timer or I/O.
const request = deferred()
const { getByRole } = render(<PendingView load={() => request.promise} />)
expect(getByRole("status")).toHaveTextContent("Loading")
// Do not add request.resolve(...) or a settlement hook after the pending-state assertion.
```

By contrast, dispose resources that remain live beyond the assertion, such as timers, I/O, or subscriptions. Reuse automatic teardown where it already provides the required disposal. Keep explicit disposal when disposal itself is under test or when it protects a demonstrated isolation invariant.

Inspect the active test-runner configuration before adding local mock-restoration hooks. Rely on configured cleanup for the mocks, globals, or environment state it already covers rather than duplicating it in `afterEach`. Retain local cleanup for uncovered resources or state and preserve intentional mid-test restoration; apply an accepted correction consistently within the reviewed scope.

For a stateful double whose owned baseline the runner does not restore, see [Shared Baseline Owned by Test Support](#shared-baseline-owned-by-test-support).

When a scheduler test file does not test real timer execution, give scheduler registration a safe file-scoped mock instead of relying on each scenario to install a constructor spy. The default must prevent real scheduling for every test, including newly added scenarios and tests running after configured mock reset/restoration.

- **Handler behavior:** Call the application-owned operation directly when the scheduler delegates to a suitable existing entry point. For example, call the job-dispatch operation with a rejecting queue and assert how it reports the failure. Do not look up the callback by cron expression: a cadence change should not break that test. If no suitable entry point exists, use the captured callback without asserting the cadence or selecting by cron expression; do not export a private closure just for the test or copy its logic into the test.
- **Scheduler registration:** When cadence, callback wiring, or adapter lifecycle is the contract, test the registration path. For example, assert that the adapter registers the expected cadence, then invoke the captured callback and observe that it dispatches the job. This checks what the application wires up, not whether the scheduler library fires on time.

For example, with Vitest's supported hoisted module mocking and an existing `croner` dependency:

```typescript
import { vi } from "vitest"

vi.mock("croner", () => ({
  Cron: vi.fn(function CronRegistration() {}),
}))
```

Match the consumer's actual registration and returned-handle contract when supplying a mock. Inspect the runner's configured isolation and reset behavior, rely on cleanup it already provides, and verify the safe default still holds across tests; do not replace the business callback or its domain/database coverage with this registration mock. Keep explicit real-timer lifecycle tests on a supported unmocked path with necessary disposal, and do not impose this file's mock on unrelated test files.

When tests repeatedly track and delete the same class of external test resources, prefer a named shared cleaner integrated with the existing before-test isolation lifecycle instead of repeated per-test cleanup bookkeeping. Restrict destructive cleanup to test-owned resources and preserve isolation from other suites or workers. Apply the existing narrowest-scope and asynchronous fan-out rules rather than adding an unconditional global hook; keep necessary cleanup for unique or otherwise uncovered resources.

```ts
// Necessary: the interval remains live after this assertion.
const timer = setInterval(refresh, 1_000)

try {
  expect(refresh).not.toHaveBeenCalled()
} finally {
  clearInterval(timer)
}
```

An explicit unmount regression is also appropriate when the test observes that unmounting releases a subscription; the cleanup is then the behavior under test, not cosmetic teardown.

```tsx
const unsubscribe = vi.fn()
const { unmount } = render(<SubscribedView subscribe={() => unsubscribe} />)
unmount()
expect(unsubscribe).toHaveBeenCalledOnce()
```

When automatic framework teardown already unmounts each rendered component, do not add another explicit unmount solely for completeness.

## Repeated Serializer Normalization

Name repeated scalar normalization in a descriptive private serializer method, and compute each normalized field into a named local before assembling the response with property shorthand. For example, replace repeated inline expressions:

```typescript
return {
  firstName: this.record.firstName?.trim() ?? null,
  lastName: this.record.lastName?.trim() ?? null,
}
```

With these methods inside the owning serializer:

```typescript
perform() {
  const firstName = this.normalizeNullableText(this.record.firstName)
  const lastName = this.normalizeNullableText(this.record.lastName)

  return {
    ...pick(this.record, ["id", "externalTravelPortIdentifier"]),
    firstName,
    lastName,
  }
}

private normalizeNullableText(value: string | null | undefined): string | null {
  return value?.trim() ?? null
}
```

The before excerpt omits the unchanged allowlist for brevity; keep it unchanged in the response. `"  Ada  "` remains `"Ada"`, whitespace-only text remains `""`, `""` remains `""`, and null/undefined remain null. Do not replace this with a truthiness fallback that converts empty strings to null. Keep independently owned shared normalization at its existing owner and unchanged allowlisted fields inline under [Simple Serializer Projections](#simple-serializer-projections). A clear single-use normalization need not become a helper, but calls and fallback values are still prepared in named locals before construction under [Function Calls Before Construction](#function-calls-before-construction). Dedicated associated serializers own their repeated normalization too; a parent does not take over those mappings.

## Serializer Timestamp Conversion

When Luxon is already available, prefer a named typed private serializer helper and named output locals over scattered direct timestamp conversions. Review equivalent conversions across the requested serializer scope, including nullable siblings, not just the selected field. Choose parsing from the actual input type and preserve the accepted timezone, precision, nullability, and invalid-input policy.

For example, inside a serializer whose accepted contract is native `Date` instants rendered in UTC with seconds and three millisecond digits, nullable completion dates rendered as null, and invalid dates rejected with the existing `RangeError`:

```typescript
perform() {
  const createdAt = this.serializeTimestamp(this.record.createdAt)
  const completedAt =
    this.record.completedAt === null ? null : this.serializeTimestamp(this.record.completedAt)

  return {
    ...pick(this.record, ["id"]),
    createdAt,
    completedAt,
  }
}

private serializeTimestamp(value: Date): string {
  const timestamp = DateTime.fromJSDate(value, { zone: "utc" })
  const serializedTimestamp = timestamp.toISO({
    includeOffset: true,
    suppressSeconds: false,
    suppressMilliseconds: false,
  })
  if (serializedTimestamp === null) throw new RangeError("Invalid time value")

  return serializedTimestamp
}
```

Here `createdAt` is `Date`, `completedAt` is `Date | null`, and `DateTime` uses the project's existing Luxon import. UTC and rejection are this example's existing contract, not defaults to impose. For an accepted ISO **string** input, use a separately typed string helper with `DateTime.fromISO(value, actualParserOptions)`, not `fromJSDate`, a cast, or an intermediate native `Date`. Preserve supplied offsets with `setZone: true` only when that is the accepted policy; preserve the configured interpretation zone for offset-free strings and any intentional output-zone conversion. Luxon accepts more ISO forms than many timestamp contracts, so retain existing syntax restrictions and do not widen them accidentally.

Calendar-date-only feed values stay on their calendar-date path; do not turn them into midnight instants or shift their date via timezone conversion. Check actual parser/output options and installed Luxon settings: null versus undefined/omission, invalid values (throw, null, or an existing result), offset/zone behavior, fractional precision, and expanded-year formatting all belong to the accepted contract. `toISO()` can return null for invalid values; do not silently adopt that as a formerly throwing API's result or impose throwing on a tolerant API. No new Luxon dependency or shared date framework is required.

The authoritative [Luxon 3.7.2 implementation](https://github.com/moment/luxon/blob/4262a38ded7762e22608a9feb9f117b40d338ced/src/datetime.js) documents `fromJSDate`, `fromISO`, and `toISO`, including zone options and invalid-result behavior. Inspect the installed version before adopting the example; source evidence is not consuming-project compatibility proof.

### Single Helper Signatures

Prefer one union-typed TypeScript signature when a helper has one accepted input/output contract and overload declarations add no required caller distinction. For example, a nullable timestamp formatter whose callers already accept `string | null` can use one signature:

```typescript
function formatTimestamp(value: Date | null | undefined): string | null {
  if (value === null || value === undefined) return null

  const timestamp = DateTime.fromJSDate(value, { zone: "utc" })
  const formattedTimestamp = timestamp.toISO({
    includeOffset: true,
    suppressSeconds: false,
    suppressMilliseconds: false,
  })
  if (formattedTimestamp === null) throw new RangeError("Invalid time value")

  return formattedTimestamp
}
```

This example accepts null and undefined as absence, returns null for absence, and retains UTC millisecond formatting and rejection of invalid dates. It does not prescribe a tolerant invalid-date policy or broaden a helper that accepts only `Date`. Use the existing nil predicate when available and semantically equivalent.

Keep overloads when callers require distinct call forms or input-dependent result types. If a `Date` call must statically return `string` while an absent input returns null, collapsing those declarations into `string | null` loses a required guarantee; preserve the overloads or the existing separately typed operations. The non-null `serializeTimestamp` example above remains appropriate for that guarantee. Likewise, retain the legitimate single-record and array `BaseSerializer.perform` overloads under [Typed Constructor Inference](express-light-rail-backend-concepts-reference.md#typed-constructor-inference); do not widen their correlated input/result types merely to reduce signature count.

## Private Helper Inputs

Choose what to pass to a private helper by what the caller is responsible for providing:

- **Operation inputs:** Pass request values explicitly, even when every caller supplies the same instance fields. In `this.listFolderChildren(this.path, this.signal)`, the path and signal describe the request; the helper can use `this.client` because the integration owns that client. Keep `this` for state owned by the instance, such as its cache or lifecycle, when the helper works with that state. See [downloads](../workflows/express-light-rail-backend-workflow.md#download-delivery) and [Service Orchestration Readability](#service-orchestration-readability).
- **Fixed module dependencies:** Use an imported constructor or function directly when the operation already knows which one it needs. If folder reads and uploads each use a known integration class, construct each concrete class at its point of use and share only validation and extraction of the connection inputs. Compare [WRAP site creation](https://github.com/icefoganalytics/wrap/blob/2f515dcd4ebdc386c89b8372e070ea8b4fac990a/api/src/services/share-point-sites/create-service.ts#L79-L90), which constructs `SharePointIntegration` directly from explicit credentials. A fixed import is not a reason to read request data from mutable global state.
- **Dependency selection or substitution:** Accept a dependency from the caller when choosing or substituting it is part of the operation's contract, not just a way to share setup. In [WRAP `BaseService.perform`](https://github.com/icefoganalytics/wrap/blob/2f515dcd4ebdc386c89b8372e070ea8b4fac990a/api/src/services/base-service.ts#L14-L24), `new this(...args)` constructs the receiving subclass. The receiver supplies the constructor, and `args` still explicitly supplies that subclass's operation inputs.

Passing operation inputs explicitly does not mean callers should compute decisions owned by the helper. Pass source values directly and derive the helper's internal choices inside it. For example, replace `buildDestination(destination, !isNil(this.record.tripTypeActual))` with:

```typescript
const result = buildDestination(destination, this.record.tripTypeActual)

function buildDestination(destination: Destination, tripTypeActual: TripType | null | undefined) {
  const useActuals = !isNil(tripTypeActual)

  return { city: useActuals ? destination.actualCity : destination.plannedCity }
}
```

Here `Destination` supplies actual and planned city fields, and `TripType` is the project's existing source type. Retain computations genuinely owned by the caller and clear calls in argument lists; do not replace explicit inputs with hidden instance reads.

For a named serializer construction step, pass its operation inputs to `buildSummary(...)` and assemble a one-use service input object directly at the existing summary service call. For example, these methods belong inside a serializer already using `BuildSummaryService` and the application's existing `BookingEvent`, `TripType`, `Segment`, `Expense`, and `TravelDeskRequest` types:

```typescript
perform() {
  const { status, tripTypes, segments, expenses, travelDeskRequest } = this.record
  const summary = this.buildSummary(status, tripTypes, segments, expenses, travelDeskRequest)

  return { ...pick(this.record, ["id"]), summary }
}

private buildSummary(
  status: BookingEvent["status"],
  tripTypes: TripType[],
  segments: Segment[],
  expenses: Expense[],
  travelDeskRequest: TravelDeskRequest | null
) {
  return BuildSummaryService.perform({
    status,
    tripTypes,
    segments,
    expenses,
    travelDeskRequest,
  })
}
```

The input types and sync/async call follow the existing service contract; retain awaiting and preload guards before construction where required. The private method names summary construction without moving domain calculations or cross-model conversion out of the service. Avoid a `summaryInput` variable that only packages these already-available values for one call. Keep meaningful computed intermediates, reused inputs, and snapshots whose evaluation timing matters. Preserve values, access/evaluation order, and service ownership rather than moving effectful reads across other work. This is not a requirement to wrap every service call or introduce a summary service.

## Pattern Selection

Use patterns only when they earn their keep:

- **Value object:** use when values have invariants, behavior, identity-free equality, repeated cross-boundary use, or enough fields that positional order is error-prone. Do not wrap one primitive just to look like DDD.
- **Direct locals / tuple-style handoff:** use when a small, ordered, immediately consumed handoff has clear call-site names.
- **Repository:** use when query construction is duplicated, heavy, or intentionally isolated by the local architecture. Do not add a repository around a clear existing ORM/model convention just because a pattern list says so.
- **Adapter/gateway:** use when external details would otherwise leak into domain/application code or when a volatile platform/API branch needs one owner.
- **Interface/factory/registry:** use when there are multiple real implementations or one volatile external boundary. Delete one-implementation abstractions that only prepare for imagined future variation.
- **Folder/module split:** use when it groups code that changes together or hides volatility. Do not split files by technical phase if every feature change crosses all of those folders.

### Ruby Callable Actions

Invoke Ruby action services through class-level `SomeAction.call(...)` and implement their instance action entrypoint as `#call`. Compose returned results through named locals under [Explicit Ruby Workflow Results](#explicit-ruby-workflow-results), rather than retaining an action instance solely to invoke `#perform` or `#call`. Integration clients, value objects, and objects that genuinely own a lifecycle retain their useful instance APIs; this is not a ban on ordinary instance methods.

For authored or reviewed single-operation Ruby code, prefer the existing inherited callable service pattern: inputs in `initialize`, one public instance `#call`, and private implementation helpers. Existing named static methods are not, by themselves, a reason to retain a class-method design or choose `class << self`. Before proposing repetitive lint-local fixes, compare coherent alternatives at the enclosing class or module level: the existing callable service, a genuine class-level API, or an ordinary lifecycle object/client. Choose by responsibility, state ownership, readability, repetition, local conventions, intended visibility, and public compatibility—not merely the first lint-clean spelling.

In projects supporting Ruby 3.1 or newer, prefer omitted keyword values when the keyword matches an existing local or intended method: `project_root:` instead of `project_root: project_root`. Keep explicit values when names differ, such as `env: environment_variables`. Preserve evaluation and the project's supported Ruby version; apply this only to in-scope calls.

Before adding a class-level constructor-to-instance forwarder, inspect the local callable service/operation base and sibling consumers. Reuse an existing base when its forwarding, initialization, instance entrypoint, return values, and failure behavior match. Keep constructor argument declarations in the initializer rather than repeating every keyword in a trivial subclass `.call` wrapper. Preserve supported positional arguments, keywords, and blocks where the actual local contract requires them.

Where the project's supported Ruby version permits argument forwarding, an existing base may express that forwarding as `def self.call(...); new(...).call; end`. Reuse its actual contract rather than adding a parallel base or changing forwarding syntax mechanically. Ruby `...` is available from 2.7; preserve the supported positional, keyword, and block behavior of the actual calls on the project's supported versions.

Place `attr_reader` declarations near the beginning of the class, before `initialize` and action methods, rather than among implementation helpers. Declaration order does not decide visibility: preserve an established private reader with an explicit declaration such as `private :repository, :version`. Apply this layout preference throughout the requested authoring/review scope, not as an unrelated repository-wide reorder.

For example, given an existing local `DeployService.call(**arguments)` that invokes `new(**arguments).call`, inherit that contract instead of redeclaring the same forwarder:

```ruby
class PrepareRelease < DeployService
  attr_reader :repository, :version
  private :repository, :version

  def initialize(repository:, version:)
    @repository = repository
    @version = version
  end

  def call
    prepare_release
  end

  private

  def prepare_release
    repository.prepare_release(version)
  end
end

prepared_release = PrepareRelease.call(repository:, version:)
publication = PublishRelease.call(prepared_release:, client:)
```

`DeployService` and `PublishRelease` illustrate existing local owners, not new universal classes to introduce. A class-level method that validates, authorizes, normalizes, selects an implementation, or otherwise adds real behavior is not a trivial forwarder: preserve that behavior at its established boundary. Do not collapse a framework-required `perform` callback or another language's action protocol into `call`. Apply this convention to requested Ruby authoring/review scope, not a repository-wide migration or a new client framework.

When a class-level API genuinely fits, group its public entrypoints and private implementation helpers together in one `class << self` block, using ordinary `def` methods, public entrypoints first, and one `private` declaration before the helpers:

```ruby
class ReleaseReference
  PREFIX = "refs/tags/"

  class << self
    def for_tag(tag)
      "#{PREFIX}#{normalize_tag(tag)}"
    end

    private

    def normalize_tag(tag)
      tag.strip
    end
  end
end

reference = ReleaseReference.for_tag(" v1.2.3 ")
```

Keep both entrypoints and helpers in that singleton block; do not leave public `def self...` methods outside while grouping only their helpers inside. A plain class-body `private` changes instance-method visibility, not singleton-method visibility. An isolated `private_class_method` or a stronger established local convention remains appropriate; grouped singleton syntax is not a universal service model.

Migrate all affected callers cleanly when changing the object model or entrypoint, without compatibility aliases or duplicate forwarding wrappers. Preserve meaningful validation, authorization, normalization, return values, argument/block handling, side effects, and failure behavior at their owning boundary. A lint diagnostic or declaration move does not authorize restricting public constants, readers, or methods; `PREFIX` above remains public. Verify representative public workflows and intended helper/reader visibility, including relevant failure paths; lint success alone does not establish behavioral compatibility.

### Pattern Fit and Non-Fit

A pattern is a bounded solution to a recurring responsibility, not a container for all related feature code. Before materially extending it, identify its purpose, owned invariants and lifecycle, allowed dependencies, and excluded concerns. Reuse the parts that fit; place the remainder with its actual feature or domain owner.

Establish fit from the closest maintained local implementation and its callers, not from a pattern name alone. Map each changed responsibility to its existing owner, inputs/outputs, invariant, lifecycle, and allowed dependency direction. Code that already fits a standard local rail belongs there; convenience, fewer files, similar syntax, or a plausible justification does not authorize a new home or expanded responsibility. If local implementations conflict, inspect the governing guidance and actual contracts before treating either as precedent.

Minor extensions are valid when they preserve that responsibility and dependency direction. Adding feature modes, unrelated lifecycle state, or presentation callbacks to a resource-fetching contract is a responsibility change, not merely a small implementation detail. Judge the boundary by meaning, not the number of changed lines.

Allow cohesive local growth and intentional duplication while a stable common responsibility has not emerged. Use the existing [Organization Tests](#organization-tests), [Domain Discovery Checkpoint](#domain-discovery-checkpoint), and [Component-Owned Support Modules](#component-owned-support-modules) to choose the smallest appropriate owner. A named operation may own a meaningful invariant with one caller; it does not need to become a generalized pattern. Introduce a second narrow shared pattern when current cases demonstrate common meaning, invariants, or lifecycle—not just similar syntax or a fixed reuse count.

Outside a pattern still means inside architectural ownership. Keep feature-specific interaction with its component or specialized reactive lifecycle, pure feature transformations with their concept owner, and business transactions with the service/use case rather than the controller. Do not create a catch-all module for everything that does not fit.

Composition connects owners through their public contracts; it does not move their decisions into the coordinator. Keep persistence policy out of presentation, transport details out of domain decisions, and consumer-specific lifecycle state out of shared resource mechanisms unless the project's architecture explicitly owns them there. Review both sides of each changed handoff for duplicated rules, parallel state ownership, reach-through access, and reversed dependencies. A non-fitting operation may need a narrow local owner, not a new reusable pattern.

For example:

- **Purpose-preserving extension:** an existing `save(attributesOverrides = {})` merges extra update attributes over editable record state after its null guard. Use that capability rather than rejecting a legitimate variation for uniformity.
- **Non-fit:** one editor needs drag previews and cancellation state. Compose its resource composable with component-owned coordination or a specialized interaction composable when a distinct reactive lifecycle warrants one; keep pure placement calculations with their feature owner. Do not add editor modes and callbacks to ordinary resource fetching.
- **Different action, same ownership:** an endpoint needs a workflow update and dependent record creation in one transaction. Give that action an intention-named service operation; a CRUD-template mismatch does not justify putting the transaction in the controller.

Fix genuine shared-contract defects at their owner rather than preserving them through local exceptions. If an accepted requirement changes a domain invariant, revise the model explicitly instead of forcing the new behavior into an inaccurate model. For material boundary decisions, record what fits, what does not, and who owns the remainder in the existing plan or review; do not create another artifact.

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
