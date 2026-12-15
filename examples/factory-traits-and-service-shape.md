# Test Fixture and Response Support

## Persisted Factory Relationship

### Task

“Several tests need a workflow a user can access.”

### Without

```ts
const createAccessibleWorkflow = async (user: User) =>
  workflowFactory
    .afterCreate(async (workflow) => {
      await workflowPlayerFactory.create({ workflow, user })
    })
    .create()
```

The helper hides persistence and changes the factory lifecycle for one call site.

### With `agent-test-fixtures`

```ts
await workflowFactory.accessibleBy(user).create()
```

```ts
accessibleBy(user: User) {
  return this.params({}).afterCreate(async (workflow) => {
    await workflowPlayerFactory.create({ workflow, user })
  })
}
```

### Why

The owning factory names and owns the opt-in relationship. Ordinary creation remains unchanged; tests expose the scenario they need.

### Check

Run the project’s factory TypeScript check and the focused endpoint test that requires this relationship.

Source: [`agent-test-fixtures`](../skills/agent-test-fixtures/SKILL.md).

## API Representation Traits

A mention menu needs users as returned by the index endpoint, not full user records. Build the response through the user factory and keep the scenario override at the call site:

```ts
const mentionedUser = userFactory.asIndex().build({
  id: 2,
})
```

