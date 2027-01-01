# Operations and Control Flow

Use these [code organization defaults](code-organization-reference.md) where project conventions leave the decision open.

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

Do not move validation, duplicate checks, or introduce a wrapper just to change a diagnostic. Preserve the existing validation and failure contracts and apply [Shared Environment Defaults](code-organization-reference.md#shared-environment-defaults) at the configuration layer.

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

Use a shared core base to distinguish deliberate application errors from foreign or unexpected failures, not to mark everything locally recoverable. Keep a base or intermediate class constructible if it represents a complete failure (see `RequestError` in [Public Class Methods Before Private Helpers](code-organization-reference.md#public-class-methods-before-private-helpers)); make it abstract when no valid generic instance exists. Choose concrete types by classification and recovery, not wording or HTTP status: submitting a closed invoice and cancelling a settled one can both throw `InvoiceStateError` with different messages; a 409 payment conflict requiring reconciliation needs distinct identity. Throw the concrete type when an intermediate `InvoiceConflict` only classifies the family. Name the actual failure, not a vague response or unproven vendor source; do not wrap every foreign error. See [Mapping Expected Service Failures](express-light-rail-backend-concepts-reference.md#mapping-expected-service-failures).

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

A class is useful only when it owns meaningful lifecycle state; this does not require a registry class, another initializer framework, or a universal ban on lazy clients and derived-value caches. Preserve legitimate [lazy memoized readers](code-organization-reference.md#lazy-memoized-readers) when boot ownership is not required. Apply this distinction only within requested authoring/review scope; fewer connections alone do not prove faster CI.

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

Keep useful outcomes of the action itself: `const { repairedCount } = await repairIndex()` tells a caller how many entries the repair changed. A boolean can also report the action's own outcome when its meaning is clear. `needsIndexRefresh(status)` is a genuine predicate and `readIndexStatus()` is a status query; neither claims to repair the index. A result object is useful for a real outcome, but wrapping `shouldScheduleRefresh` does not make a separate scheduling decision belong to repair. See [Function Action Names](types-modules-and-naming-reference.md#function-action-names) for the related case where the callee owns the condition for its own effect.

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

Keep implementation helpers private to their owning service (e.g. `ResolveWorkflowIdsService`'s `workflowIdsQuery(sourceIds, sourceType)`, with explicit inputs and unchanged query). Keep independently owned pure functions, shared query definitions, schemas, and domain rules with their owners even with one caller. Do not manufacture a schema abstraction, mandate classes, or move unrelated code by caller count; see [Primary Operations and Local Implementation](code-organization-reference.md#primary-operations-and-local-implementation).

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

**Service names and exports.** Use accurate CRUD-style names for new or revised services (`Update...Service` rather than `Set...Service` for changing existing state), not misleading CRUD names for domain actions. Search-index lifecycle names include `Index` in class and file even inside an index directory (`UpdateIndexService`, `update-index-service.ts`); unrelated operations do not. See [Function Action Names](types-modules-and-naming-reference.md#function-action-names) for job/service vocabulary and `Enqueue` fan-out; names do not change scheduling or delivery ownership.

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

Continuing the [retry example](types-modules-and-naming-reference.md#tagged-unions-for-exclusive-states), each reopening creates a new view instance for the selected job. The refresh uses that instance, not the job ID or retry timestamp, to decide whether its result can still be displayed:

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

The declaration explains why the entire refresh needs an [identity check across the await](code-organization-reference.md#identity-across-awaits); `viewAtStart` and `currentRetryView` make the check readable without inline narration. The cache note belongs at the fetch call because it explains only that request's option.

Ask what a future maintainer could safely change without the comment. Omit “rename the column to preserve its values”: that is what `renameColumn` already does. Why this release needs a separate migration belongs in the PR or commit if useful there. Keep a real ordering constraint that the operation cannot express, such as “Deploy the reader that accepts both names before renaming the column; the still-deployed reader queries the old name.”

For normalized integration attributes, preserve verified remote-column provenance beside the declaration under [Integration Model Contracts](code-organization-reference.md#integration-model-contracts). A concise source reference explains a non-obvious mapping; it should not repeat every unchanged field or speculate about its origin.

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

For a stateful double whose owned baseline the runner does not restore, see [Shared Baseline Owned by Test Support](code-organization-reference.md#shared-baseline-owned-by-test-support).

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

The before excerpt omits the unchanged allowlist for brevity; keep it unchanged in the response. `"  Ada  "` remains `"Ada"`, whitespace-only text remains `""`, `""` remains `""`, and null/undefined remain null. Do not replace this with a truthiness fallback that converts empty strings to null. Keep independently owned shared normalization at its existing owner and unchanged allowlisted fields inline under [Simple Serializer Projections](code-organization-reference.md#simple-serializer-projections). A clear single-use normalization need not become a helper, but calls and fallback values are still prepared in named locals before construction under [Function Calls Before Construction](code-organization-reference.md#function-calls-before-construction). Dedicated associated serializers own their repeated normalization too; a parent does not take over those mappings.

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

Invoke Ruby action services through class-level `SomeAction.call(...)` and implement their instance action entrypoint as `#call`. Compose returned results through named locals under [Explicit Ruby Workflow Results](code-organization-reference.md#explicit-ruby-workflow-results), rather than retaining an action instance solely to invoke `#perform` or `#call`. Integration clients, value objects, and objects that genuinely own a lifecycle retain their useful instance APIs; this is not a ban on ordinary instance methods.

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

Allow cohesive local growth and intentional duplication while a stable common responsibility has not emerged. Use the existing [Organization Tests](code-organization-reference.md#organization-tests), [Domain Discovery Checkpoint](code-organization-reference.md#domain-discovery-checkpoint), and [Component-Owned Support Modules](code-organization-reference.md#component-owned-support-modules) to choose the smallest appropriate owner. A named operation may own a meaningful invariant with one caller; it does not need to become a generalized pattern. Introduce a second narrow shared pattern when current cases demonstrate common meaning, invariants, or lifecycle—not just similar syntax or a fixed reuse count.

Outside a pattern still means inside architectural ownership. Keep feature-specific interaction with its component or specialized reactive lifecycle, pure feature transformations with their concept owner, and business transactions with the service/use case rather than the controller. Do not create a catch-all module for everything that does not fit.

Composition connects owners through their public contracts; it does not move their decisions into the coordinator. Keep persistence policy out of presentation, transport details out of domain decisions, and consumer-specific lifecycle state out of shared resource mechanisms unless the project's architecture explicitly owns them there. Review both sides of each changed handoff for duplicated rules, parallel state ownership, reach-through access, and reversed dependencies. A non-fitting operation may need a narrow local owner, not a new reusable pattern.

For example:

- **Purpose-preserving extension:** an existing `save(attributesOverrides = {})` merges extra update attributes over editable record state after its null guard. Use that capability rather than rejecting a legitimate variation for uniformity.
- **Non-fit:** one editor needs drag previews and cancellation state. Compose its resource composable with component-owned coordination or a specialized interaction composable when a distinct reactive lifecycle warrants one; keep pure placement calculations with their feature owner. Do not add editor modes and callbacks to ordinary resource fetching.
- **Different action, same ownership:** an endpoint needs a workflow update and dependent record creation in one transaction. Give that action an intention-named service operation; a CRUD-template mismatch does not justify putting the transaction in the controller.

Fix genuine shared-contract defects at their owner rather than preserving them through local exceptions. If an accepted requirement changes a domain invariant, revise the model explicitly instead of forcing the new behavior into an inaccurate model. For material boundary decisions, record what fits, what does not, and who owns the remainder in the existing plan or review; do not create another artifact.
