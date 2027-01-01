# Test Factory Traits and Service Shape Workflow

Use when TypeScript tests need reusable persisted relationships, non-persisted API entities, composable HTTP response mocks, or fixtures for provider rejections, including frontend component fixtures.

1. Start with the project's [default test harness](../references/test-alignment-verifier-reference.md#default-test-harness). Read the project’s factory API, installed library/version, and test TypeScript command. Apply [Native Fixture Setup and Semantic Review](#native-fixture-setup-and-semantic-review) when arranging or reviewing associations and preloads.
   Inspect ordinary defaults and existing special-role traits under [Factory Defaults and Role Traits](#factory-defaults-and-role-traits) before writing user setup.
2. Arrange persisted scenario records explicitly inside each test, even when multiple tests use identical attributes. Keep each scenario self-contained; do not move persisted scenario creation into shared `beforeEach` hooks. For environment hooks, see the [scoped fake-clock example](../references/operations-and-control-flow-reference.md#cleanup-necessity).
   For sign-in only, a suite-scoped `beforeEach` may establish the same authentication baseline with a fresh current user per test. Keep actors whose identity, role, relationships, or state affects the result in Arrange. Follow [Scenario-Oriented Verification](../references/code-organization-reference.md#scenario-oriented-verification) for this optional setup and preserve stricter project rules.
   Use the project's factories, not unrelated production services, to arrange data. Service calls remain valid when the service is the subject under test or when writing a feature test. Apply accepted corrections throughout the requested test scope, preserving identities, deletion states, ordering coverage, and explicit preloads.
3. Keep one-off scenario inputs in the test; for homogeneous local generation rather than individually numbered declarations, follow [Scenario-Oriented Verification](../references/code-organization-reference.md#scenario-oriented-verification). For recurring persisted relationship setup, add a named opt-in builder trait to the owning Fishery-style factory; the trait must not change ordinary factory creation.
   For distinct meaningful records, prefer literal factory calls with named attributes or a supported collection API that exposes those attributes, not tuple-destructuring setup loops used only for compression. Preserve fixture values and lifecycle; homogeneous iteration and input/output case tables remain appropriate under the same reference.
   For explicit multi-property records passed individually or in a collection, follow [Diff-Friendly Configuration Layouts](../references/code-organization-reference.md#diff-friendly-configuration-layouts).
   Inline valid single-use literal tables at `describe.each` or `test.each`, following the same reference's actual-value example. Preserve typing, order, titles, callback references, and runtime timing; shared or independently meaningful fixture tables may remain named.
   Use realistic randomized ordinary defaults through existing generators under [Varied Factory Defaults](../references/code-organization-reference.md#varied-factory-defaults); preserve dependent-field invariants and explicit scenario overrides.
4. When component tests repeat complete API response entities, reuse or add a factory in the project's established frontend factory location and library, typed to the frontend API contract. Keep scenario-specific overrides inline at each build call; keep one-off inputs literal when no reusable entity shape is needed. Do not import backend model dependencies or mandate a factory library.
   Before adding a response factory, distinguish a new entity from an existing entity’s [API representations](#api-representations-on-the-owning-factory).
   For configuration and environment fixtures, and for shared API-response infrastructure versus scenario-local response data and mount setup, follow [Scenario-Oriented Verification](../references/code-organization-reference.md#scenario-oriented-verification).
   For Vue mount support, see [Typed Default-Plugin Mount Support](../references/code-organization-reference.md#typed-default-plugin-mount-support) for VTU typing, fresh stateful defaults, caller plugins, and mount options.
   For several mocked HTTP endpoints, use composable single-route or map registration with the same direct-payload contract; preserve existing shared handlers and the configured mock lifecycle. Use separate matcher/response definitions for distinct same-URL queries, keeping deferred responses, failures, and assertions local. See [Composable HTTP GET Routes](../../examples/factory-traits-and-service-shape.md#composable-http-get-routes) for query-aware native registrations and the URL-only helper's limits before inventing a dispatcher or adding a mocking dependency.
   For a typed provider rejection, use the owning error's supported constructor with the scenario's details in Arrange. Preserve the actual rejection shape for generic, plain-data, and deliberately malformed cases. See [Typed Provider Error Fixtures](../../examples/factory-traits-and-service-shape.md#typed-provider-error-fixtures).
5. Keep relationship creation inside the trait; do not use per-test transient flags or `.afterCreate(...)` mutations to simulate a trait.
6. Use fixture-backed tests under their descriptive exported names; do not alias them to generic `test` or `it`. Inspect the active runner configuration before adding mock cleanup, rely on configured cleanup, and add local cleanup only for resources or state it does not cover. Preserve intentional mid-test restoration.
7. For dependency-bundle versus direct-subject imports, including the model-owned constant/enum exception, follow [Project-Root Imports and Paths](../references/types-modules-and-naming-reference.md#project-root-imports-and-paths).
   For integration-model fixtures and their helpers, follow [Integration Factory Ownership](#integration-factory-ownership).
8. Run the focused test and test TypeScript check.

## API Representations on the Owning Factory

Within one test layer, give each domain entity one owning factory. When the API represents the same entity differently for an index, show, or reference response, select that shape through a named, opt-in trait on the owner, such as `userFactory.asIndex().build(...)`. A different entity or integration owner still gets its own factory. Frontend response fixtures do not share a runtime with backend persistence factories.

Use the project's installed factory API to build a fresh value from the owner's defaults and the caller's explicit overrides, then return exactly the fields of the selected API representation. Check both the declared result type and the runtime keys: annotating a full entity with a narrower type does not remove its extra fields. Do not hide a second factory behind the trait, cast away a type mismatch, or change ordinary builds. Preserve the operations the consumer actually uses: a build-only frontend projection needs no persistence method; where creation is supported, preserve its hooks, timing, and persistence. See [API representation examples](../../examples/factory-traits-and-service-shape.md#api-representation-traits).

When API representations have independently defined contracts, give each its own projection even if their fields currently coincide. Build both from the same owning factory, but do not implement an index projection by calling the reference projection. Sharing base defaults and representation-neutral construction is fine. Audit sibling variants within the requested scope against their respective API declarations and actual runtime output, including nested fields, explicit overrides, and the unchanged ordinary build.

## Factory Defaults and Role Traits

Read the owning factory's actual default roles and available named traits first. If `USER` is already the ordinary default, use `userFactory.create()`, not `create({ roles: [User.Roles.USER] })` or a newly invented ordinary-user trait. For a special role already represented by `asTravelDeskUser()`, use `userFactory.asTravelDeskUser().create()` rather than repeating its role array.

When a scenario needs a standard special-role actor and no equivalent trait exists, add a named, opt-in trait to the owning user factory with its existing builder API. The current test can be the first consumer; do not wait for a second test or a prerequisite PR.

Keep scenario-specific role overrides explicit, including one-off combinations. Use the project's role definitions and authorization rules to distinguish a standard actor from a test-specific override. Preserve authorization coverage, exact role membership, factory hooks, persistence, and setup timing; a trait name alone does not prove equivalent behavior. Do not change ordinary factory creation, add a new factory library, or force a default-role trait. See [role setup examples and semantic scenarios](../../examples/factory-traits-and-service-shape.md#ordinary-users-and-special-role-traits).

## Native Fixture Setup and Semantic Review

For commit and final hunk review, assess the selected fixture changes, including removed setup and changed consumers. Stop when the hunks establish the scenario’s behavior. If a changed test relies on an unchanged factory trait, follow that reference at the reviewed revision and admit the material definition or association lines with a pinned supporting range. If the decision depends on a library API, recover evidence matched to its resolved version. Inspect the admitted evidence; finding a filename or passing a test does not establish how the fixture behaves. Unchanged lines support the decision but are not finding targets. If material evidence cannot be admitted, name the missing fact and the decision it prevents; do not certify the whole test.

For an explicitly requested whole-file review, inspect complete changed tests and their invoked setup helpers; trace material callers of changed shared setup. In either scope, where a decision depends on a library's behavior, establish its actual installed package/version and supported API from the target project's dependency resolution and matching documentation, types, or implementation. Do not infer capabilities from a library name or a newer online release. Apply local fixture guidance and check relevant model associations before proposing a graph/include replacement.

Prefer supported native child-graph and include/loading APIs when they express the scenario without losing behavior. A redundant `reloadForIndexSerializer`-style wrapper that hides scenario-specific preloads or ordering is a finding when the installed API already supports that setup. Keep explicit scenario attributes in Arrange. Evaluate child factory calls into descriptive scenario-local variables before the parent payload, then reference those variables in the association array in the deliberate insertion order. Follow [Function Calls Before Construction](../references/code-organization-reference.md#function-calls-before-construction); native API usage does not excuse nested factory calls inside parent objects or arrays.

Compare the original and proposed scenario contracts: exact values and overrides, existing record identities and foreign keys, explicit nulls and deletion states, build versus create persistence, lifecycle timing, insertion order versus loaded/query order, every required preload and nested association, and unchanged actions and assertions. A reload may return fresh model instances: preserve the identity guarantee actually required by the test rather than claiming object-reference equality without API evidence. Do not sort insertion data merely to make loading simpler or drop deterministic secondary ordering.

Legitimate opt-in owning-factory traits and reusable infrastructure remain valid. A reload required after a mutation is not a redundant initial preload; retain it at the point where fresh state is needed. When the installed library lacks an equivalent graph/include capability, retain explicit creation/loading or justified support rather than requiring a different library or inventing an opaque scenario builder. There is no universal factory, helper, or reload ban.

Review [role setup](#factory-defaults-and-role-traits) through the authentication or policy call. Cite the factory defaults, available traits and scenario needs before flagging redundant defaults or inline roles. Keep one-off combinations explicit.

A finance trait explains setup, but `signIn(viewer)` can still hide why access is granted. Use `signIn(financeUser)` when that role decides access, or `canEdit(owner, record)` when ownership matters. Keep `viewer` when any signed-in user can view the page. Leave unrelated bindings alone.

The supplied [fixture contract](../../verifications/test-fixture-api-alignment.json) owns this focused semantic assessment; Verifier owns selection, execution, and reassessment. Each finding must cite the affected test/helper location, governing guidance, the installed API evidence when applicable, and a behavior-preserving correction. When a material prerequisite is missing in the authorized scope, report `BLOCKED` with the exact test scenario, helper, applicable guidance, installed API/version, or association/lifecycle relationship needed. Structural test alignment, assertion counts, typechecking, and behavioral test success do not prove fixture semantics. See the [contrasting fixture examples](../../examples/factory-traits-and-service-shape.md#native-graph-setup-and-preloads).

### Required Fields Derived from Relationships

When an existing relationship determines a required field, derive the field in the factory that owns the applicable persistence path. Keep scenario-defining values in Arrange. Do not ask callers to repeat a value already fixed by the relationship or change production defaults or schema to make a fixture easier to create.

- **Standalone child:** Use the child factory's supported association path to resolve the intended parent. Fill the omitted field from that parent after the association is resolved and before the child is validated or saved. If the caller supplies a foreign key rather than a model instance, verify that the factory resolves that row before deriving from it. Never find or create a substitute parent for an unresolved existing relationship.
- **Child supplied to a parent:** Confirm whether the native graph save runs the child's factory hooks. If it saves the built child directly, derive the omitted field in the parent factory before the child save, once the source relationship is known. Let the native association assign the real parent's foreign key and inverse; don't persist a placeholder parent, guess its key, or rewrite existing children.
- **Explicit and invalid values:** Distinguish an omitted value from an explicit value such as `null`. Preserve meaningful overrides or reject conflicts explicitly when the normal fixture promises a consistent relationship. If native graph creation overwrites the conflicting parent key a test needs to exercise, use an explicit write path that preserves that input and reaches the intended validation. Direct model writes bypass factory hooks and still supply the required fields themselves.

Check the installed lifecycle rather than relying on hook names. If native graph persistence cannot honor these guarantees, create the child explicitly against the saved parent. See [standalone and nested relationship examples](../../examples/factory-traits-and-service-shape.md#required-fields-derived-from-relationships).

## Integration Factory Ownership

Group integration-model factories and integration-specific fixture helpers under that integration's directory in the existing test infrastructure. For example, a project using `api/tests/factories/` can keep:

```text
api/tests/factories/
  index.ts
  travel-authorization-factory.ts
  travel-port-integration/
    index.ts
    air-reservation-segment-factory.ts
```

Here `travelAuthorizationFactory` creates an application-owned model and remains outside the integration namespace; `airReservationSegmentFactory` creates a TravelPort integration model. Integration-specific fixture helpers belong beside the integration factories, not in production integration modules or an unrelated application factory.

Use the project's existing named bundle and barrel convention. In a project using default factory exports and namespace barrels, the integration barrel and test-factory root can expose:

```typescript
// api/tests/factories/travel-port-integration/index.ts
export { default as airReservationSegmentFactory } from "./air-reservation-segment-factory"

// api/tests/factories/index.ts
export * as TravelPortIntegration from "./travel-port-integration"
export { default as travelAuthorizationFactory } from "./travel-authorization-factory"
```

A test directly under `api/tests/` then consumes the appropriate owner:

```typescript
import { TravelPortIntegration, travelAuthorizationFactory } from "./factories"

const segment = await TravelPortIntegration.airReservationSegmentFactory.create()
const travelAuthorization = await travelAuthorizationFactory.create()
```

Keep existing factory/model types and lifecycle semantics. Adapt paths and export syntax to the established bundle convention rather than adding a second convention or factory library. Move affected helper owners, exports, and imports together, removing obsolete flat exports instead of adding compatibility aliases; do not relocate unrelated fixtures.
