# Types, Modules, and Naming

Use these [code organization defaults](code-organization-reference.md) where project conventions leave the decision open.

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

Repeated automatic retries share the original window. Manual recovery and success both clear the deadline, but only manual recovery still needs attention. Keep these writes together at the owner. If other consumers need a guarantee that a particular mode carries required data, expose a tagged union instead; for example, a manual-recovery variant can require a reason. The [retry refresh example](operations-and-control-flow-reference.md#explanatory-comments) shows why a clock value is not the identity of a view across an `await`.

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

Co-locate focused unit tests with the pure policy, parser, or small domain operation they protect. Use a boundary integration test for the adapter contract. Keep request payloads, inputs, and expected output local to each test; intentional duplication is clearer than a helper that hides those facts. Follow [Scenario-Oriented Verification](code-organization-reference.md#scenario-oriented-verification) for persisted-record setup; shared environment mechanics or fixed literal data must not hide scenario inputs. Before a structural move, run the existing behavior check; after the move, rerun the same check and add only the smallest missing behavior test. A folder split that cannot name its owned action or preserve that check should stay a module.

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

The paths and nesting are illustrative, not a required framework or layout. If a project reserves `features` for testing, keep production grouping names distinct using its existing conventions; do not impose a global production namespace or migrate unrelated code. Both styles follow [Scenario-Oriented Verification](code-organization-reference.md#scenario-oriented-verification) for visible outcomes and scenario-local inputs.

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

Add the missing named re-export to the existing `tests/support/index.ts`, following [Library Index Barrels](code-organization-reference.md#library-index-barrels):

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

For choosing provider IDs or names in file and folder requests, see [Provider Addressing for Files and Folders](code-organization-reference.md#provider-addressing-for-files-and-folders).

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

Keep boolean predicate names and model/framework validation names. For example, Sequelize's `validate()` may reject; validation is not required to return a boolean. Name an operation that loads or derives a result for what it provides, even when it can throw. See the [invoice fee selection review](code-organization-reference.md#worked-review-invoice-fee-selection) for the distinctions at one call site.

When a callee accepts an ineligible input and intentionally skips an effect the caller would otherwise expect, name the actual condition: `deleteCachedEntryIfExpired(entry)` makes clear that a fresh entry is left alone. If the caller already says `if (isExpired(entry))`, an ordinary `deleteCachedEntry(entry)` inside the guard is clear. Avoid a vague `maybe` prefix, and do not add a condition to the name merely because the implementation branches or the operation is idempotent. Apply an accepted rename to all affected callers without changing eligibility, effects, or errors; do not extract a helper just to name the guard.

Name conversion helpers for the concrete operation and both source and destination, such as `convertPlacementToReorderRequest`, rather than a destination-only `toReorderRequest`. Apply accepted names to the affected helper and every caller while preserving framework-required names and behavior.

When helpers perform inverse conversion directions, name them as a recognizable symmetric pair using the same directional vocabulary and explicit source/destination names. For example, prefer `convertBackgroundJobIdToRedisJobId` and `convertRedisJobIdToBackgroundJobId` over an unrelated `buildRedisJobId` / `extractBackgroundJobId` pair when those are the actual conversions. Align affected filenames, named/default exports, callers, and mirrored tests together under the existing module-naming convention.

Confirm the paired responsibilities from their actual contracts before renaming: a job-scheduling operation and an ID extractor are not inverse conversions merely because both mention jobs. Symmetry describes the conversion relationship, not identical input/output types or a mathematical, lossless round-trip guarantee. Preserve each direction's accepted values, encoding, validation, errors, and side effects; do not change semantics, add a converter framework, rename third-party/framework APIs, or sweep unrelated code solely to make names symmetric. Stronger project-local naming conventions remain authoritative.

When a background job and its primary service represent the same operation, prefer the same operation vocabulary across those entry points. For example, `SyncSearchIndexJob` delegating to `SyncIndexService` makes their shared action clearer than an unexplained Sync/Reconcile mismatch; resource qualifiers and framework suffixes need not be identical. Prefer the more human-understandable verb when both are accurate. Retain different verbs when they express a real responsibility distinction; this is not a ban on `Reconcile`.

Reserve the `Enqueue` class/operation name or prefix for a job whose responsibility is to fan out into multiple other jobs. Name an ordinary service or single-job scheduling operation for its actual action rather than giving it an `Enqueue` name. This does not prohibit the verb enqueue in prose or an existing private delivery helper such as `enqueueEmailDelivery`.

Apply accepted naming changes only to the affected operation, declarations, callers, and documentation. Preserve resource qualifiers, framework-required names, and durable queued-job identities unless an explicit migration requires changing them; do not introduce compatibility aliases solely for cosmetic consistency or rename unrelated existing code.

Use [UI Navigation Handler Names](#ui-navigation-handler-names) for route changes and [Service Orchestration Readability](operations-and-control-flow-reference.md#service-orchestration-readability) for intention-revealing domain steps.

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