The [WRAP user factory](https://github.com/icefoganalytics/wrap/blob/a8a504511f7943f61b800649a196ea4118d78a11/web/tests/factories/user-factory.ts) delegates to the owning Fishery build and picks the fields defined by [`UserAsIndex`](https://github.com/icefoganalytics/wrap/blob/a8a504511f7943f61b800649a196ea4118d78a11/web/src/api/users-api.ts). Both the full and index user share defaults, but the index result omits full-user fields such as `authSubject` and `createdAt`. A return annotation alone would leave those keys on the object.

A separate `userAsIndexFactory` would duplicate the same user owner, even if both factories initially produced correct data. By contrast, a team listed beside a user is a different entity: keep its `teamFactory`, not a user trait. Verify two index builds return fresh objects, explicit overrides survive projection, and an ordinary build after the trait still returns the full user.

In this illustrative Fishery factory, `UserAsIndex` comes from the users index API and `UserAsReference` comes from the workflow API's assignee field. Today both expose `id` and `profile.displayName`, but one endpoint can change without the other. Each trait names its own contract and returns a fresh projection of the base build, not the other trait's output:

```ts
class UserFactory extends Factory<User> {
  asIndex() {
    return {
      build: (overrides?: DeepPartial<User>): UserAsIndex => {
        const user = this.build(overrides)
        return {
          id: user.id,
          profile: { displayName: user.profile.displayName },
        }
      },
    }
  }

  asReference() {
    return {
      build: (overrides?: DeepPartial<User>): UserAsReference => {
        const user = this.build(overrides)
        return {
          id: user.id,
          profile: { displayName: user.profile.displayName },
        }
      },
    }
  }
}
```

In the affected factory and its callers, compare each sibling variant's declared result and exact runtime shape against the API that consumes it. For both variants above, assert the exact object with an overridden `id` and `profile.displayName`; a full build's `authSubject` or nested `profile.timeZone` must not leak into either projection. Also check that successive projected builds do not share objects and that the ordinary build still exposes the full fields. Do not use one projection's result as the expected value for the other.

## Native Graph Setup and Preloads

### Task

“Arrange a serializer scenario with deliberately out-of-order child insertion, explicit nulls, and loaded relationships, without hiding its contract.”

### Without

The [reported serializer helper](https://github.com/icefoganalytics/travel-authorization/blob/98a131b04619a0dcde83af25e55626cc35286326/api/tests/serializers/travel-authorizations/index-serializer.test.ts#L460-L482) reloads `expenses`, `purpose`, `stops.location`, `travelDeskTravelRequest`, `travelSegments.departureLocation`, `travelSegments.arrivalLocation`, and `user`; it orders separately loaded segments by `segmentNumber` then `id`. Its callers create records and then call `reloadForIndexSerializer(travelAuthorization)`. With the reported Factory Shark 2.7.0 capabilities, this hides setup that native graph/include APIs can express. Cite the helper and affected scenario calls, not a blanket objection to reloads.

This attempted native correction still receives a finding:

```ts
const travelAuthorization = await travelAuthorizationFactory.create({
  travelSegments: [
    travelSegmentFactory.build({ segmentNumber: 3, isActual: false }),
    travelSegmentFactory.build({ segmentNumber: 1, isActual: false }),
    travelSegmentFactory.build({ segmentNumber: 2, isActual: false }),
  ],
})
```

Factory calls remain nested in the parent payload. Native API usage alone does not establish readable scenario setup.

### With `agent-test-fixtures`

This Arrange excerpt uses the reported project's existing factories/models and [Factory Shark 2.7.0 child records and includes](https://github.com/klondikemarlen/factory-shark/blob/v2.7.0/README.md#supply-child-records), not a new shared helper or a required library. Resolve the actual installed version and model associations before adapting it:

```ts
// Arrange
const currentUser = await userFactory.create()
const whitehorse = await locationFactory.create({ city: "Whitehorse" })
const vancouver = await locationFactory.create({ city: "Vancouver" })
const toronto = await locationFactory.create({ city: "Toronto" })

const estimatedSegment3 = travelSegmentFactory.build({
  segmentNumber: 3,
  isActual: false,
  departureLocationId: toronto.id,
  arrivalLocationId: whitehorse.id,
})
const estimatedSegment1 = travelSegmentFactory.build({
  segmentNumber: 1,
  isActual: false,
  departureLocationId: whitehorse.id,
  arrivalLocationId: vancouver.id,
})
const estimatedSegment2 = travelSegmentFactory.build({
  segmentNumber: 2,
  isActual: false,
  departureLocationId: vancouver.id,
  arrivalLocationId: toronto.id,
})

const travelAuthorization = await travelAuthorizationFactory
  .include([
    "expenses",
    "purpose",
    { association: "stops", include: ["location"] },
    "travelDeskTravelRequest",
    {
      association: "travelSegments",
      separate: true,
      order: [
        ["segmentNumber", "ASC"],
        ["id", "ASC"],
      ],
      include: ["departureLocation", "arrivalLocation"],
    },
    "user",
  ])
  .create({
    tripTypeEstimate: TravelAuthorization.TripTypes.ROUND_TRIP,
    tripTypeActual: null,
    travelSegments: [estimatedSegment3, estimatedSegment1, estimatedSegment2],
  })

// Act
const result = IndexSerializer.perform(travelAuthorization, currentUser)

// Assert
expect(result.finalDestination).toEqual(
  expect.objectContaining({
    city: "Toronto",
  })
)
```

The named unsaved children are supplied in insertion order `3, 1, 2`; the factory saves them under the new parent. Native loading retains the required query order `1, 2, 3` and secondary `id` order, with the original preloads and explicit `null`. Existing location row identities are reused. Factory Shark preserves supplied child instances while saving; `.include()` loads from the database, so loaded associations need not be those same JavaScript objects. Keep any actual object-reference requirement explicit when deciding whether a replacement fits.

### Valid Contrasts

- A named opt-in trait such as `accessibleBy(user)` above still owns reusable persisted relationship mechanics; it is not a redundant scenario preload wrapper.
- After the action updates related rows, a reload needed to observe fresh persisted state remains valid. An initial `.include()` cannot replace a later reload across a mutation.
- If the installed library lacks equivalent child-graph support or cannot express the required loading/order/lifecycle, retain explicit creation and loading or justified reusable support. Do not migrate libraries to satisfy this example.
- Missing invoked helper code, the actual installed API/version, applicable guidance, or necessary association context is `BLOCKED`, not evidence that all reloads fail or that all native calls pass.

### Semantic Verification Scenarios

Use the supplied `marlens-rules:test-fixture-api-alignment` contract through Verifier's supported final-review path in a fresh OMP process with the released package installed. Record the package/Verifier versions, selected contract ID, complete scenario/helper inputs, actual resolved factory version/API evidence, and review outcome. These are behavioral QA cases, not source-text assertions:

For an explicit correction recheck, use `/verifier verify marlens-rules:test-fixture-api-alignment` or an active project verification requirement invoking the packaged coordinator for the complete current test scope. Continue the resulting semantic request through final review; command admission, `PENDING`, or a silent no-action advisor turn is not `PASS`. Include the original scenario as preservation evidence when assessing a correction.

1. Change a serializer test with the reported redundant preload helper; provide complete tests, helper, local guidance, model associations, and installed Factory Shark 2.7.0 evidence. Confirm selection for the changed test and a final-review `FAIL` citing the helper/caller and fitting graph/include API, even if ordinary tests and structural checks pass.
2. Replace it with native includes but nest child builds in the parent payload. Request a fresh assessment; expect a cited `FAIL` for nested construction, not semantic clearance from native API usage.
3. Extract the child builds into named scenario-local records as above, retaining the original scenario's identities, exact attributes/nulls, insertion/query order, persistence, all preloads, action, and assertions. Request an explicit fresh assessment in a new process; expect `PASS` without relying on a prior assessment.
4. Independently exercise the valid trait, required post-mutation reload, and a library with documented absence of equivalent APIs. Expect `PASS` when the complete scenario contract is preserved, not invented migration findings.
5. Omit required helper code, API/version evidence, guidance, or association/lifecycle context in separate cases; expect `BLOCKED` identifying that missing input. Restore it and assess afresh.
6. Drop a preload, explicit null, foreign-key identity, or ordering tie-breaker from the correction; expect `FAIL` for the actual lost contract. A naming-only fix or passing behavioral/structural checks cannot clear it.

Run the target project's focused tests and test TypeScript check separately. Those results prove their own contracts; they do not prove advisor selection, finding delivery, correction reassessment, or fixture semantics. This package supplies the review standard; Verifier owns execution and its existing completion/reassessment mechanism.

### Required Fields Derived from Relationships

In this example, each `WorkItem` belongs to a `Project` and has a required `workspaceId` copied from that project. `Project` has a Sequelize `hasMany` association named `workItems`, with `WorkItem.project` as its inverse. The factory hooks fill only an omitted `workspaceId`; the title and any explicit overrides still come from the scenario.

With Factory Shark 2.8.0, [`create()` attaches resolved associations and supplied collections before running the factory's `beforeCreate` hooks](https://github.com/klondikemarlen/factory-shark/blob/v2.8.0/src/factory-builder.ts#L65-L85). For a supplied `hasMany` child, [the collection save assigns the saved parent's key and inverse and saves the child model without replaying its factory hooks](https://github.com/klondikemarlen/factory-shark/blob/v2.8.0/src/compatibility/sequelize/supplied-collections.ts#L105-L152).

```ts
const projectFactory = FactoryShark.define(Project, ({ associate, beforeCreate }) => {
  associate("workspace", workspaceFactory)

  beforeCreate((project) => {
    for (const workItem of project.workItems ?? []) {
      if (workItem.isNewRecord && workItem.workspaceId === undefined) {
        workItem.workspaceId = project.workspaceId
      }
    }
  })

  return {}
})

const workItemFactory = FactoryShark.define(WorkItem, ({ associate, beforeCreate }) => {
  associate("project", projectFactory)

  beforeCreate((workItem) => {
    if (workItem.workspaceId === undefined && workItem.project !== undefined) {
      workItem.workspaceId = workItem.project.workspaceId
    }
  })

  return {}
})
```

```ts
// Standalone: reuse the existing parent, without restating its workspace.
const inventoryCheck = await workItemFactory.create({
  project: savedProject,
  title: "Check inventory",
})

// Nested: build the named child without saving it or giving it a parent key.
const packingList = workItemFactory.build({ title: "Review packing list" })
const shippingProject = await projectFactory.create({
  workspace: savedWorkspace,
  workItems: [packingList],
})
```

After persistence, `inventoryCheck.projectId` is `savedProject.id` and `inventoryCheck.workspaceId` is `savedProject.workspaceId`. The nested `packingList` instead belongs to `shippingProject`: its saved `projectId` is `shippingProject.id` and its `workspaceId` is `savedWorkspace.id`. Any unsaved project built as the child's association placeholder is replaced by `shippingProject`, not inserted.

Do not use the nested graph to arrange an intentionally wrong `projectId`: this native path replaces the child's parent key. For example, a test of mismatched workspaces can pass `{ projectId: savedProject.id, workspaceId: otherWorkspace.id, title: "Check inventory" }` to the operation under test. If writing directly with `WorkItem.create(...)`, provide those values explicitly; the model path does not derive a missing `workspaceId`. An explicit invalid `workspaceId`, including `null` when the test reaches validation with it, must not be converted into a valid default.

## Composable HTTP GET Routes

### Task

“Several endpoints contribute to one scenario. Register their responses independently without hiding the fixtures, query decisions, or real application logic.”

### Without

Each test replaces the entire GET implementation with another URL-dispatch ladder, repeats `{ data: ... }`, and can accidentally discard shared configuration/authentication mocks.

### With `agent-test-fixtures`

Use the project's existing interception layer first. These equivalent Arrange excerpts illustrate payload callbacks, not an MSSRT runtime API or a required dependency:

```ts
mockHttpGetRoute("/api/widgets", () => ({
  widgets: [{ id: 7, name: "Compass" }],
  totalCount: 1,
}))
mockHttpGetRoute("/api/fiscal-periods", () => ({
  fiscalPeriods: [{ id: 3, name: "2026" }],
  totalCount: 1,
}))
```

```ts
mockHttpGetRoutes({
  "/api/widgets": () => ({
    widgets: [{ id: 7, name: "Compass" }],
    totalCount: 1,
  }),
  "/api/fiscal-periods": () => ({
    fiscalPeriods: [{ id: 3, name: "2026" }],
    totalCount: 1,
  }),
})
```

The two forms can also be mixed in one test. Keep entity factory builds, mount options, actions, and visible-result assertions beside that test; keep real loaders/composables in the exercised path.

### Loading Server-Backed Fixtures

Suppose a document editor's normal load publishes both `record` and `canEdit`, and the editor exposes `draftTitle` as a writable user input. This Arrange shortcut only publishes the record:

```ts
const document = buildDocument({ id: 7, title: "Agenda" })
const editor = useDocumentEditor()
editor.record.value = document
```

Keep the real editor and arrange the server response instead:

```ts
const document = buildDocument({ id: 7, title: "Agenda" })
mockHttpGetRoute(`/api/documents/${document.id}`, () => ({
  document,
  canEdit: true,
}))

const editor = useDocumentEditor()
await editor.load(document.id)
```

Now the editor runs its actual initialization, so an editing scenario starts with both the loaded record and its edit permission. `editor.draftTitle.value = "Revised agenda"` is a supported user edit, not a substitute for loading the record. If the subject is a wrapper that intentionally doubles `useDocumentEditor`, supply its public contract in the double; this example does not make that wrapper responsible for testing hydration.

### Small Axios-Method Mock Example

For a project already mocking its Axios client's methods with Vitest, put this support beside the existing client mock. The runner's setup must mock `@/api/http-client` before importing consumers. Adapt that path to the existing project; do not install a second mock owner.

```ts
import type { AxiosRequestConfig } from "axios"
import { vi } from "vitest"

import httpClient from "@/api/http-client"

type HttpGetRouteHandler = (config: AxiosRequestConfig | undefined) => unknown

export function mockHttpGetRoute(url: string, handler: HttpGetRouteHandler) {
  mockHttpGetRoutes({ [url]: handler })
}

export function mockHttpGetRoutes(routes: Record<string, HttpGetRouteHandler>) {
  const getMock = vi.mocked(httpClient.get)
  const previousImplementation = getMock.getMockImplementation()

  getMock.mockImplementation(async (url, config) => {
    if (Object.hasOwn(routes, url)) {
      const payload = await routes[url](config)
      return { data: payload }
    }

    if (previousImplementation) {
      return previousImplementation(url, config)
    }

    throw new Error(`Unmocked GET ${url}`)
  })
}
```

The callback's `unknown` result includes promises. Awaiting it preserves deferred completion and propagates thrown/rejected failures; it does not simulate HTTP status handling or cancellation.

| Contract       | Behavior                                                                                                                                                                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Composition    | Each registration delegates unmatched requests to the previously installed mock implementation. Earlier routes and unrelated shared GET mocks remain available; other methods are untouched.                                                                       |
| Duplicate URL  | The latest registration wins, whether added singly or in a map. Both forms use the same dispatcher.                                                                                                                                                                |
| Exact matching | Match the URL argument byte-for-byte, not substrings or patterns. `/api/widgets/7`, `/api/widgets/`, and `/api/widgets?active=true` are not `/api/widgets`. Query options in `config.params` remain available to the callback.                                     |
| Payload        | A matched callback returns the body, never the Axios envelope. The helper produces `{ data: payload }` once. A payload legitimately containing a `data` field stays nested; do not guess whether to unwrap it. Existing fallback responses are returned unchanged. |
| Unmatched URL  | Delegate to the existing mock and retain its documented behavior. Without an implementation, reject with `Unmocked GET <url>`. Prefer a strict shared fallback for unexpected requests; never silently introduce live-network passthrough.                         |
| Isolation      | Use the project's configured implementation reset before each test, then recreate shared defaults before scenario registrations. Vitest `mockReset` removes these override chains; `clearMocks` only clears call history. A separate registry is unnecessary.      |

Do not reset or reinitialize the whole client between individual registrations: that would erase earlier overrides. If configured cleanup does not reset these implementations, add that reset once at the existing shared setup owner, not in every test. Shared mutable module mocks are not isolated between concurrent tests in the same module; use the runner's established isolation rather than running those scenarios concurrently.

This intentionally narrow mock serves consumers that read `response.data`. If a scenario needs status, headers, Axios interceptors, cancellation, or actual HTTP serialization, use the project's native adapter/network mocking facilities instead of casting this partial response into a complete Axios response.

### Query, Deferred, and Failure Scenarios

Keep each distinct query matcher and response visible in Arrange instead of branching on request configuration inside a response handler. For a project already using Axios Mock Adapter, these separate definitions match the same URL with different query configurations and share intentional deferred timing:

```ts
const responsesReady = Promise.withResolvers<void>()

mock
  .onGet("/api/flight-segments", {
    params: { order: [["departureAt", "ASC"]] },
  })
  .reply(async () => {
    await responsesReady.promise
    return [200, { flightSegments: [{ id: 7, departureAt: "2026-11-12T08:00:00-07:00" }] }]
  })

mock
  .onGet("/api/flight-segments", {
    params: { order: [["departureAt", "DESC"]] },
  })
  .reply(async () => {
    await responsesReady.promise
    return [200, { flightSegments: [{ id: 9, departureAt: "2026-11-12T17:00:00-07:00" }] }]
  })

// Trigger the real loader and assert its pending state before releasing both responses.
responsesReady.resolve()
```

Here `mock` is the project's existing adapter instance; the adapter owns dispatch and Axios supplies the response envelope. Use the actual query keys and parameter representation. Register specific matchers before an overlapping broad fallback: Axios Mock Adapter matches overlapping handlers in registration order, while identical persistent registrations replace earlier ones. Preserve the existing unmatched behavior (404 by default, or the configured throw/passthrough policy), errors, and reset lifecycle; do not introduce network passthrough.

The URL-only delegation helper above deliberately cannot register distinct `config.params` variants of one URL: another registration replaces that URL's handler. Use existing query-aware support instead of pretending the URL map supports this or introducing a new library. Conditional matching belongs in shared infrastructure, not scenario response selection; homogeneous test tables remain appropriate.

For a loading scenario, return a promise controlled by the test. Resolve it only when the scenario requires the loaded transition:

```ts
const response = Promise.withResolvers<{ widgets: { id: number; name: string }[] }>()
mockHttpGetRoutes({ "/api/widgets": () => response.promise })

// Trigger the real loader and assert its pending state before resolving.
response.resolve({ widgets: [{ id: 7, name: "Compass" }] })
```

Use the project's existing deferred helper when its runtime lacks `Promise.withResolvers`. A failure scenario can throw or return a rejected promise through either registration form; the same error reaches the consumer. Do not turn failures into empty success payloads.

### Pattern Selection and Evidence

| Existing Project Boundary         | Prefer                                                                                | Important Difference                                                                                                                                                                                                                                              |
| --------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MSW network handlers              | Native `server.use(...)` overrides and configured `resetHandlers()` cleanup.          | Runtime handlers precede baseline handlers; return `HttpResponse.json(payload)`, not `{ data: payload }`. Axios supplies its own response envelope. Query matching uses the request URL; thrown resolver errors are not a direct Axios-method rejection contract. |
| Axios Mock Adapter                | Native `onGet(...).reply(...)`, with body-returning callbacks adapted only if useful. | Replies use `[status, payload]`; Axios supplies the envelope. Identical persistent registrations replace earlier ones, but overlapping matchers remain ordered and URL matching normalizes leading slashes/base URLs.                                             |
| Existing direct Axios-method mock | The small delegation example above.                                                   | Exact URL arguments, arbitrary rejection identity, and the `{ data: payload }` boundary stay explicit without a router or separate mutable registry.                                                                                                              |

Sources:

- [ELCC's original helper](https://github.com/icefoganalytics/elcc-data-management/blob/669d10b1d99b6e52428082b2b752b551fd39eeee/web/tests/support/mock-http-client.ts) already composes overrides by delegation, but expects complete `{ data: ... }` callback results. This example changes that contract to direct payloads.
- [MSW network behavior overrides](https://mswjs.io/guides/best-practices/network-behavior-overrides) explains precedence and restoration of baseline handlers. [Delego's application testing guidance](https://github.com/DelegoLabs/Delego/blob/main/docs/msw-mocking.md) applies resource-handler composition and shared reset to application tests.
- [Axios Mock Adapter's API](https://github.com/ctimmerm/axios-mock-adapter), [registration implementation](https://github.com/ctimmerm/axios-mock-adapter/blob/master/src/index.js), and [matching implementation](https://github.com/ctimmerm/axios-mock-adapter/blob/master/src/utils.js) distinguish replacement from ordered overlap and byte-exact matching.

Do not adopt a dependency solely to copy these names. Do not add a second routing abstraction around native handlers that already express the scenario clearly.

### Check

Exercise the actual support with the project's test runner and test TypeScript check:

1. Register two distinct routes sequentially; request both after the second registration and compare their complete returned payloads with literal expected values.
2. Repeat using a map and mixed map/single registrations; prove the same response shape and latest-route precedence.
3. Retain an unrelated shared GET response and another mocked method; ensure registrations do not replace either. Confirm fallback responses are not wrapped again.
4. Verify exact URL non-matches, callback access to the actual request config, pending-then-resolved responses, and unchanged thrown/rejected errors through both forms.
5. Include a payload whose own field is named `data`; expect `{ data: { data: ... } }`, not heuristic unwrapping.
6. Run a following test under the configured reset; an earlier scenario route must no longer answer, while freshly arranged shared defaults still work.

Keep business fixtures and assertions in their scenarios. These checks prove the support contract; component coverage must still exercise real application behavior rather than mock echoes.

## Scenario-Owned Router Records

These Vue Router and Vue Test Utils examples use the production `ProjectOverview` page. It receives `projectId` as a prop, shows it in the heading, and renders a `ProjectNavigation` child with a named settings link. Both scenarios install a fresh memory router and mount `RouterView` so the router, not the test, supplies the page prop.

```ts
test("shows the project identified by the overview URL", async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/projects/:projectId",
        component: ProjectOverview,
        props: true,
      },
    ],
  })

  await router.push("/projects/42")
  const wrapper = mount(RouterView, {
    global: {
      plugins: [router],
      stubs: { ProjectNavigation: true },
    },
  })

  expect(wrapper.get("h1").text()).toBe("Project 42")
})

test("links to settings for the current project", async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: "/projects/:projectId",
        component: ProjectOverview,
        props: true,
      },
      {
        path: "/projects/:projectId/settings",
        name: "project-settings",
        component: ProjectSettings,
      },
    ],
  })

  await router.push("/projects/42")
  const wrapper = mount(RouterView, {
    global: { plugins: [router] },
  })

  expect(wrapper.get("a").attributes("href")).toBe("/projects/42/settings")
})
```

The first scenario stubs unrelated navigation; it does not register settings or provide a static `projectId` prop. The second keeps the real link and destination because the resolved URL is the contract. Use the suite's normal wrapper cleanup.

By contrast, in a round-trip navigation suite, both a test that follows Settings and saves before returning and a test that follows Settings and cancels before returning need the same overview and settings records, including a name on the overview route for the return link. A named shared `projectSettingsFlowRoutes` fixture containing those two records makes that common route graph explicit. Use it with a fresh router in each scenario; keep the Save and Cancel actions and expectations local. Do not also use that route graph for the overview-heading test, which does not exercise the flow.

## Typed Provider Error Fixtures

In a Microsoft Graph download test, the SDK rejects with a `GraphError` for an ETag mismatch. Patching a generic error in Arrange supplies status `412` but does not represent an SDK error instance:

```typescript
const etagMismatch = Object.assign(new Error("etag mismatch"), {
  statusCode: 412,
})
downloadMock.mockRejectedValue(etagMismatch)
```

Use the installed SDK's supported constructor instead. The same status and message reach the mocked boundary, now on the type that owns them:

```typescript
import { GraphError } from "@microsoft/microsoft-graph-client"

// Arrange
const etagMismatch = new GraphError(412, "etag mismatch")
downloadMock.mockRejectedValue(etagMismatch)
```

Use an ordinary `Error` when the scenario is a generic failure. Use a literal payload when the actual provider rejects with plain data. A deliberately malformed or unusual rejection should retain that shape so the test covers the recognition or pass-through path it names. Do not construct a typed error for those scenarios or add a dependency or custom class merely to avoid assignment. Assert the scenario's observable result, not just the constructor used in Arrange.

## Ordinary Users and Special-Role Traits

Inspect the project's factory first. If its ordinary default is `[User.Roles.USER]` and its existing special-role trait owns the travel-desk setup:

```typescript
const ordinaryUser = await userFactory.create()
const travelDeskUser = await userFactory.asTravelDeskUser().create()
```

Do not repeat `userFactory.create({ roles: [User.Roles.USER] })` or invent an ordinary-role trait merely to restate that default. Likewise, replace an equivalent repeated travel-desk role array with the existing named trait, after checking its roles and hooks.

A test for a System Administrator updating a centre can be the first consumer of a reusable actor trait. If no existing trait provides the exact setup below, name it in the user factory rather than leaving the actor as an inline override:

```typescript
const systemAdministrator = await userFactory.create({
  roles: [User.Roles.SYSTEM_ADMINISTRATOR],
})
```

In this example, the project already uses Factory Shark 1.1.0. Add this method to the owning factory class using its `params` builder:

```typescript
asSystemAdministrator() {
  return this.params({
    roles: [User.Roles.SYSTEM_ADMINISTRATOR],
  })
}
```

Then use it in the test's Arrange phase:

```typescript
const systemAdministrator = await userFactory.asSystemAdministrator().create()
```

The trait sets exactly `[User.Roles.SYSTEM_ADMINISTRATOR]`; it does not append `USER`. The same `create()` path persists the user before the centre update, with the existing factory hooks and defaults unchanged.

A scenario explicitly exercising a nondefault combination remains valid:

```typescript
const combinedRoleUser = await userFactory.create({
  roles: [User.Roles.USER, User.Roles.TRAVEL_DESK],
})
```

These enum members and factory APIs are illustrative project contracts, not requirements for other projects. Match the installed builder API and check its merge behavior. If an existing trait has additional effects or different membership, do not claim equivalence from its name.

For disposable QA, provide the complete changed tests, factory defaults/traits, role semantics, and applicable guidance to the existing `marlens-rules:test-fixture-api-alignment` final-review contract:

1. With confirmed ordinary `USER` default, expect a finding for redundant explicit default roles; plain `create()` is the correction. A newly invented ordinary-role trait is not the preferred correction.
2. With a confirmed equivalent existing `asTravelDeskUser()` trait, expect a finding for its repeated special-role array and acceptance of the named trait.
3. With an established System Administrator actor and no equivalent trait, expect a finding recommending a native `asSystemAdministrator()` trait even when there is only one consumer. Reassess the same test after switching to the trait and expect acceptance.
4. Retain the explicit combined-role scenario above when the combination is the point of the test; expect no forced trait replacement. If trait hooks or exact membership differ, preserve the actual scenario contract.
5. Omit required factory implementation or role evidence; expect `BLOCKED`, not guessed equivalence. Supply it and request fresh assessment.

In a disposable consumer check, reload a user created with the inline override and one created with the trait; both must have exactly the System Administrator role. A plain `create()` after a trait call must still persist the ordinary user role. Run the existing authorization-focused tests and the test TypeScript check for an actual migration. These are QA expectations, not observed verification results.
