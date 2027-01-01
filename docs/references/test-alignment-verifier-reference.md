# Test Alignment Verifier

`marlens-rules:test-alignment` checks changed JavaScript and TypeScript test files against a shared baseline and optional stricter local guidance in the active repository. It reports `PASS`, `FAIL`, or `BLOCKED`; it never changes tests.

## Test Assertion Preflight

Before moving, splitting, or consolidating JavaScript or TypeScript test suites, use [Domain-Oriented Modules and Tests](types-modules-and-naming-reference.md#domain-oriented-modules-and-tests) to identify which implementation owns the protected behavior and which scenarios belong at a public boundary. Do this before editing or judging the move, even if all assertions stay unchanged.

For the JavaScript or TypeScript assertion you're about to write or review:

- Name the observable contract. Keep distinct effects in separate focused scenarios; don't bundle them to meet an assertion count. See [Assertion Quality Requires Review](#assertion-quality-requires-review) for the shared default and controller exception.
- Match returned record collections directly with a complete expected array and partial record matchers when a projection only drops incidental fields. Keep meaningful DOM text or attribute extraction and projections that are themselves the outcome. See [Assertion Quality Requires Review](#assertion-quality-requires-review).
- For one spy delivering an ordered sequence, compare its unprojected call history to the complete inline list of expected arguments. Prefer a native matcher for one call or no call. See [Direct Assertions for One Spy Delivery Sequence](#direct-assertions-for-one-spy-delivery-sequence).
- If setup uses the same spy, clear its recorded calls after setup without resetting its implementation. Keep the transition that made the action possible. See the [earlier-save example](#independent-saves-with-concrete-payloads).
- Assert the contract's arguments, not [incidental framework arguments](#errors-delivered-through-framework-handlers). Preserve the existing runner and its native matchers.

Use only the detail the changed scenario needs. Verification remains a backstop; it doesn't replace this decision.

## Shared Baseline

Every changed test file must meet these rules without a README directive:

- `test-name-when` — `when [condition], [behavior]` test names.
- `arrange-act-assert` — ordered `Arrange`, `Act`, and `Assert` comments; `Arrange` followed by `Act / Assert`, `Act & Assert`, or `Act and Assert` is also accepted when invoking the subject is itself the assertion, as in native promise-error or matcher tests. Preserve the existing supported spelling rather than restyling comments. Do not invent aliases or no-op steps solely to separate those phases.
- `one-direct-expect` — exactly one direct `expect(...)` call in every non-controller test, without local opt-in. Zero and multiple calls fail. Controller tests retain the exception described below; tests using native `node:assert` remain in their existing assertion framework.

Failure evidence identifies the changed test, violated rule, and `shared baseline` as its source. The count rule is a structural requirement, not proof of assertion quality.

Test callback boundaries are parsed as JavaScript or TypeScript using the packaged TypeScript dependency. Both `test(name, callback)` and Node's `test(name, options, callback)` preserve synchronous or async callback phases, including tests with `skip` options. Callback-plus-timeout forms retain their second-argument callback. Regex literals do not hide phase comments or shift reported source locations; each invocation reads the current file before checking its phases.

## Explicit Local Additions

Put supported directives in the nearest `README.md` or `README.mdx` at or above the test file:

```md
<!-- marlens-test-alignment: no-mock-calls -->
<!-- marlens-test-alignment: describe-file-class-method -->
```

- `no-mock-calls` — prefer native call matchers. The check allows a raw `.mock.calls` access only as the direct target of `expect(...).toEqual(...)` or `.toStrictEqual(...)` with a nonempty inline list of argument arrays. It rejects merged, projected, and partial call histories. Whether the permitted shape proves one contract is a semantic decision.
- `describe-file-class-method` — at least three nested `describe` scopes for file, class, and method. Use `<!-- marlens-test-alignment: describe-file-class-method method-optional -->` where source-aligned tests require the source file and subject scopes but do not always need a method scope. A source-path-only or subject-only suite fails either form; source path enclosing subject passes the optional form. The check measures nesting, not whether the titles identify the correct source and subject.

Scope the hierarchy directive to README files above only the tests it governs. In a mixed test tree, place it in the source-aligned subdirectories, not in a README inherited by behavior-oriented feature suites. The provider reads explicit directives, not prose descriptions of suite shape; a baseline-only `PASS` does not establish compliance with a prose-only convention.

The naming, Arrange/Act/Assert, and `one-direct-expect` directives remain accepted in README files, but cannot disable or replace the shared baseline. The assertion-count rule recognizes `it` and `test` callbacks, including `.each`, `.only`, `.skip`, `.concurrent`, and `.fails` variants. Asymmetric matcher factories such as `expect.objectContaining(...)` are not additional direct `expect(...)` calls. Preserve the native `node:assert`, `assert`, or `assert/strict` framework rather than migrating those tests to Jest or Vitest for this rule: a test containing native assertions and no direct `expect` is exempt from the expect count, but other native tests in the file do not exempt an expect-based or assertion-free callback.

## Assertion Quality Requires Review

The shared default is **exactly one `expect` per non-controller test**, proving one observable contract. It is not merely an at-most-one rule or a local opt-in. Independent persistence effects, saves, and other independently meaningful outcomes belong in separate focused tests. Do not hide assertions in Arrange, Act, hooks, or helpers, combine unrelated effects in one expectation, weaken expected payloads, or fabricate summary objects to meet the count.

Use [Meaningful Scenarios and Subject Ownership](#meaningful-scenarios-and-subject-ownership) below. It includes the applicable passage from the authoring standard, so the reviewer needs the consumer’s tests and material setup, not a separate copy of the provider’s guide.

For tests that use doubles, apply [Test Doubles](code-organization-reference.md#test-doubles) to readable binding names, ownership of shared baseline state, and using the dependency's public API to drive behavior. Judge those choices from the test and its support; they are not structural verifier rules.

Apply [Expected Object Layout](code-organization-reference.md#expected-object-layout): multiline is the authoring default, not a reason to flag an equally clear compact expectation. Keep explicit binding project rules, exact values and matcher strength.

Keep readable expected matcher trees inline, including partial matchers inside complete arrays, instead of extracting one-use matcher aliases solely for the construction default. A simple awaited model query may remain directly in `expect(...)` when it observes the actual result once with the required scope/options. Keep meaningful reused values and required sequencing explicit. This is the [Scenario-Oriented Verification](code-organization-reference.md#scenario-oriented-verification) exception, not permission to hide transformations, effects, or independent assertions.

Controller tests are the exception: direct meaningful status and body assertions may remain together to prove the response contract. Prefer a native or meaningful matcher such as [`toHaveHttpResponse`](http-response-matcher-reference.md) when it naturally expresses that contract, but do not force its adoption or replace clear direct controller assertions with a synthetic wrapper. The exception does not justify bundling independent persistence effects.

Controller classification uses an explicit path convention: a `controller/` or `controllers/` directory segment (case-insensitive), or a filename ending `.controller.test.<extension>`, `.controller.spec.<extension>`, `-controller.test.<extension>`, `-controller.spec.<extension>`, `_controller.test.<extension>`, `_controller.spec.<extension>`, `Controller.test.<extension>`, or `Controller.spec.<extension>` with the PascalCase `Controller` suffix. Extensions are the check's supported JavaScript/TypeScript extensions. HTTP usage or a variable named `response` does not classify a test as a controller.

**Attribute findings to the rule that governs the test.** Cite the test and the applicable shared rule separately from any local corroboration or conflict. Read the local passage in context and check that it covers the actual category. For example, a local one-expect rule for service and query tests does not govern a feature test, even when the shared non-controller rule still applies. Do not report the narrower scope as a conflict or cite it as authority for the feature test.

**Separate the count from the scenario.** The number of direct `expect` calls establishes a test-style violation under an applicable count rule; it does not establish how many independent outcomes the test covers or show that application behavior is broken. Recommend a split only when the observable contracts are separable, and name both those contracts and the actions that establish each one. If a stale edit must be rejected and the user must still be able to recover, keep the prior state, intervening change, and rejection in any recovery test that depends on them. Do not replace that test with an ordinary success path or remove meaningful observations to meet the count.

An inline `allow-multiple-expects` directive is not a supported bypass. Do not add equivalent rationale prose or broaden a suppression to evade this policy. Preserve supported, explicitly scoped legacy suppressions and report any genuine conflicting project-local standard truthfully.

**Avoid synthetic bundles.** Trace the fields of a test-built actual object back to their sources. For example, an unsaved textarea value and available actions are separate user-visible outcomes even if both are observed after reopening one dialog. Test the retained text and available actions in separately named scenarios, keeping the causal steps each needs. Do not flag a direct comparison of one naturally structured result merely because it has multiple fields.

```ts
expect({ status: response.status, body: response.body }).toEqual({
  status: 201,
  body: { id: 7, name: "Widget" },
})
```

A real returned object or array is a valid direct assertion target, not a synthetic wrapper:

```typescript
expect(result).toEqual({
  id: 7,
  name: "Widget",
})
```

Likewise, this compares an actual collection contract:

```typescript
expect(records).toEqual([
  {
    id: 7,
  },
])
```

An ORM assertion should compare the actual persisted record using its project-native representation; keep separate persistence effects independently visible.

When a service test already needs to reload a model to check persisted state, reload once on its own line before asserting the field. For an ORM whose reload refreshes the same instance:

```typescript
await workflowStep.reload()
expect(workflowStep.requiredCompletionCount).toBe(2)
```

Alternatively, match the reloaded model directly:

```typescript
await expect(workflowStep.reload()).resolves.toMatchObject({
  requiredCompletionCount: 2,
})
```

These are alternatives for the same assertion after a successful service call. Keep the same record and reload options; do not add a reload to a test that already observes the intended outcome.

When the full expected collection is known, compare the complete returned collection directly rather than wrapping its expected members in `expect.arrayContaining`. Adding `toHaveLength(...)` to the subset assertion is not the preferred replacement: express the complete-result contract in the collection expectation itself. Partial object matchers may still appear inside that complete expected array when incidental record fields are outside the contract:

```typescript
expect(hits).toEqual([
  expect.objectContaining({
    id: 7,
  }),
  expect.objectContaining({
    id: 9,
  }),
])
```

For an established `7`-then-`9` result order, this accepts additional fields on those two records but rejects an unexpected third element, a missing record, or a different member without a separate count assertion. Use the actual result path and supported project matchers.

If `hits.map(({ id }) => id)` only strips incidental record fields to compare those same members, match `hits` directly as above. Preserve membership, cardinality, and any guaranteed order. Do not remove DOM text/attribute extraction needed to observe the UI or a projection when the derived values, rather than record membership, are the asserted contract.

Reserve subset matching for a contract that genuinely permits additional elements. Unspecified ordering alone is not that permission. A reviewer should distinguish complete-result membership/cardinality from partial record-field matching, preserve legitimate subset contracts, and avoid exact matching of unrelated object fields.

In a persistence test, scope the read by **whose rows these are**, not by the outcome the write should have produced. Suppose activating one step should leave its sibling inactive. Even an exact assertion on `where: { workflowId, actionable: true }` passes if the inactive sibling was deleted or another inactive step was inserted. Use the existing persistence read for all steps in that workflow. Here it returns fixture IDs 7 then 9 in its established order:

```typescript
const steps = await readWorkflowSteps(workflowId)

expect(steps).toEqual([
  expect.objectContaining({
    id: 7,
    actionable: true,
  }),
  expect.objectContaining({
    id: 9,
    actionable: false,
  }),
])
```

This does not assert timestamps, inspect other workflows, or prescribe an application sort order. Keep the filter when the filtered query itself is under test or the contract promises only that subset.

Keep native promise-error assertions such as `await expect(operation()).rejects.toThrow("Not authorized")` and web-first browser assertions such as `await expect(page.getByRole("alert")).toHaveText("Saved")`. This is not a mandate to replace every matcher with `toEqual`.

For synchronous exceptions and promise rejections, prefer an independently specified string or regex message matcher over arranged error-object identity or `arrangedError.message`. With Vitest, these are separate scenario assertions:

```typescript
expect(() => parseRecord(invalidInput)).toThrow("Invalid record")
```

Name a service result for the domain value it returns: `updatedWorkflowStep` describes the result even when the test is holding the unawaited promise, whereas `update` can describe a callable, such as a bound model method. Pass the promise to the rejection matcher and await the assertion, not the service call.

This excerpt assumes a workflow step with a recorded completion, so changing its required count is locked:

```typescript
const updatedWorkflowStep = UpdateService.perform(
  workflowStep,
  { requiredCompletionCount: 3 },
  user
)

await expect(updatedWorkflowStep).rejects.toThrow(
  "Undo all completions before changing the required number of completions."
)
```

Both error matchers prove failure as well as the expected message; do not replace them with an unguarded `catch` assertion that passes when nothing throws. Use the active framework's supported equivalent, retaining native `node:assert` rather than migrating it. Preserve additional error-contract checks where required and ordinary identity assertions for non-error contracts.

Preserve transition, race, and rollback setup and scenario identities when reorganizing tests. A coupled invariant is not a general multi-expect exception for non-controller tests. Keep the complete causal sequence in each focused scenario that needs it; assert a real returned or persisted object/collection when it naturally represents the invariant, or use separate tests for distinct observations. Never discard an intervening failure, stale completion, or rollback operation merely to reach one expectation.

### Rollback Without Masking an Early Failure

What would break if only part of the write persisted? For ordinary rejection coverage, name the success and rejection separately: “accepts a valid transfer” and “rejects an invalid account” with `await expect(transfer(...args)).rejects.toThrow(InvalidAccountError)` for the latter. Neither proves rollback.

Test atomicity at the owning operation when a partial save would cause harm. A failed credit must not leave the sender debited. Here the existing harness fails teardown if the armed fault never fired in this run, and the fault can fire only after a successful debit.

```ts
test("a completed transfer debits the sender", async () => {
  const sender = await accountFactory.create({ balance: 100 })
  const recipient = await accountFactory.create({ balance: 0 })

  await transfer(sender.id, recipient.id, 30)

  expect(await readBalance(sender.id)).toBe(70)
})

test("a failed credit rejects the transfer", async () => {
  const sender = await accountFactory.create({ balance: 100 })
  const recipient = await accountFactory.create({ balance: 0 })
  faults.failNextCredit(recipient.id)

  await expect(transfer(sender.id, recipient.id, 30)).rejects.toThrow(CreditError)
})

test("a failed credit rolls back the debit", async () => {
  const sender = await accountFactory.create({ balance: 100 })
  const recipient = await accountFactory.create({ balance: 0 })
  faults.failNextCredit(recipient.id)

  await transfer(sender.id, recipient.id, 30).catch(() => undefined)

  expect(await readBalance(sender.id)).toBe(100)
})
```

Reuse a matching success test, but it cannot rule out an early abort in the faulted run. Without same-run evidence of the post-write fault, an unchanged balance proves nothing about rollback. Prefer a direct failure path or existing harness accounting over per-test flags and conditional teardown.

Throwing on unexpected success and conditionally rethrowing the wrong error in `catch` hides a rejection assertion in Act. Test public rejection separately with a native matcher. For persisted state alone, catch only the operation, not setup or fresh reads. Don't wrap it in a settlement array.

### Direct Assertions for One Spy Delivery Sequence

Prefer a supported native call matcher for a single call or absence. When count and order define one delivery contract, compare a single spy's actual `.mock.calls` directly with the complete expected nested argument list. Keep that list inline instead of mapping the recorded calls or manufacturing a summary. Assert only arguments the delivery contract specifies; if a framework adds incidental arguments, capture just the error through a one-argument adapter as in the next example.

For one shipment operation whose handler contract delivers both statuses in order, this exact comparison catches missing, duplicate, extra, wrong, or out-of-order deliveries:

```typescript
const deliverySpy = vi.fn()
processShipment({ onDelivery: deliverySpy })

expect(deliverySpy.mock.calls).toEqual([["accepted"], ["dispatched"]])
```

Do not combine independently meaningful delivery and audit effects into one assertion:

```typescript
expect([...deliverySpy.mock.calls, ...auditSpy.mock.calls]).toEqual([
  ["accepted"],
  ["dispatched"],
  ["shipment-recorded"],
])
```

Test delivery and audit separately, even if they share the same action. The local structural directive rejects this merge and permits the first form; semantic review also rejects independent effects hidden in a syntactically valid single spy history, such as when the same spy is passed as both the delivery and audit callbacks. A common spy or a single Act does not establish a common contract.

### Errors Delivered Through Framework Handlers

When the framework consumes an action's failure and delivers it through a registered handler, exercise the real action through the framework and capture the delivered errors. Wait for the action's relevant work, then assert the independently expected message or pattern. For a framework-delivered error, use the exercised action or an independent governing contract to establish which error is expected. The test’s own expected literal is not evidence of that contract. If neither source is supplied, identify the missing action or contract rather than passing or failing the test on a guess. Do not manufacture a rejected promise from the captured error, assert only a broad error class, or pin incidental callback arguments such as a component instance or diagnostic label.

For example, this Vue Test Utils and Vitest excerpt assumes `SaveButton` calls a provided `saveBooking` function. Its action turns an upstream failure into the application's save error; Vue delivers that error to `config.errorHandler`:

```typescript
const deliveredErrors: unknown[] = []
const wrapper = mount(SaveButton, {
  global: {
    provide: {
      saveBooking: vi.fn().mockRejectedValue(new Error("Storage unavailable")),
    },
    config: {
      errorHandler(error) {
        deliveredErrors.push(error)
      },
    },
  },
})

await wrapper.get("button").trigger("click")
await flushPromises()

expect(deliveredErrors).toEqual([
  expect.objectContaining({
    message: "Could not save booking.",
  }),
])
```

With a Vitest spy, forward only the error from Vue's handler and compare the full call history. The expected message still comes from the save action's contract, not the upstream rejection:

```typescript
const errorDeliverySpy = vi.fn()
const wrapper = mount(SaveButton, {
  global: {
    provide: {
      saveBooking: vi.fn().mockRejectedValue(new Error("Storage unavailable")),
    },
    config: {
      errorHandler(error) {
        errorDeliverySpy(error)
      },
    },
  },
})

await wrapper.get("button").trigger("click")
await flushPromises()

expect(errorDeliverySpy.mock.calls).toEqual([
  [
    expect.objectContaining({
      message: "Could not save booking.",
    }),
  ],
])
```

Both assertions expect one delivery with the specified message, so missing delivery, duplicate delivery, and a wrong message all fail. Assert the delivery count that the actual contract requires. When the API itself throws or rejects to its caller, keep the native throw or rejection assertion instead. This is authoring and semantic review guidance, not a new automatic syntax check.

### Fixture Creation Order and Application Order

Establish what orders the result, if anything, from the test, the query or operation under test, and applicable project guidance. An unordered SQL query does not guarantee insertion order. When a test proves persisted membership and state, not sequence, prefer a supported exact unordered matcher by default; don't add database or JavaScript sorting solely to normalize the assertion.

When the maintainer explicitly chooses the project's positional fixture convention for incidental persistence order, and the assertion still checks the complete relevant collection, report the possibility of a false failure if retrieval order changes as a non-blocking advisory. Do not fail on that risk alone. If the maintainer already rejected a sort or matcher rewrite, do not repeat it without new evidence. Scope the decision to the affected tests; do not infer it from the use of positional assertions.

Keep an actionable failure when the assertion relies on an ordering contract the operation does not enforce (for example, chronological history or pagination), when the expected order is demonstrably reversed in an actual result, or when the matcher can hide missing, duplicate, or unexpected rows in a complete-result contract. Explain the concrete mismatch and preserve exact coverage in the correction; do not sort an assertion to conceal a broken application sequence. See [contrasting fixture cases](../../examples/test-assertion-focus.md#fixture-creation-order-and-application-order).

### Test Import Placement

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

### Meaningful Scenarios and Subject Ownership

Every authored or modified test file must contain at least one meaningful successful scenario and one meaningful negative scenario for its subject. When two tests are counterparts, exercise the same operation and assert contrasting outcomes of the same contract. For a validator whose entire promise is acceptance or rejection, explicitly check that a meaningful valid input completes successfully and that an invalid input fails with the relevant error. Do not pin an incidental return value or object identity. If the operation promises a result, identity, or side effect, assert that observable on success; merely checking that nothing threw is insufficient. Paired tests need not use identical fixtures or matchers, and this does not require a one-to-one matrix.

Before adding a missing counterpart, check what the subject owns. If a model file only retests Sequelize’s built-in `NotNull` behavior, remove the redundant tests rather than forcing `null` past the type checker. Keep HTTP coverage for omitted and null fields and focused model tests for custom validation or other application behavior.

A rejection-only file can pass with universally broken setup. A test named “positive,” an unrelated token success, or positive coverage only in another file does not establish that the subject can succeed.

Recheck the complete file after removing overlapping tests. For example, deleting a rollback test may leave a bulk-create service with only successful batches. Keep the deletion, but test that the service rejects a mismatched source with a native rejection matcher. Controller coverage doesn't replace that check. If a meaningful service rejection survives, add nothing.

Inspect the complete file and needed subject/setup/helpers, not test names or positive/negative counts. Reuse qualifying scenarios already in that file; do not add redundant tests or an exhaustive matrix. Preserve native assertion frameworks, including `node:assert`. If source or setup needed to establish relevance is missing, report the exact review limitation rather than claim compliance. Authoring and review use this same rule; the [semantic assertion-focus check](test-alignment-verifier-reference.md#semantic-assertion-focus-check) assesses it, not a syntax counter.

For example, a final-destination service file with only missing-departure and missing-arrival rejection tests lacks a successful setup control. Add an independently arranged complete two-leg itinerary and assert the exact final location while retaining both association regressions. The successful result demonstrates usable fixtures; the rejections protect the same subject's invalid-input behavior.

Conversely, a dialog test that submits a valid count and checks the POST needs a meaningful negative if the file has none. In the same file, keep every other required input valid, enter an invalid count, submit through the existing control, and assert that no POST was sent after submission settles. The child input's validator tests do not prove that the dialog withholds the request.

Name the file and `describe` scopes for the subject whose behavior is asserted. Keep concrete setup and literal expectations in each scenario. Share mechanics and genuine invariants, not flag-driven dispatch between workflows. Use the [Naming Test Scenarios rule](../../rules/human-readable-code.md#naming-test-scenarios) to decide when a table is appropriate.

Inspect what each row selects even when the shared body has no conditional. A tuple or named object table may hide independently meaningful permission or completion scenarios by passing flags straight into setup and using the same assertion shape. Name those situations in separate tests with their material setup and expected outcomes. A boolean or object row is not itself a violation: retain a table that varies data for one homogeneous rule.

In a component test table, trace each title substitution into the test body. A label read only by the runner can conceal separate rendering contracts: a file name, a folder path, and a legacy message can all reach the same text matcher by different branches. Identify the label and the separate behaviors, and keep each in its own named test. A retry count used in the title **and** passed to one formatter is an input, not a scenario label. See the [component table regression](../../examples/test-assertion-focus.md#title-only-labels-in-component-test-tables).

The same distinction applies to backend safeguards. In upload recovery, a later page listing the same item ID under another name and a later page listing a different folder with the requested name should both preserve the `409` conflict. Give each safeguard its own named test: one Arrange shows the matching ID and different name; the other shows a different ID, matching name, and folder marker. Keep the expected conflict visible in each test and reuse the fixture infrastructure, not a helper that hides those differences. By contrast, a table of whitespace-only names passed to the same required-name validator varies one input under one contract and can stay parameterized. Decide by whether the fixture and assertion make the safeguard clear, not by row count or a shared status code.

### Default Test Harness

Prefer the project's existing default test harness for ordinary tests. Start with the setup used by neighboring tests of the same kind instead of rebuilding it in each spec.

For example, use the project's [default-plugin mount helper](code-organization-reference.md#typed-default-plugin-mount-support) for a Vue component, its [shared HTTP interception setup](../../examples/factory-traits-and-service-shape.md#composable-http-get-routes) for mocked responses, or its [isolated subprocess harness](#cli-scenario-ownership-and-shared-mechanics) for a CLI command. Keep scenario-specific inputs and overrides in [Arrange](#scenario-inputs-in-arrange): the mount options, response payload, or command arguments that drive the behavior.

Use a lower-level entry point or custom setup when the scenario needs an environment the default cannot express, such as testing what happens when a normally installed plugin is absent. If the project has no default harness for that kind of test, use its normal framework setup; this preference does not require a new helper or migration of existing tests.

### Scenario Inputs in Arrange

Use the saved fixture to connect Arrange to Act: `const event = await eventFactory.create({ status: "pending" })`, then `await processEvent(event.externalId)`. Assert the expected `"processed"` status independently. Don't repeat a made-up ID or substitute the internal key. Use a known absent ID for a missing event, or a literal when the value or malformed input is the scenario.

Keep each test's meaningful Arrange, Act, and Assert visible, rather than moving the same scenario choices behind a helper or flags. Share the harness and other repeated infrastructure where useful. See the [contrasting scenario examples](../../examples/test-assertion-focus.md#meaningful-scenarios-and-independent-ownership).

Keep component mount options and scenario-specific API response setup visible in each test's Arrange section. Use owned or inferred API types; do not add scenario-local mount or response-envelope wrappers that hide inputs or copy response contracts into test-only aliases. Retain shared environment/infrastructure setup, including [typed default-plugin mount support](code-organization-reference.md#typed-default-plugin-mount-support), and established entity factories; build each test's scenario-specific overrides inline. A factory build in Arrange does not justify extracting the mount or response setup.

When authoring, moving, or rewriting a test, trace spreads and shared selectors to their definitions even if Act and Assert stay unchanged. Suppose two report service tests use a module-level report selector and build `options` by spreading shared defaults. Keep each test's selector and branch inputs visible instead:

```typescript
// Arrange in the PDF-without-footer test
const reportId = departureReport.id
const options = { format: "pdf", footer: null }
```

```typescript
// Arrange in the HTML-with-footer test
const reportId = arrivalReport.id
const options = { format: "html", footer: "Prepared for review" }
```

Both tests still call `render(reportId, options)` and retain their existing literal expectations. Share the renderer harness and invariant infrastructure; repeating branch-selecting values does not make them infrastructure.

For a typed provider rejection, use the owning error's supported constructor with the scenario's details in Arrange. Preserve the actual rejection shape for generic, plain-data, and deliberately malformed cases. See [Typed Provider Error Fixtures](../../examples/factory-traits-and-service-shape.md#typed-provider-error-fixtures).

### Names That Identify the Replaced Dependency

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

### CLI Scenario Ownership and Shared Mechanics

**Goal:** Let a reader explain the CLI scenario's starting state, commands, and observable outcome from the test itself. Keep material provider/check declarations, baseline source, post-baseline edits/deletions, paging inputs, and recovery transitions visible in Arrange and the command sequence. A multi-mode fixture that selects those scenarios through flags or hidden defaults obscures ownership even when its options have names.

**Bounded caveat:** Reuse mechanical temporary-directory creation, isolated agent/environment configuration, file writing, Git command execution, subprocess runners, output parsing, and cleanup when their contracts remain clear. A helper may commit the files explicitly arranged by the test; it must not silently choose the baseline or apply later changes. Homogeneous parser/argument-validation cases may share a readable literal table. Neither multiple commands in one causal lifecycle nor multiple native `node:assert` calls is a violation by itself.

Keep direct observations of actual stdout, stderr, exit status, retained errors, and request/state transitions where they establish the scenario. In native assertion suites, preserve meaningful multiple assertions; do not manufacture a summary object to imitate exactly-one-`expect`, hide checks in runner helpers, or fragment one lifecycle into a file per assertion. Preserve per-test storage, environment and cleanup isolation, and shell invocation only where the shell/printed-command contract is being tested. Any file split must follow independently owned CLI behavior and remain discoverable by the project's actual test script, not a line quota.

See the [contrasting CLI fixtures](../../examples/test-assertion-focus.md#cli-scenario-ownership-and-shared-mechanics). They are review inputs, not executed behavior evidence.

### Independent Saves With Concrete Payloads

Before: two independently meaningful saves share one test, and wildcard payloads do not prove either request:

```ts
test("when the worksheet is edited twice, saves both edits", async () => {
  // Arrange
  const worksheetApiPatchSpy = vi.spyOn(worksheetApi, "patch").mockResolvedValue(savedWorksheet)
  const page = await mountWorksheetPage()

  // Act
  await page.save({ hours: 4 })
  await page.save({ hours: 6 })

  // Assert
  expect(worksheetApiPatchSpy).toHaveBeenCalledTimes(2)
  expect(worksheetApiPatchSpy).toHaveBeenNthCalledWith(1, 7, expect.anything())
  expect(worksheetApiPatchSpy).toHaveBeenNthCalledWith(2, 7, expect.anything())
})
```

After: each save has its own API-spy expectation with the concrete request contract. The second test retains the earlier save because it establishes the transition being exercised:

```ts
test("when worksheet hours are first edited, saves the first edit", async () => {
  // Arrange
  const worksheetApiPatchSpy = vi.spyOn(worksheetApi, "patch").mockResolvedValue(savedWorksheet)
  const page = await mountWorksheetPage()

  // Act
  await page.save({ hours: 4 })

  // Assert
  expect(worksheetApiPatchSpy).toHaveBeenCalledExactlyOnceWith(7, { hours: 4 })
})

test("when saved worksheet hours are edited again, saves the new edit", async () => {
  // Arrange
  const worksheetApiPatchSpy = vi.spyOn(worksheetApi, "patch").mockResolvedValue(savedWorksheet)
  const page = await mountWorksheetPage()
  await page.save({ hours: 4 })
  worksheetApiPatchSpy.mockClear()

  // Act
  await page.save({ hours: 6 })

  // Assert
  expect(worksheetApiPatchSpy).toHaveBeenCalledExactlyOnceWith(7, { hours: 6 })
})
```

Use the actual API signature, full relevant payload, and supported runner-native matcher; the example uses Vitest's exact-once matcher. Spy cleanup follows the project's existing isolation setup. Do not replace the concrete payload with `expect.anything()`, a projected call array, or a helper that performs assertions. A scenario-specific earlier operation may establish a transition in Arrange; an assertion may not.

The structural verifier cannot determine semantic focus or whether an object is a real result. Its `PASS` means the configured syntax rules passed, not that assertions are useful. `marlens-rules:test-assertion-focus` is a separate declared agentic review of the same changed-test paths against this guidance and applicable ordinary-language local standards; it uses the existing OMP Verifier consumer and semantic contract, not a syntax-only semantic gate.

In commit and final hunk reviews, assess the entire selected before/after test comparison, including removed expectations and path changes that affect test classification. A new parser test file with fully captured success and rejection scenarios and the actual parser can establish assertion quality. If a removed scenario may have been the only successful control, name the surviving scenario evidence needed to decide that; do not infer that coverage remained or was lost. Judge the supplied changes, not untouched tests. Applicable project guidance is an input, not an additional audit target. A separately requested whole-file review still examines complete changed test files with material setup, helpers and subject code.

For placement of persistence-observation queries beside Assert expectations, follow [Scenario-Oriented Verification](code-organization-reference.md#scenario-oriented-verification). This is authoring guidance, not another structural verifier rule.

## Semantic Assertion-Focus Check

`marlens-rules:test-assertion-focus` applies this shared assertion-quality guidance and applicable ordinary-language local test standards to the supplied test scope. Its automatic path triggers match `test-alignment`, but the checks answer different questions: test-alignment evaluates deterministic naming, phase, shared exactly-one-expect, and explicit local structural additions; assertion-focus assesses whether assertions prove the intended contract without evasion or lost scenario coverage.

Use the [feature-test counterexample](../../examples/test-assertion-focus.md#scope-matched-findings-for-a-feature-test) to distinguish rule attribution, a measured count, and the judgment about which stale-edit and recovery outcomes can be tested separately.

The review must cite the changed test and any governing local guidance. Enforce the shared exactly-one rule for non-controller tests and preserve the explicit controller exception; do not invent a general coupled-invariant exemption. Preserve native promise-error and web-first matchers, real-result object/array comparisons, [direct assertions for one spy delivery sequence](#direct-assertions-for-one-spy-delivery-sequence), and native `node:assert` tests. Inspect needed invoked helpers and relevant scenario context for hidden assertions, weakened payloads, independent effects bundled in calls, and lost transition/race/rollback evidence. A structural `PASS` does not establish semantic quality. When the changed scope, applicable required guidance, or subject/helper context needed to judge a finding is unavailable, report `BLOCKED` with the missing evidence rather than guessing. Unnecessary caller or sibling context is not a prerequisite.

The same check reviews [test dependency groups and direct subject imports](types-modules-and-naming-reference.md#project-root-imports-and-paths). It applies explicit local dependency grouping even when the subject is reached indirectly through a router, without asking for an unused direct import. The structural `test-alignment` check does not enforce this grouping. See the [dependency-group fixture](../../examples/test-assertion-focus.md#local-dependency-groups-without-a-subject-import) for failing, corrected, and no-local-rule cases.

Invoke the check through the supported OMP Verifier interface, for example `/verifier verify marlens-rules:test-assertion-focus`; the installed Verifier's existing semantic review flow captures scope and required context. This declaration adds no executable, natural-language parser, directive, dependency, or advisor. See [Agentic Semantic Verification](rules-and-verifications-reference.md#agentic-semantic-verification) for the shared contract ownership and protocol boundary.

When this provider changes a rubric question or its governing source, run [Reviewing a Changed Provider Criterion](../../examples/test-assertion-focus.md#reviewing-a-changed-provider-criterion) on the shipped evidence before release. This is a provider review step, not an additional consumer verification.

## Scoped Suppression

Use the repository-root `.marlens-verifications.json` only when a bounded legacy path cannot meet the shared contract yet:

```json
{
  "suppressions": [
    {
      "id": "marlens-rules:test-alignment",
      "path": "tests/legacy",
      "reason": "Legacy tests are being migrated separately.",
      "expiresOn": "2026-12-31"
    }
  ]
}
```

`id`, project-relative `path`, and non-empty `reason` are required. `path` is a file or directory, not a glob; use `.` only to suppress the whole project. `expiresOn` is optional and uses `YYYY-MM-DD`.

The verifier includes matching suppressions and their reasons in `PASS` or `FAIL` evidence, with [explicit shortening and complete diagnostics](#large-result-diagnostics) for large scopes. Invalid or expired suppressions return `BLOCKED`; they never silently disable a check.

## Automatic Selection

The manifest's optional path triggers match JavaScript and TypeScript test paths. For a permitted file-based run, OMP Verifier can pass matching project-relative paths through `OMP_VERIFIER_CHANGED_PATHS`. A trigger match does not grant hunk execution. Selection and correction belong to [OMP Verifier](https://github.com/klondikemarlen/omp-verifier); the test policy belongs to this package.

## Diff Scope

Test alignment reads whole selected test files and applicable guidance. It does not support executable `executionScope: "changed-lines"`. On OMP Verifier 1.41.0, commit and final PR hunk review skip an optional match (`SUPPRESSED`) or report an unsuppressed required match as `BLOCKED`. Neither establishes a structural `PASS`. Use [a separate file audit](rules-and-verifications-reference.md#review-scope-and-evidence) for whole-test evidence.

When a compatible legacy or manual file-scoped invocation supplies version 1 `OMP_VERIFIER_PR_SCOPE`, the check limits **finding attribution**, not execution, to eligible head-side locations. If line 1 contains an unchanged violation and the comparison adds a violation on line 2, only line 2 is reported. An explicit whole-file selection in that scope makes both lines eligible for that file, not for other files.

In that attribution mode, replacing a callback’s only assertion with an ordinary statement can introduce a violation even though the test declaration did not change. Compare the callback with its preimage: report the changed replacement when it removes the last assertion, not an incidental body edit in a callback that was already assertion-free.

Without a coordinator PR scope, the standalone or manual check continues to assess every test in each selected file, including legacy callbacks. Record the actual `PASS`, `FAIL`, or `BLOCKED` result. A passing behavioral suite does not establish structural alignment.

In an OMP session launched with `MARLENS_TEST_ALIGNMENT_BASE` set to the actual PR target (the immediate parent branch for a stack), invoke `/verifier verify marlens-rules:test-alignment`. Alternatively, locate the declared check entry in the installed provider and run it from the active project in a terminal:

```bash
env -u OMP_VERIFIER_CHANGED_PATHS -u OMP_VERIFIER_PR_SCOPE \
  MARLENS_TEST_ALIGNMENT_BASE="<actual PR base ref>" \
  node "<installed provider root>/verifications/test-alignment.mjs"
```

Do not run the slash command as a shell executable. Clear both coordinator variables for the manual whole-file check above. `MARLENS_TEST_ALIGNMENT_BASE` compares committed branch changes to the base and also includes current worktree and untracked tests. Without it, the check examines only the current worktree diff against `HEAD` plus untracked tests, so a clean committed branch can miss its PR changes.

The standalone entry prints the same structured result and uses a fail-closed shell contract: `PASS` exits zero; `FAIL` and `BLOCKED` exit nonzero. Its JSON output retains the actual status, evidence, and next check; callers must not reinterpret `BLOCKED` as a structural failure or pass. An unavailable base therefore stops a shell `&&` continuation while preserving its prerequisite evidence. No installed coordinator is needed for this standalone path. Preserve explicit local additions and supported scoped suppressions. If the relevant check or base ref is unavailable, record `BLOCKED` with the exact prerequisite rather than claiming a structural PASS. No matching changed tests means `N/A` for this gate. This is focused pre-merge evidence, not a new runtime completion barrier, advisor cadence, model route, or unrelated hygiene scan.

Coordinator integration needs support for nonzero structured `BLOCKED` results, introduced in OMP Verifier 0.10.9. Upgrade older coordinators before relying on the preserved prerequisite fields.

### Large Result Diagnostics

Default evidence is capped at the coordinator's 4,000-character field limit. Oversized results retain their actual `PASS`, `FAIL`, or `BLOCKED` status and full violation count, show the leading diagnostics, and explicitly disclose shortened evidence. This bounds reporting, not the inspected scope or enforcement.

For complete evidence, run the same installed `verifications/test-alignment.mjs` entry with `--full` from the same project directory. Preserve the source revision, `OMP_VERIFIER_CHANGED_PATHS`, and `OMP_VERIFIER_PR_SCOPE` when reproducing an automatic result, or the chosen `MARLENS_TEST_ALIGNMENT_BASE` for a manual check. `--full` removes the output limit, not the finding boundary: it includes every eligible finding, inspected filename, and suppression. It re-inspects current files and exits zero only for `PASS`; the unbounded output is not coordinator-schema output.

From a source checkout, exercise an installed or unpacked package's standalone CLI by pointing the repository's focused behavioral check at that entrypoint. The maintainer check lives in `scripts/`, which is not part of the installed package:

```bash
MARLENS_TEST_ALIGNMENT_ENTRY="<installed provider root>/verifications/test-alignment.mjs" \
  node scripts/verify-test-alignment.mjs
```

For coordinator integration, start a fresh OMP process in a disposable Git project and run `/verifier verify marlens-rules:test-alignment` with `MARLENS_TEST_ALIGNMENT_BASE` set to a nonexistent ref. Confirm the result remains structured `BLOCKED` with its missing-base evidence. Repeat once with a test containing a real structural violation (`FAIL`), then correct the test and request a fresh evaluation (`PASS`). The standalone CLI contract also requires checking that a shell `&&` continuation is skipped for the missing-base case; the behavioral check above covers this using the installed CLI path when configured. The coordinator must preserve a valid structured `BLOCKED` output even though its process exit is nonzero; a generic process-exit diagnostic is not equivalent evidence.
