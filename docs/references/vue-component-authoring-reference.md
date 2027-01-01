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

Extend [Dependency-Local Ordering](types-modules-and-naming-reference.md#state-names-and-dependency-local-ordering) by keeping domain state and workflow actions prominent, with cosmetic-only setup state lower in the script when dependencies permit. Responsive display state such as `const { smAndDown } = useDisplay()` belongs below workflow logic if it only controls presentation; responsive state used by domain initialization must remain before that consumer.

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

For short template-only alternatives, keep fixed wording in each branch and interpolate dynamic values. A little repeated markup can be clearer than a computed label. Preserve branch order: a finished step with a performer shows that performer first. For a current step with a checklist, show “All assignees must complete” when all are required, otherwise “Any {{ requiredCompletionCount }} must complete”. Both show completed versus required counts. Fall back to assignees when neither branch applies.

Keep shared derivations: the required count (all assignees or the configured minimum, defaulting to one) drives both progress and checklist eligibility (current and either all required or count above one). Call shared formatters at display sites. Keep localized messages, interpolation and plurals intact. Share markup when repetition obscures the alternatives or branching would remount stateful descendants.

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

A required binding need not contain a non-empty value. For a selection input that accepts both empty states, declare the receiving prop without `?`:

```typescript
const props = defineProps<{
  modelValue: string | null | undefined
}>()
```

Pair the prop with `update:modelValue` and bind `<SelectionInput v-model="form.selection" />` without a cast. Check both template types and runtime validation: accept explicit `null` and `undefined`, but reject `<SelectionInput />` because the binding is missing. Validate non-empty selections separately on submission. Preserve supported non-empty types. If the child needs a concrete value, narrow it before rendering instead.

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

Reusable components render exactly one top-level root, even where Vue permits fragments. Only Vue Router–registered pages with a `Page` suffix may render multiple roots; a suffix, directory, or route registration alone is insufficient. Even for eligible pages, prefer an existing suitable container; retain multiple roots if nesting would change the contract. Do not add arbitrary wrappers or promote a component to a route to satisfy root count.

Keep static controls and information inside a reusable component's root; use a drag container's supported row selector or slot so only intended rows are draggable. For a page dialog, use an existing card's supported slot only if placement, conditional mounting, teleport/overlay behavior, ref, handlers, layout, lifecycle, and interactions remain intact. Check this during authoring and review.

For distinct wrapper alternatives, prefer complete `v-if`/`v-else` branches over repeating one condition across styling and semantics. They still render one root. Keep slot content and spacing consistent; put `role` or `aria-label` only where needed. Branch changes can remount descendants: prefer a stable root with conditional bindings when clearer or needed for state and lifecycle. Check the actual accessibility contract and use project utilities and scoped-style conventions.

Inspect shared components and nearby usage before building custom informational UI. Reuse a stock component that fits; names are project-local. For tables, inspect established newer patterns, including server data tables, and adopt them only when they preserve filters, refresh, role-specific visibility, and actions. Recency alone does not justify migration; neither server pagination nor unrelated table, API, or dependency changes are required.

Prefer `<Model|Parent><Type><TopLevelComponent>`: model or owner first, optional purpose next, semantic root last (`div` → `Div`, `v-card` → `Card`, `v-row` → `Row`). Use `WorkflowStepRow` for a `v-row` root and `WorkflowStepsEditCard` rather than a verb-first name. Inspect nearby conventions for other roots; route naming and stronger project conventions win. Apply accepted corrections to analogous components in scope, updating names, filenames, imports, templates, refs, and callers together without changing behavior.

Derive component refs in camelCase from the final component name: `WorkflowStepsEditCard` → `ref="workflowStepsEditCard"`, matching script binding and existing `workflowStepsEditCard.value?.refresh()` caller. Preserve the supported Vue ref API, exposed operations and availability checks, descriptive native-element refs, and distinctions between repeated instances. Leave unrelated refs alone.

For persisted records, reuse a neighboring model-specific searchable input or implement one for the owning model; small fixed sets such as roles can stay ordinary selects. The input owns debounced server search, bounded pagination, autocomplete rendering, loading, and selected-record hydration so labels survive result changes. Do not filter server-filtered results again. Keep contextual filters, hints, and model bindings in the parent; preserve authorization, selection/clearing, and visibility-triggered loading. Use existing APIs and component contracts; no new search features, unrelated migrations, trivial wrappers, or dependencies.

Use established shared feedback for routine lookup failures. The UI/application boundary, not HTTP transport, owns toasts/snackbars; see [Error Ownership and Local Recovery](operations-and-control-flow-reference.md#error-ownership-and-local-recovery). Preserve local validation or accepted contextual recovery; removing duplicate feedback must not hide failures or create replacement infrastructure. Keep form/card-specific field dependencies in a watcher owned by that form/card, not in the shared picker's behavior or events. Follow local reactive patterns; leave unrelated components alone.

### Test-Support Components Are Not Fixture Data

A Vue wrapper that renders UI or exposes the parent model after interacting with a real input is executable test support, not fixture data. Use the project's test-component location and a component name: e.g., `common/CurrencyInputModel.vue` rather than `fixtures/CurrencyInputModelFixture.vue` where `web/tests/components/common` already exists. Match the actual input contract, and update imports and test consumers with any move/rename. Keep test-only rendering out of production; actual fixture data and inline wrappers remain valid, and unrelated helpers stay put.

## Disclosures at the Ends of an Ordered List

Keep the earlier control above its group and the later control below its group, expanded or collapsed. For 15 steps with 5–11 visible by default: neither expanded shows 5–11; earlier only shows 1–11; later only shows 5–15; both show 1–15. Each button independently switches Show/Hide for its group without interrupting reading order. Row actions, including row disclosures, stay with their row.

## Controls in Existing Action Slots

Render controls directly in an existing actions slot; use its layout contract or spacing on the controls rather than a wrapper or component solely for flex/gap. Inspect the slot and verify rendered spacing, alignment, and responsive layout in scope; compilation and another product's gap are not layout evidence. Preserve order, handlers, activation guards, and keyboard/accessibility behavior. For busy presentation, see [Loading and Disabled State](#loading-and-disabled-state).

Use direct method bindings when forwarding arguments is intentional: `@click="refresh"` passes a native event that a parameterless handler ignores, and `@selected="openInvoice"` passes emitted arguments. Keep explicit calls to adapt arguments or evaluate another expression: `@click="openInvoice(invoice.id)"` supplies an ID; `@click="refreshInvoices()"` omits the event for an optional-filter handler. Inspect both sides before removing parentheses.

Retain wrappers with evidenced semantics, accessibility, lifecycle, or interaction responsibilities. Reusable components still follow [One Template Root and Existing Components](#one-template-root-and-existing-components); an existing slot does not authorize fragment-root components.

## Vuetify Form Grid Layout

Put fields, including full-width and read-only fields, inside `v-row`/`v-col`. Preserve meaningful groups and responsive widths (e.g., `cols="12"` for a read-only field, `cols="12" md="6"` for each field of a responsive pair), not one row per field. Use installed inputs and breakpoints; preserve bindings, validation, and form-card action slots outside the grid. Do not rewrite unrelated forms, add input dependencies, or introduce Vuetify to another layout system.

## Readable Locked Value Fields

Prefer a readable read-only value with a lock icon to low-contrast disabled styling. Preserve edit permission: when allowed, remove the lock and restore editing. For a native-input-backed `datetime-local` field, bind `readonly` to the locked state and `clearable` to the editable state. [Native input](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/readonly) read-only blocks typing and native picker changes, but skips browser constraint validation. Preserve local date/time format (no timezone conversion), application and required domain/backend validation, configured icons, and any explanation of the lock.

Inspect custom pickers: `readonly` may protect only text. Use supported controls to block all edit paths, including menu selection or clearing in an already-open picker when permission changes; preserve guarded updates. Verify locked typing, opening/selection/clearing, contrast, and return to editing. For unavailable actions rather than locked values, see [Loading and Disabled State](#loading-and-disabled-state).

## Related-Record Descriptions

Show a related record's readable label rather than its internal ID in ordinary descriptions; when no label is available after existing loading/error handling, show `Unknown`. Keep intentional technical ID displays and the existing data flow. Already-resolved values need no wrapper.

When a stable ID requires a lookup, reuse a model-specific description or compose the existing description primitive in one. The wrapper accepts the ID, uses the existing model-access composable, and owns lookup, loading, and the missing-label fallback; the consuming page supplies the contextual label. Follow actual component contracts and preserve existing errors, authorization, and reactive ID/lifecycle ownership. Apply equivalent corrections in scope; do not add caches, new data access, persistence changes, or elaborate recovery.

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

Under the accepted store architecture, pass the saved resource ID (e.g. `:workflow-step-id="workflowStep.id"`), not the saved model or related arrays. The child selects from existing reactive stores, even global ones. With reset-on-entry state, the routed page owns [initialization](#page-owned-current-resource-initialization) and existing owners retain resets and background updates. With an [idempotent shared active context](#idempotent-shared-active-context), every consumer uses the same request API without resetting repeated same-context requests.

Extract repeated selection to a scoped composable: accept a reactive ID (e.g. `toRef(props, "workflowStepId")`), derive the selected ref or subset from the existing collection, and return it with any needed load status. Don't return a finder for each consumer's `computed`, extract one-off lookups, or remove collection access from consumers that need it. Use project types, APIs, and authorized storage scope; selection must follow ID changes and updated or replaced records/collections. Collection status alone does not establish a completed lookup for the ID. Preserve missing, loading, error, authorization, and lifecycle behavior.

The child can request scoped records through the existing composable; reuse shared loads rather than duplicating fetches/subscriptions or adding a framework. Don't lift the load just to pass records down. If production measurements show a slowdown and the parent already can supply the same scoped records, use a record-taking variant (e.g. `WorkflowStepPlayerAttributesList`) that doesn't refetch. See [Simple Props and Domain Attributes](#simple-props-and-domain-attributes). Scalar/presentation props, neutral components receiving resolved values, and explicitly owned drafts remain valid. Review equivalent affected callers and children together without unrelated rewrites or changes to edit/Cancel/save contracts.

## Scoped Related Collections

Retain the parent's detail composable and bounded fields in the [accepted detail response](express-light-rail-backend-concepts-reference.md#detail-responses-and-association-visibility). For an independently filtered or paginated relation, use its existing data composable and send both parent ID and subset filters. Don't substitute an embedded collection or download a broader list to filter locally. This governs request scope, not [selection from an existing store](#resource-bound-component-selection), and doesn't require a separate request for every association. Use the project's request-skip behavior when the ID or required scope is unavailable.

### Worked Example: Editing Estimated Travel Segments

The [Trip Details correction](https://github.com/icefoganalytics/travel-authorization/pull/464) retains `useTravelAuthorization` for the parent and uses `useTripDetailsTravelSegments` over `useTravelSegments` for the draft's source: `where.travelAuthorizationId` plus `where.isActual: false`. Actuals request `isActual: true`; seed from estimates only after a successful empty actuals lookup, never failure or incomplete loading.

`travelSegmentEstimatesAttributes` replaces the estimate subset: saving the first page can delete unchanged later rows. Here `perPage: -1` means a maximum of 1,000, not unlimited; load additional pages with stable order and identical filters until the matching `totalCount` is reached. Follow the actual API contract; displays and individual-row writes needn't load every page.

Initialize the draft and permit replacement (including parent-triggered saves) only after complete success for the current ID and subset, not merely an idle spinner. Empty success is valid; failed or unverifiably incomplete pagination offers Retry and disables replacement. On scope change or supersession, follow [Record-Scoped Async Ownership](#record-scoped-async-ownership): reject late rows/errors and don't submit an old draft for a new scope. Check the actual request and payload for multi-page preservation, later-page failure and Retry, empty success, a pending scope switch, and no changes outside the replacement subset.

## Optional Live-Update Composition

Use routed page → live feature wrapper → existing base component. Reserve `Page` for route-level components; don't wrap an existing page. Keep model-backed editors in their families and reuse models, composables, and clients. The wrapper owns subscriptions and refresh coordination under existing lifecycle rules; the base owns ordinary editing and works independently. Review unnecessary moves/scope expansion; preserve routes, permissions, ownership, descendant lifecycle, and active edits. This doesn't mandate feature directories/wrappers for ordinary UI, override stronger local rules, or combine distinct capabilities.

Name multi-user editing for its purpose (`useCollaborativeWorkflow` vs ordinary `useWorkflow` for an independent draft or read-only screen). These names are illustrative: a shared model doesn't require collaboration, rule out ordinary current-resource state, or dictate OT/CRDT.

## State-Specific Content Owners

When states have different instructions or controls, the parent selects explicitly named owners (`DraftGuidanceCard` vs `PublishedGuidanceCard`), not an `isDraft` mode prop or another wrapper hiding the switch. Accept modest duplication; reuse neutral primitives. Preserve instructions, controls, layout, and descendant state/lifecycle. Ordinary visibility, button loading, and neutral components don't warrant a split; this isn't a ban on booleans or permission to split unrelated UI.

## Failed Loads and Empty Data

If failure leaves no usable current results, prefer the table's supported error/empty-data slot over replacing the table. Check the installed contract: Vuetify's `no-data`, for example, may require zero displayed items and finished loading. Hide invalid rows and conditionally render standard error UI and Retry in the slot; leave successful-empty presentation unchanged. The load owner publishes failure, ends loading, and clears the error on success (including empty Retry). Preserve pending and stale-request guards; invalidate corresponding totals, selections, and row actions too, especially for server tables.

Without a suitable slot, use a dedicated error `v-if` and normal-content `v-else`, preserving recovery and required descendant state/lifecycle. Don't mandate Vuetify or local flags, or replace established shared feedback; retain [Error Ownership and Local Recovery](operations-and-control-flow-reference.md#error-ownership-and-local-recovery).

### Replacing Collection Results

On same-context refresh or paging, keep the last successful rows and matching metadata until the replacement succeeds; swap both together, even for empty success. Keep request-specific pending/error handling with the fetch, with visible failure and recovery even when rows remain. A new query can start on page one without clearing still-valid results; first load shows pending, not empty.

When the resource or authorization context invalidates the result, remove rows, metadata, and row actions at the owning boundary. The actual parent's key/mount behavior may already discard them; otherwise invalidate explicitly. Follow [Record-Scoped Async Ownership](#record-scoped-async-ownership) to reject obsolete reads. Before adding resets, compare a [sibling collection](#model-mirror-composables-and-editor-ownership), trace the watcher trigger and parent mount/key, and verify both same-context retention and action invalidation through the real route or parent. Isolated prop swaps don't establish a need if the app remounts the child.

### Equivalent Non-Urgent Status Messages

If a non-urgent list failure uses `role="status"`, apply equivalent semantics to sibling loading and no-results messages in that UI. Leave rows, controls, and genuinely urgent alerts alone. Rendered roles establish markup consistency; verify required announcements through real transitions with the supported browser and assistive technology.

### Record-Availability Branches

Guard record-dependent content with the project's narrowing nil predicate (`null` and `undefined`), not loading. Use one missing-record branch with failure/Retry, pending, and settled-not-found states, then available-record permission branches (`v-else-if="policy?.update"`, then the accepted alternative). Pass the original narrowed record without casts or changing model nil types. A read-only alternative is an example, not a new denial requirement. Refresh with a retained record still needs existing pending/error feedback and stale-data policy. Verify availability independently from loading, failure and recovery, and permitted/restricted actions. Follow the [existing owning boundary](#permission-restricted-navigation-and-access-presentation) for access presentation.

### Recovery Messages and Action Names

Resolve public message precedence once and render through one element per outcome without merging source state or changing operation-specific handling or announcements. In [Screen-Owned Visibility and Recovery Polling](#screen-owned-visibility-and-recovery-polling), an unknown current outcome takes precedence over a prior saved failure. For confirmed failure, prefer the current copy/attempt's public retry error, then its saved public explanation, then a safe fallback. Use only [deliberately public text](operations-and-control-flow-reference.md#internal-errors-public-messages-and-logs), never raw errors or legacy text of unknown provenance.

Match visible and accessible names to the current action, not appearance or loading: **Check copy status** sends a read (`GET`), never a restart; **Retry copy** restarts (`POST`), optionally followed by reconciliation. Verify accessible name, handler, and actual request; separate controls aren't required. Compare scope and effect across entry points: withdrawing your response is **Revert** in both row and detail actions, while reopening for everyone is **Reopen workflow**. No need to centralize every string.

## Task-Focused Help and Supplemental Table Information

Tie help to an evidenced user task or decision. Put QA-only rankings, count explanations, and verification notes in reviewer/test evidence; preserve genuinely useful administrative counts/help. If a panel's value is questioned, consider removing it before polishing it. Explain verified actions and outcomes in plain language (e.g. dragging a step outside its group, not gutter geometry); don't prescribe a gesture, ordering policy, or universal wording from an example.

Before activation, distinguish selected content, merge vs replacement, and draft vs immediate persistence. If both choices are draft-only, e.g. **Merge with mine** and **Use their version**, give one shared explanation naming the actual Save action. Check wording against real sources and effects; don't introduce autosave or explain self-evident controls unnecessarily.

At the narrowest supported width, users must identify items before acting: wrap names or let keyboard and touch users reveal the full name, preserving distinguishing suffixes/extensions (`.csv` vs `.pdf`). Hover-only tooltips aren't enough; nonidentifying text may stay compact.

Consolidate nearby help for the same task in the existing informational component, preserving necessary assignment/save instructions; distinct tasks may merit distinct help. Put useful supplemental explanations below the complete table, including pagination, unless stronger local conventions or warning/control/task-critical placement call for otherwise. Match local spacing, edge alignment, and padding. Verify settled desktop and narrow layouts for usable pagination, wrapping, overflow, and alignment on the real surface; guidance review alone doesn't establish rendered behavior.

## Creation Drafts and Named Ref Inputs

Follow the designated or nearby new-page precedent. Use a descriptively named attributes draft typed from the existing creation contract (`Partial<CategoryCreationAttributes>` only if the API accepts a validated partial). Bind ordinary inputs directly and submit the validated draft through the existing client, not a reconstruction from parallel refs. Use the required validated shape otherwise; don't send response metadata or weaken backend validation. Preserve omitted/undefined/null distinctions, numbers, and exact decimal strings. Keep independent UI state separate; retain dependent-field resets and accepted edit/save/reset lifecycles without rewriting existing editor storage.

Declare caller-owned ref inputs in a named `const` before passing the same ref (`const fundingPeriodsQuery = ref({ perPage: 1 })`, then `useFundingPeriods(fundingPeriodsQuery)`). Preserve type, initializer, identity, and query lifetime. Ordinary literals, default parameter expressions, and established reactive return patterns are unaffected; no new helpers or unrelated sweep.

### Required Selections and Nullable Drafts

Normally remove the clear affordance for required selectors but retain required validation for a blank draft. Inspect actual events: disabling `clearable` doesn't prove `update:modelValue` can't emit `null` during reset or sync. Narrow only a verified non-null interaction (e.g. committed `selected` numeric ID with an independently nullable model). Don't invent an event, assert away nullability, drop legitimate clears, migrate the schema, or remove absence/loading guards. Optional selectors and required controls with nullable event contracts retain nullable updates. Verify committed selection, optional clearing, blank rejection, and loading separately.

## Nullable Numeric Input Boundaries

Compose compatible rules for independent constraints using the supplied value, not another ref. For a count ≥2, use a strict numeric integer rule (`typeof value === "number" && Number.isInteger(value)`) and the existing minimum rule. `1` fails minimum, `2.5` fails integer, `2` passes, `true` isn't numeric. Check input domains and error order without assuming short-circuiting or borrowing coercion. Keep coupled checks together and leave parsing/backend enforcement with their owners.

At the reusable numeric input boundary, emit `number | null`: clear becomes `null`, accepted values stay numeric, including `0`. Vue's [`v-model.number` modifier](https://vuejs.org/guide/essentials/forms.html#number) preserves `""` on clear. Reuse a suitable supported input first; wrap only when needed (for valid numeric text: `value === "" ? null : Number(value)`). Define accepted input rather than prescribing malformed/intermediate behavior. Preserve precision and financial decimal strings; representation handling doesn't own business validation, authorization, or persisted constraints. Verify clear, numeric values, and zero; remove redundant empty-to-null repairs only in affected downstream paths after the input owns conversion.

## Explicit Derived-Field Bindings

Use readonly `computed` → `:model-value` → named `@update:model-value` for derived fields, not a computed setter or watcher-mirrored copy. Separate state, computeds, and handlers with blank lines. Write through the actual available record, types, and accepted edit/save operation; retain genuine form-owned dependent-field watchers without prescribing draft storage.

For object models publishing replacements, replace only the owned field (`preferences.value = { ...preferences.value, pageSize }`). With `defineModel`, this publishes the ordinary update and retains sibling values. Use the current model at commit time, not defaults or a pre-validation snapshot; don't mutate a bound nested property in place. Explicit Reset or mode change can replace more under its own contract.

For a direct field with effects, use `:model-value` and one named update handler: guard, assign, then run the operation that reads the new value (e.g. flight matching). No readonly computed is needed for a direct field; don't combine implicit `v-model` assignment with another update listener. Respect actual payload (e.g. nullable switch), availability, on/off behavior, and pending policy; don't replace queued/latest updates with rejection. Ordinary `v-model` without a second listener remains appropriate. Change only affected bindings.

## State-Driven Dialogs and Recovery

Error handlers/plugins update shared state through writable refs or meaningful operations, not imperative dialog show/hide commands. Presentation derives visibility from error presence and owns display lifecycle. Preserve close/recovery policy and the [transport/UI error boundary](operations-and-control-flow-reference.md#error-ownership-and-local-recovery); don't add a store or trivial setter.

Don't duplicate a supported visibility model with an outer `v-if`. Keep inner availability conditions and independent outer lifecycle guards where required. Verify observable closure, not DOM removal when hidden nodes remain mounted. If a URL reflects runtime-only recovery, make ownership and synchronization direction explicit instead of competing URL/runtime truth via paired watchers. Preserve navigation and dismissal; no universal URL mirror.

### Reset Reused Editors on Open

When each session should start fresh, build the draft and clear validation before showing, for the same or a different record and for every opening path, including route/parent. Close by clearing selection or visibility, not resetting during transition. Retain independent close cleanup and accepted draft retention. A watcher reacting to both opening and closing doesn't own the reset.

### Route-Query State Placement

When the URL already owns UI state, group `useRouteQuery` declarations after props/emits and before ordinary local state, followed by a blank line. Keep real initialization prerequisites first. For example, `showFilters=1` opens the disclosure and removing it closes; the filter draft stays local.

### URL-Owned Dialog Selection

For existing URL-owned selection and a supported query pattern, use one nullable query-backed ref instead of local selection plus query watchers/router writes. Set the ID to open and clear to close (e.g. `useRouteQuery("showReAssign", null, { transform: integerTransformer })` if that project supports the nullable transform). Reuse actual imports, converter signature, nullable type, and removal behavior without new dependencies. Keep presentation, validation, draft lifecycle, and meaningful lifecycle watchers separate. Verify direct entry, selection changes, close/removal, unrelated parameters, and draft/Cancel behavior. Don't make every dialog URL-driven.

## Component-Tree State Sharing

Choose owner, consumers, and lifetime from the actual tree. Prefer `provide`/`inject` for simple shared values (e.g. density), and an appropriate existing composable/store for shared editable collections. A composable/store needn't be application-global: share within the owning tree, isolate independent editors, and use global ownership only when required. Preserve model/access/editor ownership and one canonical collection. Respect stronger local and genuine injection contracts; no universal injection ban, Pinia requirement, new dependency, or unrelated migration.

### Store Definitions and Instances

For application-owned public store callables, prefer a lower-camel resource noun (`workflowStepsStore`), matching kebab-case `workflow-steps-store.ts`, and default imports. Destructure reactive state/getter refs and bound actions directly from the call, without consumer-side `storeToRefs`. Preserve writable/readonly contracts and reactivity over replacement/updates, bound actions, and shared identity/lifetime; no snapshots, unbound methods, or new underlying store per call. Reuse supported mechanisms rather than prescribing a wrapper or library.

Align affected callables, modules, exports/imports, consumers, tests, and examples. Remove superseded build-prefixed names, PascalCase factory aliases, named-only imports for this pattern, and abbreviations losing resource context. Follow stronger local naming; don't rename third-party APIs or real `use` composables, sweep unrelated code, dictate internal names, or ban `current` universally.

### Model-Owned Stores and Form-Facing Editing

Refactor stores along model boundaries, not screens (`WorkflowStepEditorStore` isn't warranted just to shorten a dialog). Keep route selection, presentation, validation, and dialog lifecycle with UI, and persistence/model state with the existing model owner. Local form state and genuine shared composables remain valid; no new dependency or unrelated migration.

Expose an editable model so ordinary fields can bind directly (`v-model="workflow.title"` when available), with snapshots, tracking, and live reconciliation behind the form-facing interface, not per-field `effectiveWorkflow` reads and `queueChange` calls. Keep explicit domain actions and the existing model-access/editor boundary; don't absorb UI workflows into generic access. Preserve Cancel isolation, unsaved edits during refresh, and lifetime/completion of in-flight saves including navigation. Keep one canonical model owner, not another reconciled copy; any accepted local editable view/snapshot needs explicit ownership, not a prescribed algorithm.

## URL-Backed Server Table Options

When a server table needs both route-backed pagination and sorting, compose existing route-pagination, sort-query encoding, and API-order primitives in a narrow `useRouteQueriableTableOptions`; don't add a framework or runtime dependency. TravelAuth's pinned [implementation](https://github.com/icefoganalytics/travel-authorization/blob/55f20a7656f1d6d56e54375c4b252550e4385ade/web/src/use/utils/use-route-queriable-table-options.ts), [tests](https://github.com/icefoganalytics/travel-authorization/blob/55f20a7656f1d6d56e54375c4b252550e4385ade/web/tests/use/utils/use-route-queriable-table-options.test.ts), and [README](https://github.com/icefoganalytics/travel-authorization/blob/55f20a7656f1d6d56e54375c4b252550e4385ade/web/src/use/README.md) establish the pattern, not adoption elsewhere. Pagination-only and non-route helpers remain valid; this is not retrofit authorization.

Reuse API-exported `where`, `filters`, and query types, not handwritten restricted predicates. Preserve prop defaults and the actual namespace option (`routeQuerySuffix` or local prefix), including setup-only lifecycle where applicable. The helper supplies `page`, `perPage`, and optional `sortBy` refs plus computed API `order`; use local types and signatures. Forward live `where` and `filters` with page, size, and order in a computed query to the existing query-watching data owner. Keep its serialization, filter precedence, fetch, loading, auth, and page-reset behavior; don't add another request watcher or declare disconnected props.

Bind `v-model:page`, `v-model:items-per-page`, and `v-model:sort-by` where native two-way updates already own the contract. Keep rows, headers, counts, loading, events, filters, permissions, and rendering. Don't replace guarded handlers with unconditional binding: WRAP's `UsersDataTableServer` guards `updatePage` while loading/waiting and retains its page-reset timing.

- **Bookmark:** `pageMeals=3&perPageMeals=-1&sortByMeals=traveller.lastName_desc` restores page 3, All, and `[["traveller", "lastName", "DESC"]]` in TravelAuth. Preserve exact keys, nested encoding, multi-column priority, and supported All sizes (here `-1`). Defaults don't overwrite bookmarks.
- **Isolation:** one namespace covers all three keys; independent tables use distinct namespaces (e.g. `Meals` and `Codings`). Preserve other tables' keys and unrelated params, such as `filter=active`; don't replace the whole query.
- **Absent/cleared sort:** omitted pagination defaults stay local (TravelAuth: 1 and 10); without sort query or default, `sortBy` and `order` are `undefined`. Clearing an existing sort with `[]` makes `order` `undefined`, without restoring defaults or leaving stale order; preserve the accepted cleared URL representation.
- **History/reload:** use the existing primitives' back/forward, reload, and history policy, not a setup-only URL read.

Review API prop types, trace a changed prop to the outgoing request, and trace namespace to actual URL keys. ELCC's `CentresDataTableServer` and WRAP's `UsersDataTableServer` are suggestions, not migrated consumers. Adoption requires project delivery and runnable checks of the above cases plus loading/page-reset guards. Published guidance, native project tests, fresh OMP consumption, verifier enforcement, and adoption are separate evidence claims.

### Query Bindings and Caller-Owned Export Selection

Order equivalent in-scope bindings `where`, `filters`, then `order`, retaining expanded multiline attributes. Don't add omitted props or change values, predicate/sort precedence, or effectful evaluation order/count for visual order.

When the export API's existing `where.id` can express selected IDs, compose it in the caller. Remove the redundant selected-ID export prop and child merge together; the child forwards query props unchanged to its existing request owner. Keep the interactive selection model and separate inputs for operations where selection isn't a predicate.

Use the API's actual ID representation and preserve the original merge: in an overwrite contract, nonempty selection replaces only `where.id`, and clearing restores the original `where` including its ID restriction. Other contracts may intersect IDs or prioritize an existing predicate. Empty selection can mean filtered scope, no records, or unavailable export; preserve predicates, filters, order, and disabling/guards. Compare outgoing requests for nonempty, conflicting-ID, and cleared selection before and after migration.

## Model-Mirror Composables and Editor Ownership

Inspect siblings and user-designated architecture first. Keep established singular/plural model mirrors while their model exists, even with no current callers; an editor wrapper doesn't replace a mirror. Remove mirrors with deleted models; don't preserve arbitrary dead code or invent wrappers.

Use returned reactive model refs directly, not a parallel record map merging fetches or revisions. The editor owns its drafts, pending writes, reconciliation, errors, and retry feedback; preserve genuine shared reactive/lifecycle composables and project ownership contracts. If edits must survive navigation, inspect editor lifetime and framework retention before adding model ownership. Preserve the save/navigation guarantee; neither `KeepAlive` nor a specific draft design is mandatory, and an explicitly contracted detached draft is valid.

Normalize in-scope siblings' loading/error transitions, cancellation, direct watcher awaits where needed (keeping the actual rejection boundary), and returned fetch/refresh promises. Keep real differences: a singular resource may skip absent IDs and save; a collection may watch queries and expose counts. Don't add saves or force identical returns for symmetry.

A command promising fresh data starts a new read for the valid current scope and returns that read's completion, even with matching work pending; don't add a `force` switch that can defeat the promise. Eligible automatic demand for the same scope may share in-flight work, using the same request owner and transport. Classify by contract, not name; retain commands intentionally defined to reuse work.

Test two eligible automatic readers sharing one pending transport, then separately refresh with that read pending: exactly one new transport starts after the command; settling the old read first neither resolves refresh nor publishes obsolete data/errors. Refresh completes on the fresh result under the existing error contract. Follow [Record-Scoped Async Ownership](#record-scoped-async-ownership) for publication, cancellation, and loading cleanup; loading isn't a completion signal.

Apply [Error Ownership and Local Recovery](operations-and-control-flow-reference.md#error-ownership-and-local-recovery) using the project's classifier, watcher rejection behavior, cancellation, and lifecycle. Unexpected reads reach the application boundary without prior local logging or fake empty success. Expected handled failures retain contracted state/retry/logging. Cancellation stays silent; preserve abort/listener cleanup and cleanup on every exit. Save rejection reaches the owning form without swallowing or catch-log-rethrow. Data mirrors expose data, needed state, and operations, not toasts. Use the dedicated `use-snack` adapter and UI-owned named `snack`; [Named Snackbar Composable Instances](#named-snackbar-composable-instances) doesn't move presentation into data access.

### Refresh from the Data Owner

A parent that owns resource/query context and refresh timing calls the existing composable's `refresh` and passes reactive data and needed state to the rendering child. Don't add a second subscription or an exposed child reload relay; replacing the list shouldn't change request ownership. Keep actual identity/visibility inputs (e.g. `null` for inactive only if supported), error behavior, refresh promise, and separate parent mutation follow-up. On hide, record change, or disposal, the [request owner](#record-scoped-async-ownership) prevents stale results/errors, including when the same record reopens. Don't lift independently owned child data merely to avoid refs; genuine child actions such as focus stay with the child.

### Equivalent Controls Across Forms

Compare both rendered forms: equivalent controls match availability, interaction, relative order, and layout, including responsive and disabled states. A setting that applies on create and edit should appear consistently; a persisted-record action can remain edit-only. Reuse a shared control that owns the same behavior, but keep validation, submission, and persistence with each form; don't combine forms or align unrelated fields.

### Form-Owned Submission and Public Component APIs

The form owns validation, saving state, persistence, and save feedback; don't expose its raw ref to let a parent save. Keep page loading, permission gating, and navigation in the parent. Reuse the model/persistence owner and actual ref inference, validation result, save/error contract, and completion payload; don't add a draft, store, or API layer. Preserve action-slot placement, authorization, Cancel isolation, pending policy, and save lifetime. Validate, persist, handle failure, and clean up loading; notify completion only after success. Don't replace an intentionally different submission contract.

Past-tense `saved`, `created`, or `deleted` signals success; a `save` or `submit` command can ask another owner to do work and must not be relabeled as completed. Update affected emitters and listeners together. For record-specific create/update, include the persisted ID returned by the operation (e.g. `emit("updated", savedWorkflow.id)`), not the current selection, an invented ID, whole model, or second event. A parent can ignore the argument; `dismissed` need not identify a record.

For ordinary notification, emit after persistence error handling and loading cleanup, not `await props.afterSave?.()` inside the save boundary. Vue `emit` doesn't await async listeners, even with `await emit(...)`. A failed parent refresh/navigation doesn't undo the save; the parent owns follow-up feedback and retry without resubmitting. Review that validation/persistence failures cannot emit success and follow-up failures cannot enter save-failure feedback. Keep genuine function inputs (e.g. a value resolver) and explicit awaited operation contracts where the child needs the result, ordering, or rejection.

Use named `v-model` for intentionally shared mutable values, not child-owned loading. Keep status private, notify needed transitions, and expose the invokable action. If a parent needs every loading transition, including failure and cleanup in one tick, watch the single boolean with `{ flush: "sync" }` to emit `loadingChanged`; batching can miss both. Expose `refresh`, not a writable loading ref. Idle isn't success.

Decide API necessity separately from placement: legitimate public actions (e.g. native input focus) stay. Put `defineExpose` last after its definitions, except existing [breadcrumb setup](#setup-priority-and-breadcrumbs) may follow if dependencies and lifecycle permit. Vue's [exposure lifecycle](https://vuejs.org/guide/essentials/template-refs.html#ref-on-component) requires execution before the first top-level `await`; a later handler's `await` doesn't count. Don't change initialization order or remove an accepted API to satisfy placement.

Prefer `filesList.value?.refresh()` over `filesList.value?.refreshFiles()` when the ref names the subject; alias the implementation if needed. Keep scope-bearing qualifiers: `resetValidation()` doesn't reset form values. Respect established names and stronger local API conventions outside the change.

#### Name Events That Delegate to an Optional Component Ref

Bind a purpose-named script handler (`@click="focusAttachmentSearch"`) instead of `@click="searchInput?.focus()"`; the handler keeps the optional lookup (`return searchInput.value?.focus()`). Reuse an existing purpose-named handler without another wrapper. Preserve unmounted no-op, arguments, receiver, modifiers, and async behavior. This doesn't prohibit template refs, independently owned child actions, or clear inline expressions such as `@click="isOpen = false"`.

### Commit a Validated Field Draft

Let provisional input render independently of the accepted value. The framework owns rule messages; don't call its rule again in the setter. At the existing commit point (Apply or live publishing), consume the result for that exact input, not a cached overall-valid flag or a second validation path.

Respect actual emitted types (e.g. string, primitive number, or `null`). A numeric type predicate doesn't establish integer/range: Lodash `isNumber` accepts `NaN`, which fails `Number.isInteger`; retain a primitive-only check if boxed values can arrive. Don't coerce blank to zero or change separate server validation.

For a one-field Vuetify Apply form with a single synchronous rule, bind the draft and `:rules` to the field and use `validate-on="submit lazy"` with `@submit.prevent` on the form. Capture the draft before awaiting the `SubmitEventPromise` once; commit only on valid, nonblank, still-current input while its owner is alive. Leave invalid/blank drafts visible without updating the accepted value. Bind disposal protection to the field if it can disappear independently of the form; use the actual framework result and input attribution.

### Accepted Form Guards

In loading-controlled create/edit handlers under this convention, use `if (isNil(form.value)) return` with the supported import/narrowing for null and undefined, not a null-only or truthiness check. Remove redundant `isCreating`/`isSaving` early returns and normalize relevant siblings and imports. This accepted decision supersedes the earlier unresolved boundary and doesn't depend on proving that loading blocks every activation. Preserve validation, authorization, error/finally handling, and save ownership. Keep distinct concurrency or request-ownership guards such as contracted queue/reject-while-pending behavior. Don't apply by analogy to unrelated downloads, lookups, or workflows; verify disputed interaction safety separately.

### UI-Gated Action Guard Ownership

Inspect actual entry points, callers, siblings, authorization, and concurrency owners. Where accepted template visibility and loading own the UI decisions, omit speculative handler policy/busy guards. For retirement with `v-if="policy?.destroy"` and `:loading="isDeleting"`, the `retire` handler needn't repeat `if (!policy.value?.destroy || isDeleting.value) return`. Retain confirmation/cancellation, server authorization, validation, request/error propagation, and `finally` cleanup. Apply to equivalent in-scope siblings only.

Visibility isn't server authorization; loading doesn't guarantee all activation is blocked. Keep independently required authorization, direct-entry safety, and explicit concurrency contracts (e.g. a command callable outside gated UI that rejects overlap). Use actual callers/contracts, not hypothetical paths. Report missing evidence rather than deleting guards mechanically. Assess disputed keyboard, form, and direct-call behavior under [Loading and Disabled State](#loading-and-disabled-state).

### Navigation-Only Cancel Controls

If Cancel only navigates, use the supported router-link `:to` and remove the redundant emit/listener/`router.push` relay together. Keep the actual destination and every route parameter (including identifier representation), the non-submit control behavior, and the accepted loading presentation shared with Save. Imperative draft reset, unsaved-change confirmation, dialog closure, and abort still need actions; successful-save notifications remain events.

Preserve route-leave/unsaved-change checks and save lifetime. Loading isn't proof that link or keyboard activation is blocked. Where no navigation while saving is an independent requirement, keep supported enforcement, including conditional omission with an explanation if needed; don't invent a restriction where navigation is allowed. Verify disputed behavior in the installed Vue Router/Vuetify version under [Disputed Interaction Behavior](../workflows/browser-qa-workflow.md#disputed-interaction-behavior).

### Singular Invocation State and Shared Collections

A component-scoped single-record composable (e.g. `useWorkflowStep(workflowStepId)`) owns one selected record and local lifecycle per invocation, not a hidden shared record registry. One caller's selection change or disposal must not affect another. Keep collection records/subscriptions with their explicit owner and review selection and teardown against that contract.

Singular naming doesn't forbid explicitly shared collections/caches or the accepted [single active context](#idempotent-shared-active-context). Don't infer discard-on-navigation or mandatory drafts from singular naming.

### Loaded-Resource Projections

Expose reusable reactive projections as named computed helpers on the resource owner, following sibling names and return sections. For example, the component consumes `asPlayerAttributes` from `useWorkflowStepPlayers(query)` rather than duplicating a conversion; reactive saved-player changes recompute it. This doesn't specify creation-payload fields. Keep editable drafts, unsaved transformations, and editing workflows with their actual owners.

## Reactive Identifier Roles

Name an identifier for its lifetime. Don't add or move a capture to satisfy a naming rule.

- **Live input:** use the plain domain name, e.g. `categoryId` (possibly a `MaybeRefOrGetter`). A computed ref exposing the ID itself is `normalizedCategoryId`, not a user selection. Keep genuine selection names.
- **Fixed scalar:** use `staticCategoryId` for an existing snapshot within one evaluation or operation, not a class member. Match the full domain (`state.workflowId` gives `staticWorkflowId`, not `staticWorkflowStepId`). Preserve capture timing, nil guards, live inputs and meaningful request objects. No new coordination is implied.
- **Observed value:** use `newWorkflowId` and an accurate previous-value name, including in tuples. Preserve previous-value availability and apply the same correction across analogous [watch handlers](#watch-handler-definition-and-registration).

```typescript
const normalizedCategoryId = computed(() => toValue(categoryId))
const filteredRows = computed(() => {
  const staticCategoryId = toValue(categoryId)
  return rows.filter((row) => row.categoryId === staticCategoryId)
})
```

Hoisting the scalar outside the getter loses reactive tracking. Across a wait, preserve the identity acted on: after `await stepsApi.complete(props.responseId, stepId)`, emit the clicked `stepId`, not the current selection. Capture the original response ID before awaiting if the event needs it too. Prefer `props.field` to destructuring scalar IDs just for brevity; cohesive nested-object destructuring is separate.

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

For field-driven hydration, consume the saved dates supplied by the watcher:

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

Inspect and reuse the project's suppression convention. With `useWorkflowStep(workflowStepId)`, preserve immediate/ID-change fetching and the existing response when a reactive predicate becomes false. A caller that owns the read but only wants automatic fetching while its panel is visible uses `{ skipWatchIf: () => !props.isPanelVisible }`, not a parallel `watchId` switch. Explicit `refresh()` remains available to its owner. A display-only consumer uses the existing owner's read boundary (e.g., passed reviewer roster and loading/error state), not a loading composable with a sentinel ID or always-true skip.

Guard missing/ineligible selections in watchers and automatic invalidation callbacks before reading; skips are not empty successes. Explicit `fetch()`/`refresh()` with a missing required ID throws before state changes or I/O. Preserve operations that legitimately need no ID and supported absence sentinels for watchers that own the read.

Preserve cancellation and ownership on ID change/clear, suppression, disposal, and obsolete settlement. Obsolete work cannot publish data, policy, or errors. Each request clears a per-request model spinner unconditionally in `finally`, even with a replacement pending; see [Record-Scoped Async Ownership](#record-scoped-async-ownership) for current-view cleanup.

If a genuinely needed configurable skip has no project convention, use an optional `skip<Step>If` options predicate, default `() => false`. Omitted/false retains behavior; true skips only that step: `skipWatchIf` skips automatic work, not manual refresh; `skipInitialDelayIf` skips the first wait, not the poll. Don't duplicate a caller-owned gate, redesign an adequate API, or change predicate evaluation timing.

### Screen-Owned Visibility and Recovery Polling

Keep watched inputs, entry guards, and synchronous cleanup registration at the watcher. Put multi-step timing, cancellation, and error handling in a named operation: local if cohesive, in a private module for a distinct responsibility. A one-off folder-change refresh can keep its guard and awaited read in the named watcher handler with existing cancellation/error ownership; don't extract a pass-through helper or add it beside the polling watcher.

In [WRAP's attachment copy recovery](https://github.com/icefoganalytics/wrap/pull/918), the screen passes a live `skipRecoveryPollingIf: () => !props.isPanelVisible || documentVisibility.value !== "visible"`; it owns screen eligibility, not the [poller's default cadence](code-organization-reference.md#default-safe-lifecycle-apis). Watch the getter and the composable's nullable `recoveryTarget` before the initial status read settles. The target identifies the copy and recovery window: stable across visibility, replaced for a new failed attempt or reconciliation window after an unreadable retry outcome, cleared when recovery ends. The watcher returns on null/skip; otherwise it starts the operation and synchronously registers its stop callback. Pass `skipInitialDelayIf` only for the same target resuming from a skipped state. Operation eligibility and deadlines stay out of the watcher.

Normal start delays its first read and schedules only within the retained window. Resuming that window performs one immediate reconciliation even after expiry, without extending the deadline. Stop pending waits and block late publication/rescheduling after stop. Retry eligible read failures within the same window; route unexpected errors to the existing application boundary. Reconciliation must read after the restart request settles; a pre-settlement read cannot establish the new outcome. Unavailable status does not prove failure; use the separate [unknown-outcome presentation](#recovery-messages-and-action-names). These boundaries do not prescribe new APIs.

Reuse existing visibility inputs, watch timing, and recovery state. Don't snapshot reactive eligibility or expect a condition read only in a `watch` callback to retrigger it. If the screen owns the watcher and gate, don't pass a second visibility option. UI composables may read UI state they own.

Review normal delay, hide by panel/tab, and resume before/after deadline (cleanup on hide; one immediate read each resume; no renewed window). Replace the target or unmount to check late work; contrast retryable and unexpected failures, and reject pre-restart-settlement reads for new-attempt reconciliation. Check current retry error, saved explanation, then fallback; with the latest outcome unknown despite saved failure, check its separate message and read-only action.

## Mutable Component Workflow Snapshots

Use `ref` (or appropriate `reactive`) for mutable component-owned state. A replaceable snapshot reset to `null` fits a nullable ref. For manual schedule before flight matching: capture once before the first overwrite, preserve the original across refreshes, restore saved fields before clearing, and keep the existing no-snapshot behavior and reset trigger. Preserve actual field types/nullability, copy depth, timing, restore semantics, and identity requirements. Review every guard/read/write/reset for `.value` in script (or consistent property access for `reactive`) and check capture-once, restore, and reset paths.

Constants and function-local temporaries stay plain. This does not require exposing or rewriting private bookkeeping like `savedWorkflow` in [Writable State and Reset Operations](#writable-state-and-reset-operations), making all locals reactive, or adding watchers/effects.

## Writable State and Reset Operations

Follow established `reactive` state with `return { ...toRefs(state), reset }`: read/write `state.workflow` directly inside the composable; convert at the public return or genuine ref-consuming boundaries. Keep returned refs writable and reactive, private saved values private, and actual reset/copy semantics intact. Prefer `error.value = capturedError` to a readonly ref plus trivial setter unless an accepted invariant requires the action. Keep meaningful operations, including reset and invariant-protecting actions; don't rewrite unrelated composables. Inspect analogous in-scope composables. This does not ban `toRefs(props)` or consuming public refs.

When fields need declared types, prefer a complete object type on `reactive<{ … }>(…)` to individual assertions such as `items: [] as Item[]`. Preserve initial values, writable refs, and runtime ownership; leave accurate inference and necessary assertions alone.

Use `reset` rather than a synonym such as `clearError` for restoration to initial/empty state when siblings use `reset`. Inspect sibling contracts, keep distinct operation names, and migrate affected callers and tests together without changing behavior or invariant boundaries.

## Composable-Local Helpers

Default to private helpers inside their owning composable, even if stateless or called more than once. For example, `useAttachmentStatusPolling` owns deadline-capped delay and retry eligibility; reuse a generic `calculateBackoff` without moving it inside or putting retry policy in the scheduler.

Follow [Ownership Before Extraction](module-boundary-reference.md#ownership-before-extraction) for independently owned algorithms and genuinely shared helpers. Retain module scope when moving would change initialization, identity, or state shared across instances. Keep unrelated declarations out of scope.

## Composable Result Type Names

Reuse domain types for identical contracts. Name a distinct result by its domain concept and qualify only a caller-visible role: `CollaborativeInventoryItem` for the same synchronized item in list/detail, `EditableCollaborativeInventoryItem` for a distinct editor draft. Reserve `Row` for actual table/storage contracts, not incidental rendering. Keep the [transport type](code-organization-reference.md#serialized-transport-type-names) for unchanged serialized payloads.

## Composable Return-Object Sections

Group public bindings by role. Follow nearby meaningful labels: with `// helpers`, put derived helpers after resource functions, separate from state. This changes return layout, not declaration placement or ownership. Preserve property names, refs, values, function identities, spreads, precedence, getters, evaluation order, and order-sensitive consumers. Keep declarations beside dependencies/direct derived state; don't add empty/unneeded sections, move domain logic, or sweep unrelated modules.

### Resource Read Implementation and Alias

For application-owned resource-read composables, name the implementation `fetch`, call it internally, and return `{ fetch, refresh: fetch }`, not a second request path. Preserve read guards, publication/completion ownership, manual refresh, caching, watcher and initialization semantics. This doesn't rename component methods or third-party APIs.

## Record-Scoped Async Ownership

Trace the interaction and actual mount, key, parent resets, close/reopen, refresh, and disposal paths. Invalidation belongs to the caller changing the active view; completion belongs to the current fetch. A skipped read reveals nothing: don't publish empty, mark loaded, or clear progress. A reactive ID alone doesn't prove in-place switching:

- A card keyed by workflow ID remounts on change. If that's the only target-switch path, don't add an in-place switch guard; retain disposal protection against old shared-state writes and effects.
- An unkeyed panel that can select B while A reads needs the existing current-request ownership mechanism at the read boundary, not duplicate consumer guards.
- Same-ID close/disposal still matters. Protect a reopened view if it starts a replacement; this doesn't imply in-place ID switching. Don't add counters or cancellation for replacement that cannot occur.

If the accepted view replaces results with loading, retain the last success in state instead of clearing it in watcher cleanup. While the active selection is loading, hide result-derived content/actions even with retained rows. On selection clear, hide both without calling absence loading or empty success. Publish current success, including genuinely empty results; show the existing error on failure rather than treating retained data as current or showing empty. See [Replacing Collection Results](#replacing-collection-results) when old results remain valid. Use owned pending state; don't add tracking or cancellation just to hide results.

Name owners of records, policy, loading/error, pending edits, and save completion. On read success and failure, check both record/query context and request identity before publishing data, policy, or errors. Choose cleanup by what `isLoading` means, independently of publication guards:

- **Per-request model spinner:** `finally` clears it unconditionally, including cancellation or supersession. A may turn it off while B is pending; it isn't a counter or a view-ready flag. When clearing a controller, release only your own.
- **Current-view loading:** `finally` clears it on success or failure only if that request still owns the view flag. A settling while B owns it leaves loading on. Neither abort status nor the record/query publication check decides this cleanup. A latest-request handle used only for identity/cancellation can stay until replacement; clear handles where absence means idle or cleanup releases resources.

When the interaction needs cancellation and the transport supports it, prefer native `AbortController`/`AbortSignal` through the existing API and at the owning lifecycle boundary (such as selection clear or scope disposal). Don't add signal parameters or replace adequate stale-result protection just to gain cancellation: see [Solve Real User Needs](../../rules/solve-real-user-needs.md). Retain controller and record/query ownership checks: abort may come late or intermediate work may ignore it. Treat aborted reads as cancellation, but preserve ordinary current failures and the project's handled-error contract, transport shape, missing-ID/query guards, watcher, and accepted pending-operation behavior. Preserve the application boundary for unexpected failures under [Error Ownership and Local Recovery](operations-and-control-flow-reference.md#error-ownership-and-local-recovery).

Canceling a read doesn't roll back a committed mutation. Save A must settle A's operation without changing B's displayed model or recovery state. If edits/failures/retry survive navigation, give them explicit record-scoped ownership under the existing editor/draft lifetime; don't drop them or create a second canonical model.

Verify A then B, with A settling first (late success and stale failure, even after abort). A publishes nothing; the per-request spinner clears but current-view loading stays on. B's success/ordinary failure follows its contract and clears loading. Where clear/disposal cancels, confirm silence and no stale publication. Finish save A after selecting B; observe A's persisted outcome and unchanged B model/recovery. Add failed-draft retry only under the accepted contract. A cited risk or shared-guidance change does not prove a downstream defect was reproduced or fixed.

### Per-Record UI Pending Flags

If a Set only represents row-pending booleans, prefer a descriptive ID-keyed reactive boolean record, e.g. `reactive<Record<number, boolean>>({})`, with direct UI reads (`:loading="isReorderingByWorkflowStepId[workflowStep.id]"`). Set source and destination pending and delete both in `finally`; absent entries aren't pending and need no initialization. Preserve operation ownership/concurrency: this example assumes no overlapping owners of those rows; don't add concurrency machinery for the representation. Keep Sets for genuine membership or deduplication.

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

- **Busy:** Use Vuetify's supported `:loading` instead of busy disabled styling on all affected create/edit form actions, including secondary and Cancel router links. Check sibling actions and forms. Preserve real preparation states; don't invent props.
- **Idle but unavailable:** Missing selection or permission isn't loading. Prefer the accepted unavailable presentation; if unresolved, omit the action and explain the prerequisite. Keep independent enforcement. Don't extend button conventions to fields or pickers.
- **Activation:** Apply [Accepted Form Guards](#accepted-form-guards) to loading-controlled create/edit handlers and [UI-Gated Action Guard Ownership](#ui-gated-action-guard-ownership) elsewhere. Preserve authorization, prerequisites and distinct concurrency contracts. Loading alone doesn't prove keyboard, Enter, direct invocation or router-link safety. Obtain [browser evidence for disputed behavior](../workflows/browser-qa-workflow.md#disputed-interaction-behavior) against the installed version.

For example, show Download only with a selection. Otherwise explain how to select items. If the handler also owns non-click submission and duplicate prevention, reject empty or pending submissions, snapshot the IDs, set pending, await the download and clear pending in `finally`. Keep the existing error boundary.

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

If only the Edit link is restricted, check the existing update policy where the detail page renders it. Editors see Edit; read-only users don't. Leave direct editor URLs alone: don't add a permission fetch, redirect, or destination gate to hide a link. The API still rejects unauthorized writes.

When the administration page itself is restricted, its navigation owner can gate the link:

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
