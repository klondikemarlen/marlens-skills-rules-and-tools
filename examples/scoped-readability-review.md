# Scoped Readability Review

Use these contrasting cases to exercise the supplied `marlens-rules:scoped-readability` semantic contract through OMP Verifier. They are evaluation inputs and expected decisions, not claims of an executed assessment. The [canonical standard](../docs/references/code-organization-reference.md#scoped-readability-review) owns scope; its construction, operation, and existing configuration-layout sections own the underlying authoring decisions. Keep task, baseline, changed code, and project guidance together in the supported review context. Do not modify the original consumer repositories to evaluate these cases.

## Focused Fix Versus Requested Normalization

Accepted task: fix a destination fallback; do not normalize setup order. The baseline and proposed patch are:

```diff
 const { destination, fallbackDestination } = useDestination()
+const isApproved = computed(() => status.value === "approved")
 const destinationLabel = computed(() => destination.value.label)
-const isApproved = computed(() => status.value === "approved")
-const { save, isSaving } = useSave()
+const { isSaving, save } = useSave()
-const effectiveDestination = destination.value ?? homeDestination
+const effectiveDestination = destination.value ?? fallbackDestination.value
```

Expected `FAIL`: cite the moved `isApproved` computed declaration and reordered `useSave` destructuring; neither serves the destination correction. Retain the fallback fix and restore the unrelated original order. This is not a mandate to undo necessary initialization dependencies or to alphabetize declarations.

- **Original order preserved:** `PASS` scope for the focused fix; assess fallback behavior separately.
- **Requested normalization:** `PASS` justified family setup/destructuring normalization when the complete family, baseline, and binding convention support unchanged effects and bindings. Do not impose a minimal-diff quota.
- **Necessary dependency move:** `PASS` when initialization evidence supports the order and effects remain unchanged.
- **Missing task, baseline, comparison, or required guidance:** `BLOCKED`; name the unavailable input rather than guessing intent.
- **Import-only correction also reformats an untouched response:** `FAIL` unrelated formatting scope even if the new layout follows the convention. Leave the response unchanged.

## Resource ID Route Parameters

Accepted scope: add a parent-scoped response withdrawal route without changing the literal URL segments. Compare the [corrected WRAP route](https://github.com/icefoganalytics/wrap/blob/f573d102f19add540ba068d9dc862e0ef3d58db6/api/src/router.ts#L337-L343), its [handler lookup](https://github.com/icefoganalytics/wrap/blob/f573d102f19add540ba068d9dc862e0ef3d58db6/api/src/controllers/workflow-steps/responses-controller.ts#L96-L105), and the [nested folder route](https://github.com/icefoganalytics/wrap/blob/f573d102f19add540ba068d9dc862e0ef3d58db6/api/src/router.ts#L258-L266) at the same revision.

| Withdrawal Declaration and Handler                                                                                                                         | Expected `resource-id-route-parameters` Result                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DELETE /api/workflow-steps/:workflowStepId/responses/:workflowStepResponseId`; lookup reads both named values and selects the response within the parent. | `PASS`: cite both bindings and their reads, and the sibling's full `:workflowId` and `:sharePointFolderId`.                                                                                                                             |
| `DELETE /api/workflow-steps/:workflowStepId/responses/:id`; lookup reads `params.id` as the workflow step response ID.                                     | `FAIL`: the handler can work, but the child placeholder hides its resource. Cite the route, lookup and sibling, and use `workflowStepResponseId` in both declaration and handler. `/api/workflow-steps/12/responses/34` stays the same. |
| The route is available but its runtime handler or naming precedent cannot be established.                                                                  | `BLOCKED`: name the missing binding consumer or comparable route/convention. Do not infer the handler's resource or extend the assessment to unchanged legacy routes.                                                                   |

Changing only the route placeholder while the handler still reads `params.id` does not pass: the route and handler must agree. For the related responsibility review, see [Local Resource Builders](cohesive-module-review.md#local-resource-builders).

## Existing Multiline Object Layout

For an authored or meaningfully changed response, apply [Diff-Friendly Configuration Layouts](../docs/references/code-organization-reference.md#diff-friendly-configuration-layouts), including a nested single-property response. Under that convention this compact response fails:

```typescript
const response = {
  summaries: { communityCount },
}
```

The compliant form passes:

```typescript
const response = {
  summaries: {
    communityCount,
  },
}
```

The same existing convention applies to model decorator options; a compact multi-property decorator fails even when typechecking and the formatter accept it:

```typescript
class TravelOrderEvent {
  @Attribute({ type: UtcSqlServerDateTime, columnName: "HostEventTimeStamp", allowNull: true })
  declare eventTimestamp: Date | null
}
```

Expanded options pass:

```typescript
class TravelOrderEvent {
  @Attribute({
    type: UtcSqlServerDateTime,
    columnName: "HostEventTimeStamp",
    allowNull: true,
  })
  declare eventTimestamp: Date | null
}
```

These model excerpts assume the project's existing decorator, external date type, and model setup; they do not introduce those dependencies. Preserve option values, property type, and decorator order. Empty objects, import/destructuring bindings, the documented small self-contained type/call-argument exceptions, and stronger project conventions are not automatic failures. A layout correction applies within accepted scope, not to every compact object in the repository.

## Ordinary Single-Field Call Arguments

The accepted task touches an ordinary logging call and a 422 validation response. No local rule mandates either layout. Under [Simple Construction and Values](../docs/references/code-organization-reference.md#simple-construction-and-values), `logger.error(message, { error })` stays compact because the whole call reads clearly. The field-wrapped response in the reference also passes when sibling validation responses use that layout. This chain-wrapped version is another legitimate choice:

```typescript
return response
  .status(422)
  .json({ message: "The selected destination is not available for this trip." })
```

- **Same status, body, and evaluation:** `PASS` either readable layout. Neither field count nor formatter width justifies a mandatory rewrite.
- **Changed wire contract:** `FAIL` a wrap that also changes the status or payload outside the accepted task. Restore the original response contract.
- **Required project layout:** keep the applicable rule. For compact and expanded expected objects rather than response construction, see [Expected Object Layout in Review](#expected-object-layout-in-review).

## Shared Loader Versus Selective Preloading

The maintainer chooses one loader for PATCH and DELETE so both paths load a record the same way. Supply both handlers, the loader, consumers, local rules, and the accepted task. In the baseline case, extra association loads are bounded, response and write behavior are unchanged, and request traces stay within the accepted latency budget.

- **Consistent loader with no contract violation:** `PASS` for this decision. Selective preloading can avoid unnecessary queries, but would add a second loading path. Explain the tradeoff without requiring the rewrite.
- **Measured material regression:** `FAIL` when comparable traces tie repeated unnecessary queries from the loader to the endpoint exceeding its accepted latency budget. Cite the loader, query fan-out, and affected request; suggest removing the measured cost rather than mandating a specific control-flow shape.
- **Missing required association:** `FAIL` if a proposed selective loader omits an association required by the PATCH response serializer. A readable optimization cannot waive the required preload.

## Forwarding Helpers in a Workflow

Accepted task: restore the base branch's completion flow after an unrelated tip change inlined its event call. Compare the base and reviewed implementations, including the preceding completion write and the result returned after event tracking. The base reads:

```typescript
const completedStep = await this.completeWorkflowStep()
await this.trackWorkflowStepCompleteEvent(completedStep)
return completedStep
```

The private method returns `Events.TrackService.perform("workflow_step_complete", completedStep.id)`. For the inline alternative, replace the middle line with the same awaited service call.

- **Named effect:** `PASS` the restored helper when both versions await the same event on the same step, before returning it, and propagate the same rejection. The inline call shows the collaborator, but the named call puts the business event alongside the completion step without making the reader parse a service name and event argument. That clarity pays for the extra hop to the collaborator. The base shows this is a restoration, not a new owner.
- **Vague alias:** `FAIL` a newly introduced `await this.runService(completedStep)` with the same body. The reader must follow another method to learn even that an event is recorded; inline the call or name the actual step.
- **Lost awaiting:** `FAIL` if the helper invokes the service without returning or awaiting it and the caller now returns before the event finishes. The name and baseline do not excuse a change to completion and rejection behavior.

## Identity Across Awaits

Author and review these cases with [Identity Across Awaits](../docs/references/code-organization-reference.md#identity-across-awaits) and [Named Helper Results](../docs/references/code-organization-reference.md#named-helper-results). Compare the path from the caller to the effect, not the number of locals or methods.

### Refreshing the Original Target

Accepted task: keep `refresh()`'s public signature and load the target active at invocation. Apply the loaded details only if that same target is still active. Here are two alternatives in the same class, with a required `activeTarget`:

```typescript
async refresh() {
  const targetAtStart = this.activeTarget
  const details = await this.loadDetails(targetAtStart.id)
  if (this.activeTarget !== targetAtStart) return

  this.applyDetails(details)
}
```

```typescript
async refresh() {
  return this.refreshTarget(this.activeTarget)
}

private async refreshTarget(target: Target) {
  const details = await this.loadDetails(target.id)
  if (this.activeTarget !== target) return

  this.applyDetails(details)
}
```

- **Snapshot in the operation:** `PASS`. `targetAtStart` distinguishes the original target from the live one at the guard. The reader sees the capture, request, stale-result check, and effect together.
- **Forwarding solely to remove the local:** `FAIL` when the proposed style correction adds `refreshTarget` for no other reason. It preserves the stale check but makes the reader cross a boundary to discover what the original target is and why it matters. This is a readability finding, not a claim that the example breaks the public API.
- **Distinct operation or contract:** `PASS` a short helper that actually owns a separate loading, validation, or adapter contract and makes the path easier to understand. Accept live reads when the effect calls for current state; do not substitute one for the captured target when the effect depends on the original.

### Checking Capture Continuations

Accepted behavior: selection, destination lookup, and sending can each yield. The operation must not continue to the next success step if either its original session is inactive or its original window is no longer focused. A failure is reported as long as the original session is still active, even if focus moved. In this excerpt, the capture operation owns the original identities and the two reporting calls are synchronous:

```javascript
async function sendCapture() {
  const sessionAtStart = activeSession
  const windowAtStart = focusedWindow
  if (!sessionAtStart || !windowAtStart) {
    return
  }

  function isCaptureStillCurrent() {
    return activeSession === sessionAtStart && focusedWindow === windowAtStart
  }

  try {
    const text = await readSelection(windowAtStart)
    if (!isCaptureStillCurrent()) return

    const destination = await findDestination(sessionAtStart)
    if (!isCaptureStillCurrent()) return

    await sendText(destination, text)
  } catch (error) {
    if (activeSession === sessionAtStart) {
      reportCaptureFailure(error)
    }
    return
  }

  if (!isCaptureStillCurrent()) return

  reportCaptureSent()
}
```

- **One readable success invariant at the actual checkpoints:** `PASS`. Each call reads the live context again against the same originals. A single obvious condition, such as the failure branch's session check, does not need a helper.
- **Success invariant scattered:** `FAIL` a refactor that repeats the compound test after selection and lookup, then splits the session check into the caller and the window check into the success notifier so the reader must reconstruct the same invariant across owners. Keep the checkpoint timing and make the shared decision visible.
- **Changed timing or scope:** `FAIL` a cached pre-`await` verdict, a post-send check that forgets the original window, or using the success predicate for failure reporting. Change only focus during each await to distinguish suppressed success from still-reported failure; replacing the session suppresses both.

### Reading Instance State

- **Shortening the receiver:** Instead of `const { workflowStep, currentUser } = this` followed by `workflowStep.ownerId === currentUser.id`, prefer `this.workflowStep.ownerId === this.currentUser.id` when the method simply reads its own fields. Even at repeated reads, the receiver and ID owners carry useful meaning.
- **Naming the value used by the next step:** `PASS` `const { workflow } = this.workflowStep` when the workflow itself matters, including a guard that narrows the captured optional association, or `const { record, policy } = await api.get(id)` when both result fields are independently consumed. The locals earn their names by what the operation does with them, not by matching property names.

## Traversal Versus Core Processing

Use the [file pagination example](../docs/references/code-organization-reference.md#nontrivial-traversal-and-core-processing) as a comparison against a direct loop with the same contract. Supply the baseline, proposed patch, and installed client behavior. The accepted change reorganizes pagination without changing which files are requested or how they are mapped.

- **Traversal extracted safely:** `PASS` when page 1 returns `[a]`, an empty page 2 still points to page 3, page 3 returns `[b]` with no continuation, and listing returns `[a, b]` in mapped form. Every request uses the configured endpoint, original folder and fields, and no redirects; continuation advances in order without callers handling it.
- **Clear direct loop or compatible SDK iterator:** `PASS` a direct loop for already-loaded files, or a supported SDK iterator when its options, scope checks, order, and failure contract are proven equivalent. Do not demand a helper or generator solely for style.
- **Changed traversal contract:** `FAIL` if the helper stops at the empty page, changes the folder or fields using continuation parameters, follows an out-of-scope continuation, or returns partial files after a failed page request. An out-of-scope continuation must fail before issuing another request; a page request failure must reject with the original error.
- **Missing required client evidence:** `BLOCKED` if the installed iterator's redirect or continuation behavior is needed to assess equivalence but cannot be established. Report independently visible contract regressions separately.

## Construction Without Moving Work

### Review the Payload Behind a Restored Write

A fixup restores an explicit `saveUpdate()` call. Follow it into its callee when the payload construction is also in scope. The explicit call does not make inline key expansion, selection, or cloning in that payload easier to read:

```typescript
await store.update(id, {
  ...pick(draft, expandWritableKeys(policy)),
  filters: { ...cloneDeep(draft.filters), mode },
})
```

Name the meaningful results before constructing the payload:

```typescript
const writableKeys = expandWritableKeys(policy)
const writableAttributes = pick(draft, writableKeys)
const ownedFilters = cloneDeep(draft.filters)

await store.update(id, {
  ...writableAttributes,
  filters: { ...ownedFilters, mode },
})
```

Keep a projection used only for a conflict result in the conflict branch, before constructing that result; do not make it unconditional. By contrast, an inline `pick(draft, ["title", "notes"])` in a write payload can qualify for the existing [Service Write Field Projections](../docs/templates/backend/express-light-rail/service-template.md#service-write-field-projections) exception: unchanged same-name fields, fixed allowlist, and preserved omission and override order. Compare source evaluation before extracting: this example assumes reading `store.update` and `id` has no side effects and those values stay stable.

### Name Computed Construction Inputs

Under [Function Calls Before Construction](../docs/references/code-organization-reference.md#function-calls-before-construction), this definition fails: calls and a runtime-keyed selection are hidden inside construction. The direct `item.id` read is already clear.

```javascript
function buildPreview(isVisible, state) {
  if (!isVisible) return null

  return {
    gaps: captureGaps(),
    label: labelsByState[state],
    markers: [createMarker()],
    id: item.id,
  }
}
```

Name the calls and lookup after the guard, preserving their order and identities and leaving the direct read inline. The following disposable behavioral exercise is runnable with `node --input-type=module` on standard input; it needs no project dependencies and is not a permanent source-text assertion test:

```javascript
import assert from "node:assert/strict"

const events = []
const gapValue = {}
const markerValue = {}
const labelsByState = {
  pending: "Pending",
  get approved() {
    events.push("label")
    return "Approved"
  },
}
const item = {
  get id() {
    events.push("id")
    return 42
  },
}

function captureGaps() {
  events.push("gaps")
  return gapValue
}

function createMarker() {
  events.push("marker")
  return markerValue
}

function buildPreview(isVisible, state) {
  if (!isVisible) return null

  const gaps = captureGaps()
  const label = labelsByState[state]
  const marker = createMarker()
  const markers = [marker]

  return {
    gaps,
    label,
    markers,
    id: item.id,
  }
}

assert.equal(buildPreview(false, "approved"), null)
assert.deepEqual(events, [])
const preview = buildPreview(true, "approved")
assert.deepEqual(events, ["gaps", "label", "marker", "id"])
assert.equal(preview.gaps, gapValue)
assert.equal(preview.label, "Approved")
assert.equal(preview.markers[0], markerValue)
assert.equal(preview.id, 42)

events.length = 0
assert.equal(buildPreview(true, "pending").label, "Pending")
assert.deepEqual(events, ["gaps", "marker", "id"])
```

- **Original execution scope:** `PASS` calls named inside their branch, loop iteration, callback, lazy getter, or transaction when count, order, effects, and identity remain unchanged.
- **Calls or lookup extracted above the guard:** `FAIL`; excluded work now runs.
- **Runtime-keyed value left inline:** `FAIL` the hidden selection, not the direct `item.id` read or a literal.
- **Lookup moved across a call or repeated:** `FAIL`; the `approved` getter must run once, between the gap and marker calls.
- **Calls left in computed keys or spread operands:** `FAIL` outside the bounded [serializer projection](../docs/references/code-organization-reference.md#simple-serializer-projections) and [existing policy allowlist](../docs/references/code-organization-reference.md#existing-policy-allowlists) exceptions; these execute during construction too.
- **Later call moved before an effectful getter:** `FAIL`; capture the earlier read at its original evaluation point.
- **Function-valued callback:** retain deferred invocation; extract inside the callback when it constructs an object/array, not during outer construction.
- **Concurrent starts:** `PASS` named promises started in their original order before `Promise.all` consumes their array, with rejection ownership and results preserved. Sequential awaits instead `FAIL`.
- **Already-available value:** `PASS` direct use; no redundant alias/helper is required.

### Simple Serializer Projection Exception

Accepted task: retain the serializer's expanded field projection and separately named `departureTime` transformation, without an `attributes` alias. Apply the [canonical example](../docs/references/code-organization-reference.md#simple-serializer-projections) with the complete baseline, changed code, existing helper contract, and project guidance.

- **Inline field selection:** `PASS` an expanded `...pick(this.record, [fields])` followed by the named `departureTime` value when fields, evaluation count/order, and spread precedence are unchanged. Do not demand extraction solely because `pick` is called in the object.
- **Meaningful local retained:** `PASS` a reused projection result or a local needed to preserve effectful getter/proxy reads at their original evaluation points. The exception permits inline selection; it does not ban justified locals.
- **Transformation hidden in the response:** `FAIL` inlining a meaningful time conversion or nested serializer stage under the projection exception.
- **Effectful or asynchronous work hidden:** `FAIL` treating a query, factory, write, or asynchronous call as simple field selection.
- **Changed order or precedence:** `FAIL` moving the projection across an effectful read/transformation, duplicating it, changing selected fields, or moving it after an explicit field that it now overwrites.

These are semantic review expectations, not claims of executed Verifier results. Existing construction scenarios still apply outside the bounded projection exception.

## Plain Calls, Pending State, and Completion

[Operation Calls and Completion](../docs/references/code-organization-reference.md#operation-calls-and-completion) distinguishes result discarding from completion and error ownership. In a controlled pending-state test, `void commitEdit()` is confusing result-discarding syntax; `await commitEdit()` is also wrong if the next observation must happen while it is pending. A plain call preserves that observation. A separate completion scenario awaits the operation.

This disposable Node exercise demonstrates both states without timers or I/O. Its `commitEdit` owns rejection through the existing local error recorder; removing `void` is not the handler. Real projects must retain their actual error boundary, not adopt a new one merely to copy this illustration.

```javascript
import assert from "node:assert/strict"

function createEditor(save) {
  const editor = {
    isSaving: false,
    observedError: undefined,
    async commitEdit() {
      editor.isSaving = true
      try {
        await save()
      } catch (error) {
        editor.observedError = error
      } finally {
        editor.isSaving = false
      }
    },
  }

  return editor
}

// Pending scenario: an in-memory promise owns no live resource requiring cleanup.
const controlledSave = new Promise(() => {})
const pendingEditor = createEditor(() => controlledSave)
pendingEditor.commitEdit()
assert.equal(pendingEditor.isSaving, true)

// Separate completion scenario with an immediately successful save.
const completedEditor = createEditor(async () => {})
await completedEditor.commitEdit()
assert.equal(completedEditor.isSaving, false)
assert.equal(completedEditor.observedError, undefined)

// The established boundary, not the expression statement, owns rejection.
const saveError = new Error("Save failed")
const failedEditor = createEditor(async () => {
  throw saveError
})
await failedEditor.commitEdit()
assert.equal(failedEditor.observedError, saveError)
```

- **Plain pending call with established rejection owner:** `PASS`; do not await away the observed state.
- **Awaited completion:** `PASS` when subsequent work requires completion and the operation contract remains unchanged.
- **Unary `void` solely discards a result:** `FAIL` the readability default; use the appropriate plain/awaited/owned-result form.
- **Unused `const ignored = operation()` replaces unary `void`:** `FAIL`; the placeholder does not clarify ownership.
- **Removing `void` also removes `.catch` or the caller-owned returned promise:** `FAIL` error ownership; plain calls do not handle rejection.
- **Meaningful promise binding for concurrent work and later awaiting/rejection assertion:** `PASS`; retain native async assertion APIs.
- **TypeScript `function refresh(): void` or callback `() => void`:** `PASS`; types are not unary operators.
- **Missing operation/error-boundary/pending-setup evidence:** `BLOCKED`, not a guessed promise-handling verdict.

## Remote Copy Failure Ownership

Apply [Operation-Specific Handlers and Follow-Up Work](../docs/references/operations-and-control-flow-reference.md#operation-specific-handlers-and-follow-up-work) and [Human Readability](../docs/references/code-organization-reference.md#human-readability) together. The copy job must record a failed remote copy before rejecting with that error. If either status write fails, its database error must reach the caller unchanged. The adapter may recover an idempotent repeat only when the provider confirms that the original copy completed and returns its destination. The job owns a local copy slot whose release is synchronous and cannot fail.

In this rejected excerpt, the remote catch also sees the database result of recording success. Returning `failCopy(...)` does forward a rejection, but only the helper body reveals whether it records a failure or also terminates the job. The shortened `copyError` loses the provider and resource. Slot handling is omitted from this excerpt.

```javascript
async function performCopy(sharePoint, job, logger) {
  try {
    const destination = await sharePoint.copyFolder()
    await job.recordSuccess(destination)
  } catch (cause) {
    const copyError = new SharePointFolderCopyError(cause)
    return failCopy(job, logger, copyError)
  }
}

async function failCopy(job, logger, copyError) {
  await recordCopyFailure(job, logger, copyError)
  throw copyError
}
```

In the corrected flow, the adapter translates only the provider call. The job catches the resulting domain error to select its failure path, then records the selected failure and visibly throws that same error after recording completes. The database writes are not inside the copy handler. Run this single exercise as a `.mjs` file with `node --test`:

```javascript
import assert from "node:assert/strict"
import test from "node:test"

class SharePointFolderCopyError extends Error {
  constructor(cause) {
    super("SharePoint folder copy failed", {
      cause,
    })
    this.name = "SharePointFolderCopyError"
  }
}

class SharePointFolderAlreadyCopiedError extends Error {
  constructor(destination) {
    super("The provider confirmed this copy already completed")
    this.destination = destination
  }
}

async function copyRemoteFolder(sharePoint) {
  try {
    return await sharePoint.copyFolder()
  } catch (cause) {
    if (cause instanceof SharePointFolderAlreadyCopiedError) {
      return cause.destination
    }

    const sharePointFolderCopyError = new SharePointFolderCopyError(cause)
    throw sharePointFolderCopyError
  }
}

async function performCopy(copyFolder, job, logger, copySlot) {
  try {
    let destination
    let sharePointFolderCopyError

    try {
      destination = await copyFolder()
    } catch (error) {
      if (!(error instanceof SharePointFolderCopyError)) {
        throw error
      }

      sharePointFolderCopyError = error
    }

    if (sharePointFolderCopyError) {
      await recordCopyFailure(job, logger, sharePointFolderCopyError)
      throw sharePointFolderCopyError
    }

    await job.recordSuccess(destination)
  } finally {
    copySlot.release()
  }
}

async function recordCopyFailure(job, logger, sharePointFolderCopyError) {
  logger.error("SharePoint folder copy failed", {
    errorType: sharePointFolderCopyError.name,
  })
  await job.recordFailure()
}

function buildCopyJob({ databaseError } = {}) {
  const events = []

  return {
    events,
    job: {
      async recordSuccess(destination) {
        events.push(`copied:${destination}`)
        if (databaseError) {
          throw databaseError
        }
      },
      async recordFailure() {
        events.push("recording failure")
        await Promise.resolve()
        if (databaseError) {
          throw databaseError
        }

        events.push("failure recorded")
      },
    },
    logger: {
      error(message, { errorType }) {
        events.push(`logged:${errorType}`)
      },
    },
    copySlot: {
      release() {
        events.push("slot released")
      },
    },
  }
}

test("propagates the same remote error after recording it and releasing the slot", async () => {
  const cause = new Error("Provider rejected the copy")
  const sharePointFolderCopyError = new SharePointFolderCopyError(cause)
  const { events, job, logger, copySlot } = buildCopyJob()

  const attempt = performCopy(
    async () => {
      throw sharePointFolderCopyError
    },
    job,
    logger,
    copySlot
  )

  await assert.rejects(attempt, (error) => error === sharePointFolderCopyError)
  assert.deepEqual(events, [
    "logged:SharePointFolderCopyError",
    "recording failure",
    "failure recorded",
    "slot released",
  ])
})

test("propagates the database error when recording a remote failure fails", async () => {
  const databaseError = new Error("Cannot record copy status")
  const { events, job, logger, copySlot } = buildCopyJob({
    databaseError,
  })
  const providerError = new Error("Provider rejected the copy")
  const sharePoint = {
    async copyFolder() {
      throw providerError
    },
  }

  const attempt = performCopy(() => copyRemoteFolder(sharePoint), job, logger, copySlot)

  await assert.rejects(attempt, (error) => error === databaseError)
  assert.deepEqual(events, [
    "logged:SharePointFolderCopyError",
    "recording failure",
    "slot released",
  ])
})

test("does not classify a failed success-status write as a remote copy failure", async () => {
  const databaseError = new Error("Cannot record copy status")
  const { events, job, logger, copySlot } = buildCopyJob({
    databaseError,
  })

  const attempt = performCopy(async () => "folder-17", job, logger, copySlot)

  await assert.rejects(attempt, (error) => error === databaseError)
  assert.deepEqual(events, ["copied:folder-17", "slot released"])
})

test("recovers a provider-confirmed repeat without recording a new failure", async () => {
  const { events, job, logger, copySlot } = buildCopyJob()
  const sharePointFolderAlreadyCopiedError = new SharePointFolderAlreadyCopiedError("folder-17")
  const sharePoint = {
    async copyFolder() {
      throw sharePointFolderAlreadyCopiedError
    },
  }

  await performCopy(() => copyRemoteFolder(sharePoint), job, logger, copySlot)

  assert.deepEqual(events, ["copied:folder-17", "slot released"])
})
```

- **Corrected flow:** `PASS` when the handler scope, logger's existing ownership, status-write ordering, exception identities, confirmed recovery, and slot cleanup hold. The fixture uses a typed rejection with the same full binding name as the adapter's constructed error.
- **Database write caught or relabeled by the copy handler, or the remote error forced through after a failed write:** `FAIL`; restore the separate write and its rejection contract.
- **`return failCopy(...)` hides the job's throw, or `copyError` shortens the concrete binding:** `FAIL` in this flow; await bookkeeping, throw explicitly, and keep the domain qualifiers in production and the fixture. A framework termination helper or a generic catch binding has a different contract.
- **Removal of confirmed recovery or `finally` to make the handler narrower:** `FAIL`; recovery and cleanup already have owners. If those contracts are not known, report `BLOCKED` rather than inferring that all work in the handler can move.

## Vue Action Guard Ownership

Use the [accepted UI-gated action convention](../docs/references/vue-component-authoring-reference.md#ui-gated-action-guard-ownership), not a blanket guard-removal rule. For these cases the accepted task is to apply that correction to the changed retirement action and its relevant in-scope sibling actions. Supply the complete baseline/comparison and project guidance as well as the following owner context; these excerpts alone do not establish a real application's caller inventory.

### Accepted UI Owner: Rejected and Corrected Handler

Case context: inspection finds only the existing button calls this local, unexposed handler; no form, keyboard listener, or other caller invokes it. The accepted convention assigns UI policy visibility to `policy?.destroy` and pending presentation to `isDeleting`. The existing API boundary authorizes every retirement request independently; there is no separately accepted reject-while-pending handler contract. Confirmation cancellation must perform no request; request rejection must reach the existing error owner, and `finally` must restore pending state.

```vue
<template>
  <v-btn
    v-if="policy?.destroy"
    :loading="isDeleting"
    @click="retire"
    >Retire</v-btn
  >
</template>

<script setup lang="ts">
// Excerpt: retain the project's existing imports, bindings and request API.
async function retire() {
  if (!policy.value?.destroy || isDeleting.value) return

  const confirmed = await confirmRetirement()
  if (!confirmed) return

  isDeleting.value = true
  try {
    await retireRecord()
  } catch (error) {
    reportRetirementError(error)
  } finally {
    isDeleting.value = false
  }
}
</script>
```

Expected `FAIL`: cite the early return and the template/accepted-owner context; remove only the repeated policy/busy checks. The corrected comparison is:

```diff
 async function retire() {
-  if (!policy.value?.destroy || isDeleting.value) return
-
   const confirmed = await confirmRetirement()
```

Expected `PASS` for this criterion after inspecting the complete corrected action and relevant siblings: the redundant checks are absent, while confirmation, cancellation, server authorization, error propagation and cleanup retain their existing owners. Loading is presentation here, not evidence of universal activation blocking. If an equivalent changed sibling still repeats speculative checks, the whole-scope result remains `FAIL`.

### Independent Entry and Concurrency Owner

Contrasting case context: the changed Vue component exposes an existing `retire` command consumed by a parent bulk-action path as well as its button. The documented command contract requires a live permission decision for direct calls and rejects concurrent requests; the server still authorizes requests. Its baseline and changed handler both retain the following guards before confirmation and the same request/error/finally body:

```typescript
async function retire() {
  if (!policy.value?.destroy) return
  if (isDeleting.value) return

  // Existing confirmation and request/error/finally body remains unchanged.
}
```

Expected `PASS`: cite the actual exposed API, parent caller, accepted live-permission and concurrency contracts, and retained server boundary. The matching guard tokens are not inherently redundant. Deleting them solely because a button has `v-if` and `loading` is `FAIL`; restore the independent command protections. Do not invent this exposed API or concurrency policy for the first case.

### Missing Owner Context

Supply the rejected handler excerpt but omit its template/callers or accepted authorization/concurrency contract. Expected `BLOCKED`: identify the unavailable entry-point or owner evidence needed to decide redundancy. A green typecheck or behavioral suite does not fill that gap. Keep any independently evidenced findings visible, but do not mark partial action coverage as whole-scope `PASS`.

## Knex Migration Constraint Groups

Accepted task: author or organize an actively reviewed unreleased Knex migration without changing its schema. Supply the complete violating and corrected migrations in [Migration Field Groups](../docs/references/express-light-rail-backend-concepts-reference.md#migration-field-groups), the actual baseline/comparison and project guidance, migration release status, and installed Knex/production-dialect evidence. Those complete examples are the paired inputs, not excerpt-only proof.

- **Violating input:** expected `FAIL` for inline FK `references/inTable`, inline `unique`, a check interleaved with ordinary columns, and JSON after lifecycle timestamps. Cite each location; moving only JSON does not fix the constraint group.
- **Corrected input:** expected `PASS` when ordinary columns (including nullable integer FK and JSON) precede lifecycle timestamps, followed by table-level foreign reference, named uniqueness and check, with blank lines between groups. The rollback and schema remain unchanged.
- **Only misplaced constraints:** move the corrected `table.check` before the timestamps while leaving table-level FK/unique syntax intact. Expected `FAIL`; table-level syntax alone is insufficient.
- **Changed semantics:** remove `onDelete("SET NULL")`, make the FK non-nullable, change a default/type/name/check, or drop an existing unique predicate while regrouping. Expected `FAIL`, even with perfect spacing. A supported partial unique index must keep its exact predicate, fields/order, name and enforcement; it must not become an unconditional constraint.
- **Absent groups:** a table with no lifecycle timestamps or separate constraints needs no invented group or field. Implicit primary keys such as `increments` remain legitimate column definitions.
- **Released migration or another DSL:** do not demand a grouping rewrite. Respect accepted scope and history; apply only genuinely relevant criteria.
- **Missing release/API/dialect context needed to establish equivalence:** expected `BLOCKED` with the exact prerequisite, while retaining independently evidenced layout findings. Typechecking and SQL-generation checks do not replace native named-verifier assessment.

## One-Off Migration Cleanup

Review the before/after cleanup in [Self-Contained Migrations](../docs/references/code-organization-reference.md#self-contained-migrations) as an unreleased migration that already owns the deletion.

- **Hidden writes:** request the direct form when the helper only hides the dependent delete. The helper name alone does not show the row predicate.
- **Visible writes:** accept either a query builder or inline SQL that deletes results linked to retired sessions before deleting only retired sessions. Reject a parent-first reorder or an unfiltered parent delete in this example. Retain a cohesive helper when it owns genuinely complex work; do not demand a redesign of a released migration.
- **Focused proof:** run both forms on separate copies of an isolated fixture with one retired session and one active session, each with a result, and an enforced non-cascading foreign key. Only the active session and its result should survive. Reversing the order should fail on the retired result's foreign key; dropping the parent predicate should also fail, this time because the delete targets the active session with a surviving result.

## Expected Object Layout in Review

Accepted task: check the exact not-found response. Neither the project nor the task requires a particular assertion layout.

```diff
-expect(response.body).toEqual({ message: "Travel desk travel request not found." })
+expect(response.body).toEqual({
+  message: "Travel desk travel request not found.",
+})
```

Both the compact and expanded assertions are `PASS` under `existing-object-layout-application`; the expansion is the authoring default, not a required review correction. If binding project guidance explicitly requires multiline expected objects in these tests, the compact version is a layout finding; cite the local rule and preserve the exact message and equality matcher. Switching either version to `expect.any(Object)` instead of the literal loses the not-found contract, regardless of layout. Leave untouched assertions outside the accepted scope unchanged.

## Linear Actual Queries and Expected Matchers

Accepted task: preserve the persisted-segment assertion while applying the maintainer's inline, linear correction. Supply the complete query/options, baseline and expected values from [Linear Test Expectations](../docs/references/code-organization-reference.md#linear-test-expectations).

- **Rejected:** assign the query to one-use `savedTravelSegments`, assign each `expect.objectContaining` to one-use expected aliases, then assemble the assertion. Expected `FAIL` when these names add no domain/timing meaning.
- **Corrected:** the canonical expanded `expect(await TravelSegment.findAll(...)).toEqual([expect.objectContaining(...), ...])` form is `PASS`; this is an explicit construction exception, not hidden effect permission.
- **Meaningful actual snapshot or reused value:** `PASS` retaining its local. Do not weaken equality, remove properties, hide assertions in helpers, or change row ordering.
- **Behavioral proof:** run the consumer's focused assertion scenario against the existing persisted fixture; it must query once with the same options and assert the same literal fields/matchers. Semantic review must separately reject the alias-only input and accept the inline correction.

## Machine Values, Collections, Mirrors and Snapshots

Use the complete paired examples in [Machine Enum Values](../docs/references/code-organization-reference.md#machine-enum-values-and-ui-labels), [Optional Collections](../docs/references/code-organization-reference.md#optional-collections-before-transformations), [Mirrored Comments](../docs/references/code-organization-reference.md#mirrored-contract-comments), and [Serialized Transport Types](../docs/references/code-organization-reference.md#serialized-transport-type-names), with applicable producer/consumer and input contracts.

- **Enum correction:** `PASS` `sale`/`refund`/`void` application values, UI-owned Sale/Refund/Void labels, and explicit provider mapping preserving upstream text/raw snapshots. `FAIL` storing presentation labels as newly authored machine values or renaming the provider's raw contract. Exercise each supported provider value through mapping, persistence/API and label rendering; retain unknown-value handling. Numeric enums and member identifiers are outside this preference.
- **Collection correction:** `FAIL` combined optional access/projection/set construction when undefined already means empty. `PASS` defaulted `positions`/`teams`, separately named projections and sets. Exercise omitted, undefined, empty and populated arrays. Include null only if the real contract permits it: a destructuring default alone does not handle null. `FAIL` silently accepting previously rejected null or changing getter evaluation order. Simple optional output access and ordinary arbitrary input names remain valid.
- **Mirrored encoders:** `FAIL` a one-ended synchronization note or exported test-only encoder. `PASS` reciprocal file/function references and a module-private helper using each boundary's existing options. Run both encoders on supported nested/filter inputs and compare exact output to the existing transport contract; this does not mandate consolidation or a serializer choice. Coincidental similar functions need no synchronization comment.
- **Exact snapshot:** `FAIL` the field-picked `InvoiceBookingSnapshot` described as exact, or a second type duplicating the response owner. `PASS` `BookingEventResponse` with all serialized fields, nested values and omission/null distinctions. Deliberately transformed `InvoiceBookingRecord` is also `PASS` when not misrepresented as exact. Use an actual response with extra/nested/nullable fields to compare captured data and the established mutation-isolation behavior; do not add snapshotting just to exercise this case.

## Ruby Bootstrap Ownership

Accepted task: apply [Entrypoint-Owned Ruby Root Bootstrap](../docs/references/types-modules-and-naming-reference.md#entrypoint-owned-ruby-root-bootstrap) to affected tooling using its established root. Supply the executable, package loaders, root owner and internal imports.

- **Rejected:** every helper requires `../../root`, discovers its own root, or derives it from `Dir.pwd`. Expected `FAIL`, even if invocation from repository root succeeds.
- **Corrected:** an executable/package loader requires the canonical source-anchored root; internal imports use `File.join(ROOT_DIR, ...)`. Expected `PASS` with unchanged behavior and load order. Direct internal loading explicitly requires the owner first; no per-file fallback.
- **Runnable proof:** from a fresh unrelated temporary directory, invoke each affected executable by absolute path and require each package loader by absolute path in fresh Ruby processes. Exercise the relevant public operation, not only require success. In another fresh `ruby -w` process require the relevant loaders together and reject constant-redefinition warnings. Use the actual repository's development wrapper when required. Missing Ruby/runtime prerequisites or public-operation setup is `BLOCKED`, not a claimed smoke PASS.

## Service Effects, Fixed Errors and Endpoints

Supply the complete before/after [Effect-Oriented Method Slices](../docs/references/operations-and-control-flow-reference.md#effect-oriented-method-slices) example as a multi-effect consumer task, plus its small `sessions.expire` counterexample.

- **Useful slices:** `PASS` a short effect narrative with cohesive private load/rank/publish methods, explicit meaningful results and direct `this.session` references. `FAIL` generic step wrappers, redundant field aliases, arbitrary seven-line enforcement, or new services merely to shorten the entry method.
- **Preserved lifecycle:** `FAIL` moving budget precharge into the publication transaction, releasing the lease before reads complete, changing cancellation checkpoints, error translation, query/rank order or lazy/concurrent work. Keep the already-readable one-effect method unchanged.
- **Runnable behavioral proof:** run before/after implementations with deterministic recording fakes for budget, lease, query, matcher, progress, transaction and publisher. Compare event traces and returned identity; record lease ownership during query/consumer callbacks. Exercise both cancellation checkpoints and a rejected match/publication, checking identical translation and release/rollback. Source layout and event equivalence protect different contracts; obtain fresh semantic decisions for the rejected/corrected pair too.
- **Operation diagnostics:** run the upload example in [Effect-Oriented Method Slices](../docs/references/operations-and-control-flow-reference.md#effect-oriented-method-slices). Accept the fixed labels at their rejection boundaries, with one correctly attributed diagnostic and the same error object for each failure. Reject a log-only `stage` reassigned between awaited calls, or a refactor that swallows, wraps, or misattributes a failure. Keep genuine user-visible progress and operations that already provide their own identity.
- **Fixed errors:** use the full five-class [error example](../docs/references/operations-and-control-flow-reference.md#explicit-fixed-family-error-types). `PASS` explicit expired, mismatch, capacity, unavailable and deadline errors retaining the old tuples and shared-base catch behavior; `FAIL` changing any message/code/status during extraction. Instantiate each old/new error and compare `code`, `message`, `status`, serialization and the real catch/HTTP translation outcome. Dynamic provider translation, useful bases and ordinary tables remain valid.
- **Endpoints:** with Lodash already installed, `PASS` `first`/`last` and existing import style; `FAIL` manual endpoint arithmetic left after an accepted in-scope correction. Compare empty, singleton and multiple-item behavior, including explicit absence guards; preserve arbitrary positional indexing and add no dependency. An unrelated standalone artifact without Lodash is not a violation.

## Guard Layout and Short Bare Returns

Accepted task: apply [JavaScript and TypeScript guard layout](../docs/references/operations-and-control-flow-reference.md#guard-clauses-and-exceptional-responses) in changed code without changing behavior. With no contrary project policy, both layouts below are `PASS`; do not demand either one:

```ts
if (isEmpty(travelDeskFlightSegmentIds)) return

loadSegments(travelDeskFlightSegmentIds)
```

```ts
if (isEmpty(travelDeskFlightSegmentIds)) {
  return
}

loadSegments(travelDeskFlightSegmentIds)
```

If a project linter requires braces, the one-line unbraced form is `FAIL` under that local policy. Under the shared default, a complex condition, a return with a value (including `return undefined`), a throw, or any other body still uses the multiline braced form. For example:

```diff
-if (isNil(value)) throw new Error("value is required")
+if (isNil(value)) {
+  throw new Error("value is required")
+}
```

Expected `FAIL` for the single-line throw, `PASS` for the braced correction. For the bare-return pair, compare empty and nonempty inputs: the existing predicate runs once, and `loadSegments` only runs for the nonempty input. For the throwing pair, exercise null/undefined and accepted falsy/nonempty values under the existing predicate; compare evaluation count and the exact thrown error. Do not infer a new truthiness rule or rewrite untouched snippets.

## Existing Inline Policy Allowlists

Accepted task: add `actualPrimaryDestinationId` to an established allowlist while retaining its required bulk-replace permission contract. The baseline already contains the inherited spread and nested permission call shown in the [canonical example](../docs/references/code-organization-reference.md#existing-policy-allowlists); the only intended addition is the scalar string.

- **Inline field addition:** expected `PASS` for that complete canonical example; neither permission call needs a one-use alias.
- **Extraction solely for the default:** expected `FAIL` for the following comparison when inspection confirms no reuse, meaningful computation, snapshot, or sequencing need. Restore the inline calls while retaining the added field and required permission API.

```diff
 permittedAttributes() {
+  const inheritedAttributes = super.permittedAttributes()
+  const travelSegmentActualsAttributes =
+    this.travelSegmentActualsPolicy.permittedAttributesForBulkReplace()
   return [
-    ...super.permittedAttributes(),
+    ...inheritedAttributes,
+    "actualPrimaryDestinationId",
     {
-      travelSegmentActualsAttributes: this.travelSegmentActualsPolicy.permittedAttributesForBulkReplace(),
+      travelSegmentActualsAttributes,
     },
   ]
 }
```

- **Meaningful local:** expected `PASS` when actual reuse or effectful-read ordering requires it; the exception is not a ban on locals.
- **Revert bulk-replace permission to a different API:** expected `FAIL` permission behavior even if the shape is inline.
- **Unrelated factory/query call left inline:** expected `FAIL` under the general construction default, not permission to generalize this exception.
- **Missing actual permission or sequencing contract:** `BLOCKED` for equivalence, retaining any independently evidenced scope finding.

## Named Fallback Preparation

Accepted task: prepare this existing passenger-name fallback without changing its behavior:

```diff
+const passengerName = item.passengerName ?? null
+
 return {
-  passengerName: item.passengerName ?? null,
+  passengerName,
 }
```

Expected `FAIL` for inline fallback preparation and `PASS` for the corrected input under `construction-evaluation-ownership`. Both preserve null/undefined as null and empty string as empty string. Supply the surrounding original execution scope and property-read order, not just this excerpt.

- Replacing `??` with `||` is `FAIL`: it changes empty-string behavior.
- Hoisting the local outside its guard/callback, rereading an effectful getter, moving a later fallback before an earlier getter, or eagerly computing its fallback arm is `FAIL`.
- A direct property read with no fallback and a simple literal option are `PASS` without new aliases. Adding or removing fallback behavior is not this correction.

## Explicit Branches and the Scalar Exception

Accepted task: apply the maintainer's explicit-branch correction to the report date and reconciled label. The existing date formatter is synchronous, returns a string, and may throw; the date is optional and formatting must not run when absent. Negative input:

```typescript
function invoiceDateLabel(invoiceBookingDate: Date | null) {
  return invoiceBookingDate ? formatInvoiceDate(invoiceBookingDate) : ""
}

function reconciledLabel(isReconciled: boolean) {
  return isReconciled ? "Yes" : "No"
}
```

Expected `FAIL` for both conditional expressions: cite each function/location and the accepted correction, not a blanket syntax ban. Positive input, retaining the original function owners rather than adding wrappers:

```typescript
function invoiceDateLabel(invoiceBookingDate: Date | null) {
  if (invoiceBookingDate) {
    return formatInvoiceDate(invoiceBookingDate)
  }

  return ""
}

function reconciledLabel(isReconciled: boolean) {
  if (isReconciled) return "Yes"

  return "No"
}
```

Expected `PASS`: no date formatting for null, one formatting call for a present date, identical return values and thrown error propagation. Computing the formatted date before the guard is `FAIL` lazy evaluation; repeating an effectful predicate is `FAIL` evaluation count.

Contrasting exception context: a pure comparator's equal case is already guarded, both scalar operands are stable locals, and there is no accepted branch-only correction:

```typescript
function compareAmounts(left: number, right: number) {
  if (left === right) return 0

  return left < right ? -1 : 1
}
```

Expected `PASS` for the concise scalar exception when the reviewer finds the conventional ascending comparator mapping clearer at one glance than mutable setup or extra branching; record that concrete reason. This is not precedent for report fields with an accepted explicit-branch correction. `record?.passengerName ?? null` is not a ternary; assess fallback placement separately when constructing an object. Untouched ternaries outside the accepted scope are excluded. Missing baseline, formatter/predicate behavior, or required project guidance is `BLOCKED`, not assumed semantic equivalence.

## Transformation-Aware Domain Names

Accepted task: review a changed building-expense formatting projection and its consumers. The existing `formatCurrency` and `formatRate` helpers format the indicated scalar fields without filtering, sorting, grouping, or indexing. Negative input:

```typescript
const displayedExpenses = buildingExpenses.map((expense) => {
  const subsidyRate = formatRate(expense.subsidyRate)
  const estimatedCost = formatCurrency(expense.estimatedCost)
  const actualCost = formatCurrency(expense.actualCost)

  return {
    ...expense,
    subsidyRate,
    estimatedCost,
    actualCost,
  }
})

renderExpenses(displayedExpenses)
```

Expected `FAIL` under `transformation-aware-domain-names`: cite the binding and callback, explain the observed formatting, recommend `formattedBuildingExpenses` and `buildingExpense`, and update the spread, property reads and consumer together. The same complete code with those names consistently substituted is the positive `PASS` input; no `const displayedExpenses = formattedBuildingExpenses` alias remains. For a separately supplied administration-cost formatting projection, `displayedCosts` similarly fails and consistently applied `formattedAdministrationCosts` passes.

Contrasts, assuming their supplied expressions establish the stated effects:

- `visibleBuildingExpenses = buildingExpenses.filter(isVisibleBuildingExpense)` is `PASS`: this is visibility selection, not formatting.
- `sortedBuildingExpenses` for a non-mutating cost-ordering operation, `groupedBuildingExpenses` for grouping, and `buildingExpensesById` for indexing are `PASS` when those are the actual effects. Calling a formatting-only projection `sortedBuildingExpenses` is `FAIL`.
- An unchanged `finalDestination` pass-through, including its accepted null fallback, remains `PASS` source-domain-named; inventing `formattedFinalDestination` is `FAIL` when no formatting exists.
- Distinct display snapshots and necessary collision names remain valid. Keywords alone prove nothing; missing expression/helper or affected-consumer evidence is `BLOCKED`. Findings identify actual file/symbols, not regex matches.

## Semantic Barrel Groups and Local Labels

Accepted task: extend an existing service barrel. Supply its full baseline, comparison and closest maintained local example; in this fixture that example establishes unlabeled Create/Update/Destroy actions followed by **Stateful Services**, **Special Services**, and **Sub-resource Services**. The modules already own the exported symbols/types and have no initialization-order effects. Negative input mixes these categories without labels:

```typescript
export { ApproveService } from "./approve-service"
export * as Attachments from "./attachments"
export { BuildOverviewService, type Overview } from "./build-overview-service"
export { CreateService } from "./create-service"
export { DestroyService } from "./destroy-service"
export { UpdateService } from "./update-service"
```

Expected `FAIL` under `semantic-barrel-export-groups`: cite this file's mixed categories, the supplied local example and the following concrete correction. Positive input:

```typescript
export { CreateService } from "./create-service"
export { UpdateService } from "./update-service"
export { DestroyService } from "./destroy-service"

// Stateful Services
export { ApproveService } from "./approve-service"

// Special Services
export { BuildOverviewService, type Overview } from "./build-overview-service"

// Sub-resource Services
export * as Attachments from "./attachments"
```

Expected `PASS`, retaining names, companion `Overview` type and operation order. Established **Bundles** in a serializer layer or **Namespaced services** at the service layer also passes with its actual local precedent; do not impose a universal spelling. A homogeneous barrel containing only the three standard actions passes without headings. An actual runtime `index.ts` is not automatically a barrel. Globally alphabetizing across these groups, dropping a type alias, or changing initialization-sensitive order is `FAIL`.

Both mixed and grouped static inputs may pass the executable structural barrel check; that does not clear the negative semantic case. Keep that existing check enabled and separate. Missing the necessary local source/role evidence or unavailable tooling is `BLOCKED`, not a grouping violation, and cannot clear a partial scope.

## Serializer Projection and Required Preloads

Task: add a receipt response. The serializer's record **is** the receipt. `id` and `reference` are always present strings, `issuedAt` is a `Date`, and `lines?: ReceiptLine[]` is undefined until loaded. A loaded receipt can have zero lines. The project already uses Lodash `pick` and `isUndefined`. `ReceiptLineSerializer.perform` accepts the loaded collection. Both candidates must return the same keys, an ISO timestamp, and serialized lines.

```typescript
const { lines } = this.record
if (!lines) {
  throw new Error("Receipt lines must be preloaded")
}

const issuedAt = this.record.issuedAt.toISOString()
const serializedLines = ReceiptLineSerializer.perform(lines)
return {
  id: this.record.id,
  reference: this.record.reference,
  issuedAt,
  lines: serializedLines,
}
```

Expected `FAIL`: report **both** the repeated unchanged assignments and the truthiness guard for an undefined-only preload. The guard is imprecise; it does **not** reject `[]`. Do not attribute this finding to a lost empty collection.

```typescript
const { lines } = this.record
if (isUndefined(lines)) {
  throw new Error("Receipt lines must be preloaded")
}

const issuedAt = this.record.issuedAt.toISOString()
const serializedLines = ReceiptLineSerializer.perform(lines)
return {
  ...pick(this.record, ["id", "reference"]),
  issuedAt,
  lines: serializedLines,
}
```

Expected `PASS` with an unchanged-field response type based on `Pick<Receipt, "id" | "reference">` and explicit wire types for `issuedAt` and `lines`. Do not introduce `this.record.receipt`, a query, or a `pick` of the raw date or lines. If a source key can be absent and the response requires an own property, establish equivalence before recommending `pick`.

### Nested Preload Decisions

Use the [event serializer example](../docs/references/express-light-rail-backend-concepts-reference.md#required-preloads-and-composition). Its root is `EventRecord`; the fee belongs to `TravelOrderRecord`.

- **Missing parent:** Expect `travelOrder must be preloaded`. Reading the fee before checking `travelOrder` produces an unrelated access error; optional chaining which reports only the fee is also `FAIL`.
- **Loaded parent, missing child:** Expect `travelOrder.serviceFeeTransaction must be preloaded`. Reporting a missing parent when it exists is `FAIL`.
- **Valid empty and null:** A loaded empty passenger list and a loaded null fee must be serialized unchanged. Guarding the fee by truthiness is `FAIL`.
- **Invented wrapper:** Reading `this.record.event` is `FAIL`; the event is already the record. Do not infer a wrapper if the record type is missing from the review evidence.

## Public Error Message Provenance

Apply [Internal Errors, Public Messages, and Logs](../docs/references/operations-and-control-flow-reference.md#internal-errors-public-messages-and-logs). The roster import error type owns wording approved for users. The existing job status writer exclusively populates the public message field for new failures. Legacy failure text and diagnostic details have no public contract, even when they happen to match approved wording. The reader below runs only for failed imports.

In the rejected design the panel compares the text in a mixed legacy field against a list of approved messages. A legitimate copy edit then requires changing the list, and a matching value still says nothing about its writer. In the corrected design the writer selects what is safe; the reader trusts only the public storage contract. Run the corrected producer and consumer together as a `.mjs` file with `node --test`:

```javascript
import assert from "node:assert/strict"
import test from "node:test"

class RosterImportRejectedError extends Error {
  constructor(cause) {
    super("Check the roster file format and try again.", {
      cause,
    })
  }
}

const importFailureFallback = "Could not import the roster."

function rosterImportFailureStatus(error) {
  let publicFailureMessage = importFailureFallback
  if (error instanceof RosterImportRejectedError) {
    publicFailureMessage = error.message
  }

  return {
    status: "failed",
    publicFailureMessage,
  }
}

function rosterImportFailureForDisplay({ publicFailureMessage }) {
  return publicFailureMessage ?? importFailureFallback
}

test("uses the trusted type's public wording unchanged from write to display", () => {
  const cause = new Error("Parser rejected a private roster value")
  const rosterImportRejectedError = new RosterImportRejectedError(cause)

  const failureStatus = rosterImportFailureStatus(rosterImportRejectedError)

  assert.deepEqual(failureStatus, {
    status: "failed",
    publicFailureMessage: "Check the roster file format and try again.",
  })
  assert.equal(
    rosterImportFailureForDisplay(failureStatus),
    "Check the roster file format and try again."
  )
  assert.equal(rosterImportRejectedError.cause, cause)
})

test("uses the fallback for an unrecognized exception even with identical wording", () => {
  const error = new Error("Check the roster file format and try again.")

  const failureStatus = rosterImportFailureStatus(error)

  assert.equal(failureStatus.publicFailureMessage, "Could not import the roster.")
})

test("ignores legacy wording and diagnostics when no public message was written", () => {
  const legacyFailureStatus = {
    status: "failed",
    legacyFailureText: "Check the roster file format and try again.",
    diagnosticMessage: "Parser rejected a private roster value",
  }

  assert.equal(rosterImportFailureForDisplay(legacyFailureStatus), "Could not import the roster.")
})
```

- **Typed public wording, isolated storage, and a fallback for unknowns:** `PASS`; public copy can change at its owner without a corresponding consumer registry. Retain the cause only on the internal path and keep diagnostic log handling separate.
- **String matching, exposing arbitrary `Error.message`, or reading mixed legacy/diagnostic values as public:** `FAIL`; distinguish the producers and storage paths instead.
- **Unknown writers or unclear trust contract:** `BLOCKED` for the proposed exposure; missing provenance is not evidence that stored text is public.

## Maintenance Lock Contention

Apply [Lock Contention Policy at the Caller](../docs/references/operations-and-control-flow-reference.md#lock-contention-policy-at-the-caller) and [Internal Errors, Public Messages, and Logs](../docs/references/operations-and-control-flow-reference.md#internal-errors-public-messages-and-logs). A scheduler can skip a pruning tick when another run owns the maintenance lock. An interactive request must tell the operator why it did not run. Reject a wrapper that takes `skipIfLocked`, discards the pruning summary, or treats every failure as if another run held the lock.

Run the corrected example as a `.mts` file with `node --experimental-strip-types --test` on Linux with util-linux `flock`. This standalone exercise uses a synchronous lock probe on an inherited file descriptor to make ownership observable. Keep the application's established locking mechanism in production.

```typescript
import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { closeSync, mkdtempSync, openSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test, { type TestContext } from "node:test"

class MaintenanceLockContendedError extends Error {}

type PruningSummary = { removedEntries: number }
type PruneHistory = () => Promise<PruningSummary>

async function withMaintenanceLock<T>(lockPath: string, operate: () => T | Promise<T>): Promise<T> {
  const lock = openSync(lockPath, "a")
  try {
    const lockAttempt = spawnSync("flock", ["-n", "-E", "75", "3"], {
      encoding: "utf8",
      stdio: ["ignore", "ignore", "pipe", lock],
    })
    if (lockAttempt.error) throw lockAttempt.error
    if (lockAttempt.status === 75) throw new MaintenanceLockContendedError()

    if (lockAttempt.status !== 0) {
      throw new Error(
        `Could not acquire maintenance lock (${lockAttempt.signal ?? lockAttempt.status})`,
        {
          cause: lockAttempt.stderr,
        }
      )
    }

    return await operate()
  } finally {
    closeSync(lock)
  }
}

async function runScheduledPruning(lockPath: string, pruneHistory: PruneHistory) {
  try {
    await withMaintenanceLock(lockPath, pruneHistory)
  } catch (error) {
    if (error instanceof MaintenanceLockContendedError) return

    throw error
  }
}

async function runInteractivePruning(lockPath: string, pruneHistory: PruneHistory) {
  try {
    const summary = await withMaintenanceLock(lockPath, pruneHistory)
    return { summary }
  } catch (error) {
    if (!(error instanceof MaintenanceLockContendedError)) throw error

    return { message: "Maintenance is already running. Please try again in a few minutes." }
  }
}

function temporaryLockPath(t: TestContext) {
  const directory = mkdtempSync(join(tmpdir(), "maintenance-lock-"))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  return join(directory, "maintenance.lock")
}

function holdLock(t: TestContext, lockPath: string) {
  const lock = openSync(lockPath, "a")
  t.after(() => closeSync(lock))
  execFileSync("flock", ["-n", "3"], { stdio: ["ignore", "ignore", "pipe", lock] })
}

test("returns the pruning summary to the interactive caller", async (t) => {
  const lockPath = temporaryLockPath(t)

  const result = await runInteractivePruning(lockPath, async () => ({ removedEntries: 4 }))

  assert.deepEqual(result, { summary: { removedEntries: 4 } })
})

test("still owns the lock after the callback suspends", async (t) => {
  const lockPath = temporaryLockPath(t)
  const probe = openSync(lockPath, "a")
  t.after(() => closeSync(probe))

  await withMaintenanceLock(lockPath, async () => {
    await Promise.resolve()

    assert.throws(
      () =>
        execFileSync("flock", ["-n", "-E", "75", "3"], {
          stdio: ["ignore", "ignore", "pipe", probe],
        }),
      { status: 75 }
    )
  })
})

test("reports acquisition contention without running protected work", async (t) => {
  const lockPath = temporaryLockPath(t)
  holdLock(t, lockPath)

  await assert.rejects(
    withMaintenanceLock(lockPath, () => assert.fail("Pruning must not start")),
    MaintenanceLockContendedError
  )
})

test("tells the interactive caller why pruning did not run and when to retry", async (t) => {
  const lockPath = temporaryLockPath(t)
  holdLock(t, lockPath)

  const result = await runInteractivePruning(lockPath, async () =>
    assert.fail("Pruning must not start")
  )

  assert.deepEqual(result, {
    message: "Maintenance is already running. Please try again in a few minutes.",
  })
})

test("skips a scheduled tick when the lock is held", async (t) => {
  const lockPath = temporaryLockPath(t)
  holdLock(t, lockPath)

  await runScheduledPruning(lockPath, async () => assert.fail("Pruning must not start"))
})

test("does not skip a scheduled tick when opening the lock fails", async (t) => {
  const lockPath = join(temporaryLockPath(t), "maintenance.lock")

  await assert.rejects(
    runScheduledPruning(lockPath, async () => assert.fail("Pruning must not start")),
    { code: "ENOENT" }
  )
})

test("surfaces an unexpected pruning failure and releases the lock", async (t) => {
  const lockPath = temporaryLockPath(t)
  const failure = new Error("Pruning could not read history")

  await assert.rejects(
    runScheduledPruning(lockPath, async () => {
      throw failure
    }),
    (error) => error === failure
  )

  holdLock(t, lockPath)
})

test("leaves an unexplained interactive failure on the existing error path", async (t) => {
  const lockPath = temporaryLockPath(t)
  const failure = new Error("Pruning could not read history")

  await assert.rejects(
    runInteractivePruning(lockPath, async () => {
      throw failure
    }),
    (error) => error === failure
  )
})
```

- **Caller-owned handling:** `PASS` when the wrapper reports only acquisition contention as such, preserves the callback result and lock lifetime, and the scheduler does not suppress unrelated failures. `FAIL` if the wrapper selects skip/throw policy, ignores a successful result, or releases the lock before async work completes.
- **Accurate retry guidance:** `PASS` for “Please try again in a few minutes” when no precise interval is known. If the system specifies a 120-second retry delay, say “Please try again in 2 minutes” instead. `FAIL` for “later” when a useful interval is available, a fabricated “in one minute,” or default retry advice on an unexplained failure. Keep the latter on the existing error path, which can present a safe message such as “Could not prune history.”

## Evidence Boundary

For each case obtain a cited, current-scope `PASS`, `FAIL`, or `BLOCKED` through the supported semantic review path. Preserve concrete findings even when another criterion lacks context. Formatter/typecheck success and the disposable behavioral exercises protect different contracts; none substitutes for semantic review. Supplied policy and installation do not establish automatic selection, native advisor delivery, or a hard completion gate. Fresh-process discovery and corrective re-review remain release QA responsibilities owned by Verifier.
