# Vue Component Authoring Reference

Use for Vue authoring and review. Project-local conventions and supported component contracts take precedence.

For coupled interaction corrections, fit-check the whole contract before the next gesture patch using [Interaction-Contract Activation](../workflows/outcome-first-planning-workflow.md#interaction-contract-activation) in the outcome-first planning workflow. Preserve adjacent accepted behavior; component structure and presentation guidance do not define which operations are allowed.

## Single-File Component Block Order

When creating or materially rewriting an in-scope Vue single-file component, order its top-level blocks as `<template>`, then `<script>` blocks (including normal scripts and `<script setup>`), then `<style>` blocks. Omit absent blocks rather than adding empty sections. A stronger project-local convention takes precedence.

Inspect the existing layout before editing. Move whole blocks without changing script semantics, imports, behavior, or the supported relationship between multiple script blocks. Preserve expanded multiline formatting inside the blocks, including object literals, route targets, and params; a block move is not a formatting sweep. During authoring and review, check every created or materially rewritten component in scope for this order. Script-only and template-only excerpts remain valid; full-component examples below use template-first order.

## Model Bindings Before Props

Within `<script setup>`, prefer `defineModel`, `defineProps` (including `withDefaults`), `defineEmits`, route-backed state, then other component state when dependencies permit. Skip absent groups, and leave a blank line between route-backed and local state. This setup reading order is separate from the [top-level template/script/style order](#single-file-component-block-order); check both when authoring or reviewing touched sibling components. Expand model options under [Diff-Friendly Configuration Layouts](code-organization-reference.md#diff-friendly-configuration-layouts), with each option on its own line even when there is only one:

```vue
<script setup lang="ts">
const departureDate = defineModel<string>("departureDate", {
  required: true,
})
const departureTime = defineModel<string>("departureTime", {
  required: true,
})
const arrivalDate = defineModel<string>("arrivalDate", {
  required: true,
})
const arrivalTime = defineModel<string>("arrivalTime", {
  required: true,
})

const props = defineProps<{
  workflowId: number
}>()
const emit = defineEmits<{
  saved: []
}>()
const selectedLegQuery = useRouteQuery<string | null>("leg", null)

const isSaving = ref(false)
</script>
```

Preserve the actual model names, types, options, defaults, modifiers, transformers, props contracts, and runtime behavior. Move declarations only when initialization and evaluation dependencies remain valid; do not move an eagerly evaluated setup dependency below its consumer to force the preference. Macro hoisting does not make setup-local values legal in hoisted options: Vue's compiler separates hoisted model prop options from setup-time `get`/`set` transformers ([Vue 3.5.13 compiler source](https://github.com/vuejs/core/blob/6eb29d345aa73746207f80c89ee8b37ff7b949c9/packages/compiler-sfc/src/script/defineModel.ts#L49-L114)). Preserve both hoisted-option restrictions and the timing of transformer reads or captures; verify against the project's installed compiler when dependencies are involved. Do not sweep unrelated components.

For example, if route state is created with an eagerly computed default derived from a prop, keep that computation before the route binding. Do not hoist a side effect or move a declaration past its consumer just to make the groups contiguous.

## Setup Priority and Breadcrumbs

Extend [Dependency-Local Ordering](code-organization-reference.md#state-names-and-dependency-local-ordering) by keeping domain state and workflow actions prominent, with cosmetic-only setup state lower in the script when dependencies permit. Responsive display state such as `const { smAndDown } = useDisplay()` belongs below workflow logic if it only controls presentation; responsive state used by domain initialization must remain before that consumer.

Table headers are structural table configuration, not cosmetic-only state. For newly authored component-owned headers, prefer `ref([...])`, with each header property on its own line under [Diff-Friendly Configuration Layouts](code-organization-reference.md#diff-friendly-configuration-layouts). Dependency-derived headers may use `computed`; this preference does not require wrapping every constant in a ref. Declare headers near the start of setup, after component inputs and before pagination and data-loading setup when dependencies permit. For example:

```vue
<script setup lang="ts">
const props = defineProps<{
  accountId: string
}>()

const headers = ref([
  {
    title: "Name",
    key: "name",
  },
  {
    title: "Actions",
    key: "actions",
    sortable: false,
  },
])

const { page, itemsPerPage } = useTablePagination()
const { items, isLoading } = useAccountItems(() => props.accountId, {
  page,
  itemsPerPage,
})
</script>
```

Use the table's existing bindings and APIs; these composable names illustrate ordering, not APIs to introduce. For ordering-only edits, move the existing header declaration without changing its columns, sorting, or `ref`/`computed`/plain-value representation. Headers derived from permissions, translations, or other setup values must stay after those dependencies; do not move a consumer above eager initialization or replace reactive headers with a static array just to move them earlier. Responsive cosmetics still belong lower when independent.

For in-scope pages that already set breadcrumbs, place breadcrumb setup as the final setup statement, after page declarations and lifecycle registration. For example, this script excerpt retains the page's existing resource, save action, mount refresh, responsive state, and breadcrumb call:

```vue
<script setup lang="ts">
const { workflow, save, refresh } = useWorkflow(workflowId)

async function saveWorkflow() {
  await save()
}

onMounted(refresh)

const { smAndDown } = useDisplay()

useBreadcrumbs("ELCC Home", [])
</script>
```

The composables and bindings illustrate existing page contracts, not APIs to introduce. Preserve breadcrumb values, reactive behavior, initialization dependencies, and composable lifecycle requirements; do not move calls past a required setup phase or top-level suspension. When a page also needs `defineExpose`, put it after its exposed definitions and before final breadcrumb setup, subject to its [exposure lifecycle](#form-owned-submission-and-public-component-apis). Without breadcrumbs, the existing `defineExpose`-last preference remains. During authoring and review, distinguish cosmetic state from domain dependencies before reordering; apply only within the requested edit scope.

## Template-Local Display Formatting

Prefer simple display formatting in the template interpolation or column slot that uses it, rather than a component-local computed copy of every row solely for presentation. For example, when the only consumer is a display column, replace this projection and its `:items="formattedSubsidies"` binding:

```typescript
const formattedSubsidies = computed(() =>
  subsidies.value.map((subsidy) => ({
    ...subsidy,
    subsidyRate: formatDecimal(subsidy.subsidyRate),
  }))
)
```

Bind the original records and format only the displayed cell:

```vue
<template>
  <v-data-table
    :headers="headers"
    :items="subsidies"
  >
    <template #item.subsidyRate="{ item }">
      {{ formatDecimal(item.subsidyRate) }}
    </template>
  </v-data-table>
</template>
```

These excerpts assume existing records, headers, and formatter. Preserve all other columns, table options, slots, and events. Inspect the installed table's slot/item contract and every projection consumer before removing a projection: sorting, filtering, exports, selection, actions, and child components may depend on its values or row shape. Keep raw data unchanged and preserve those contracts; a display slot alone does not replace them.

Editable drafts, input normalization, dirty comparisons, and reusable or complex derivations are not presentation-only copies. For example, retain a normalized editable draft used by both inputs and saved-value comparison; do not replace it with per-keystroke decimal formatting or alter accepted editing behavior. Keep justified computed derivations and cached object bindings with their existing owners, including [Loaded-Resource Projections](#loaded-resource-projections); this preference is not a ban on computed values.

## Branch-Specific Display Copy

Prefer explicit template branches when short, distinct messages are only used by that template. Put the fixed wording next to its markup and interpolate only the dynamic values. A little repeated markup can make each alternative easier to read than one block driven by a computed label.

In this workflow-step summary, the template shows the performer when available on a finished step, a progress summary for a current multi-user step, and the assignees otherwise. The computed label hides which wording goes with each progress variant:

```vue
<template>
  <div>
    <slot
      v-if="props.isFinished && props.performerId != null"
      name="performer"
    />
    <template v-else-if="hasPlayerChecklist">
      <span>{{ completionRequirement }}</span>
      <span>{{ props.completedPlayerCount }} of {{ requiredCompletionCount }} done</span>
    </template>
    <slot
      v-else
      name="assignees"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue"

const props = defineProps<{
  isFinished: boolean
  isCurrentStep: boolean
  requireAllPlayers: boolean
  assigneeCount: number
  completedPlayerCount: number
  performerId?: number | null
  minimumCompletionCount?: number | null
}>()

const requiredCompletionCount = computed(() => {
  if (props.requireAllPlayers) return props.assigneeCount

  return props.minimumCompletionCount ?? 1
})

const hasPlayerChecklist = computed(
  () => props.isCurrentStep && (props.requireAllPlayers || requiredCompletionCount.value > 1)
)

const completionRequirement = computed(() => {
  if (props.requireAllPlayers) return "All assignees must complete"

  return `Any ${requiredCompletionCount.value} must complete`
})
</script>
```

Use the template below and remove only `completionRequirement` from setup. Keep the performer branch first, the checklist condition on both progress branches, and the assignee fallback:

```vue
<template>
  <div>
    <slot
      v-if="props.isFinished && props.performerId != null"
      name="performer"
    />
    <template v-else-if="hasPlayerChecklist && props.requireAllPlayers">
      <span>All assignees must complete</span>
      <span>{{ props.completedPlayerCount }} of {{ requiredCompletionCount }} done</span>
    </template>
    <template v-else-if="hasPlayerChecklist">
      <span>Any {{ requiredCompletionCount }} must complete</span>
      <span>{{ props.completedPlayerCount }} of {{ requiredCompletionCount }} done</span>
    </template>
    <slot
      v-else
      name="assignees"
    />
  </div>
</template>
```

Keep meaningful derived data such as `requiredCompletionCount` with its existing owner: here it drives both checklist eligibility and displayed progress. Call existing shared formatters where their formatted values are displayed, and keep localized messages (including interpolation and plural rules) in the project's translation system rather than splitting them into literal fragments. Retain shared markup when duplicating it would obscure the alternatives or remount stateful descendants that must stay mounted.

### Pre-Action Help and Action Feedback

Use persistent help to explain what an action does and what users need to know before taking it. If existing feedback clearly explains a routine conditional outcome when it happens, do not repeat that outcome in the help.

For a queued background export, the help can say “Generate an inventory export. We’ll notify you when it’s ready.” If the user requests an export while one is underway, the existing action feedback can say “An export is already underway.” Keep prerequisites, warnings, and constraints that affect the decision to act visible beforehand. Keep inline guidance when transient feedback alone would not be sufficient to understand or recover from the outcome.

## Variant Bindings for a Dynamic Outlet

When variants use the same outlet and differ only in their props or event listeners, render one `<component>` and compute its bindings. Include only the keys supported by the selected variant. An unrelated prop or listener can fall through to a child's root element; setting a key to `undefined` is not the same as leaving it out.

If local state chooses the component, derive the component and its bindings together from that state. If the router already chooses the component, keep `RouterView` in charge and compute only the bindings. In this example, the outlet renders three named tab routes: settings accepts `canEdit`, editor emits `update`, and overview needs neither.

```vue
<template>
  <RouterView v-slot="{ Component }">
    <component
      :is="Component"
      v-bind="tabBindings"
    />
  </RouterView>
</template>

<script setup lang="ts">
import { computed } from "vue"
import { RouterView, useRoute } from "vue-router"

const props = defineProps<{
  canEdit: boolean
}>()

const emit = defineEmits<{
  update: [value: string]
}>()

const route = useRoute()
const tabBindings = computed(() => {
  switch (route.name) {
    case "settings":
      return {
        canEdit: props.canEdit,
      }
    case "editor":
      return {
        onUpdate: (value: string) => emit("update", value),
      }
    default:
      return {}
  }
})
</script>
```

In an object passed to `v-bind`, `onUpdate` binds the component's `update` listener. Keep explicit template branches when variants render genuinely different markup or supply different slot structures; a binding object shouldn't hide those render paths.

## Computed Result Type Boundaries

When a computed result needs an explicit type contract, prefer `computed<QueryOptions>(() => ...)` using the existing domain query type rather than suffix checks on returned objects or nested fields. For example, replace a nested `order: [["name", "ASC"]] satisfies ModelOrder[]` check with the enclosing contract:

```typescript
const queryOptions = computed<AdministrationCostQueryOptions>(() => ({
  where: {
    fiscalYearId: fiscalYearId.value,
  },
  order: [["name", "ASC"]],
}))
```

Use the actual domain type and supported query keys, filters, and ordering; this example does not introduce them into unrelated queries. Check consumers before moving the annotation: contextual typing and `satisfies` do not always preserve the same inferred literal types. Retain required narrowness, overload selection, and valid discriminants; never broaden a contract or add assertions merely to move its annotation. Remove imports made unused by the accepted change. This is not a ban on `satisfies` elsewhere or a requirement to annotate every inferred computed value. Review explicitly typed query results at the computed boundary as well as their consumers.

## Component-Owned Public Types

When a small public prop or emitted-event type belongs to a component's own contract, prefer exporting it from a normal `<script lang="ts">` block alongside `<script setup lang="ts">`, rather than extracting a standalone file solely to expose that type. For example, an `ItemPicker.vue` event-typing excerpt:

```vue
<script lang="ts">
export type SelectionChange = {
  selectedIds: number[]
}
</script>

<script setup lang="ts">
const emit = defineEmits<{
  change: [payload: SelectionChange]
}>()
</script>
```

External type consumers use the owning component without introducing a runtime dependency for the type:

```typescript
import type { SelectionChange } from "@/components/ItemPicker.vue"
```

Use the project's actual component path, resolver, and existing type shape. Verify the installed Vue type compilation and affected consumers; keep type-only imports type-only rather than exporting types from `script setup` or adding runtime imports. Apply an accepted move to affected in-scope exports and consumers together, removing a superseded type-only module when nothing else needs it. Retain independently owned domain/shared types and legitimate component-family support modules with their actual owners; do not relocate unrelated types or infer ownership solely from caller count.

Check actual type consumers before introducing or retaining an exported props type. If only the component's own `defineProps` consumes it, prefer the multiline inline declaration below. Remove a separate normal script block only if that leaves it empty; retain legitimate public exports and independently shared domain types. Preserve prop names, types, nullability, optionality, defaults, and compiled runtime props when inlining.

## Simple Props and Domain Attributes

When correcting a required prop, check equivalent sibling declarations in scope and the parent bindings, callers, and fixtures that supply it. For example, if both `CreateWorkspacePanel` and `EditWorkspacePanel` can operate only in the parent's selected workspace, both declare `workspaceId: string`, and both parent bindings supply it. A `WorkspacePicker` that intentionally starts without a selection can keep its initial workspace optional. Current callers always passing a value is not, by itself, evidence that omission is unsupported.

Prefer separate, simple props when a child only needs a few values. For example, `WorkflowStepPlayerLabel.vue` takes a display name and a role, not a player record:

```typescript
const props = defineProps<{
  displayName: string
  role: string
}>()
```

```vue
<WorkflowStepPlayerLabel :display-name="displayName" :role="role" />
```

When an application-owned prop accepts a domain record or a collection of domain records, name the prop for the full domain entity (`workflowStepPlayer` or `workflowStepPlayers`, not `player` or `players`) and include `Attributes` in the component name. Require only the fields the child reads. For example, the [player checklist](https://github.com/icefoganalytics/wrap/blob/14164d83ec100f3f019d57b6b520410d967d986f/web/src/components/workflow-steps/WorkflowStepPlayerAttributesChecklist.vue) reads the row ID, completion date, and assignee IDs from each record. Its time zone is a separate scalar prop:

```typescript
const props = defineProps<{
  workflowStepPlayers: ReadonlyArray<
    Pick<WorkflowStepPlayer, "id" | "actualCompleteDate" | "userId" | "positionId" | "teamId">
  >
  timezone: string
}>()
```

```vue
<WorkflowStepPlayerAttributesChecklist
  :workflow-step-players="workflowStepPlayers"
  :timezone="workflowTimezone"
/>
```

`WorkflowStepPlayer` is the existing domain type. Narrow the prop type without copying records just to drop fields; the caller can pass existing records or a [loaded-resource projection](#loaded-resource-projections) that already has the required fields.

This guidance does not replace [identifier-based resource selection](#resource-bound-component-selection) or rename props owned by a framework or library. A domain-agnostic table's `items` contract does not become a domain-specific prop because one caller binds domain records to it.

## Required Context Through Wrappers

When a child needs context that the parent has already loaded, keep the prop required at each forwarding boundary. For example, render this wrapper only once the parent has the account currency; omitting `currency` from a call to the wrapper is a type error.

```vue
<template>
  <PriceEditor :currency="props.currency" />
</template>

<script setup lang="ts">
import PriceEditor from "./PriceEditor.vue"

const props = defineProps<{
  currency: string
}>()
</script>
```

If the wrapper already consumes the account record for its own work, pass `props.account.currency` to the editor instead of adding a second input for the same value. Do not fetch the record again or supply an invented default. Keep genuinely optional features and loading states explicit; the ready child still receives the context it requires.

## Multiline Prop Object Types

Prefer multiline object types passed to `defineProps`, even for a single property. Put the opening brace, each property, and the closing brace on separate lines:

```typescript
const props = defineProps<{
  administrationCostCategoryId: string
}>()
```

Group required props before optional props, retaining relative order within each group where possible. For a mixed declaration:

```typescript
const props = defineProps<{
  administrationCostCategoryId: string
  requestorDisplayName: string
  isDisabled?: boolean
  loading?: boolean
}>()
```

Keep required nullable members in the required group; a value type containing `undefined` does not by itself make a named member optional. Preserve the contract and defaults rather than changing optionality to satisfy ordering. The same required-first preference applies to comparable named input declarations under [Human Readability](code-organization-reference.md#human-readability), not to reordering positional APIs or runtime evaluation.

Apply an accepted correction to equivalent declarations within the requested authoring or review scope, preserving prop names, types, optionality, defaults, and behavior. Formatter success does not establish this structural preference; inspect the declaration itself rather than treating a compact form accepted by a formatter as sufficient. Do not sweep unrelated files.

Use [Diff-Friendly Configuration Layouts](code-organization-reference.md#diff-friendly-configuration-layouts) for extensible defaults as well as other configuration:

```typescript
const props = withDefaults(
  defineProps<{
    loading?: boolean
  }>(),
  {
    loading: false,
  }
)
```

Adding another default should add its own line without rewriting `loading` or the delimiters. This is distinct from prop-type, event-map, and class-object formatting; preserve project constraints.

## Static Prop Defaults

When an optional typed prop has a fixed fallback for omission or `undefined`, prefer declaring it with `withDefaults(defineProps<...>(), ...)`. Render the resolved prop directly rather than repeating the missing-value check in template branches or interpolation. For example, in `CopyFailedRow.vue`:

```vue
<template>
  <p>{{ props.message }}</p>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    message?: string
  }>(),
  {
    message: "The copy failed. Try starting it again.",
  }
)
</script>
```

Omitting `message` or passing `:message="undefined"` renders “The copy failed. Try starting it again.” Passing `message="Copy was interrupted."` renders “Copy was interrupted.” unchanged. Use the same declaration pattern in equivalent sibling components in scope, keeping copy specific to each one: a stale-copy row might say “The copy is taking longer than expected.”

Vue does not substitute the default for an explicit `false`, `""`, or `null`. Keep values with their defined meanings, such as an off switch or an intentionally blank message. If `""` is supposed to select a fallback, check for it explicitly. Do not make a genuinely required prop optional to give it a default.

If the fallback depends on changing state, such as a responsive breakpoint, derive it in setup as a [reactive presentation default](#reactive-presentation-defaults), not a fixed prop default.

### Nullable Text as a Consumer Fallback

When the producer's contract includes `null` but this component should display fallback text, pass the nullable value through unchanged, for example with `:message="copyFailure.message"`. Resolve the display text in the consuming component instead of rewriting `null` to `undefined`, omitting the prop at the call site, or changing the producer's API.

```vue
<template>
  <p>{{ props.message ?? fallbackMessage }}</p>
</template>

<script setup lang="ts">
const props = defineProps<{
  message?: string | null
}>()

const fallbackMessage = "The copy failed. Try starting it again."
</script>
```

Here omission and explicit `undefined` choose the same display fallback as explicit `null`, while `""` still renders blank and supplied text renders unchanged. `??` makes that display choice without collapsing the producer states. If omission and `null` have different display meanings, handle them separately; if the prop is required and nullable, keep it required.

### Stable Collection Props

If the data boundary already guarantees a collection, pass it directly. Otherwise, resolve the fallback in setup so an unrelated parent render does not pass a fresh array or object to the child. For example, replace `:items="props.widgets ?? []"` with a computed binding:

```vue
<template>
  <h2>{{ props.heading }}</h2>
  <WidgetList :items="widgets" />
</template>

<script setup lang="ts">
import { computed } from "vue"
import WidgetList from "./WidgetList.vue"

const props = defineProps<{
  heading: string
  widgets?: readonly string[] | null
}>()

const emptyWidgets: readonly string[] = []
const widgets = computed(() => props.widgets ?? emptyWidgets)
</script>
```

Changing the heading does not change the empty prop's identity. A supplied list passes through unchanged, including an intentionally empty list, and removing it restores the same fallback. If a collection binding has no reactive inputs, pass a named constant directly rather than wrapping it in `computed`. This is about identities passed to child components during renders, not scalar fallbacks or a new collection intentionally created for an event.

## Multiline Emitted-Event Maps

Prefer multiline object event maps passed to `defineEmits`, including a single-event map: put the opening brace, each event, and the closing brace on separate lines. Separate the event declaration from the following declaration using [Whitespace Matters](../../rules/whitespace-matters.md). Formatter acceptance of compact syntax does not establish this structural preference.

For an existing no-argument `updated` event, replace the compact, crowded declaration:

```typescript
const emit = defineEmits<{ updated: [void] }>()
const selectedId = ref(null)
```

With a multiline declaration and separation:

```typescript
const emit = defineEmits<{
  updated: []
}>()

const selectedId = ref(null)
```

Use one consistent no-payload tuple spelling across the reviewed scope. Preserve a documented project convention such as `[void]`; absent one, prefer `[]`. Preserve accepted caller and framework contracts when choosing or changing the spelling, rather than erasing an accepted argument contract merely for notation.

For an existing map with multiple events, keep each event on its own line and retain payload-bearing types:

```typescript
const emit = defineEmits<{
  updated: []
  selected: [workflowStepId: number]
}>()
```

During authoring and review, inspect equivalent single- and multi-event declarations within the requested PR scope when applying a correction. Preserve event names, payload types, supported emit calls, runtime behavior, and framework-mandated contracts; use the project's actual payload types rather than introducing events from the example. Do not reformat unrelated files or repositories.

## Named Snackbar Composable Instances

In components and test setup, bind the existing snackbar composable's returned instance to a local before invoking its methods, even for a single call. Replace inline acquisition:

```typescript
useSnack().reset()
```

With a named receiver in the same owning scope:

```typescript
const snack = useSnack()

snack.reset()
```

Invoke supported methods through that instance, such as `snack.error(...)` or `snack.success(...)`, not through the factory as `useSnack.error(...)`. Preserve the supported initialization point, branch, dependency order, and component/test lifetime; do not hoist acquisition or relocate unchanged setup solely for grouping. This is a snackbar-composable convention, not a ban on fluent APIs or a requirement to alias every function result.

## Unused Properties and Default Overrides

Remove genuinely unused component properties in touched code during authoring and review. Inspect the actual component API, bindings, consumers, and inherited framework/application defaults before deciding a property has no behavioral role. Remove a leftover optional `subtitle` prop declaration when it has no template, script, forwarding, or external contract consumer; do not treat a public input as unused merely because one caller omits it. Keep the cleanup within the requested component scope.

An empty-looking value is not necessarily unused. For a snackbar action button, `color=""` may deliberately suppress the application's global button-color default. Preserve that override when removing it would restore the inherited color; only remove it when the actual default-resolution and rendering contract establishes redundancy. This is neither a finding that every empty color is needed nor a blanket prohibition on empty values.

## One Template Root and Existing Components

Keep exactly one top-level rendered root in reusable components, even where Vue permits fragments. Only a page registered with Vue Router and named with a `Page` suffix may render multiple roots; neither the suffix nor directory placement alone establishes page ownership. A routed component without that suffix is not eligible for this exception. Prefer a single root for eligible pages too when an existing suitable container can own auxiliary content safely; fragment eligibility is not a preference for fragments. Do not promote a reusable component into a route solely to permit a fragment.

For reusable components, static footer controls and informational content belong inside the existing root rather than as simultaneous sibling roots. For drag containers, use the supported row selector or slot contract so only intended rows are draggable; static content must remain non-draggable. Preserve existing route/component responsibilities, layout, and interaction behavior.

For example, nest a page's existing `CentreCreateDialog` inside its `HeaderActionsCard` rather than leaving it as a sibling root when the card's supported content slot preserves the dialog's ref, created handler, layout, lifecycle, and interaction behavior. Inspect slot placement, conditional mounting, and overlay/teleport behavior before moving it. Retain multiple page roots when containment would meaningfully change those contracts; do not add arbitrary wrappers or force unsafe nesting to meet a root count. Check this preference during authoring and review.

Prefer complete `v-if`/`v-else` wrapper branches over repeating one condition across coordinated styling and semantic attributes when they express distinct alternatives. These mutually exclusive branches still produce one rendered root. Keep shared slot content and spacing consistent, and put branch-specific attributes such as `role` or `aria-label` on the branch that needs them. This is not a ban on ternaries or conditional class bindings when they express the contract more clearly.

For example, both branches preserve the slot and gap while only one applies status semantics:

```vue
<template>
  <div
    v-if="isLabeled"
    class="d-flex align-center ga-2"
    role="status"
    aria-label="Status message"
  >
    <slot />
  </div>
  <div
    v-else
    class="d-flex ga-2"
  >
    <slot />
  </div>
</template>
```

Switching `v-if` branches can unmount and remount slot descendants. Preserve required descendant state and lifecycle behavior; a stable root with conditional attributes/classes may be more appropriate when separate branch roots are unnecessary. Inspect the actual wrapper/accessibility contract rather than assuming the structures are behaviorally equivalent. Reuse the project's existing utilities and scoped-style conventions; the example's classes are illustrative.

Before writing custom informational UI, inspect shared components and nearby usage. Reuse the stock component when it serves the need; keep specific component names project-local.

When authoring or rewriting a table, inspect the application's existing table components, including server data tables, and nearby newer usage before retaining or recreating a client-side table. Prefer the application's established newer table pattern when it supports the affected table's contract. For example, an existing server data table may be the appropriate replacement when it preserves the table's filters, refresh behavior, and role-specific visibility and actions. Keep a different implementation when the newer pattern conflicts with those requirements; recency alone does not establish compatibility. This is a component-reuse preference, not a universal server-pagination requirement or authorization to migrate unrelated tables, change backend APIs, or add dependencies.

Prefer component names in `<Model|Parent><Type><TopLevelComponent>` order: model or owning parent first, variant or purpose next when needed, and the actual semantic root element/component type last. A `div` root uses `Div`, a `v-card` root uses `Card`, and a `v-row` root uses `Row`: rename `WorkflowStepRowDiv` to `WorkflowStepRow` when its root is `v-row`. An ordinary workflow-steps edit card follows `WorkflowStepsEditCard`, not a verb-first name. Inspect nearby app conventions for other root types rather than inventing a universal suffix mapping; preserve route-level naming contracts and stronger project-local conventions.

Apply an accepted naming correction to analogous components within the affected change, not just the highlighted filename. Update component names, filenames, imports, template consumers, and affected component refs/callers together, preserving behavior and unrelated existing code.

Prefer camelCase component names for component template refs. For an existing `LiveStepsDiv`, use `liveStepsDiv`; for an existing `EditWorkflowStepsCard`, use `editWorkflowStepsCard`. If the component itself is renamed under the naming convention above, derive its ref from the final component name. For example, with an existing `WorkflowStepsEditCard` exposing `refresh`, pair `<WorkflowStepsEditCard ref="workflowStepsEditCard" />` with the script binding `workflowStepsEditCard` and its existing caller `workflowStepsEditCard.value?.refresh()`. Keep the project's supported Vue ref API; align the template ref string, script binding, and callers without changing the exposed operation or its availability checks. Retain descriptive native-element refs and meaningful distinctions between repeated component instances; do not sweep unrelated refs.

For persisted-record selection, prefer a reusable model-specific searchable input rather than making each form own resource lookup. Inspect neighboring domain inputs first: reuse a suitable input, or implement the owning-model input when it is missing. Small fixed option sets, such as roles, may remain ordinary selects; do not add wrappers for trivial controls.

The model input owns debounced server-side search, bounded pagination, autocomplete rendering, and selected-record hydration so a selected label survives changes to the current results. Avoid duplicate client filtering of server-filtered results. Adapt to the project's supported APIs and component contract; this does not authorize new backend search features, unrelated picker migrations, or dependency installation. Keep contextual filters, model bindings, and contextual hints in the parent; preserve loading, authorization, selection/clearing, and visibility-triggered loading behavior.

For example, with the page's existing bindings and a model input supporting its funding-period filter, a persisted category and a fixed role are different controls:

```vue
<template>
  <CategorySearchableAutocomplete
    v-model="categoryId"
    :funding-period-id="fundingPeriodId"
  />
  <v-select
    v-model="role"
    :items="roles"
    label="Role"
  />
</template>
```

For routine fetch failures, prefer the application's established shared request-error feedback path over adding error flags/messages to every lookup control. The existing UI/application boundary owns toast/snackbar presentation, not low-level HTTP transport; follow [Error Ownership and Local Recovery](code-organization-reference.md#error-ownership-and-local-recovery). Keep loading and selection state in the model input. Preserve component-local validation or accepted contextual recovery when it serves the workflow; removing redundant inline feedback does not authorize replacement feedback infrastructure or hiding failures.

Inside that model input, an existing Vuetify autocomplete can retain its model/results/loading bindings without routine request-error bindings when shared feedback owns those failures:

```vue
<v-autocomplete
  v-model="categoryId"
  :items="categories"
  :loading="isLoadingCategories"
  item-title="title"
  item-value="id"
  no-filter
/>
```

These excerpts illustrate ownership, not a new universal prop or data-access API. Use the input's existing search, hydration, and supported clearing contracts.

When one field's value updates another field within a particular form or card, keep that dependency in a watcher owned by that form or card. Keep a shared picker focused on selection rather than adding form-specific behavior or events to it. Follow local reactive patterns; do not rewrite unrelated shared components.

### Test-Support Components Are Not Fixture Data

A Vue wrapper that renders UI or observes a model binding is an executable test-support component, not fixture data. Keep it in the test tree's established common component location, with a component name rather than a misleading `Fixture` suffix. For example, where the project already uses `web/tests/components/common`, prefer `common/CurrencyInputModel.vue` over `fixtures/CurrencyInputModelFixture.vue`:

```vue
<template>
  <div>
    <CurrencyInput v-model="amount" />
    <output data-testid="amount">{{ amount }}</output>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue"
import CurrencyInput from "@/components/CurrencyInput.vue"

const amount = ref<number | null>(null)
</script>
```

The wrapper lets a test observe the parent model after interaction with the real input. Adapt imports and the model type to the actual input contract. When realigning an existing helper, move/rename it and update its imports and test consumers together; do not promote test-only rendering into production components. Follow the project's existing ownership and directory conventions rather than mandating this example's path. Actual fixture data remains valid, inline test wrappers need not be extracted, and unrelated support files need not move.

## Disclosures at the Ends of an Ordered List

Keep the earlier-rows control above its group and the later-rows control below its group, whether expanded or collapsed. For example, suppose you are designing a list of 15 steps and want to show steps 5–11 by default. Use these four layouts as design targets:

| Earlier Steps | Later Steps | Intended Reading Order                       |
| ------------- | ----------- | -------------------------------------------- |
| Collapsed     | Collapsed   | Show earlier steps · 5–11 · Show later steps |
| Expanded      | Collapsed   | Hide earlier steps · 1–11 · Show later steps |
| Collapsed     | Expanded    | Show earlier steps · 5–15 · Hide later steps |
| Expanded      | Expanded    | Hide earlier steps · 1–15 · Hide later steps |

Wire each button to its own group so a reader can expand both ends without interrupting the sequence. Keep actions for an individual row, including its own disclosure, with that row.

## Controls in Existing Action Slots

When an existing actions slot already hosts the controls, render them directly in that slot rather than extracting a component or adding a DOM wrapper solely to apply flex/gap spacing. Reuse the slot's supported layout contract or appropriate spacing on the controls themselves; a spacing-only shell is not a new component responsibility.

For example, with existing action handlers and busy state, keep both controls in the card's actions slot:

```vue
<v-card>
  <template #actions>
    <v-btn
      :loading="isBusy"
      @click="reviewStep"
      >Review</v-btn
    >
    <v-btn
      :loading="isBusy"
      @click="sendBackStep"
      >Send Back</v-btn
    >
  </template>
</v-card>
```

Preserve control order, handlers, actual busy restrictions, and keyboard/accessibility behavior. The example assumes `isBusy` represents pending work; use [Loading and Disabled State](#loading-and-disabled-state) for presentation without weakening activation guards. Inspect the actual slot contract and verify the rendered spacing, alignment, and relevant responsive layouts; compilation alone does not prove layout, and a successful gap in one product does not prescribe a universal pixel value. Check equivalent occurrences within the affected authoring or review scope, not unrelated components.

Prefer a direct Vue method binding when forwarding the arguments preserves the handler's behavior. `@click="refresh"` forwards the native click event, which a parameterless `refresh` ignores; a component binding such as `@selected="openInvoice"` forwards the emitted arguments to `openInvoice`. Keep an explicit call when the binding adapts arguments or needs another expression: `@click="openInvoice(invoice.id)"` supplies an ID instead of a click event, and `@click="refreshInvoices()"` deliberately omits the event if `refreshInvoices` accepts an optional filter. Check the handler and event contract rather than removing parentheses mechanically.

Retain wrappers that own evidenced semantics, accessibility, lifecycle, or interaction behavior. This preference removes a spacing-only boundary, not every wrapper or meaningful action component. Genuinely reusable components still follow [One Template Root and Existing Components](#one-template-root-and-existing-components); controls passed into an existing slot do not authorize converting them into fragment-root components.

## Vuetify Form Grid Layout

In Vuetify forms, place fields inside `v-row` and `v-col`, including full-width and read-only fields, rather than leaving some fields directly in the form card while their neighbors use the grid. Preserve meaningful field groups and existing responsive widths; this is not one row per field.

For example, inside an existing form card's content, keep a full-width read-only field and the responsive age group in the grid:

```vue
<v-row>
  <v-col cols="12">
    <v-text-field
      v-model="category.name"
      :rules="nameRules"
      label="Category name"
    />
  </v-col>
  <v-col cols="12">
    <v-text-field
      :model-value="fundingPeriodName"
      label="Funding period"
      readonly
      append-inner-icon="mdi-lock"
    />
  </v-col>
  <v-col cols="12" md="6">
    <v-number-input
      v-model="category.minimumAge"
      label="Minimum age"
    />
  </v-col>
  <v-col cols="12" md="6">
    <v-number-input
      v-model="category.maximumAge"
      label="Maximum age"
    />
  </v-col>
</v-row>
```

Use the installed project's supported inputs and breakpoints; the example does not introduce an input dependency. During scoped authoring and review, preserve field bindings, validation, grouping, and the existing form-card action slots. Do not move actions into the grid or rewrite unrelated forms, and do not add Vuetify to projects using another layout system.

## Readable Locked Value Fields

When users still need to read a value that cannot currently be edited, prefer a readable read-only control with a lock icon over disabled low-contrast styling. Preserve the existing condition that permits editing: when it becomes true, remove the lock and restore the supported editing interactions.

For an existing schedule field using Vuetify's native-input-backed text field:

```vue
<v-row>
  <v-col cols="12">
    <v-text-field
      v-model="rentalCar.pickupAt"
      type="datetime-local"
      label="Pickup date and time"
      :readonly="!canEditSchedule"
      :clearable="canEditSchedule"
      :append-inner-icon="canEditSchedule ? undefined : 'mdi-lock'"
    />
  </v-col>
</v-row>
```

Here `readonly` reaches the [native input](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/readonly); it prevents user changes through typing and the native date/time picker, while disabling clear affordances when locked. Keep the existing local-date/time value format and application validation; native read-only inputs do not participate in browser constraint validation, so preserve required domain/backend checks. This is not a timezone conversion. Use the project's configured icon set, and preserve any explanation of why the field is locked.

Inspect the installed component contract before applying this to a custom picker: its `readonly` may protect only the text input, not its menu, picker selection, or clear action. Use its supported read-only/picker controls to block every user edit path, including an already-open picker when the condition changes; preserve any existing guarded update handler. Verify locked typing, opening/selection/clearing, readable contrast, and the transition back to editing. Keep unavailable-action presentation separate from locked-value fields; follow [Loading and Disabled State](#loading-and-disabled-state) rather than assuming disabled styling is required.

## Related-Record Descriptions

In ordinary user-facing descriptions, prefer a related record's readable name over its internal identifier. When a descriptive label is unavailable after the existing loading/error handling, use `Unknown` rather than stringifying the identifier. Preserve available labels and the existing data flow; intentional technical identifier displays remain valid. For example, with an existing description primitive's `label` and `value` props:

```vue
<DescriptionElement label="Fiscal year" :value="fundingPeriod?.fiscalYear ?? 'Unknown'" />
```

When only a stable related-record ID is available and the description needs a lookup, reuse a model-specific description wrapper, or compose the existing description primitive in one. The wrapper accepts that ID, uses the existing model-access composable, and owns the lookup and loading presentation. Keep the contextual label in the consuming page rather than duplicating the lookup there. For example, a page using its project's category-description wrapper:

```vue
<CategoryDescriptionElement :category-id="record.categoryId" label="Category" />
```

Component, prop, and model names are illustrative; follow the project's actual contracts. The wrapper presents the resolved category name, with the missing-label fallback above, while preserving existing errors, authorization, and reactive ID/lifecycle ownership. Already-resolved values do not require a new wrapper. Apply accepted corrections to equivalent descriptions within the requested scope, not unrelated identifier displays; do not add caches, new data-access mechanisms, persistence changes, or elaborate recovery states for this presentation preference.

## Inferred Static Template Refs

For statically named SFC template refs, prefer `useTemplateRef("name")` without an explicit generic when the installed Vue version and language tooling infer the actual contract. Avoid repeating an inferred component instance type with `ref<InstanceType<typeof Component> | null>(null)`. For the existing `WorkflowStepsEditCard` and its static `ref="workflowStepsEditCard"`:

```typescript
const workflowStepsEditCard = useTemplateRef("workflowStepsEditCard")

workflowStepsEditCard.value?.refresh()
```

Check the installed tooling and typecheck existing exposed-method calls, such as `validate()` or `refresh()`, with their availability guards unchanged. Retain explicit typing when inference cannot represent the actual contract, including genuinely dynamic or otherwise uninferable refs; do not add casts merely to silence errors. Keep template names, script bindings, and callers aligned, and apply accepted corrections to analogous refs within the affected change rather than sweeping unrelated code. This preference does not require a dependency upgrade.

## Component Refs at Consumer Boundaries

Inspect the installed consumer's runtime and type contract before projecting a component ref into a second DOM-root ref. When it already accepts the original component or element ref, pass that ref directly rather than adding a page-local `computed(() => liveStepsDiv.value?.$el ?? null)` solely as an adapter. Component instances and DOM elements are not interchangeable; runtime support alone does not establish type compatibility.

For example, with an existing `liveStepsDiv` component ref and resize callback, pass the original ref when the installed VueUse `useResizeObserver` runtime and types support it:

```typescript
useResizeObserver(liveStepsDiv, onResize)
```

When a different consumer actually requires an element, keep the necessary conversion at that consuming boundary. For an existing DOM-only scrolling handler using its supported `unrefElement` helper:

```typescript
function scrollToCurrentRoot() {
  const element = unrefElement(liveStepsDiv)
  if (!(element instanceof HTMLElement)) return

  element.scrollIntoView()
}
```

Resolve the current root when that operation needs it instead of retaining a stale element in page state. Preserve mounting, unmounting, scrolling, and exposed component methods through the original ref. Retain a genuinely necessary reactive element conversion when the actual consumer requires one, with its existing lifecycle tracking; do not move or duplicate it into every page. Follow project imports and installed types, without adding a dependency for this example. This is not a ban on computed values, optional chaining, or null handling.

## Route Inputs and Internal Resources

When an existing routed page receives a slug, resolve its resource inside the page through the established model-access composable before passing record-derived inputs to children. An internal feature's database ID requirement does not justify adding a required route prop or threading that ID through parents and tabs without an accepted route-contract change.

For example, an existing `/workflows/:workflowSlug` route supplies `workflowSlug="approval-flow"` to its page. The page uses its existing resource composable to resolve that slug; when the record `{ id: 42, slug: "approval-flow" }` is available, its live-update child receives `workflow.id`. The route and tab entry still require only `workflowSlug`, not a new `workflowId`. Follow the actual project's composable API and record types rather than introducing another loader or parallel record owner.

During review, verify direct navigation and tab entry using only the existing route inputs. Reuse [Layered Page Orchestration](../workflows/layered-page-orchestration-workflow.md) for page-owned loading, errors, invalid/missing resources, and direct-entry guards; do not render a child requiring an ID before its current record is available. Preserve authorization and existing request/lifecycle ownership. Intentional route-contract changes and established ID-based routes remain valid when accepted; this preference applies to extending a feature without such a change.

## Missing Component Identifiers

Choose missing-ID behavior from the child's actual contract, not from a type mismatch at the caller. When the child requires a present identifier, guard its rendering with the project's existing nil/presence predicate and pass the original narrowed value. For example, replace this caller-side coercion:

```vue
<LocationReadCard :location-id="selectedLocationId ?? undefined" />
```

with an availability guard when `LocationReadCard` requires an ID:

```vue
<LocationReadCard v-if="!isNil(selectedLocationId)" :location-id="selectedLocationId" />
```

Here `isNil` represents the project's existing predicate for `null` and `undefined`; reuse its supported narrowing behavior rather than adding a dependency, casting the prop, or using a truthiness check that rejects valid identifiers such as `0`.

If absence is a legitimate child state, pass the original value directly and make its accepted missing values and behavior explicit in the child's prop and implementation contracts. For example, a selector may render with no location selected while skipping ID-dependent requests. Allowing `undefined` in a prop type alone does not establish that behavior; preserve existing loading, empty, error, and request-skip handling.

During review, inspect the affected parent and child together: required-ID children render only with an available ID, while absence-aware children handle missing and present IDs deliberately. Apply the correction to equivalent in-scope callers without rewriting unrelated components. This is not a general ban on nullish coalescing or intentional API-boundary normalization; reactive query identifiers retain their [existing guidance](#independent-resource-query-setup).

## Page-Owned Current-Resource Initialization

When a store's accepted contract explicitly resets working state on page entry, the routed page owns initialization: pass its ID or slug to the store's existing initialization operation, which resets the prior working state and loads that resource. Initialize again when the page is entered or its resource input changes, even when the same ID or slug is supplied; initialization is an explicit reset, not selection deduplication or ID/slug equivalence matching. Under this reset-on-entry contract, children consume the retained current-resource state rather than initializing it independently. A single-current-resource lifetime alone does not imply this contract; the idempotent alternative below is also valid.

Background notifications are a separate path. Before applying or refreshing a notification, compare its resource identity with the identity of the resource currently loaded; only a match may affect that resource. A matching notification follows the existing editing contract and is not by itself a page initialization or reset. Keep established request-ownership safeguards for stale asynchronous results. This single-current-resource guidance does not reset independent editor trees, prohibit caching under another accepted contract, or require a new cancellation API or state framework.

For example, with an existing page route input and store contract:

```ts
function initializeWorkflow(newWorkflowSlug: typeof props.workflowSlug) {
  return workflowStore.initialize(newWorkflowSlug)
}

watch(() => props.workflowSlug, initializeWorkflow, {
  immediate: true,
})
```

The names and watcher are illustrative: use the page's actual route input, lifecycle trigger, and store API. `initialize` represents the existing operation that resets working state and loads the requested resource; do not add a new API solely to match this example. Children read the resulting store state, while the existing notification handler filters against the loaded resource identity and applies the established editing behavior.

### Idempotent Shared Active Context

When the accepted design is one shared active context, every consumer requests it through the same existing API, regardless of parent/child hierarchy. Requesting the active identity is a no-op: it preserves working state and does not repeat initialization, fetches, or subscriptions. Requesting a different identity switches shared state. Correct IDs remain the caller's responsibility; do not add parent-only initialization flags or per-caller matching projections solely to defend against incorrect IDs.

For an existing collaborative resource API, these requests illustrate the contract:

```typescript
const collaborativeWorkflow = useCollaborativeWorkflow()

await collaborativeWorkflow.requestContext(42) // Establish A.
await collaborativeWorkflow.requestContext(42) // Another consumer: preserve A and edits.
await collaborativeWorkflow.requestContext(73) // Switch to B.
```

Use the project's real API, not a new `requestContext` wrapper just for this example. Deduplication includes repeated requests while initialization is pending. Retain existing stale-result safeguards: a read for A settling after B is requested must not replace B's data, policy, errors, or loader. Review same-context requests, different-context switches, and out-of-order completion. This conditional contract does not globalize independent drafts, introduce a cache/framework, or remove explicit page-entry reset when that is the accepted model.

## Resource-Bound Component Selection

For saved resource-bound components using the accepted store architecture, pass the resource identifier and let the child select its saved model and related collections through the existing reactive stores. This boundary applies even when the stores are global: do not make parents select and thread saved models or model arrays through props merely to supply resource-bound children. The child owns resource selection. With reset-on-entry state, the routed page owns [initialization](#page-owned-current-resource-initialization); with an [idempotent shared active context](#idempotent-shared-active-context), every consumer uses the same context-request API.

When multiple resource-bound consumers repeat the same selection, put it behind a scoped composable. Accept a reactive identifier, select from the existing shared collection internally, and return the selected ref and any status the consumer needs. Do not hand each component a finder to call inside its own `computed`. Keep collection-level access for consumers that actually need the collection, and do not extract a shared API for a one-off selection merely to move a lookup.

For example, a `WorkflowStepActCard` supplies `<WorkflowStepReadCard :workflow-step-id="workflowStep.id" />` rather than passing the saved step and assignee-model array. The detail and related-player composables use the existing read-only collection interfaces:

```typescript
import { computed, type Ref } from "vue"

export function useSavedWorkflowStep(workflowStepId: Readonly<Ref<number>>) {
  const { workflowSteps, isLoading, isErrored } = useSavedWorkflowSteps()
  const workflowStep = computed(() =>
    workflowSteps.value.find((step) => step.id === workflowStepId.value)
  )

  return { workflowStep, isLoading, isErrored }
}

export function useSavedWorkflowStepPlayers(workflowStepId: Readonly<Ref<number>>) {
  const { workflowStepPlayers, isLoading, isErrored } = useSavedWorkflowStepPlayerCollection()
  const selectedPlayers = computed(() =>
    workflowStepPlayers.value.filter((player) => player.workflowStepId === workflowStepId.value)
  )

  return { workflowStepPlayers: selectedPlayers, isLoading, isErrored }
}
```

In the read card's setup, pass a ref to the prop, not its current value:

```typescript
const workflowStepId = toRef(props, "workflowStepId")
const {
  workflowStep,
  isLoading: isStepLoading,
  isErrored: isStepErrored,
} = useSavedWorkflowStep(workflowStepId)
const {
  workflowStepPlayers,
  isLoading: arePlayersLoading,
  isErrored: arePlayersErrored,
} = useSavedWorkflowStepPlayers(workflowStepId)
```

Use the project's identifier types, collection APIs, and authorized storage scope. Keep selection reactive to identifier changes and replaced or updated store records and collections. The returned status belongs to the existing collection load; it does not prove that a missing record or empty subset is a completed read for the selected ID. Preserve existing missing-resource, loading, error, authorization, and lifecycle handling.

Internal selection does not by itself authorize duplicate fetches, subscriptions, or another fetching/store framework. Under reset-on-entry ownership, keep page-entry resets and background updates with their existing owners; under an idempotent active-context contract, children may request that context just like other consumers without resetting repeated same-context requests. This preference does not prohibit scalar/presentation props, neutral presentation components that receive already-resolved values, or intentionally owned local editor drafts; it concerns saved resource-bound components, not every component prop.

The identifier boundary also works when the resource access path makes a request. For example, `<WorkflowStepPlayerList :workflow-step-id="workflowStep.id" />` lets the list request or select the authorized players for that step through its existing composable. Use the project’s shared load if it already owns that request. Do not lift the fetch and thread records through a parent just because the child needs them. If production measurements show that loading there causes a slowdown and the parent can supply the same scoped records, the record-taking variant is `<WorkflowStepPlayerAttributesList :workflow-step-players="workflowStepPlayers" />`; it does not fetch those players again. See [Simple Props and Domain Attributes](#simple-props-and-domain-attributes).

During review, inspect equivalent resource-bound callers and children within the affected change, migrating the identifier interface and internal selection together. Do not rewrite unrelated components or change accepted edit/Cancel/save contracts merely to apply the boundary.

## Scoped Related Collections

Keep the parent's established detail composable for the selected record and use bounded fields already in its [accepted detail response](express-light-rail-backend-concepts-reference.md#detail-responses-and-association-visibility). For an independently filtered or paginated related collection, prefer the related resource's existing data composable. Send both the parent identifier and the screen's subset filters with the request rather than using an embedded collection or fetching a broader list and filtering it in the browser. This is about what the request loads, not how a component [selects records already in a store](#resource-bound-component-selection). It does not call for a separate request for every association. Use the project's existing request-skip behavior when the parent ID or required scope is unavailable.

### Worked Example: Editing Estimated Travel Segments

In the [Trip Details correction](https://github.com/icefoganalytics/travel-authorization/pull/464), the estimates editor keeps `useTravelAuthorization` for the parent. This setup excerpt uses the project's existing props and imports:

```typescript
const { travelAuthorizationId } = toRefs(props)
const { travelAuthorization, save } = useTravelAuthorization(travelAuthorizationId)

const {
  travelSegments: estimatedTravelSegments,
  isInitialized: segmentsLoaded,
  isErrored: segmentsErrored,
  retry: retryLoadingSegments,
} = useTripDetailsTravelSegments(travelAuthorizationId, {
  isActual: false,
})
```

The Trip Details composable uses `useTravelSegments` to request `where.travelAuthorizationId` and `where.isActual: false` together. The estimate draft starts from those segments, not an array on `travelAuthorization`. The actuals editor requests `isActual: true`; its separate estimate-seeding rule applies only after a successful empty actuals lookup, never after a failed or incomplete lookup.

Saving `travelSegmentEstimatesAttributes` replaces the estimates for that authorization. If the editor saves only the first page, even an unchanged draft could remove later segments. In this example, `perPage: -1` selects the server's maximum page size (1,000), not an unlimited result. The composable loads additional pages with the same filters and stable order until the accumulated row count reaches the matching `totalCount`. Use the actual collection API's pagination contract; paginated displays and writes that update individual rows do not need to fetch every page.

Initialize the editable draft and allow a replacement save only after the complete matching result succeeds for the current parent and subset. Use completion for that scope, not an idle spinner, as the save gate, including when a parent calls the editor's save action. Distinguish an empty success from a failed or partial load: if a later page fails or pagination cannot establish completeness, offer Retry and keep replacement disabled. When the scope changes or a request is superseded, follow [Record-Scoped Async Ownership](#record-scoped-async-ownership): late rows and errors must not affect the new context, and a draft loaded for the old scope must not be submitted for the new one.

Review the actual request and replacement payload. Check a subset larger than one page (unchanged later rows survive), a later-page failure (no write; Retry can recover), an empty success, and a scope switch with an older response still pending. Check that rows outside the replacement scope are unaffected.

## Optional Live-Update Composition

Compose optional live-update behavior between the routed page and the existing base component: the page renders the feature wrapper, and the wrapper renders the base component. Reserve the `Page` suffix for route-level components; feature components sit below pages rather than wrapping an existing page.

Keep normal model-backed editors in their established component families. Reuse existing models, resource composables, and API clients rather than relocating or reimplementing them to introduce the capability. The wrapper owns live subscriptions and refresh coordination through the project's existing lifecycle mechanisms; the base component keeps its ordinary editing responsibilities and remains usable without live behavior.

During authoring and review, ask whether introducing the capability unnecessarily moved existing base components or broadened the PR. Preserve existing route contracts, permissions, record/state ownership, and required descendant lifecycle behavior; changing composition is not permission to reset an active editor. This boundary does not mandate feature directories or wrappers for ordinary UI work, override stronger local ownership conventions, or collapse legitimate separate interaction capabilities.

Name collaboration-specific composables for their multi-user live-editing purpose rather than only calling them current resources. For example, a live collaborative editor may use `useCollaborativeWorkflow`, while an independent draft or read-only screen keeps its established `useWorkflow` resource path even though both display workflows. Names are project-local examples, not required API spellings. Do not select collaboration solely because the model matches, ban ordinary current-resource state, require collaboration for normal editors, or prescribe OT/CRDT technology.

## State-Specific Content Owners

When application states own different instructions or controls, prefer separate, explicitly named components over a boolean mode prop that combines their content. Accept modest duplicated presentation when it keeps each state's wording and actions directly readable. Reuse genuinely shared, context-neutral presentation primitives, but do not move the state switch into another wrapper.

For a parent whose status is already known to be either draft or published:

```vue
<template>
  <DraftGuidanceCard v-if="status === 'draft'" />
  <PublishedGuidanceCard v-else />
</template>
```

Each card owns its state's instructions and controls without an `isDraft` mode prop; the parent selects the state explicitly. Preserve the existing instructions, controls, layout, and required descendant state/lifecycle when changing that selection. Ordinary dynamic visibility, a button's loading state, and genuinely neutral shared components do not justify separate state-specific owners. This is not a boolean-prop ban or permission to split unrelated components.

## Failed Loads and Empty Data

When a table has no usable current results after a failed load, prefer its supported error/empty-data slot for standard error presentation and Retry rather than replacing the entire table. Keep failure distinct from a successful empty result, and do not present invalidated rows as current. Inspect the installed table contract: an empty-data slot may run only when there are no displayed items and loading has finished.

For example, when the view cannot use its rows after a failed load, Vuetify's `no-data` slot can own the error branch:

```vue
<template>
  <v-data-table
    :items="tableRecords"
    :loading="isLoading"
  >
    <template
      v-if="isErrored"
      #no-data
    >
      <v-empty-state title="Unable to load records">
        <template #actions>
          <v-btn
            :loading="isLoading"
            @click="reloadRecords"
          >
            Retry
          </v-btn>
        </template>
      </v-empty-state>
    </template>
  </v-data-table>
</template>

<script setup lang="ts">
const tableRecords = computed(() => {
  if (isErrored.value) return []

  return records.value
})
</script>
```

The conditional slot leaves the table's normal successful-empty presentation unchanged. The explicit error branch makes the empty displayed collection an error presentation, not a claim that loading succeeded; do not reduce this to an empty-items binding without error feedback and recovery. Reuse the application's actual standard error UI, imports, data owner, and retry operation. The load owner must publish failure and end loading so the slot is reachable, and clear the error on a successful retry, including a successful empty response. Preserve existing pending/retry guards and stale-request ownership. Keep totals, selection, and row-dependent actions consistent with unavailable current results, especially for server tables; hiding rows alone must not leave stale records actionable.

If the failed load leaves no usable results and there is no appropriate supported slot, retain a dedicated error `v-if` branch with normal content in `v-else`. Preserve recovery actions and required descendant state/lifecycle when changing mounted branches. This is not a mandate to use Vuetify, a requirement for local error flags on every lookup, or permission to replace established shared request-error feedback; retain [Error Ownership and Local Recovery](code-organization-reference.md#error-ownership-and-local-recovery).

### Replacing Collection Results

When refreshing or paging a loaded collection in the same resource and authorization context, keep the last successful rows and their result metadata visible while the replacement loads. Let the fetch own request-specific loading and errors. For example, keep page A visible while page B is pending, then replace the rows and metadata (such as the matching total) together when B succeeds. A successful empty result still replaces A. A failed read is not an empty success; preserve normal error feedback and recovery where they can be seen even with rows present. Choose the first page for a new query when appropriate without clearing still-valid results just to start the request. On the first load there is no prior result to retain, so show the initial pending state rather than an empty result.

When the resource or authorization context changes and invalidates A, remove its rows, metadata, and row actions at the boundary that owns the change. A parent keyed by workflow or folder ID may already remount the list and discard its local result. If the existing boundary does not remove the invalid results and actions, invalidate them explicitly at their owner. In either case, follow [Record-Scoped Async Ownership](#record-scoped-async-ownership) so obsolete reads cannot publish into the new context.

Before proposing a reset, compare a [sibling collection](#model-mirror-composables-and-editor-ownership), trace what triggers the watcher, and check the actual parent's key and mount conditions. Verify that a same-context replacement keeps A visible until B succeeds, and that a context change removes A's actions through the real parent or route. Swapping a child's props in isolation does not establish a need for a reset if the app remounts that child.

### Equivalent Non-Urgent Status Messages

When changing accessibility semantics for one list status, check every sibling status in that same UI. If a failed load uses `role="status"` on its message, give equivalent non-urgent loading and no-results messages the same semantics. Keep the change local to the messages; preserve data rows, interactive controls, and genuinely urgent alerts. Checking the rendered roles verifies markup consistency, not live announcements. If announcements are required, exercise the actual transitions with the supported browser and assistive technology.

### Record-Availability Branches

For a record-bound form, guard record-dependent rendering with the project's supported nil predicate, not a request-loading flag. Loading describes pending work, not whether the editor has a usable record. Use one missing-record branch followed by available-record permission branches without repeating record truthiness:

```vue
<template>
  <section>
    <template v-if="isNil(category)">
      <CategoryLoadError
        v-if="isErrored"
        @retry="reloadCategory"
      />
      <CategoryLoading v-else-if="isLoading" />
      <CategoryNotFound v-else />
    </template>
    <CategoryEditForm
      v-else-if="policy?.update"
      :category="category"
    />
    <CategoryReadCard
      v-else
      :category="category"
    />
  </section>
</template>
```

Use existing components, request/recovery bindings, and the actual record policy; the read-only branch illustrates an accepted record-specific permission alternative, not a new access-denial requirement. Here `isNil` checks `null` and `undefined` and must retain the project's supported template type narrowing; pass the original narrowed record without casts or changing its model/source nil types. A nil record alone does not justify an indefinite skeleton: retain distinct pending, failed/retry, and settled-absent states. If a refresh keeps an available record, preserve its existing pending/error feedback and stale-data policy rather than dropping that feedback because the example's missing branch is bypassed. During review, check missing and available records separately from loading, including failure/recovery and permitted/restricted record actions. Access presentation still follows the [existing owning boundary](#permission-restricted-navigation-and-access-presentation).

### Recovery Messages and Action Names

When several public messages explain the same outcome, resolve their precedence once and render the selected text through one presentation element. Keep the source state with its existing owners. A confirmed copy failure and an inability to read the latest copy status answer different questions and may need different recovery actions.

In the failed-copy screen used in [Screen-Owned Visibility and Recovery Polling](#screen-owned-visibility-and-recovery-polling), the unknown-outcome branch takes precedence over a previously saved failure. The failed branch prefers the current retry's public error, then the saved public explanation, then a safe fallback:

```vue
<template>
  <section>
    <template v-if="isCopyOutcomeUnknown">
      <p role="status">Could not check the current copy status.</p>
      <button
        type="button"
        @click="checkCopyStatus"
      >
        Check copy status
      </button>
    </template>
    <template v-else-if="hasCopyFailed">
      <p role="status">{{ failedCopyMessage }}</p>
      <button
        type="button"
        @click="retryCopy"
      >
        Retry copy
      </button>
    </template>
  </section>
</template>

<script setup lang="ts">
const failedCopyMessage = computed(() => {
  if (publicRetryError.value) {
    return publicRetryError.value
  }
  if (savedPublicFailureExplanation.value) {
    return savedPublicFailureExplanation.value
  }

  return "The attachments could not be copied."
})
</script>
```

Use only [deliberately public text](code-organization-reference.md#internal-errors-public-messages-and-logs), never raw exceptions or legacy text of unknown provenance. Scope the retry error to the current copy and attempt so a stale error cannot override a new saved explanation. Consolidate presentation without combining the sources in storage, erasing their operation-specific handling, or changing the existing announcement behavior.

Name the control, visibly and accessibly, for the action it performs in the current state. **Check copy status** reads the existing result (`GET`); **Retry copy** submits another copy request (`POST`) and may then reconcile it with a read. A change in loading or appearance alone does not change the action name. Verify the accessible name and handler against the resulting request: the check must send the status read and no retry submission; retry must send the restart request, not just refresh. The two branches illustrate distinct actions, not a requirement for two components or two buttons.

Before labeling another entry point, compare its scope and effect with existing controls. If a row menu and a detail page both let the user withdraw their own response, reuse the established **Revert** label in both. If a separate action reopens the entire workflow for everyone, label it **Reopen workflow**. Match equivalent actions, not merely similar verbs; this does not require centralizing every string.

## Task-Focused Help and Supplemental Table Information

Before adding or polishing explanatory UI, identify the end-user task or decision it supports. Keep QA-only ranking mechanics, count explanations, and verification notes in testing instructions or reviewer evidence, not the product. When feedback questions a panel's value or existence, reconsider removing it before improving its layout. Preserve administrative counts and help that serve an evidenced user need.

Write help in plain language using recognizable actions and outcomes, not unexplained implementation geometry. If the supported interaction is dragging a step outside its group, explain that action rather than saying "The left gutter ungroups a step in place." Verify the actual behavior and visible labels before choosing wording; this example does not prescribe a gesture or ordering policy.

For editing choices, make the selected content/version and persistence effect clear before activation. Label the content choice or operation rather than relying on ambiguous storage terms. If a choice only updates a local draft, explain that near the controls and identify the actual Save action required to persist it; if it saves immediately, communicate that different effect accurately.

For example, when both conflict choices only update the draft, use "Merge with mine" and "Use their version" with one shared explanation: "These choices only update your draft. Select Save to save your changes." Check the copy against the actual selected source, merge/replacement behavior, and persistence boundary; do not turn a wording correction into autosave or another behavior change.

During authoring and review, verify that the user can distinguish the chosen content and draft-only versus persisted effects before acting. Reuse the project's actual labels and controls; the example is not mandatory wording across products. Ordinary self-explanatory controls do not need redundant explanatory text.

At the narrowest supported width, can someone tell which item they are about to open or change? `quarterly-report-final.csv` and `quarterly-report-final.pdf` are indistinguishable if both render as `quarterly-report…`. Wrap identifying names, or provide a keyboard- and touch-accessible way to reveal the full name before acting. Keep the distinguishing suffix and extension readable; a tooltip available only on hover is not enough. Other text can stay compact when it isn't needed to identify the item.

Review nearby page-level help before adding another blurb. Consolidate overlapping explanations for the same reader need into one coherent guide using the existing informational component, preserving necessary assignment, saving, and other task instructions. Keep distinct contextual help separate when it serves different tasks; this is not a one-card quota.

Place useful supplemental table explanations below the complete table, including pagination, following stronger project-local conventions. Match nearby pages' vertical gaps, edge alignment, and surrounding padding, not only their component choice. Warnings, required controls, and task-critical instructions may need a different position.

Verify settled desktop and narrow-screen layouts: pagination remains usable, help wraps without overflow, and spacing/alignment match the page's conventions. Component names and spacing values stay project-local. Guidance review does not establish rendered application behavior; changes to a consuming UI still require actual-surface verification.

## Creation Drafts and Named Ref Inputs

For model-backed creation forms, inspect the user-designated or nearby new-page precedent before choosing state, types, and initial values. Prefer one descriptively named attributes draft typed from the existing API/model creation contract, such as `Partial<CategoryCreationAttributes>` when that API accepts a validated partial payload. Bind ordinary inputs directly to its fields and submit the validated draft through the existing API client instead of rebuilding it from parallel field refs. Use the required validated shape when the accepted API does not support a partial payload; do not submit server-owned response metadata or weaken backend validation.

For example, with the existing `CategoryCreationAttributes`, API client, form ref, and title-validation rules:

```ts
const categoryAttributes = ref<Partial<CategoryCreationAttributes>>({
  title: "",
})

async function createCategory() {
  const validation = await categoryForm.value?.validate()
  if (!validation?.valid) {
    return
  }

  await categoriesApi.create(categoryAttributes.value)
}
```

```vue
<v-form ref="categoryForm" @submit.prevent="createCategory">
  <v-text-field
    v-model="categoryAttributes.title"
    :rules="titleRules"
    label="Title"
  />
  <v-btn type="submit">Create</v-btn>
</v-form>
```

Keep independent UI state separate from model attributes. Retain form-owned dependent-field resets and established edit/save/reset lifecycles; this creation-form preference is not a storage rewrite for existing editors. During authoring and review, preserve the consuming contract's omitted/undefined/null distinctions, numeric values, and exact decimal strings rather than normalizing them for the draft. These excerpts assume the existing API's validated partial-payload contract; adapt their names and required fields to the designated source.

Declare caller-owned ref inputs in a descriptive `const` before passing the same ref to a composable or other consumer. Do not hide its construction inside the call, such as `useFundingPeriods(ref({ perPage: 1 }))`. With the existing bindings, make the query state visible:

```ts
const fundingPeriodsQuery = ref({
  perPage: 1,
})

const { fundingPeriods } = useFundingPeriods(fundingPeriodsQuery)
```

Keep the existing ref type, initializer, identity, and query lifecycle. This preference concerns caller-owned ref definitions, not ordinary inline literals, default parameter expressions, or established reactive-state return patterns; do not add state-management helpers or sweep unrelated code.

### Required Selections and Nullable Drafts

A required selection should normally not offer a clear action; retain its required validation so an initially blank draft still cannot be submitted. Inspect the supported input's actual event contract before making a selection handler or emitted selection payload non-null. Removing `clearable` alone does not prove that a reusable input never emits `null` during reset, model synchronization, or another supported interaction. Narrow only the interaction that guarantees a value; do not assert away nullability or silently drop legitimate clear events.

For example, assume the existing `CitySelect` has a verified `selected` event carrying a numeric city ID for a committed choice, independently of its nullable model value. With the form's existing `cityRules` and request-loading state:

```vue
<template>
  <CitySelect
    :model-value="destinationCityId"
    :clearable="false"
    :rules="cityRules"
    @selected="selectDestinationCity"
  />
</template>

<script setup lang="ts">
const emit = defineEmits<{
  selected: [cityId: number]
}>()

const destinationCityId = ref<number | null>(null)

function selectDestinationCity(cityId: number) {
  if (isLoading.value) return

  destinationCityId.value = cityId
  emit("selected", cityId)
}
</script>
```

Use the input's actual event name and contract; this example does not add a `selected` event to a reusable input or claim all `update:modelValue` events are non-null. Blank-draft storage and absent/loading resource guards remain valid and nullable; this is not a schema migration or permission to remove the request-loading guard. Optional selections may legitimately clear and retain `number | null` update events, as do required controls whose supported event contract remains nullable. During authoring and review, check required selectors for contradictory clear affordances, retain required validation, and verify committed selection, optional clearing, blank-draft rejection, and loading behavior separately.

## Nullable Numeric Input Boundaries

When a field accepts a list of rules, compose existing compatible rules for independent constraints. Use the value passed to the rule, not another ref or a parallel computed value. For a count requiring a whole number of at least two, pair a strict whole-number rule with the project's existing minimum rule:

```typescript
function validateWholeCount(value: unknown): true | string {
  if (typeof value === "number" && Number.isInteger(value)) {
    return true
  }

  return "Enter a whole number."
}

const countRules = [validateWholeCount, minimumCount(2)]
```

Here `minimumCount(2)` is the project's lower-bound rule, safe on the same input domain and responsible only for the minimum. Check the supported rule API and error order; do not assume it short-circuits before an incompatible validator. `1` fails the minimum, `2.5` fails the integer rule, `2` passes, and `true` is not a number. Do not borrow coercion from a different field. Keep genuinely coupled checks together, and leave parsing and backend enforcement with their current owners.

When a reusable numeric input accepts values for a nullable numeric model, normalize the cleared value at that input boundary before emitting the parent update. Keep the contract explicit as `number | null`: an empty input emits `null`, while numeric values—including `0`—remain numbers. Vue's [`v-model.number` modifier](https://vuejs.org/guide/essentials/forms.html#number) parses numeric input, but preserves an empty string when the field is cleared; it does not supply this nullable contract on its own.

Reuse a suitable supported input first; add a small wrapper only when needed. For an input contract that accepts valid numeric text, the conversion can remain visible:

```vue
<template>
  <input
    type="number"
    :value="props.modelValue ?? ''"
    @input="updateValue"
  />
</template>

<script setup lang="ts">
const props = defineProps<{
  modelValue: number | null
}>()

const emit = defineEmits<{
  "update:modelValue": [value: number | null]
}>()

function updateValue(event: Event) {
  const input = event.target as HTMLInputElement
  emit("update:modelValue", input.value === "" ? null : Number(input.value))
}
</script>
```

The conversion is representation handling, not business validation. Keep accepted-value rules, authorization, and persisted constraints with their existing owners. Define the component's accepted input contract rather than prescribing malformed or intermediate input behavior; preserve precision, and retain financial decimal-string representations. During authoring and review, check that clearing emits `null`, accepted numeric values remain numbers, and zero remains `0`. Remove duplicated empty-string-to-null repair only from affected downstream save or model-access paths once the input owns that conversion; do not broaden the cleanup.

## Explicit Derived-Field Bindings

Prefer a readonly `computed` → `:model-value` → named `@update:model-value` handler pipeline for derived form fields. Keep writes visible in the handler rather than a computed setter or watcher-mirrored copy of derived state. Separate state declarations, computed blocks, and handlers with blank lines. Preserve the form's accepted edit/save lifecycle and genuine form-owned dependent-field watchers; this preference does not mandate a draft-storage design.

For an already-available record whose established edit contract permits this field assignment:

```vue
<template>
  <v-select
    :model-value="selectedTagIds"
    @update:model-value="updateSelectedTagIds"
  />
</template>

<script setup lang="ts">
const selectedTagIds = computed(() => record.value.tagIds)

function updateSelectedTagIds(tagIds: string[]) {
  record.value.tagIds = tagIds
}
</script>
```

The example shows binding and ownership only; reuse the project's actual record availability, types, and write/save operation rather than copying an assignment into an incompatible contract.

For an object-valued model that publishes replacements, don't rebuild sibling values from defaults or mutate the bound object's nested property in place. Change only the field the control owns:

```typescript
function updatePageSize(pageSize: number) {
  preferences.value = { ...preferences.value, pageSize }
}
```

For `preferences` declared with `defineModel`, this uses the ordinary model update event and preserves the caller's non-default sort and other fields. An explicit Reset or mode change may replace more fields when its separate contract says so. Use the current model at commit time, not a copied set of defaults or a stale object captured before validation.

For a directly editable field that also triggers update effects, prefer `:model-value` and one named `@update:model-value` handler instead of combining `v-model` with an additional update listener. Assignment and dependent effects belong in that handler in their intended order; a readonly computed wrapper is not needed for a direct field.

For example, replace `v-model="rentalCar.matchFlightTimes"` plus `@update:model-value="requestFlightScheduleMatch"` with:

```vue
<template>
  <v-switch
    :model-value="rentalCar.matchFlightTimes"
    :disabled="!canUpdateFlightMatching || isMatchingFlightTimes"
    @update:model-value="updateMatchFlightTimes"
  />
</template>

<script setup lang="ts">
function updateMatchFlightTimes(matchFlightTimes: boolean | null) {
  if (!canUpdateFlightMatching.value || isMatchingFlightTimes.value) return

  rentalCar.value.matchFlightTimes = matchFlightTimes === true
  requestFlightScheduleMatch()
}
</script>
```

This excerpt assumes an available record with a boolean field and a Vuetify switch that can emit `null`; use the actual control's payload and the existing domain operation. The matching operation reads the newly assigned flag and preserves its existing on/off behavior, availability guards, and pending-update policy; do not drop accepted queued/latest-update behavior in favor of the example's reject-while-pending guard. Avoid a second implicit assignment or duplicate matching listener. Ordinary `v-model` without an extra update listener remains appropriate, as do legitimate form-owned dependent-field watchers. Apply this correction only to affected bindings, not unrelated forms.

## State-Driven Dialogs and Recovery

Application error handlers/plugins update shared recovery/error state, through its ordinary writable refs or meaningful state operations, rather than imperative dialog `show`/`hide` commands. The presentation component derives visibility from error presence and owns display lifecycle. Preserve genuine close/recovery policies and the [transport/UI error boundary](code-organization-reference.md#error-ownership-and-local-recovery); do not add a new store or trivial setter layer.

When a dialog already has a supported visibility model, do not add an outer `v-if` solely to duplicate show/hide state. Keep conditional inner content for transient availability, and retain an outer mount guard when an independent lifecycle requirement actually needs it. Verify observable closure/hidden content, not mandatory DOM removal from a dialog whose supported contract keeps hidden nodes mounted.

If a URL reflects runtime-only recovery, make state ownership and synchronization direction explicit instead of maintaining competing URL/runtime truth through paired reconciliation watchers. Preserve actual route, navigation, and dismissal contracts; do not impose a universal URL mirror or hide a legitimate close policy.

### Reset Reused Editors on Open

For a reused editor that should start fresh each time, initialize the draft and clear the previous validation state when a new editing session opens, before showing the dialog. Dismissal clears the selection or closes the dialog; it does not reset the form during the closing transition. Keep independent close-time cleanup and any accepted draft-retention policy.

```typescript
function openEditor(record: EditableRecord) {
  draft.value = buildDraft(record)
  resetValidation()
  selectedRecord.value = record
}

function closeEditor() {
  selectedRecord.value = null
}
```

Here the selection controls visibility: clearing it hides the editor, and selecting the same or a different record again starts clean. If a route or parent can also open the dialog, use the same initialization path for that opening; a watcher that reacts to closing as well as opening does not own the reset.

### Route-Query State Placement

When the URL already owns UI state, group its `useRouteQuery` declarations immediately after props and emits, before ordinary local state. Leave a blank line after the group. Keep a genuine initialization prerequisite before any binding that needs it. For example, a disclosure can use `showFilters=1` for open and remove the parameter on close:

```typescript
const props = defineProps<{ workspaceId: string }>()
const emit = defineEmits<{ applied: [filter: string] }>()

const showFiltersQuery = useRouteQuery<string | null>("showFilters", null)

const filterDraft = ref("")
```

Here the view opens the disclosure when `showFiltersQuery === "1"` (the ref is unwrapped in the template). The draft remains local; declaration placement does not change what belongs in the URL.

### URL-Owned Dialog Selection

Where the URL already owns dialog selection and the project has a supported query-state pattern, use one query-backed ref rather than a local selected-ID ref plus custom query watchers/router writes. For a project with `useRouteQuery` and its existing `integerTransformer`, an illustrative setup excerpt is:

```typescript
const emit = defineEmits<{
  updated: []
}>()

const workflowStepId = useRouteQuery("showReAssign", null, {
  transform: integerTransformer,
})

function open(workflowStepIdToOpen: number) {
  workflowStepId.value = workflowStepIdToOpen
}

function close() {
  workflowStepId.value = null
}
```

Reuse the project's supported imports, converter signature, nullable type, and query removal behavior; this excerpt assumes its existing transformer accepts the nullable query contract, not a new helper or dependency. Presentation, validation, draft lifecycle, and meaningful lifecycle watchers remain separate. Review direct URL entry, changed selection, close/removal, preservation of unrelated query parameters, and accepted draft/Cancel behavior. Do not make every dialog URL-driven.

## Component-Tree State Sharing

Choose the state owner, consumers, and lifetime from the actual component tree before selecting a sharing mechanism. Prefer `provide`/`inject` for simple shared values, such as a display-density setting. For shared object collections, such as an editable array of records, prefer an appropriate existing composable or store rather than making injection the default collection API.

Keep component-tree state scoped to its owning tree when that is its lifetime; choosing a composable or store does not make the state application-global. Independent editor trees must retain their intended isolation, while consumers within one tree share the intended instance. Use application-wide ownership only when the actual contract calls for it. Preserve model-access and editor ownership described below rather than creating another canonical collection.

This is a maintainability preference, not a universal prohibition on providing collections, a requirement to use Pinia, or permission to add a dependency or migrate unrelated state. Respect stronger project-local contracts and genuine existing injection boundaries.

### Store Definitions and Instances

For application-owned public store functions, use a lower-camel resource noun such as `<resource>Store`, a matching kebab-case `<resource>-store.ts` module, and default imports. The callable's name describes the resource, without a `build` prefix; its returned refs and actions are the values consumers use:

```typescript
import workflowStepsStore from "@/stores/workflow-steps-store"

const { commit } = workflowStepsStore()
```

Expose state and getters as reactive refs alongside callable, correctly bound actions so consumers can destructure directly without a separate consumer-side `storeToRefs` step. Preserve each field's accepted writable or read-only contract and its connection to the existing model owner when values are replaced or updated. Returning one-time property values, unbound methods, or a new underlying store per call does not satisfy that interface. Reuse the project's supported reactive/framework mechanisms internally; this contract does not prescribe a new wrapper, state library, or implementation algorithm.

When correcting this pattern, align the affected public functions, modules, default exports/imports, consumers, tests, and examples together. During review, flag superseded build-prefixed public callables/modules, PascalCase factory aliases, named-only imports for this pattern, or abbreviations such as `stepsStore` that discard resource context. Preserve store identity, lifetime, reactivity, action binding, and component-tree sharing; naming and ref returns do not create another store or change state ownership.

This preference concerns application-owned public APIs in the requested authoring/review scope. Do not rename third-party APIs such as Pinia's `defineStore`, replace genuine `use` composables, sweep unrelated code, or infer a required internal definition name or universal ban on `current`. Follow stronger project-local naming contracts.

### Model-Owned Stores and Form-Facing Editing

Within model-store refactors, keep application stores aligned with model boundaries rather than individual dialogs or editor screens. Improve the existing workflow-step model store's editing interface instead of introducing a `WorkflowStepEditorStore` merely to shorten a dialog. Keep route selection, form presentation, validation, and dialog lifecycle with the UI; model state and persistence belong to the existing model owner under its accepted editing contract. This does not prohibit component-local form state or genuine shared composables, require a new store/library, or authorize unrelated migrations.

Expose a straightforward editable resource model so ordinary fields retain direct `v-model` bindings. Keep accepted snapshots, change tracking, and live reconciliation behind that model store's form-facing editing interface rather than requiring every field to read `effectiveWorkflow` and call `queueChange`. Preserve explicit actions for meaningful domain operations and the existing model-access composable/editor ownership boundary below; do not move all UI workflows into generic data access.

For example, when the existing store exposes the editable workflow:

```vue
<template>
  <v-text-field
    v-if="workflow"
    v-model="workflow.title"
    label="Title"
  />
</template>

<script setup lang="ts">
import workflowStore from "@/stores/workflow-store"

const { workflow } = workflowStore()
</script>
```

Use the project's actual resource availability, store API, and form controls. Simpler bindings must preserve Cancel isolation, unsaved local edits during remote refresh, and the accepted lifetime and completion behavior of in-flight saves, including navigation. Keep one canonical model owner; do not introduce a separately reconciled model copy or discard pending work merely to simplify the interface. An accepted local editable view or snapshot needs explicit ownership, not a prescribed watcher, proxy, or draft/reconciliation algorithm.

## URL-Backed Server Table Options

Use a narrow `useRouteQueriableTableOptions` composition when a server table needs route-backed pagination and sorting together. Compose existing local route-pagination, sort-query encoding and API-order primitives, not a universal table framework or new runtime dependency. The [TravelAuth implementation](https://github.com/icefoganalytics/travel-authorization/blob/55f20a7656f1d6d56e54375c4b252550e4385ade/web/src/use/utils/use-route-queriable-table-options.ts), [tests](https://github.com/icefoganalytics/travel-authorization/blob/55f20a7656f1d6d56e54375c4b252550e4385ade/web/tests/use/utils/use-route-queriable-table-options.test.ts), and [README](https://github.com/icefoganalytics/travel-authorization/blob/55f20a7656f1d6d56e54375c4b252550e4385ade/web/src/use/README.md) are pinned pattern evidence, not adoption by another project.

Server-fed tables should reuse the application's established query props: API-owned `where` and `filters` types alongside its route-query namespace option. Do not handwrite a restricted shape such as `where?: { centreId?: number; fiscalPeriodId?: number }` when the resource API already exports the contract. Preserve existing prop defaults and query semantics. Use the actual `routeQuerySuffix` or prefix naming already supported by the route primitives, not a new spelling or parallel namespace mechanism.

This TypeScript contract excerpt uses Vue's `Ref`/`ComputedRef` and the owning project's `SortItem`/`ModelOrder` types. `MealWhereOptions`, `MealFiltersOptions`, and `MealQueryOptions` stand for the resource API's exported types, and `useMeals` stands for its existing query-watching data owner; use the application's actual exports, imports, and call signature. It is guidance, not an executable shared template:

```typescript
const props = defineProps<{
  where?: MealWhereOptions
  filters?: MealFiltersOptions
  routeQuerySuffix?: string
}>()

type RouteQueriableTableOptions = {
  page: Ref<number>
  perPage: Ref<number>
  sortBy: Ref<SortItem[] | undefined>
  order: ComputedRef<ModelOrder[] | undefined>
}

declare function useRouteQueriableTableOptions(options?: {
  routeQuerySuffix?: string
  page?: number
  perPage?: number
  sortBy?: SortItem[]
}): RouteQueriableTableOptions

const { page, perPage, sortBy, order } = useRouteQueriableTableOptions({
  routeQuerySuffix: props.routeQuerySuffix,
  page: 1,
  perPage: 25,
  sortBy: [
    {
      key: "traveller.lastName",
      order: "desc",
    },
  ],
})
const mealsQuery = computed<MealQueryOptions>(() => ({
  where: props.where,
  filters: props.filters,
  page: page.value,
  perPage: perPage.value,
  order: order.value,
}))

const { meals, totalCount, isLoading } = useMeals(mealsQuery)

const codingsTableOptions = useRouteQueriableTableOptions({
  routeQuerySuffix: "Codings",
})
```

The computed query carries live `where` and `filters` props plus the existing route-owned page, size, and API order into the data owner's request lifecycle. Keep that owner's existing query watching, serialization, fetching, loading, and page-reset behavior; declaring props without forwarding them is not adoption. Do not add a second request watcher or spread/merge filters in a way that changes accepted precedence. The parent can pass `route-query-suffix="Meals"` for this instance; the separate Codings instance retains `"Codings"`. If the application uses a prefix or captures namespace options only at setup, preserve that lifecycle rather than promising reactive namespace changes.

Where native two-way updates already own the table contract, bind the refs using this template excerpt:

```vue
<v-data-table-server
  v-model:page="page"
  v-model:items-per-page="perPage"
  v-model:sort-by="sortBy"
/>
```

This is not a complete table: retain rows, headers, counts, loading, events, filters, permissions and rendering. Never replace guarded handlers with unconditional `v-model`. WRAP's `UsersDataTableServer` intentionally guards `updatePage` while loading/waiting; preserve that handler and page-reset timing during adoption. Fetch/filter/loading/auth ownership is outside this composition.

One suffix identifies all three keys (TravelAuth: `pageMeals`, `perPageMeals`, `sortByMeals`). Give independent tables distinct suffixes; retain existing suffixes, exact query names, nested sort encoding, multi-column order and unrelated parameters during migration. Existing primitives retain history/reload synchronization. Do not rename bookmarks or replace the whole query. Omitted defaults retain local pagination defaults (TravelAuth: page 1, perPage 10); omitted sorting leaves `sortBy` and API `order` unspecified. Clearing sorting must clear previous API ordering, not restore a default or retain stale order. Preserve supported “All” semantics end to end (TravelAuth uses `-1`), not a newly clamped positive size.

- **Bookmark:** `pageMeals=3&perPageMeals=-1&sortByMeals=traveller.lastName_desc` restores page 3, All size and nested order `[["traveller", "lastName", "DESC"]]`. Reject flattened nested keys, clamped All or defaults overwriting bookmarks.
- **Independent tables:** changing Meals with Codings and `filter=active` present changes only Meals keys. Reject a shared empty suffix or whole-query replacement that changes another table.
- **Absent sorting:** no sort query/default leaves `sortBy` and API `order` `undefined`. Reject invented mandatory sorting.
- **Cleared sorting:** setting an existing sort to `[]` makes API `order` `undefined`; preserve the primitive's accepted cleared URL representation. Reject stale ordering or resurrected defaults.
- **History/reload:** back/forward and reload restore saved state and history policy. Reject reading the URL only during initial setup.

Smaller pagination-only helpers and non-route helpers remain valid when they fit. This contract does not authorize a pagination/sorting retrofit or a generic table framework. During authoring and review, compare query prop types to the API exports, then trace a changed `where`/`filters` prop to the outgoing request and a route namespace to its actual URL keys. Reject disconnected props, handwritten restricted API shapes, or a namespace that silently changes another table's state. ELCC's `CentresDataTableServer` and WRAP's `UsersDataTableServer` are adoption suggestions, not migrated consumers. Adoption requires each project's delivery and runnable checks for bookmarks, independent tables, absent/cleared sorting, All, history/reload and loading/page-reset guards. Published guidance, native project tests, fresh OMP consumption, verifier enforcement and adoption are separate evidence claims.

### Query Bindings and Caller-Owned Export Selection

For equivalent component query bindings, prefer the visual order `where`, `filters`, then `order`, retaining expanded multiline attributes. Apply the order to equivalent in-scope call sites without adding absent props merely to complete the sequence. This is a reading convention, not a change to query semantics, predicate precedence, or multi-column sort priority. Preserve binding values and effectful evaluation order/count; do not reorder behavior-sensitive expressions to satisfy visual order.

When an export control's existing API-owned `where.id` contract already expresses selected IDs, compose that restriction in the caller alongside its existing predicates. Remove the redundant selected-ID export prop and the child's internal selection/`where` merge together; the export control forwards its established query props unchanged to its existing export request owner. Keep the caller's interactive selection model, and retain separate inputs for operations whose selection is not a query predicate.

This caller excerpt assumes existing `where`, `filters`, `order`, and `selectedMealIds` refs, Vue's `computed`, and the resource API's `MealWhereOptions` type. In this particular established contract, nonempty selection overrides only `where.id`; clearing selection restores the original `where`, including any original ID restriction. Every other predicate, filter, and order remains unchanged:

```vue
<template>
  <MealExportButton
    :where="exportWhere"
    :filters="filters"
    :order="order"
  />
</template>

<script setup lang="ts">
const exportWhere = computed<MealWhereOptions>(() => {
  if (selectedMealIds.value.length === 0) {
    return where.value
  }

  return {
    ...where.value,
    id: selectedMealIds.value,
  }
})
</script>
```

Use the actual API's ID predicate representation; the array here assumes that representation is already supported. Do not copy this overwrite precedence into a contract that intersects selections with an existing ID restriction or gives that restriction priority. Before migrating, trace the original merge and empty-selection behavior through the outgoing export request; retain that exact composition in the caller. Empty selection may mean the current filtered scope, no records, or an unavailable export action—not necessarily export-all. Preserve that accepted scope and any disabling/guard behavior rather than dropping `where.id`, other predicates, or filters to make the new interface simpler. During authoring and review, compare nonempty selection, conflicting existing IDs, and cleared selection against the original query contract.

## Model-Mirror Composables and Editor Ownership

Inspect established sibling composables and any user-designated architecture before extending a `use` module. When singular/plural data-access composables mirror the model layer, retain those mirrors while the underlying model exists, even with zero current callers. An editor-specific wrapper does not replace the model mirror. Remove obsolete mirrors when their model is deleted; do not use this exception to preserve arbitrary dead code or invent speculative wrappers.

Keep component-specific editing workflows—drafts, queued writes, reconciliation, editor errors, and retry feedback—with the owning editor component, rather than accumulating them in a model-access composable. Preserve genuine shared reactive/lifecycle composables and explicit project ownership contracts; a function starting with `use` is not evidence that it owns every editing operation.

Consumers use the composable's returned reactive record/collection refs as the model source. Do not copy them into a parallel record map and watch fetches to merge fields or revision counters. Keep genuine pending commands and failure feedback with the editor. If accepted edits must survive navigation, inspect editor lifetime and supported framework retention before adding parallel model ownership; preserve the accepted save/navigation guarantee. An explicitly contracted detached draft remains valid; neither `KeepAlive` nor a particular draft-storage design is mandatory.

Compare singular/plural siblings within the requested scope for consistent loading/error transitions, cancellation, direct watcher awaits, and returned `fetch`/`refresh` promises. Watchers should directly await fetch completion where needed, preserving the framework's actual rejection boundary. Keep genuine differences: a singular mirror may skip absent ids and expose `save`, while a collection owns query watching and counts. Do not add saves to collections or force identical return values for symmetry.

A command that promises a fresh load must start a new read for the valid current scope in response to the call and return that read's completion, even if a matching read is already pending. Do not give that command a `force` option that can make it join earlier work. Keep eligible in-flight sharing in the automatic load path, such as initial or watched demand for the same account under the same request scope. Both paths can use the same request owner and transport implementation. This distinction follows the operation's contract, not its name: preserve operations intentionally defined to reuse pending work.

To verify the distinction, hold an automatic account read pending and start a second eligible automatic reader; both should receive the result of one transport call. In a separate case, hold that shared read pending and request an explicit account refresh. Observe exactly one additional transport call starting after the command, then settle the old read first: the refresh promise must still be pending, and the obsolete read must not publish data or errors. Settle the fresh read and confirm the command completes from its outcome under the existing error contract. Apply [Record-Scoped Async Ownership](#record-scoped-async-ownership) to overlapping publication, cancellation, and loading cleanup; do not use the loading flag as proof of command completion.

Model-access composables expose data, loading/error state needed by accepted consumers, and operations—not snackbar/toast presentation. Apply [Error Ownership and Local Recovery](code-organization-reference.md#error-ownership-and-local-recovery): unexpected reads reach the existing application boundary before local logging, expected handled failures may retain local state/logs, cancellation stays silent, and cleanup runs on every path. Save failures propagate to the owning form without catch-log-rethrow duplication. Keep the project's actual classification helper, watcher rejection handling, cancellation and lifecycle contract; neither ELCC's helper name nor one cancellation mechanism is a shared API requirement.

- **Unexpected read failure:** accept forwarding to the existing application boundary without a prior local log, with loading cleanup intact. Reject logging then forwarding to another logging owner or substituting empty success.
- **Expected operation failure:** accept local error/retry state and an operation log where already contracted. Reject removing required state merely because shared feedback exists.
- **Cancellation:** accept existing recognition, silent exit and lifecycle cleanup. Reject toast/error logging or deletion of abort/listener cleanup.
- **Save failure:** accept a returned save promise rejecting to the form's feedback owner. Reject catch-log-rethrow or swallowed failures.
- **Notifications:** accept the dedicated `use-snack` adapter and UI-owned named `snack` instances. Reject singular or plural data mirrors importing `useSnack` and calling `snack.error`.

Named-instance style is separate from ownership: [Named Snackbar Composable Instances](#named-snackbar-composable-instances) does not authorize presentation inside data access.

### Refresh from the Data Owner

When a parent owns the resource or query context and coordinates when data is refreshed, let it call the existing data composable's `refresh` directly. Give the rendering child the composable's reactive data and the state it needs to render. Do not expose a child reload method solely to relay the parent's refresh: a rendering child can unmount or be replaced without changing which request owns the result.

For example, a file panel can keep one subscription for the visible record and pass the returned state to its list:

```vue
<template>
  <section v-if="props.isVisible">
    <button
      type="button"
      @click="refresh()"
    >
      Refresh Attachments
    </button>
    <AttachmentFilesList
      :files="files"
      :is-loading="isLoading"
      :error="error"
    />
  </section>
</template>

<script setup lang="ts">
import AttachmentFilesList from "./AttachmentFilesList.vue"
import useAttachmentFiles from "@/use/use-attachment-files"

const props = defineProps<{
  recordId: string
  isVisible: boolean
}>()

const { files, isLoading, error, refresh } = useAttachmentFiles(() =>
  props.isVisible ? props.recordId : null
)
</script>
```

This example assumes the existing composable accepts a reactive getter, treats `null` as no active scope, and owns the request, state, and refresh promise. The list renders those props; it has neither another data source nor a public reload for this panel. Preserve the real composable's visibility and identity inputs, read/error behavior, and any separate parent-owned mutation follow-up. On record change, hide, or disposal, keep the existing cancellation and stale-result protection at the [request owner](#record-scoped-async-ownership): an old request must not replace the current list or publish an obsolete error, including when the same record is shown again.

Do not lift independently owned child data merely to avoid a ref. Keep genuinely component-owned imperative APIs, such as focusing an input, with the component that performs the action.

### Equivalent Controls Across Forms

When separately owned forms support the same editing task, compare the shared controls in both rendered surfaces. Keep equivalent controls consistent in availability, interaction, order, and layout, including the relevant responsive or disabled states. For example, if users can choose a reminder setting during edit and the same setting applies at creation, offer the same control in the same relative position on both forms. A status action that requires a persisted record can remain edit-only.

Reuse an existing shared control when it owns the same behavior. Keep validation, submission, and persistence with their respective forms; matching one setting does not require combining forms or matching unrelated fields.

### Form-Owned Submission and Public Component APIs

Keep validation, saving state, persistence, and save feedback inside the owning form. Do not expose its raw form ref merely so a parent can validate and save it. Keep page loading, permission gating, and navigation with the parent, and communicate successful completion through the established event or component contract. Reuse the existing model and persistence owner; internal submission does not require another draft, store, or API layer.

For an existing workflow form with `workflow`, `titleRules`, `saveWorkflow`, and `reportSaveError` bindings, the form can own submission and emit its existing `saved` event:

```vue
<template>
  <v-form
    ref="form"
    @submit.prevent="submit"
  >
    <v-row>
      <v-col cols="12">
        <v-text-field
          v-model="workflow.title"
          :rules="titleRules"
          label="Title"
        />
      </v-col>
    </v-row>
    <v-btn
      type="submit"
      :loading="isSaving"
      >Save</v-btn
    >
  </v-form>
</template>

<script setup lang="ts">
const emit = defineEmits<{
  saved: []
}>()

const form = useTemplateRef("form")
const isSaving = ref(false)

async function submit() {
  if (isNil(form.value)) return

  isSaving.value = true
  try {
    const { valid } = await form.value.validate()
    if (!valid) return

    await saveWorkflow()
  } catch (error) {
    reportSaveError(error)
    return
  } finally {
    isSaving.value = false
  }

  emit("saved")
}
</script>
```

Use the project's supported imports, ref inference, validation result, save/error handling, and completion payload. Preserve existing action-slot placement, authorization, Cancel isolation, pending-update policy, and save lifetime; the parent may navigate on successful completion, not on an attempted or failed save. This example assumes saving resolves only after persistence succeeds and rejects on failure. It does not replace a deliberately different submission contract.

Use past-tense notifications such as `saved`, `created`, or `deleted` only after the action completes successfully. A `save` or `submit` event may instead be a command asking another owner to perform work; do not rename that command to `saved` before persistence occurs. Keep existing completion payloads and update affected emitters and listeners together when changing an event contract.

For a record-specific create or update, include the saved record's ID when the successful operation returns it. For example, an editor whose `saveWorkflow()` returns the persisted `Workflow` can declare and emit:

```typescript
const emit = defineEmits<{
  updated: [workflowId: Workflow["id"]]
}>()

async function updateWorkflow() {
  const savedWorkflow = await saveWorkflow()
  emit("updated", savedWorkflow.id)
}
```

A parent that simply refreshes its list can ignore the argument. Use the save result, not a selection that might have changed during the request. Do not manufacture an ID, send the whole model, or add a second event. A signal such as `dismissed` needs no payload when it does not identify a record.

For ordinary post-save notification, reuse that completion event rather than exposing an optional `afterSave` prop and calling `await props.afterSave?.()` inside submission. Awaiting parent refresh or navigation in the child's persistence `try` block can misreport a parent follow-up failure as a failed save. The example emits after the save error boundary and loading cleanup; the parent owns its separate follow-up and error feedback:

```vue
<template>
  <WorkflowForm @saved="onSaved" />
</template>

<script setup lang="ts">
async function onSaved() {
  try {
    await refreshWorkflow()
  } catch (error) {
    reportFollowUpError(error)
  }
}
</script>
```

These parent bindings represent an existing refresh and its feedback owner. Vue component `emit` does not await async listeners; neither `emit("saved")` nor `await emit("saved")` makes parent work part of the save promise or the child's saving state. The record remains saved if refresh or navigation fails; report and retry that follow-up with its parent owner, not by resubmitting persistence. During authoring and review, check that validation and persistence failures cannot emit completion and that parent follow-up failures cannot enter save-failure feedback.

This is not a ban on function-valued props. Preserve genuinely required function inputs, such as an established value resolver, and explicit asynchronous operation contracts whose result or ordering the child must await. An independently required awaited operation is not a completion notification; do not replace it with a fire-and-forget event or discard its rejection/ordering contract.

Choose the public interface by who can change the value. Use a named `v-model` for an intentionally shared mutable value, such as a filter both the parent and child edit. If only the child owns request status, keep the ref private. Notify a parent that needs to react to loading transitions; expose the _action_ the parent can invoke. For a list with an existing reactive `isLoading` ref and `refresh` operation:

```typescript
const emit = defineEmits<{
  loadingChanged: [isLoading: boolean]
}>()

watch(isLoading, (loading) => emit("loadingChanged", loading), { flush: "sync" })

defineExpose({ refresh })
```

The parent may invoke `refresh()` but cannot set loading. Here it needs both transitions, even if `refresh()` fails and clears the flag in the same tick. A synchronous watcher on this single boolean emits each change; the default batched watcher could miss both. Returning to idle does not mean a save succeeded. Use the successful operation's completion event for that.

Decide whether a public API is needed separately from its placement. Preserve legitimate component APIs, such as an input's imperative focus operation. Place a necessary `defineExpose` last in `<script setup>`, after the definitions it exposes, except that existing page [breadcrumb setup](#setup-priority-and-breadcrumbs) follows it when dependencies and lifecycle permit. For an existing native input with `ref="input"`:

```vue
<script setup lang="ts">
const input = useTemplateRef("input")

function focus() {
  input.value?.focus()
}

defineExpose({ focus })
</script>
```

Respect Vue's [exposure lifecycle](https://vuejs.org/guide/essentials/template-refs.html#ref-on-component): `defineExpose` must execute before the first top-level `await`. If setup awaits, keep exposure and its required definitions before that suspension rather than moving it past `await` to satisfy the last-declaration preference. An `await` inside a later-invoked handler is not a top-level setup suspension. Do not remove an accepted public API or change initialization order merely to apply this convention.

Prefer a plain exposed verb when the component ref already identifies its subject. Use `filesList.value?.refresh()`, not `filesList.value?.refreshFiles()`; the child can expose its existing `refreshFiles` implementation as `refresh`. Keep a qualifier that tells the caller which narrower effect to expect: `form.value?.resetValidation()` clears validation state, not the form's values, so `reset()` would misdescribe that operation. Preserve established public method names and stronger project-local API conventions outside the requested change.

#### Name Events That Delegate to an Optional Component Ref

When a template event delegates through an optional component ref, bind a script handler named for the user's action. Keep the ref lookup and availability check in that handler so the template shows what the action does. A direct binding to an existing purpose-named handler is sufficient; do not insert another wrapper just to rename it.

For an input that already exposes `focus()`, replace a binding such as `@click="searchInput?.focus()"` with:

```vue
<template>
  <section>
    <button
      type="button"
      @click="focusAttachmentSearch"
    >
      Focus Attachment Search
    </button>
    <AttachmentSearchInput
      v-if="props.isSearchAvailable"
      ref="searchInput"
    />
  </section>
</template>

<script setup lang="ts">
import { useTemplateRef } from "vue"

import AttachmentSearchInput from "./AttachmentSearchInput.vue"

const props = defineProps<{
  isSearchAvailable: boolean
}>()

const searchInput = useTemplateRef("searchInput")

function focusAttachmentSearch() {
  return searchInput.value?.focus()
}
</script>
```

The action still does nothing when the input is not mounted and calls the same public method otherwise. Preserve any existing arguments, receiver, modifiers, and async behavior when naming an event. This is not a ban on template refs, independently owned child actions, or simple inline expressions that already communicate their purpose, such as `@click="isOpen = false"`.

### Commit a Validated Field Draft

Let a field render provisional input independently of the last accepted value. If the input registers a framework rule, don't call that rule again in the model setter. Let the framework render its own messages and use the result for the exact draft being committed. Reuse the existing commit point: the example commits on Apply; if an input already publishes results as users type, consume the result paired with that draft instead of adding a second submit or validation path.

For a page-size input in a project that already uses Lodash, the field's rule can accept the input's actual emitted values (strings, primitive numbers, or `null`). The type predicate does not establish an integer or a permitted range:

```typescript
function validatePageSize(value: string | number | null): true | string {
  if (!isNumber(value)) return "Enter a number."
  if (!Number.isInteger(value)) return "Enter a whole number."
  if (value < 1 || value > 100) return "Enter a page size from 1 to 100."

  return true
}
```

Use an established predicate only if it preserves the input contract; keep a primitive-only check if boxed values can reach the boundary. `NaN` passes Lodash's type test, but not the integer test. Don't convert a blank draft into zero or change the server's independent validation.

For a one-field Vuetify form with an Apply action, use `v-model="pageSizeDraft"` and `:rules="[validatePageSize]"` on the number input, and `validate-on="submit lazy"` and `@submit.prevent="applyPageSize"` on the form. With this single synchronous rule, the framework validates the submitted value and displays feedback at Apply. With `pageSizeDraft` as a `ref<number | null>` and the form owned by the disposable field editor, its handler consumes Vuetify's submit result once:

```typescript
let disposed = false

onScopeDispose(() => {
  disposed = true
})

async function applyPageSize(event: SubmitEventPromise) {
  const submittedPageSize = pageSizeDraft.value
  const { valid } = await event

  if (disposed || !valid || submittedPageSize === null) return
  if (submittedPageSize !== pageSizeDraft.value) return

  updatePageSize(submittedPageSize)
}
```

A blank or invalid draft stays visible without replacing the accepted page size. Only validation of the submitted value permits a commit; a newer draft or disposed editor doesn't publish the old result. If the field can disappear while its form stays mounted, bind that guard to the field's lifetime, not the outer form. Use the framework's actual result and its input attribution; an overall valid flag retained from an earlier draft isn't evidence about a new draft.

### Accepted Form Guards

In loading-controlled create/edit form handlers under this convention, use `if (isNil(form.value)) return` for the template-ref availability guard and remove redundant `isCreating`/`isSaving` early returns. Reuse the project's supported `isNil` import and narrowing for both `null` and `undefined`; do not substitute a null-only or truthiness check. Apply an accepted correction to the relevant sibling create/edit handlers in the PR, including their guards and imports, rather than fixing only the reported line.

This maintainer-accepted form convention supersedes the earlier unresolved guard-removal boundary; it is not contingent on proving that loading blocks every submission path. Keep validation, authorization, error/finally handling, and save ownership intact. Retain genuinely distinct request-ownership/concurrency guards outside these redundant form checks, including an explicitly accepted queued or reject-while-pending operation contract. Do not remove guards from unrelated downloads, lookups, or other workflows by analogy. When interaction safety itself is disputed, verify that behavior separately rather than inventing a universal keyboard guarantee from a style decision.

### UI-Gated Action Guard Ownership

The accepted guard-ownership convention also covers actions such as retirement, not just create/edit forms. Inspect each changed action's actual template entry points, relevant callers and sibling actions, and existing authorization and concurrency owners. When the accepted template policy visibility and loading presentation already own those UI decisions, omit speculative handler policy/busy early returns rather than repeating them solely because the action changes data.

For the reviewed retirement contract, a button with `v-if="policy?.destroy"`, `:loading="isDeleting"`, and `@click="retire"` invokes a handler that confirms and performs the request without repeating `if (!policy.value?.destroy || isDeleting.value) return`. Retain the existing confirmation (including its cancellation path), server authorization, validation where applicable, request/error propagation, and `finally` cleanup. Apply the accepted correction to equivalent in-scope sibling actions, not to unrelated operations.

Template visibility is not server authorization, and loading is not proof that every activation path is blocked. Preserve independently required authorization, direct-entry safety, and explicitly accepted concurrency contracts, such as a shared command callable outside the gated UI that rejects overlapping requests. Establish those owners from actual callers and operation contracts, not hypothetical invocation paths. If required context is unavailable, report the missing evidence rather than guessing redundancy or deleting guards mechanically. Assess disputed keyboard, form, or direct-call behavior separately under [Loading and Disabled State](#loading-and-disabled-state).

### Navigation-Only Cancel Controls

When Cancel only navigates to a known destination, prefer the component's supported router-link `:to` binding over a child `cancel` emit, parent listener, and handler that only calls `router.push`. Remove that relay together, preserving the destination and every route parameter. Keep imperative cancellation when it resets a draft, confirms unsaved changes, closes a dialog, or aborts an operation; a link alone does not perform those actions. Successful-save notifications remain events, not links.

For a form's navigation-only Cancel action, this template excerpt uses the same pending presentation as Save while retaining the existing details destination and string identifier:

```vue
<v-btn
  :loading="isSaving"
  type="button"
  :to="{
    name: 'workflow-details',
    params: {
      workflowId: props.workflowId,
    },
  }"
>Cancel</v-btn>
```

Use the actual destination, inputs, and busy condition. Loading is the accepted pending presentation for Cancel as well as Save; it is not proof that every link or keyboard path is blocked. Preserve existing route-leave/unsaved-change checks and in-flight save lifetime. If the application independently requires no navigation while saving, retain its supported enforcement, including conditional omission with an explanation when needed; do not invent a restriction for a page that permits navigation. Verify disputed activation behavior against the installed Vue Router/Vuetify version under [Disputed Interaction Behavior](../workflows/browser-qa-workflow.md#disputed-interaction-behavior).

### Singular Invocation State and Shared Collections

When `useWorkflowStep(workflowStepId)` has a component-scoped single-record contract, each invocation owns one selected step and its local lifecycle, not a hidden shared `steps: Record<number, StepState>` registry. Two independent callers retain isolated local state; changing one caller's selection or disposing it must not switch or tear down the other's lifecycle. Keep collection-wide saved records/subscriptions with their explicit collection owner and review selection changes and teardown against that contract.

Singular naming alone is not a ban on shared resources: explicitly shared collections/caches and the accepted [single active context](#idempotent-shared-active-context) have different ownership. Do not infer universal discard-on-navigation behavior or require every singular resource to own an editing draft.

### Loaded-Resource Projections

Expose reusable reactive projections of loaded records as named computed helpers on the owning resource composable, following neighboring helper names and return sections. With existing saved player refs:

```typescript
// Inside useWorkflowStepPlayers:
const asPlayerAttributes = computed(() =>
  workflowStepPlayers.value.map(({ userId, role }) => ({ userId, role }))
)

return {
  workflowStepPlayers,

  // helpers
  asPlayerAttributes,
}
```

The component consumes `const { asPlayerAttributes } = useWorkflowStepPlayers(query)` rather than repeating a component-local `playerAttributesFromSavedPlayers` conversion; ref changes recompute the projection. The fields are illustrative, not creation-payload semantics. Keep component-specific editable drafts, unsaved-state transformations, and editing workflows with their actual owners; not every transformation belongs in data access.

## Reactive Identifier Roles

Give composable inputs plain domain names. Use `normalized<FullDomainIdentifier>` for a computed ref that exposes the unwrapped identifier itself. Keep normalization reactive rather than capturing an input once:

```typescript
import { computed, toValue } from "vue"
import type { MaybeRefOrGetter } from "vue"

function useWorkflow(workflowId: MaybeRefOrGetter<number | null>) {
  const normalizedWorkflowId = computed(() => toValue(workflowId))
  return { normalizedWorkflowId }
}
```

Use `static<FullDomainIdentifier>` for an existing, meaningful local scalar unwrapped from a reactive identifier and held fixed for one operation or callback evaluation. In a synchronous computed getter, keep the unwrap inside the getter so Vue tracks the read and reevaluates it when the source changes. The scalar is fixed only for that evaluation; the computed ref that returns the ID itself is still `normalizedCategoryId`.

```typescript
const normalizedCategoryId = computed(() => toValue(categoryId))
const filteredRows = computed(() => {
  const staticCategoryId = toValue(categoryId)
  return rows.filter((row) => row.categoryId === staticCategoryId)
})
```

Name an existing capture without adding or moving one solely for naming. In particular, hoisting `toValue(categoryId)` outside the getter would turn a tracked read into a one-time capture.

Normalization is not user selection; genuine selection projections retain meaningful selected-state names. In [watch handlers](#watch-handler-definition-and-registration) prefer `new<DomainName>` for newly observed values, including tuples, and accurate previous-value names:

```typescript
type WorkflowSelection = [typeof normalizedWorkflowId.value, typeof normalizedWorkflowStepId.value]

function handleObservedSelectionChange(
  [newWorkflowId, newWorkflowStepId]: WorkflowSelection,
  [previousWorkflowId, previousWorkflowStepId]: WorkflowSelection
) {
  handleSelectionChange(
    newWorkflowId,
    newWorkflowStepId,
    previousWorkflowId,
    previousWorkflowStepId
  )
}

watch([normalizedWorkflowId, normalizedWorkflowStepId], handleObservedSelectionChange, {
  flush: "post",
})
```

The watcher excerpt assumes existing sources and handler; preserve sources, logic, options, and the actual previous-value availability contract when applying a naming correction across analogous in-scope watchers.

The same `static<FullDomainIdentifier>` name applies to an existing async operation's fixed captured identifier:

```typescript
const staticCategoryId = unref(categoryId)
if (staticCategoryId == null) return

await categoriesApi.update(staticCategoryId, attributes)
```

Here the scalar is an operation-start snapshot for narrowing and keeping the operation tied to the same ID across a wait, not a class static member or live input. Match the captured domain: `state.workflowId` becomes `staticWorkflowId`, not `staticWorkflowStepId`. Preserve the capture point, nil guard, and operation behavior; do not replace live inputs, rename meaningful request objects, or introduce coordination mechanisms solely for naming.

In a component handler, read scalar props as `props.field` rather than destructuring several IDs just to shorten their names. Destructuring a nested object for a cohesive operation is a separate choice. When a completion event identifies the item acted on, carry that identity across the wait. For example, pass the clicked step's ID to the handler:

```typescript
async function completeStep(stepId: number) {
  await stepsApi.complete(props.responseId, stepId)
  emit("completed", stepId)
}
```

The request reads the current response ID when it starts. If the selection changes while it is pending, the event still names the clicked step. If the event also needs the original response ID, capture it before awaiting rather than rereading the prop afterward.

## Watch Handler Definition and Registration

Define each Vue `watch` handler outside the call, in the scope that owns the reaction, and pass it by reference. Keep the observed sources, handler reference, and options visible in the registration. A handler used by only one watcher still belongs in that owning scope, not in a new module.

Keep the registration at its existing lifecycle point and preserve source order, callback inputs, cleanup and return behavior, and watch options. This rule applies to the handler argument, not inline source getters or callbacks for unrelated APIs.

Name watched callback inputs for their role: `newWorkspaceId` and `oldWorkspaceId`, or `newFieldId` and `newDraftText` when destructuring the new-values tuple below. This preference applies to callback arguments, not source refs or other locals. Omit unused trailing arguments; if a later argument requires an unused position, follow the project's unused-parameter convention, such as `_oldValues`.

```typescript
watch(workspaceId, rememberPreviousWorkspace)

function rememberPreviousWorkspace(newWorkspaceId: string, oldWorkspaceId: string) {
  recordWorkspaceTransition(oldWorkspaceId, newWorkspaceId)
}
```

### Inputs for One Async Watcher Run

For async work owned by a watcher, take the work inputs from the callback and use them unchanged for that run. A later run handles the new inputs. If a superseded run must not publish, register invalidation before the first `await` rather than rereading the same reactive sources to reconstruct which run is current.

```typescript
watch([activeFieldId, draftText], validateDraftForField, { flush: "sync" })

async function validateDraftForField(
  [newFieldId, newDraftText]: [string | null, string],
  _oldValues: [string | null, string],
  onCleanup: (invalidate: () => void) => void
) {
  if (newFieldId === null) return

  let current = true
  onCleanup(() => {
    current = false
  })

  const valid = await validateDraft(newFieldId, newDraftText)
  if (!current || !valid) return

  commitDraft(newFieldId, newDraftText)
}
```

Here `validateDraft` is the existing async check, not a second evaluation of an input rule already owned by a form. `activeFieldId` and `draftText` are scalar refs, and the consumer requires invalidation before any continuation can publish after either input changes. With `flush: "sync"`, cleanup runs when the watcher reruns on that change, without batching, and when the watcher stops. With the default batched flush, cleanup happens before the next callback actually runs (or on stop), not at the instant of mutation. Use the existing batching or invalidation policy when it gives the required ordering; don't use synchronous flush for frequently mutated collections just to copy this example. No invalidation guard is needed for a synchronous handler with no deferred publication, and intentional live reads of state outside the captured inputs remain valid.

### Watcher-Local Hydration

Keep hydration local to its owning component or composable. Define the handler beside its registration and use the observed `new<DomainName>` values rather than rereading the outer ref.

For example, replace a watcher-local function that rereads the resource:

```typescript
function populateScheduleFromRentalCar() {
  if (isNil(travelDeskRentalCar.value)) return

  schedule.startDate = travelDeskRentalCar.value.startDate
  schedule.endDate = travelDeskRentalCar.value.endDate
}

watch(
  [
    travelDeskRentalCar,
    () => travelDeskRentalCar.value?.startDate,
    () => travelDeskRentalCar.value?.endDate,
  ],
  populateScheduleFromRentalCar,
  { immediate: true }
)
```

With a handler that uses the saved-field values delivered by the watcher:

```typescript
function populateScheduleFromRentalCar([newStartDate, newEndDate]: [
  string | null | undefined,
  string | null | undefined,
]) {
  if (newStartDate === undefined || newEndDate === undefined) return

  schedule.startDate = newStartDate
  schedule.endDate = newEndDate
}

watch(
  [() => travelDeskRentalCar.value?.startDate, () => travelDeskRentalCar.value?.endDate],
  populateScheduleFromRentalCar,
  {
    immediate: true,
  }
)
```

This example assumes a loaded record's saved dates are `string | null`; `undefined` comes from an absent record. It hydrates immediately when loaded and when either saved value changes, including transitions to `null`. An absent record leaves the local schedule unchanged. Preserve the actual model's nil types, supported narrowing, field conversions, initialization, and watch options; a workflow that clears on absence must retain that behavior instead.

The source list is the trigger contract. Watch only values that independently require hydration, and consume those observed values rather than rereading the record. Replacing the record with equal saved dates does not reset local schedule bookkeeping in this field-driven contract. Retain a whole-record or identity source when replacement independently requires work; this is not a ban on record watching. During review, justify each source and check initial loading, relevant field changes, equal-value replacement, absence, and unrelated edits. Do not add universal `deep: true` or broaden hydration so unrelated edits overwrite local state.

## Independent Resource Query Setup

Give independent resources separate domain-named query definitions beside their composable calls, with one blank line between groups, even when query shapes currently match:

```typescript
const workflowStepsQueryOptions = computed(() => ({
  where: { workflowId: normalizedWorkflowId.value },
}))
const { workflowSteps } = useWorkflowSteps(workflowStepsQueryOptions)

const workflowStepPlayersQueryOptions = computed(() => ({
  where: { workflowId: normalizedWorkflowId.value },
}))
const { workflowStepPlayers } = useWorkflowStepPlayers(workflowStepPlayersQueryOptions)
```

These excerpts assume the existing query contracts support the shown ID type; preserve actual values and reactivity. Do not deduplicate solely because shapes match, invent a state abstraction, or split intentionally shared configuration.

Avoid `value ?? undefined` for reactive query identifiers. Pass the nullable ID directly when the existing query accepts it. If a present ID is required, guard missing selection before constructing the query and retain the existing request-skip mechanism:

```typescript
const workflowStepPlayersQueryOptions = computed(() => {
  const workflowStepId = selectedWorkflowStepId.value
  if (workflowStepId == null) return null

  return { where: { workflowStepId } }
})

const { workflowStepPlayers } = useWorkflowStepPlayers(workflowStepPlayersQueryOptions, {
  skipWatchIf: () => workflowStepPlayersQueryOptions.value === null,
})
```

Here `null` must be the project's supported absent-query sentinel and the existing caller must skip the request; never turn missing selection into an unfiltered request. Use the actual project's sentinel and guard instead of adding another query abstraction. This is not a general ban on nullish coalescing or intentional boundary transformations.

## Direct Prop Refs

When exposing an unchanged prop as a ref, prefer `toRefs(props)` over a `computed` getter that only returns that prop. For existing component props:

```typescript
import { toRefs } from "vue"

const { workflowStepId } = toRefs(props)
```

This replaces `computed(() => props.workflowStepId)` without capturing a one-time value: the ref continues to read current prop updates. Preserve prop types, defaults, optionality, and readonly ownership. Keep `computed` for actual derivation, such as combining parent and request loading flags; this preference does not ban computed values or objects containing refs.

For parsing or another transformation, read `props.<name>` directly inside the computed getter instead of creating an intermediate prop ref solely for that derivation. With an existing string `travelAuthorizationId` prop and an established `parseInt` conversion:

```typescript
import { computed } from "vue"

const travelAuthorizationIdAsNumber = computed(() => parseInt(props.travelAuthorizationId))
```

The getter tracks prop updates, so a change from `"5"` to `"9"` updates the derived value from `5` to `9`; do not move the prop read or conversion outside the getter into a one-time snapshot. Name numeric derivations of string route props `<propName>AsNumber` and update their numeric consumers together, including relevant sibling edit/detail pages in the PR. Keep the external prop name and route parameter keys unchanged; callers needing the original string continue to use that representation. Preserve the accepted conversion function, radix, invalid-input behavior, and prop contract rather than introducing a new parser or fallback. This distinguishes the parsed representation; it does not require an `AsNumber` suffix on every numeric value or an unchanged numeric prop ref.

During authoring and review, distinguish derivation-only refs from refs with independent consumers. Remove the intermediate binding and an unused `toRefs` import only when no other use remains. Preserve `toRefs(props)` for unchanged reactive inputs, such as a composable accepting the original string ref, and retain refs needed by other consumers. This is a scoped removal of redundant indirection, not a ban on combining legitimate refs and derived values in one component.

### Reactive Presentation Defaults

When a supported optional presentation override falls back to another reactive input, prefer a named computed default over an inline template fallback such as `:block="block ?? smAndDown"`. This is an actual derivation, unlike an unchanged prop pass-through under [Direct Prop Refs](#direct-prop-refs). For a component that already supports an optional boolean `block` override:

```vue
<template>
  <v-btn :block="isBlock">
    <slot />
  </v-btn>
</template>

<script setup lang="ts">
import { computed } from "vue"
import { useDisplay } from "vuetify"

const props = withDefaults(
  defineProps<{
    block?: boolean
  }>(),
  {
    block: undefined,
  }
)

const { smAndDown } = useDisplay()
const isBlock = computed(() => props.block ?? smAndDown.value)
</script>
```

The explicit `undefined` default preserves absence for this optional Boolean prop instead of Vue casting an omitted Boolean to `false`. Use the project's supported prop declaration/default mechanism to retain that distinction. `??`, unlike `||`, honors an explicit `false`: with no override, responsive changes update `isBlock`; either `true` or `false` overrides the responsive value; clearing the override to `undefined` resumes the current responsive default. Read both inputs inside the getter rather than capturing setup-time snapshots, so override changes and applicable responsive changes remain reactive.

During authoring and review, verify omitted/`undefined`, explicit `false`, and explicit `true` overrides across responsive changes and after clearing the override. Preserve the component's actual supported defaults, nullability, and consumers; this preference neither requires adding an optional prop nor decides whether an existing presentation prop is needed. For a direct reactive binding with no fallback or transformation, keep the unchanged prop rather than adding a computed wrapper.

### Display-Only Validation Messages

If a component owns a display message and blank means no error, make its computed value a string. Bind it directly and derive visibility, activation, and invalid state from that same nonempty value. For a field with its own `true | string` check (not one already registered with a form framework):

```vue
<template>
  <input
    v-model="pageSizeDraft"
    type="number"
    :aria-invalid="pageSizeError !== ''"
  />
  <p
    v-if="pageSizeError !== ''"
    role="alert"
  >
    {{ pageSizeError }}
  </p>
</template>

<script setup lang="ts">
const pageSizeError = computed(() => {
  const result = validatePageSize(pageSizeDraft.value)

  return result === true ? "" : result
})
</script>
```

That adapter doesn't change what the validator returns. Avoid a nullable local message plus separate fallback and visibility checks that can disagree. For an externally owned nullable error, preserve what `null` means in the API or domain and adapt only at the presentation boundary.

## Established Watcher Guards

Before adding a watcher-control option to a composable, inspect the project's existing suppression convention. Where `useWorkflowStep` already supports a `skipWatchIf` predicate, reuse it rather than adding a parallel `watchId` switch. With existing `props`, the `toRefs` import, and that composable, ordinary automatic fetching retains its default:

```typescript
const { workflowStepId } = toRefs(props)
const { workflowStep, isLoading, refresh } = useWorkflowStep(workflowStepId)
```

When the caller owns the read but automatic fetching should run only while its panel is visible, pass the actual reactive condition:

```typescript
const { workflowStepId } = toRefs(props)
const { workflowStep, isLoading, refresh } = useWorkflowStep(workflowStepId, {
  skipWatchIf: () => !props.isPanelVisible,
})
```

Preserve ordinary immediate/ID-change fetching for default callers and the existing response to a reactive predicate becoming false. Keep explicit `refresh()` available to the caller that owns the refresh trigger; suppressing the watcher does not disable explicit reads or transfer ownership. A consumer that never initiates the read should use the existing resource owner's read boundary instead of calling the loading composable with a sentinel ID or an always-true skip. For example, the workflow owner can pass its existing reviewer roster and loading/error state to a progress component that only displays them.

For an ID-dependent read, a missing or ineligible selection is normal for automatic callers. Guard it in the watcher and in automatic invalidation callbacks before invoking the read; a skip is not an empty success. An explicit `fetch()` or `refresh()` without its required ID throws before changing state or starting I/O. Preserve operations that legitimately support no ID, and retain supported absent-selection sentinels for watchers that actually own the read.

Retain the composable's accepted cancellation and request-ownership contracts when the ID changes or clears, the guard suppresses watching, the scope disposes, or an obsolete request settles. An older request must not publish data, policy, or errors into a newer context. For a per-request model spinner, each request resets `isLoading` to `false` unconditionally in `finally`, even while a replacement is pending. For loading that represents the current view, follow the separate cleanup rule in [Record-Scoped Async Ownership](#record-scoped-async-ownership).

If callers genuinely need a new configurable skip and the project has no established convention, use an optional named `skip<Step>If` predicate in the options object, defaulted to `() => false`. Omission or `false` keeps ordinary behavior; `true` skips only the named step. `skipWatchIf` suppresses automatic watcher work, not explicit refresh. `skipInitialDelayIf` bypasses the first wait, not the poll. Do not add a second option for a gate the caller already owns, redesign an adequate watcher API, or change when an existing predicate is evaluated.

### Screen-Owned Visibility and Recovery Polling

Keep watched inputs, entry conditions, and synchronous cleanup registration visible at the watcher. Hand a multi-step workflow to a named operation that owns its timing, cancellation mechanics, and error handling. A local operation is enough when it stays cohesive; use a private module when the workflow is a distinct responsibility. Do not extract a pass-through helper for an ordinary guard and awaited refresh.

For a reusable poller, distinguish screen eligibility and an explicitly immediate first check from the [poller's default cadence](code-organization-reference.md#default-safe-lifecycle-apis). Passing a visibility condition or resuming immediately does not make the screen responsible for delays between attempts.

In this example adapted from [WRAP's attachment copy recovery](https://github.com/icefoganalytics/wrap/pull/918), the screen decides whether the attachment panel and browser tab are visible. It passes a live condition for whether to suppress automatic recovery polling, not the panel or document state:

```typescript
const {
  isCopyOutcomeUnknown,
  hasCopyFailed,
  publicRetryError,
  savedPublicFailureExplanation,
  checkCopyStatus,
  retryCopy,
} = useCopyRecovery(copyFolderId, {
  skipRecoveryPollingIf: () => !props.isPanelVisible || documentVisibility.value !== "visible",
})
```

Before the initial status read settles, the recovery composable registers a watcher on the supplied getter and its own nullable `recoveryTarget`. That target identifies the copy and its recovery window: it stays stable across visibility changes, changes for a new failed attempt or a new reconciliation window after an unreadable retry outcome, and clears when no recovery is needed. Eligibility stays with the operation. The watcher does not inspect screen visibility or compute deadlines:

```typescript
const updateFailedCopyPolling: WatchCallback<[CopyRecoveryTarget | null, boolean]> = (
  [newTarget, shouldSkip],
  [previousTarget, wasSkipped],
  onCleanup
) => {
  if (newTarget === null || shouldSkip) return

  const stopPolling = startFailedCopyRecovery(newTarget, {
    skipInitialDelayIf: () => newTarget === previousTarget && wasSkipped === true,
  })
  onCleanup(stopPolling)
}

watch([recoveryTarget, skipRecoveryPollingIf], updateFailedCopyPolling)
```

The operation's entry excerpt shows the distinct scheduling choice. It uses the window's retained deadline, not a new deadline on each watcher run:

```typescript
function startFailedCopyRecovery(
  target: CopyRecoveryTarget,
  {
    skipInitialDelayIf = () => false,
  }: {
    skipInitialDelayIf?: () => boolean
  } = {}
) {
  const polling = createFailedCopyPolling(target)
  if (skipInitialDelayIf()) {
    polling.reconcileNow()
  } else {
    polling.scheduleNextRead()
  }

  return () => polling.stop()
}
```

The named operations illustrate ownership, not APIs to add. Here the normal start delays its first read and schedules only within the window. Resuming the same window performs one immediate reconciliation read even after expiry; it never extends the deadline. The operation cancels pending waits and prevents stopped runs from publishing late status or scheduling further work. It retries eligible read failures within the same window and propagates unexpected ones through the existing application error boundary. A post-retry reconciliation must read after the restart request settles; a read already in flight cannot establish the new attempt's outcome. An unavailable status read does not prove the copy failed; use the separate [unknown-outcome presentation](#recovery-messages-and-action-names).

By contrast, a screen that only refreshes once when its selected folder changes can keep the read inline in the named watcher handler. Reuse the existing read's cancellation and error ownership; do not add this as a second watcher for the polling path above:

```typescript
async function refreshSelectedCopyStatus(newCopyFolderId: number | null) {
  if (newCopyFolderId === null) return

  await readCopyStatus(newCopyFolderId)
}

watch(copyFolderId, refreshSelectedCopyStatus)
```

Use the existing visibility inputs, watch timing, and recovery state. Do not snapshot a reactive condition or merely read it inside a `watch` callback and expect it to retrigger the watcher. When the screen already owns the watcher and its gate, pass no second visibility option to the operation. This boundary does not prevent UI-specific composables from reading the UI state they own.

Review the same copy through normal delay, a hidden panel or tab, and resume before and after the deadline. Expect cleanup on hide and one immediate reconciliation read on each resume, without a fresh window. Replace the target or unmount and verify that late work cannot update current state. Contrast a retryable read failure with an unexpected error, and verify that a read started before retry settled cannot reconcile the new attempt. Separately check the current retry error, saved explanation, and fallback in order, then make the latest outcome unknown despite a saved failure and verify the separate message and read-only action.

## Mutable Component Workflow Snapshots

Prefer `ref` or an appropriate `reactive` object for mutable component-owned workflow state, including nullable saved snapshots. A snapshot that is replaced and reset to `null` fits a nullable ref. For example, this component script excerpt uses the existing nullable `departureDate` and `departureTime` refs to save the manual schedule before flight matching first replaces it:

```typescript
const scheduleBeforeFlightMatching = ref<{
  departureDate: string | null
  departureTime: string | null
} | null>(null)

function captureManualSchedule() {
  if (scheduleBeforeFlightMatching.value !== null) return

  scheduleBeforeFlightMatching.value = {
    departureDate: departureDate.value,
    departureTime: departureTime.value,
  }
}

function restoreManualSchedule() {
  const savedSchedule = scheduleBeforeFlightMatching.value

  if (savedSchedule === null) return

  departureDate.value = savedSchedule.departureDate
  departureTime.value = savedSchedule.departureTime
  scheduleBeforeFlightMatching.value = null
}

function resetManualScheduleSnapshot() {
  scheduleBeforeFlightMatching.value = null
}
```

Keep capture at the existing transition before the first matching overwrite, not on every refresh; repeated captures must retain the original manual values until restore/reset. Restore the saved fields before clearing the snapshot, and preserve the existing no-snapshot behavior and reset trigger. In script, update every snapshot guard, read, replacement, and reset to use `.value`; a `reactive` container instead uses its supported property access consistently. Preserve the real field types, nullable contents, copy depth, capture timing, restore behavior, and object-identity requirements rather than adopting this illustrative schedule shape.

Constants and function-local temporary values such as `savedSchedule` stay plain. This component-owned state preference does not require rewriting private composable bookkeeping such as `savedWorkflow` in [Writable State and Reset Operations](#writable-state-and-reset-operations), exposing private state, or making every local reactive. Adding a reactive binding does not authorize extra watchers or new side effects. During authoring and review, inspect all accesses and the capture-once, restore, and reset paths within the requested scope.

## Writable State and Reset Operations

Follow the established reactive-state plus `...toRefs(state)` return pattern for ordinary writable composable state. Prefer caller-side `error.value = capturedError` over `readonly(error)` plus a trivial `setError` wrapper when no accepted invariant requires the action. Keep meaningful operations, including reset and actions that actually protect invariants; this is not a blanket removal of store actions or permission to rewrite unrelated composables.

Internally, read and assign `state.workflow` or `state.isLoading` directly instead of destructuring `toRefs(state)` into internal aliases. Keep ref conversion at public return or genuine ref-consuming boundaries:

```typescript
const state = reactive<{
  workflow: Workflow | null
  isLoading: boolean
}>({
  workflow: null,
  isLoading: false,
})
let savedWorkflow: Workflow | null = null

function reset() {
  state.workflow = savedWorkflow
  state.isLoading = false
}

return { ...toRefs(state), reset }
```

The private saved value stays private and the public refs remain writable/reactive, not plain snapshots. Preserve actual reset/copy semantics. Inspect analogous in-scope composables when correcting this pattern. This does not ban `toRefs(props)`, consuming another composable's public refs, or refs required at real boundaries; do not expose private state just to spread it.

When writable state fields need declared types, prefer a complete object type on `reactive<{ ... }>(...)` over assertions on individual initializers such as `items: [] as Item[]`. For example, with the existing `Item` type:

```typescript
const state = reactive<{
  items: Item[]
  loading: boolean
  error: Error | null
}>({
  items: [],
  loading: false,
  error: null,
})

return { ...toRefs(state) }
```

Preserve initial values, writable returned refs, and runtime state ownership. Leave accurately inferred values alone and retain genuinely necessary assertions; this is a scoped typing preference, not a mandate to annotate every value or a blanket assertion ban.

When an operation restores initial/empty state and siblings call that operation `reset`, use `reset` rather than a specialized synonym such as `clearError`. Inspect sibling contracts first and retain names for genuinely different operations. Apply accepted API changes to affected callers and tests together, preserving behavior and required invariant boundaries.

## Composable-Local Helpers

Prefer declaring private helpers inside the composable whose behavior they implement. A helper can be stateless and still belong there: decide by who owns the behavior, not whether the function closes over reactive state or how many callers it has.

For example, keep `nextPollDelay` inside `useAttachmentStatusPolling` when it caps the delay at the time remaining in that operation's polling window. It can call an existing generic `calculateBackoff` utility without moving the reusable calculation into the composable. Likewise, keep the decision about which status-read errors this operation retries inside the polling composable rather than assigning that policy to the scheduler.

Follow [Ownership Before Extraction](module-boundary-reference.md#ownership-before-extraction) for independently owned algorithms and genuinely shared helpers. Keep module-lifetime code at module scope when moving it would change initialization, identity, or state shared across composable instances. Apply the preference to the helper being authored or reviewed; do not move unrelated declarations.

## Composable Result Type Names

Reuse an existing domain type if the composable exposes that same contract. When the composable owns a distinct named result, name it for the domain concept it exposes, and qualify it only for a caller-visible role. For example, `useCollaborativeInventory` can expose `CollaborativeInventoryItem` instead of `InventoryItemRow` when the same synchronized item is available to list and detail consumers. Use `EditableCollaborativeInventoryItem` if an editor-owned variant has a distinct draft contract.

Keep `Row` for an actual table or storage row contract, not for the way one consumer happens to render the result. If the composable exposes the same serialized payload unchanged, keep the [transport type](code-organization-reference.md#serialized-transport-type-names) rather than renaming it.

## Composable Return-Object Sections

Group related returned values so a composable's public API is easy to scan. Inspect nearby composables for meaningful section labels; when following the established `// helpers` pattern, put derived helper values in a separate section after the returned resource functions. This organizes the return object, not declaration order or domain ownership.

With existing state refs, resource functions, and a derived `itemCount`, the returned bindings can be grouped as follows:

```typescript
return {
  items,
  loading,

  fetch,
  refresh: fetch,

  // helpers
  itemCount,
}
```

Keep the same property names, values, refs, and function identities. Preserve spreads, property precedence, getters, evaluation order, and any order-sensitive consumer behavior; do not mechanically reorder behavior-sensitive entries to obtain the layout. Keep declarations beside their dependencies and direct derived state. Do not add empty or unnecessary sections, move domain logic into a composable, or sweep unrelated modules.

### Resource Read Implementation and Alias

For application-owned resource-read composables, name the implementation `fetch`, call `fetch` internally, and return `refresh: fetch` as the same function, not another request path:

```typescript
async function fetch() {
  // Existing ID guards, read, publication, and completion ownership stay here.
  const { workflow, policy } = await workflowsApi.get(normalizedWorkflowId.value)
  publishCurrentResult(workflow, policy)
}

watch(normalizedWorkflowId, fetch, existingWatchOptions)

return { fetch, refresh: fetch }
```

This is a naming/alias excerpt using existing API, watcher, and ownership helpers, not a complete lifecycle implementation. Preserve existing read behavior, manual refresh, caching, and initialization semantics; the naming does not authorize lifecycle changes or renaming component methods/third-party APIs.

## Record-Scoped Async Ownership

Start with the interaction the user can perform and what the view promises. If a user collapses and reopens an attachment list during a read, the reopened list may start a new read. While that read is pending, completion of the old one must neither replace the visible files nor turn off the current list’s loading indicator. A watcher that skips a fetch has learned nothing about the result: do not publish an empty list, mark it loaded, or clear its progress just because the watcher ran.

Keep invalidation with the caller that changes the active view, and completion with the fetch that owns the current result. Follow the actual path through mount, reopen, refresh, and disposal before adding a guard or reset. If that consumer cannot start a replacement request, do not copy request counters or cancellation machinery from one that can. The per-request model-composable flag below serves a different contract; it is not proof that the current view is ready.

A reactive ID is not evidence that a mounted consumer can switch records mid-request. Trace the key, mount condition, parent resets, and the state each completion can mutate:

- A route that keys a card by workflow ID replaces the card when that ID changes. If this is the only path to a different target, do not add an in-place target-switch guard to the card. Keep disposal handling that stops old work from publishing to shared state or triggering effects after leave.
- An unkeyed detail panel that can select B while a read for A is pending needs the current request owner to prevent A's completion from changing the data, error, or progress shown for B. Use the existing ownership mechanism at that boundary rather than duplicate it in each consumer.
- A card can still collapse or unmount while reading the same ID. Preserve the existing close or disposal handling and protect a reopened view if it starts a replacement read. This does not imply support for switching IDs in the same instance.

When the accepted view shows loading instead of old results, keep the last successful result in state rather than clearing it in watcher cleanup to drive the UI. With an active selection and a pending read, show loading and hide result-derived content and actions even if state still holds rows. When the selection clears, hide those results and actions without treating absence as loading or as a successful empty result. Publish the current result on success, including a genuinely empty result; on failure, show the existing error state rather than rendering retained data as current or treating the failure as empty. See [Replacing Collection Results](#replacing-collection-results) for the default when the list's previous result is still valid. Use the owned pending state for the view, preserve required stale-result protection, and do not add cancellation or request tracking merely to hide results.

For record/list data-access composables, name the owner of fetched records, policy, loading/error state, pending edits, and save completion. Bind data, policy, and error publication to the record/query context that started the read: an obsolete read must not publish these into a newer context. Check both context and request identity on success and failure.

Choose how to clear `isLoading` by what it represents, not its name or whether it lives in a composable:

- **Per-request model spinner:** each request clears the flag unconditionally in `finally`, including completed, cancelled, and superseded requests. This flag is not an outstanding-request counter: A can clear it while its replacement B is still pending.
- **Current-view loading:** only the request that still owns the view's loading flag clears it in `finally`, whether it succeeds or fails. After B replaces A, A settling leaves the view loading. This cleanup check is separate from the guards for publishing data, policy, or errors.

When cancellation is needed for the requested interaction and the existing transport supports it, prefer native `AbortController`/`AbortSignal` over a new cancellation abstraction or dependency. Do not add signal parameters or replace an adequate stale-result mechanism merely to gain cancellation; apply [Solve Real User Needs](../../rules/solve-real-user-needs.md). Pass the signal through the existing API client and keep cancellation at the relevant lifecycle boundary, such as selection clear or disposal of the consuming scope. Retain controller and record/query ownership checks around data, policy, and error publication: cancellation may arrive after completion or be unsupported by intermediate work. Treat an aborted read as cancellation without hiding ordinary failures from the current request. Reuse the project's supported cancellation and stale-result mechanisms without changing an independently accepted pending-operation contract.

For example, this model-composable excerpt assumes existing reactive `state` fields, a normalized ID ref, and a signal-capable API. Its `state.error` assignment represents the project's existing handled-read-error contract; retain the established application boundary for unexpected failures under [Error Ownership and Local Recovery](code-organization-reference.md#error-ownership-and-local-recovery).

```typescript
let currentController: AbortController | null = null

async function fetch() {
  currentController?.abort()
  const controller = new AbortController()
  const workflowId = normalizedWorkflowId.value
  currentController = controller
  state.isLoading = true
  state.error = null

  try {
    const { workflow, policy } = await workflowsApi.get(workflowId, {
      signal: controller.signal,
    })
    if (
      controller.signal.aborted ||
      currentController !== controller ||
      normalizedWorkflowId.value !== workflowId
    ) {
      return
    }

    state.workflow = workflow
    state.policy = policy
  } catch (error) {
    if (
      controller.signal.aborted ||
      currentController !== controller ||
      normalizedWorkflowId.value !== workflowId
    ) {
      return
    }

    state.error = error
  } finally {
    state.isLoading = false
    if (currentController === controller) {
      currentController = null
    }
  }
}
```

Keep the existing missing-ID/query guard, watcher, selection-clear cancellation, and scope-disposal behavior around this operation. The guarded controller cleanup releases only its own controller; it never guards `state.isLoading = false`. Do not adopt this transport signature, error shape, or cancellation mechanism where the project's existing contract differs.

For comparison, this current-view list can start a replacement read and already aborts reads on scope disposal. Its controller is only a replaceable cancellation handle and the identity of the latest request, not a pending flag. The next fetch aborts and replaces it; `finally` clears only the current-view flag and need not reset the handle. Keep clearing handles where absence means idle or cleanup releases resources. Do not introduce cancellation machinery for reads that cannot overlap.

```typescript
let requestController: AbortController | undefined

async function fetch() {
  requestController?.abort()
  const controller = new AbortController()
  const workflowId = normalizedWorkflowId.value
  requestController = controller
  state.isLoading = true
  state.error = null

  try {
    const attachments = await attachmentsApi.list(workflowId, {
      signal: controller.signal,
    })
    if (
      controller.signal.aborted ||
      requestController !== controller ||
      normalizedWorkflowId.value !== workflowId
    ) {
      return
    }

    state.attachments = attachments
  } catch (error) {
    if (
      controller.signal.aborted ||
      requestController !== controller ||
      normalizedWorkflowId.value !== workflowId
    ) {
      return
    }

    state.error = error
  } finally {
    if (requestController === controller) {
      state.isLoading = false
    }
  }
}

onScopeDispose(() => {
  requestController?.abort()
})
```

As in the model example, the watcher and selection guards are outside the excerpt. Keep those boundaries and the existing error contract; use disposal cancellation only where the consuming scope owns the read. Neither the abort status nor the record/query check decides loading cleanup.

Canceling an obsolete read does not roll back a committed mutation. A save for A finishing while B is displayed must settle A's accepted operation without overwriting B's model or recovery state. If edits/failures/retry must survive navigation, give them explicit record-scoped ownership under the existing editor lifetime/draft contract rather than silently dropping them or creating a parallel canonical model.

Verify controlled completion order: start A, start B, then settle A while B is still pending. Try both a late success and a stale failure from A, even if cancellation was requested. Neither may publish data, policy, or errors. After A settles, expect the per-request model spinner to be off but the current view to still show loading. Then settle B: its success or ordinary failure follows the existing publication/error contract and clears loading. Where selection clear or disposal cancels the read, confirm cancellation is silent and blocks stale publication. Finish save A after selecting B and observe both B's unchanged model/recovery state and A's persisted outcome. Add failed-draft retry only when it is part of the accepted contract. A cited risk or a shared-guidance change is not proof of a reproduced or fixed downstream application defect.

### Per-Record UI Pending Flags

When IDs in a Set represent only row-pending booleans, prefer a descriptive ID-keyed boolean record and direct indexed UI reads instead of membership checks:

```typescript
const isReorderingByWorkflowStepId = reactive<Record<number, boolean>>({})

async function reorder(sourceId: number, destinationId: number) {
  isReorderingByWorkflowStepId[sourceId] = true
  isReorderingByWorkflowStepId[destinationId] = true
  try {
    await reorderWorkflowSteps(sourceId, destinationId)
  } finally {
    delete isReorderingByWorkflowStepId[sourceId]
    delete isReorderingByWorkflowStepId[destinationId]
  }
}
```

Bind the row's loader directly, for example `:loading="isReorderingByWorkflowStepId[workflowStep.id]"`; absent entries are not pending. Keep the existing operation ownership/concurrency contract and release both affected flags on success or failure. The example assumes the existing contract prevents overlapping owners for those rows; do not change that contract or introduce concurrency mechanisms solely for this representation. Sets remain appropriate for genuine collection membership and deduplication; no entries are required for every row.

## Utility-Style Scoped Presentation

Compose presentation from small utility-style classes inline in the template, including conditional class bindings, rather than semantic component/state classes bundling multiple styling decisions. Reuse suitable framework utilities when they preserve appearance; define missing custom utilities in the component's local `<style scoped>` block. This is Tailwind-like composition, not a request to install Tailwind or introduce global CSS.

Prefer avoiding authored `!important` overrides that fight framework utilities or child layout rules. Resolve conflicting declarations at the owning component; reuse suitable framework utilities and define missing small utility-style classes in the local `<style scoped>` block rather than escalating specificity. Preserve responsive behavior, theme values, and interactions. This is a preference within the affected scope, not a ban on framework-generated important declarations or a reason to remove an explicitly required local exception, install Tailwind, or rewrite unrelated CSS.

Preserve framework/theme values, appearance, interactions, accessibility state, and behavioral, drag, or test-selector hooks. The preference concerns presentation, not every class name. Apply it within the affected scope rather than renaming unrelated classes. The intent is easier Vuetify upgrades without adding another styling framework.

### Multiline Reactive Class Objects

Format class-object entries on separate lines, including single-entry objects: keep the opening brace, each entry, and the closing brace on separate lines. This readability preference is distinct from caching; a formatter accepting a compact expression does not establish the requested structure.

For a reactive derived class object, consider a named `computed` binding consumed directly by `:class`. With existing reactive `workflowStep` and `activeGroupStartOrder` refs:

```typescript
const revertButtonClasses = computed(() => {
  return {
    "mr-2": workflowStep.value.order < activeGroupStartOrder.value,
  }
})
```

```vue
<button type="button" :class="revertButtonClasses">Send Back</button>
```

Vue's [computed caching](https://vuejs.org/guide/essentials/computed.html#computed-caching-vs-methods) reuses the result while its reactive dependencies remain unchanged, so an unrelated component render can reuse the object instead of constructing the inline map again. Changes to the step order or active-group boundary still update the classes. This is cached derivation, not prevention of all component renders or evidence that a render loop was reproduced or fixed. Keep getters free of side effects.

Static class strings, simple boolean conditions, and legitimate inline expressions remain available; do not turn every template expression into a computed value. The named map still composes individual utility classes at the existing control's direct binding, not a semantic styling wrapper. Preserve caller-owned outer spacing, control behavior, and stronger local conventions. Apply an accepted formatting or caching correction to equivalent bindings within the requested authoring/review scope, not unrelated templates or repositories.

### Static Template Separators

Prefer ordinary template text over a space-only interpolation when compiled rendering preserves the required separator.

Before:

```vue
<strong>{{ row.label }}:</strong>
{{ " " }}
<span class="white-space-pre-wrap">{{ row.value }}</span>
```

After:

```vue
<strong>{{ row.label }}: </strong>
<span class="white-space-pre-wrap">{{ row.value }}</span>
```

Check actual rendered separation and intentional multiline value formatting; source whitespace alone may be condensed or removed by compilation. Keep dynamic interpolations and intentional whitespace-sensitive rendering. Do not substitute layout margins for meaningful text whitespace or sweep unrelated templates.

### Composed Page Heading Ownership

Before adding a card or form title, inspect the composed layout, routed page, and nested components together. Let the layout or page own the page heading; a nested card should not repeat that same heading merely because it looks complete in isolation. Retain meaningful, distinct section headings when they identify different content, with heading levels that fit the composed hierarchy.

For example, when the layout already renders “Edit Workflow,” the nested edit card can begin with its form rather than another “Edit Workflow” title. A “Participants” section inside that form still has a useful independent heading. Preserve accessible names and standalone uses when removing a duplicate; inspect affected callers instead of deleting every child title.

Reuse [Caller-Owned Outer Layout](#caller-owned-outer-layout)'s rendered checks on the settled desktop and narrow-screen page: inspect the heading hierarchy and the alignment of headings, filters, and actions against nearby content. Source inspection or successful compilation alone cannot establish the composed result. Follow the application's existing spacing and responsive conventions; do not introduce a title-count rule, fixed gaps, or a new layout system.

### Caller-Owned Outer Layout

Keep outer spacing and parent-layout placement on a reusable component's invocation at the caller, rather than embedding context-specific margins or placement classes in the child's root. The child still owns intrinsic appearance and internal content layout, including appropriate root classes. Preserve its supported class/attribute forwarding, semantic root, accessibility, and interactions; this is not a ban on root styling.

For example, a reusable `WorkflowConcurrentEditAlert.vue` keeps its internal padding but does not embed `mt-7 mb-2`:

```vue
<template>
  <v-alert
    class="py-2"
    type="warning"
    >The workflow changed. Review the latest version before saving.</v-alert
  >
</template>
```

Each parent supplies spacing appropriate to its own title, neighboring fields, and layout. These are invocations in two different parent contexts, not sibling roots to add to the reusable child:

```vue
<WorkflowConcurrentEditAlert class="mt-2 mb-4" />
```

```vue
<WorkflowConcurrentEditAlert class="mb-2" />
```

During authoring and review, inspect equivalent callers within the affected change and preserve each context's appropriate spacing. Check the actual rendered title-to-component gap, space before following fields, and relevant responsive layouts; compilation or class names alone do not prove the spacing is correct. Reuse the project's supported utilities and stronger layout conventions. The example classes are illustrative, not universal pixel requirements or permission to move intrinsic child styling, add dependencies, or sweep unrelated components.

## Loading and Disabled State

Keep idle unavailability distinct from work in progress. Use Vuetify's supported `:loading` presentation for every in-flight form action button, including submit, secondary actions, and Cancel router links, rather than `:disabled="isCreating"` or `:disabled="isSaving"`; do not add busy disabled styling alongside loading. Check all action siblings and relevant create/edit forms after an accepted correction, not only the selected submit button. The broader preference is to avoid disabled controls, not to show a false spinner for missing selection, permission, or another idle prerequisite. Use the application's accepted unavailable-action presentation; when that choice is unresolved, conservatively omit the action with an appropriate explanation rather than leave an apparently available action or weaken enforcement. Keep authorization and missing-prerequisite checks with their existing owners; hiding a control alone does not enforce them. Field `readonly`/`disabled` semantics are separate: this action-button convention does not authorize blanket changes to inputs, custom pickers, or unrelated controls.

For loading-controlled create/edit form handlers under the accepted convention, apply [Accepted Form Guards](#accepted-form-guards); for other accepted UI-gated actions, apply [UI-Gated Action Guard Ownership](#ui-gated-action-guard-ownership), not a blanket requirement to retain duplicate policy/busy checks. Preserve independent authorization, unavailable-action checks, and explicitly different concurrency contracts. Do not assume `loading` blocks keyboard activation, Enter/form submission, direct handler calls, or every router-link path. Vuetify behavior depends on the installed version and component contract; obtain [browser evidence for disputed behavior](../workflows/browser-qa-workflow.md#disputed-interaction-behavior) before claiming activation safety. Preserve genuine preparation/loading states; do not invent props or rewrite unrelated controls.

This example accepts the existing download operation as a prop. With no selection, it omits the idle action and explains the prerequisite instead of showing a spinner. Selecting an item reveals the action; clearing the selection restores the explanation. The handler still enforces the prerequisite and pending guard, including non-click submission paths. Reuse the project's established error boundary; the `finally` restores pending state on success or failure.

```vue
<template>
  <form @submit.prevent="downloadSelected">
    <v-btn
      v-if="selectedIds.length > 0"
      type="submit"
      :loading="pending"
      >Download</v-btn
    >
    <p v-else>Select at least one item to download.</p>
  </form>
</template>

<script setup lang="ts">
import { ref } from "vue"

const props = defineProps<{
  selectedIds: number[]
  download: (ids: number[]) => Promise<void>
}>()

const pending = ref(false)

async function downloadSelected() {
  if (pending.value || props.selectedIds.length === 0) return

  const selectedIds = [...props.selectedIds]
  pending.value = true

  try {
    await props.download(selectedIds)
  } finally {
    pending.value = false
  }
}
</script>
```

## Workflow-Entry Gating on Known Prerequisites

When a creation or navigation action opens a workflow that cannot succeed without an already-known data prerequisite, gate the entry action instead of relying on a warning inside the destination. A late unavailable-data complaint is a dead end the user could have avoided; hide the entry action when hiding is the accepted UX, and keep the availability decision with the page that owns the entry action.

Evaluate the actual prerequisite, not an incidental selection or filtered search result. A New action that requires a parent record exists only when that record exists, independently of the current list filter or selection state:

```vue
<template>
  <v-btn
    v-if="props.fundingPeriodExists"
    :to="{ name: 'category-new' }"
    >New</v-btn
  >
</template>

<script setup lang="ts">
const props = defineProps<{
  fundingPeriodExists: boolean
}>()
</script>
```

Preserve required backend validation and legitimate direct-entry safety; UI gating is not authorization, and an empty state remains appropriate for optional or user-created data. During review, check both the unavailable and available prerequisite states without conflating entry gating with backend validation.

### Permission-Restricted Navigation and Access Presentation

Hide permission-restricted links from users without the required permission, using the existing permission owner. Keep three responsibilities distinct: navigation visibility avoids unavailable entry points; the accepted parent, route, or administration boundary owns access presentation and direct-entry handling; server authorization enforces access regardless of the UI. An admin-only navigation menu is not evidence that direct URL entry is protected.

For example, an existing navigation owner can gate its administration link:

```vue
<template>
  <v-list-item
    v-if="canAdministerCategories"
    :to="{ name: 'category-admin' }"
    title="Categories"
  />
</template>
```

When the accepted administration boundary already handles restricted access, its authorized child renders the existing editor directly:

```vue
<CategoryEditForm :category="category" />
```

Do not add another editor-level “Editing Not Allowed” panel solely to repeat that boundary's decision. Verify the actual boundary before removing a duplicate; retain necessary direct-entry protection, genuine record-specific checks and their accepted presentation, and server-side authorization. Keep [record availability](#record-availability-branches) separate from access ownership. During review, check permitted and restricted navigation, direct URL entry, and record-specific permissions; hidden links alone never prove authorization.
