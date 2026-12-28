# Cohesive Module Review

## Task

Assess ownership in a touched implementation, including an extension that adds no exports. Apply [Module Decomposition](../docs/references/module-boundary-reference.md#module-decomposition) and the canonical [Implementation File Boundaries](../docs/references/code-organization-reference.md#implementation-file-boundaries), with the consumer's actual conventions. The goal is a readable primary responsibility and safe state ownership, not smaller files at any cost.

## Pinned Consumer Evidence

The example is grounded in `klondikemarlen/omp-verifier` at commit `a7ea28814094d0a5178be6946c292e961614f56f`. It is a source assessment and illustrative decomposition, not a claim that a refactor shipped, a verifier ran, or a runtime bug occurred.

The complete [semantic-evaluations.js](https://github.com/klondikemarlen/omp-verifier/blob/a7ea28814094d0a5178be6946c292e961614f56f/omp-plugin/semantic-evaluations.js#L1-L1116) contains several concrete ownership clusters:

- **Private request storage and concurrency:** cache paths and identities, directory permissions, atomic writes, a per-check lock, retention, and request integrity. [The lock](https://github.com/klondikemarlen/omp-verifier/blob/a7ea28814094d0a5178be6946c292e961614f56f/omp-plugin/semantic-evaluations.js#L115-L164) also reads and rewrites lifecycle diagnostics after executing its callback. Extracting only file operations could accidentally release the lock before the diagnostic update or split a state transition across owners; those are preservation obligations, not evidence of an existing race.
- **Request lifecycle and evidence policy:** capture, freshness checks, automatic delivery-scope reconciliation, reuse, and renewal. [Capture and persistence](https://github.com/klondikemarlen/omp-verifier/blob/a7ea28814094d0a5178be6946c292e961614f56f/omp-plugin/semantic-evaluations.js#L307-L442) bind provider/source hashes, context fingerprints, request identity, and state. This invariant must survive any move; a generic cache helper must not become the owner of evidence-selection policy.
- **Presentation progress and observation:** [page receipts and diagnostics](https://github.com/klondikemarlen/omp-verifier/blob/a7ea28814094d0a5178be6946c292e961614f56f/omp-plugin/semantic-evaluations.js#L819-L935) track delivered views and project privacy-safe progress/timing. The diagnostics operation builds a review page but explicitly does not reconcile scope or approve freshness. A presentation change and a freshness-policy change have different reasons to change; merging their owners risks turning observation into a mutating approval operation.
- **Assessment validation and completion:** [normalization and result construction](https://github.com/klondikemarlen/omp-verifier/blob/a7ea28814094d0a5178be6946c292e961614f56f/omp-plugin/semantic-evaluations.js#L954-L1008) validate status, text, citations, and finding attribution, while [completion](https://github.com/klondikemarlen/omp-verifier/blob/a7ea28814094d0a5178be6946c292e961614f56f/omp-plugin/semantic-evaluations.js#L1010-L1116) gates on page coverage, handles continuation checkpoints, and consumes state. Pure assessment policy can change independently of filesystem locking; separating it must not let rejected assessments consume requests or stale receipts acknowledge a renewed view.

The failure mechanism to flag when extending this mixed owner is responsibility accumulation: storage mechanics, evidence lifecycle, observation/progress projection, and assessment policy are all implementation responsibilities of one file despite private helpers. Their distinct change axes and shared state paths require an explicit ownership decision. Its length and its five exports are not the finding, and multiple lifecycle operations are not inherently wrong.

### Observed Public Relationships

All five exports have runtime consumers, so none should be dismissed as a test-only helper:

| Export                                                                            | Inspected runtime consumer                                                                                                                                                                                     |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `prepareSemanticEvaluation`                                                       | [verifications.js](https://github.com/klondikemarlen/omp-verifier/blob/a7ea28814094d0a5178be6946c292e961614f56f/omp-plugin/verifications.js#L63-L86) prepares agentic checks with selected scope/reuse policy. |
| `readSemanticEvaluation`, `completeSemanticEvaluation`, `readSemanticDiagnostics` | [semantic-commands.js](https://github.com/klondikemarlen/omp-verifier/blob/a7ea28814094d0a5178be6946c292e961614f56f/bin/semantic-commands.js#L48-L121) implements review, evaluate, and diagnostics commands.  |
| `recordSemanticReviewPage`                                                        | [cli-output.js](https://github.com/klondikemarlen/omp-verifier/blob/a7ea28814094d0a5178be6946c292e961614f56f/bin/cli-output.js#L54-L67) records a pending text page only after the output write completes.     |

The evaluator already delegates contract loading, automatic check discovery, delivery scope, finding attribution, context capture/citations, continuation capture, continuation review, and page building to named sibling modules. Their import/export declarations were inspected for the relevant dependency direction; those siblings do not import the evaluator back. That existing decomposition is useful evidence, not proof that the remaining implementation has one owner.

Coverage: all evaluator source, the three runtime caller files above, package import/entrypoint configuration, consumer `AGENTS.md`, direct sibling import/export topology, and repository-wide JavaScript/module import references to the evaluator at the pin. Test import references establish consumers but their full scenarios were not audited here. No unrelated Verifier module behavior, runtime concurrency, or proposed refactor correctness is claimed.

## Contrasting Layouts

These are illustrative end states, not prescribed Verifier filenames or permission to change its API. Preserve the project's flat-module layout when it expresses the same ownership just as clearly.

```text
FAIL: mixed owners, even if every function is short
semantic-evaluations.js  # storage + locks + lifecycle + assessment + presentation

FAIL: smaller files, same entanglement
semantic-evaluations/
  index.js              # export * from every file
  helpers-one.js        # half the original functions; imports helpers-two
  helpers-two.js        # other half; imports helpers-one
  manager.js            # catch-all facade; callers can also mutate raw state

PASS: useful feature API with private semantic owners
semantic-evaluations/
  index.js              # explicit supported lifecycle/progress operations only
  prepare-evaluation.js # prepare operation and its local helpers
  read-evaluation.js    # read/renew operation and its local helpers
  complete-evaluation.js
  record-review-page.js
  read-diagnostics.js
  request-store.js      # internal atomic state/lock/integrity owner
  reconcile-request.js  # internal freshness/renewal owner
  assessment.js         # internal pure assessment policy
```

In the cohesive feature, operations depend on internal owners, never the reverse. A request-store API encloses the full locked read-modify-write and cleanup, rather than exposing a lock handle to every caller. Shared request state retains its existing lifetime; operations do not create their own independent caches. Observation reads without renewing evidence. Page recording preserves the output-before-receipt relationship. Pure assessment validation cannot write state. A public entrypoint lists actual useful operations, not every internal symbol. Tests exercise those operations and observable failures/transitions without making private primitives public.

A legitimate same-invariant multi-function module can remain flat:

```text
reservation-lease.js  # acquireLease, renewLease, releaseLease
```

Those functions can share one lease identity, expiry rule, and lock/cleanup protocol. Keeping that lifecycle together is `PASS` when callers and state transitions support the ownership; scattering it solely to achieve one export per file is not an improvement. An unrelated report formatter added to that module needs its own ownership decision even if no function or file exceeds a size limit.

## Check the Difference

These are proposed semantic QA cases, not recorded verification results. Use the existing `marlens-rules:module-boundary-alignment` contract with complete changed source and material callers/siblings/project guidance.

| Case                                                                                                    | Expected decision and observable evidence                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Extend assessment behavior in the mixed evaluator, keeping exports unchanged and all size checks green  | `FAIL` when source shows the touched file still owns independent storage/lifecycle/presentation/assessment decisions. Cite the touched responsibility and coupling, not line count.                           |
| Split by numbered chunks, export all internals, and introduce mutual imports                            | `FAIL`: cite arbitrary ownership, leaked mutation access, and the dependency cycle; smaller files do not satisfy cohesion.                                                                                    |
| Cohesive feature API with operation owners and internal store/validation ownership                      | `PASS` when inspected callers use only useful operations, dependencies are one-way, state lifetime is unchanged, and locked transitions/cleanup and real error paths remain owned. Layout alone is not proof. |
| Flat acquire/renew/release lease module sharing one invariant                                           | `PASS` with caller/state evidence; no forced folder, barrel, or exactly-one-export quota.                                                                                                                     |
| Existing project-specific entrypoint/layout keeps a cohesive small operation and local helpers together | Preserve that convention and report `PASS` when the actual ownership is clear; do not manufacture extraction.                                                                                                 |
| Only the first evaluator page, export list, or a diff hunk is available                                 | `BLOCKED`: identify missing implementation/state/caller evidence and recover it without dropping changed scope; neither file length nor unchanged exports permits a verdict.                                  |

For a real extraction, focused behavioral proof must additionally observe tampered/stale request rejection, pending-to-complete and checkpoint transitions, invalid-assessment non-consumption, missing-page behavior, receipt timing, diagnostic non-mutation, and lock release after failure where affected. Keep scenario-specific setup and assertions; native `node:assert` is not subject to an exactly-one-`expect` rule. Do not re-pin incidental output to hide a changed lifecycle contract.

### Changed Vue, Test, and Backend Boundaries

Use separate Git changes relative to the fixture's base. Run `omp-verifier automatic --base <fixture-base>` with the candidate provider available. Inspect `reviewRequest.scope.changedPaths` for `marlens-rules:module-boundary-alignment`, not the union of all checks. Then review the captured source to assess ownership; membership in `changedPaths` alone does not make a file an implementation target.

| Fixture Change                                                                                                                                                                                                                                                                                                                               | Automatic Candidates and Assessment                                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Change the parent-scoped submit call in `web/src/pages/InvoiceEdit.vue` and the matching assertion in `web/tests/InvoiceEdit.test.ts`                                                                                                                                                                                                        | Both paths are selected. Review the SFC's submit logic and event bindings as implementation; use the test to corroborate the request behavior.                                                                                                        |
| Make only the SFC change above, with no manual caller context                                                                                                                                                                                                                                                                                | The SFC alone selects the check. Inspect its submit logic and material caller or sibling context.                                                                                                                                                     |
| Move parent routing and authorization across `api/src/routes/invoices.ts`, `api/src/controllers/invoices-controller.ts`, `api/src/policies/invoice-policy.ts`, and `api/src/services/invoices/update-service.ts`. Change ownership of reusable parent linkage in `api/tests/factories/invoice-factory.ts` and update a route test assertion. | All changed JS/TS paths remain candidates. Review the route, controller, policy, service, and factory ownership; treat the changed assertion as evidence of the request behavior. A green test does not establish that the moves preserved ownership. |

### Controller Record Loader Call Sites

Use a fixture where a comparable sibling controller loads a record through a private helper that owns its lookup and preloads, and handles missing records and authorization in each action. Keep the sibling and project guidance available alongside the changed controller and its route callers. Evaluate the changes separately.

| Changed Action                                                                                                                                                                                       | Expected Decision for `controller-record-loader-ownership`                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `show()` calls `loadRecord({ include: [{ association: "steps", attributes: ["id"], separate: true }] })`; the helper forwards the plan to the ORM.                                                   | `FAIL`: cite the action's call and the sibling loader's fixed graph. The action still decides which association to fetch, which fields to select, and how to fetch them. |
| `show()` calls the same `loadRecord(recordId)` as `update()` and `destroy()`. The loader owns the fixed graph, and actions handle missing records and check their respective permissions explicitly. | `PASS`: a record ID is a meaningful input, not a fetch plan. Don't require two leaner loaders solely because some actions don't use all loaded associations.             |
| An authorized recovery action uses `loadArchivedRecord(recordId)`; ordinary actions keep using `loadRecord(recordId)` and cannot see archived records.                                               | `PASS`: the separate path preserves an actual visibility contract rather than optimizing a shared one. Check how the action enforces recovery permission.                |
| An ordinary policy-scoped `index()` supplies filtering, projection, and pagination to its collection query.                                                                                          | No record-loader finding: similar ORM syntax does not establish the same responsibility or require a loader.                                                             |

### Local Resource Builders

Accepted scope: prepare the policy subject for response creation, preserving the action's missing-parent `404` and its authorization and service calls. At WRAP `0755d47e`, the [changed create action](https://github.com/icefoganalytics/wrap/blob/0755d47e3a85cf4135183bb1bfd590b7e92ae5c1/api/src/controllers/workflow-step-responses-controller.ts#L17-L39) builds and attaches the parent inline. The [comparable player create action](https://github.com/icefoganalytics/wrap/blob/0755d47e3a85cf4135183bb1bfd590b7e92ae5c1/api/src/controllers/workflow-step-players-controller.ts#L91-L105) delegates preparation of its policy subject to its [resource builder](https://github.com/icefoganalytics/wrap/blob/0755d47e3a85cf4135183bb1bfd590b7e92ae5c1/api/src/controllers/workflow-step-players-controller.ts#L180-L197). These operations both prepare an unsaved resource with its parent for a create-policy decision. The [local controller guidance](https://github.com/icefoganalytics/wrap/blob/0755d47e3a85cf4135183bb1bfd590b7e92ae5c1/api/src/controllers/README.md#L3-L13) separates HTTP and authorization outcomes from application work.

| Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Expected `established-local-responsibility-boundaries` Result                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The response action constructs and associates the policy subject inline; the comparable player's builder owns those steps.                                                                                                                                                                                                                                                                                                                                 | `FAIL`: cite both changed and sibling locations. Move subject preparation to the response controller's builder, leaving response, policy check, and service delegation in the action.  |
| In the [corrected builder](https://github.com/icefoganalytics/wrap/blob/974c5caad2cb66668f16fa46a9ba2f26a1ea3b27/api/src/controllers/workflow-step-responses-controller.ts#L108-L124), preparation owns construction and association. The [action](https://github.com/icefoganalytics/wrap/blob/974c5caad2cb66668f16fa46a9ba2f26a1ea3b27/api/src/controllers/workflow-step-responses-controller.ts#L17-L39) still returns `404` when the parent is absent. | `PASS`: the builder matches the local responsibility, but unlike the player builder it does not throw for an absent parent. Copying that throw would lose the response action's `404`. |
| Only the added create body is available; the comparable builder cannot be recovered at the reviewed revision.                                                                                                                                                                                                                                                                                                                                              | `BLOCKED`: name the missing sibling implementation. A method name or version from the moving default branch does not prove ownership at the reviewed revision.                         |

In a disposable comparison, keep the sibling unchanged at each head. Supply its exact implementation lines and the governing guidance as evidence, not as additional paths to assess. See [Resource ID Route Parameters](scoped-readability-review.md#resource-id-route-parameters) for the separate nested withdrawal binding in the same consumer.

### Domain Paths at Dependency Use Sites

Give the fixture a root service export `Orders` and a supported `@/services/orders` entry point that exports `CreateService`, `Errors`, and `Items`. Expose `ReserveService` through `Items.Inventory` and `InvalidQuantity` through `Items.Errors`. The item and inventory entry points also expose their immediate members, so every import below resolves without reaching into private code. Evaluate each change against the same base with the service exports and project guidance available.

| Changed Caller                                                                                                                                                                      | Expected Decision for `service-collaborator-ownership`                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Orders controller imports `CreateService` and `Errors` from `@/services/orders` and uses `CreateService.perform(input)` and `Errors.Closed`.                                        | `PASS`: the caller already supplies the domain for both members.                                                                    |
| Orders controller imports `ReserveService` directly from `@/services/orders/items/inventory` and calls `ReserveService.perform(items)`; no other service in the file has that name. | `FAIL`: cite the edited call and the existing `Items.Inventory` public path. Lack of a collision does not make the ownership clear. |
| Orders controller imports `Inventory` directly from `@/services/orders/items` and calls `Inventory.ReserveService.perform(items)`.                                                  | `FAIL`: the existing public `Items` segment is the first distinct owner and is missing from the call.                               |
| Orders controller imports `Items` from `@/services/orders` and calls `Items.Inventory.ReserveService.perform(items)`.                                                               | `PASS`: the call keeps the ownership path from the first distinct segment.                                                          |
| Shipping controller imports `Orders` from `@/services` and calls `Orders.Items.Inventory.ReserveService.perform(items)`.                                                            | `PASS`: the caller supplies no orders context, so `Orders` is the first distinct segment.                                           |
| Orders controller imports `Errors` and `Items` from `@/services/orders` and handles `Errors.Closed` and `Items.Errors.InvalidQuantity`.                                             | `PASS`: the controller keeps the short spelling for its own errors and qualifies item errors, though the two error names differ.    |

### Shared Write Failure Ownership

Review a response insert shared by completion and rejection under the existing `one_response_per_step_actor` uniqueness constraint. In this fixture, the PostgreSQL driver exposes SQLSTATE as `code` and the violated constraint name as `constraint`. Use actual error evidence for the installed driver or ORM in a real review; don't infer the shape from the database alone. Each use case supplies its transaction, and the shared insert has no operation-specific catch:

```js
async function createStepResponse(attributes, transaction) {
  return transaction.insertStepResponse(attributes)
}

async function completeStep(attributes, transaction) {
  try {
    await createStepResponse(attributes, transaction)
  } catch (error) {
    if (error?.code === "23505" && error.constraint === "one_response_per_step_actor") {
      throw new DuplicateStepCompletionError("You have already responded to this step", {
        cause: error,
      })
    }

    throw error
  }

  await transaction.updateCompletionProgress(attributes.stepId)
}

async function rejectStep(attributes, transaction) {
  await createStepResponse(attributes, transaction)
  await transaction.markStepRejected(attributes.stepId)
}
```

Here the callers supply the appropriate response attributes. The named domain error belongs to completion, not the shared insert. The error leaves the transaction for rollback; HTTP mapping happens at the request boundary, not in either use case.

| Change or Scenario                                                                                                                                                        | Expected Decision for `write-failure-ownership`                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The shared insert translates the constraint violation into `DuplicateStepCompletionError`.                                                                                | `FAIL`: rejection inherits completion's interpretation.                                                                                                                                                                                         |
| Completion catches its insert only, using the existing SQLSTATE and specific constraint; rejection keeps its original error.                                              | `PASS` with the producer and both call sites available. A different uniqueness violation, a non-conflict failure, or an error from updating completion progress does not translate. Keep the uniqueness constraint in effect.                   |
| Completion now imports `DUPLICATE_RESPONSE_MESSAGE` from the model and compares the caught error's message. The diff also rewrites the model's diagnostic and exports it. | `FAIL` even though the catch is now in completion. Cite the caller's new import and match and the producer's changed diagnostic/export. If the driver still sends the old wording after a producer copy edit, the same conflict stops matching. |
| The code uses a supported shared constraint identifier (not a message), or matches the existing structured identity without a new import.                                 | `PASS` when changing only diagnostic wording leaves classification unchanged. Do not require deleting legitimate shared invariant constants.                                                                                                    |
| The caller's match is visible, but the supplied source does not establish what the imported value represents or how the error is produced.                                | `BLOCKED` on the producer contract needed to distinguish invariant identity from diagnostic text; do not expand into unrelated dependencies.                                                                                                    |

### Clean Cutover and Public Deprecation

In an invoice total refactor, `invoice-validation-error` only re-exports the shared `ServiceValidationError` as `InvoiceValidationError`. The calculator reaches it through the invoice barrel, and the tests import the forwarding file directly. Both are internal and can move in the same change. The re-export preserves constructor identity. A passing test through the old name does not establish a compatibility requirement.

| Evidence                                                                                                                                                  | Review Decision                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The refactor keeps the legacy file and barrel export to avoid updating those internal consumers.                                                          | Flag the incomplete cutover. Migrate the calculator and tests to the shared owner and remove the forwarding file and obsolete barrel export. Keep the arithmetic and recognized error unchanged. |
| The callers and tests use the shared constructor, and neither the old file nor its invoice re-export remains.                                             | Accept the cutover when the affected behavior is preserved. The shared constructor and its supported imports are not shims.                                                                      |
| A published package supports `LegacyValidationError` until its documented next major release. The deprecated name still resolves to the same constructor. | Accept the temporary public adapter within that window. Migrate internal consumers now and retain the supported public path until the announced removal.                                         |
| An owning barrel exposes the concise `CreationAttributes` type as an intentional part of its API, not as a former name.                                   | Keep the meaningful public alias. The rule applies to obsolete paths, not every export that renames a binding.                                                                                   |
| The comparison shows the forwarding export but omits the public compatibility contract or a material caller needed to decide whether removal is safe.     | Name the missing evidence. Neither require removal nor declare the cutover complete from the alias alone.                                                                                        |

### Sibling Service Through Its Owning Barrel

Run this example with Node v24.14.0 or later. It sets up the project-root `#/` alias using Node's package import map, then starts a new process that resolves the barrel and calls the affected service. The barrel deliberately re-exports `BulkCreateService` first.

```bash
(
  set -eu
  fixture=$(mktemp -d)
  trap 'rm -rf -- "$fixture"' EXIT
  cd "$fixture"
  mkdir -p services/invoice-items

  cat > package.json <<'JSON'
{
  "imports": {
    "#/*": "./*"
  }
}
JSON

  cat > services/invoice-items/index.mjs <<'JS'
export { BulkCreateService } from "./bulk-create-service.mjs"
export { ValidateItemService } from "./validate-item-service.mjs"
JS

  cat > services/invoice-items/bulk-create-service.mjs <<'JS'
import { ValidateItemService } from "#/services/invoice-items/index.mjs"

export class BulkCreateService {
  static perform(amounts) {
    for (const amount of amounts) {
      ValidateItemService.perform(amount)
    }
  }
}
JS

  cat > services/invoice-items/validate-item-service.mjs <<'JS'
export class ValidateItemService {
  static perform(amount) {
    if (amount <= 0) {
      throw new Error("Invoice item amount must be positive")
    }
  }
}
JS

  node --input-type=module <<'JS'
import assert from "node:assert/strict"

import { BulkCreateService } from "#/services/invoice-items/index.mjs"

assert.equal(
  import.meta.resolve("#/services/invoice-items/index.mjs"),
  new URL("./services/invoice-items/index.mjs", import.meta.url).href
)
assert.doesNotThrow(() => BulkCreateService.perform([10, 20]))
assert.throws(() => BulkCreateService.perform([10, 0]), /Invoice item amount must be positive/)
JS
)
```

`BulkCreateService` imports the barrel that re-exports it, but its method runs only after Node finishes evaluating both service modules. The validator does not depend on bulk creation. To see the unsafe variant, add `const validateItem = ValidateItemService.perform` immediately after the import in `bulk-create-service.mjs` in the fixture above and call `validateItem(amount)` inside the method instead. The same fresh-process command then fails while importing the barrel, before any assertion, because `ValidateItemService` has not initialized.
