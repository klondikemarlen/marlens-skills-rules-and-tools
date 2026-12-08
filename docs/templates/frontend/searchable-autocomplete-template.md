# Searchable Autocomplete Template

Use this when a Vue 3 + Vuetify form or filter needs a remote reference lookup without loading an entire table into the browser.

Use [Loading and Disabled State](../../references/vue-component-authoring-reference.md#loading-and-disabled-state) to distinguish pending presentation from genuine idle unavailability while preserving the input's supported availability contract.

Keep a meaningful label before and after selection. Omit an obvious search instruction; if people need an initial cue such as “Search for a position, team, or user”, use a placeholder, not the field’s accessible name or its only essential instruction. Prefer `hide-details="auto"` where idle space is unnecessary: validation and intentional hints can still appear. A rule that matters after selection belongs in persistent help, for example `hint="Workflows must have every selected tag"` with `persistent-hint`. Preserve intentional project layout.

## Placeholders

- `{ResourceName}` / `{ResourceNames}`: PascalCase singular/plural.
- `{resourceName}` / `{resourceNames}`: camelCase singular/plural.
- `{resource-names}`: kebab-case path segment.
- `{ResourceNamesApi}`: typed API object.
- `{ResourceNameAsReference}`: serializer-aligned reference type.
- `{labelField}`: display field, such as `name`.

## Template

```vue
<template>
  <v-autocomplete
    v-model="selectedValue"
    :items="items"
    :disabled="props.disabled"
    :loading="isLoading"
    :search="searchQuery"
    item-title="{labelField}"
    item-value="id"
    label="Select {ResourceName}"
    hide-details="auto"
    clearable
    return-object
    :no-data-text="isLoading ? 'Loading...' : 'No {resourceNames} found'"
    @update:search="handleSearch"
    @update:model-value="handleSelection"
  />
</template>

<script setup lang="ts">
import { ref, watch } from "vue"
import { debounce } from "lodash"

import {ResourceNamesApi}, { type {ResourceNameAsReference} } from "@/api/{resource-names}-api"

const props = withDefaults(defineProps<{
  modelValue?: {ResourceNameAsReference} | null
  disabled?: boolean
}>(), {
  disabled: false,
})

const emit = defineEmits<{
  "update:modelValue": [{ResourceNameAsReference} | null]
  selection: [{ResourceNameAsReference} | null]
}>()

const items = ref<{ResourceNameAsReference}[]>([])
const isLoading = ref(false)
const searchQuery = ref("")
const selectedValue = ref<{ResourceNameAsReference} | null>(props.modelValue ?? null)

const debouncedSearch = debounce(async (query: string) => {
  if (!query.trim()) {
    items.value = []
    return
  }

  isLoading.value = true
  try {
    const response = await {ResourceNamesApi}.reference({ search: query, perPage: 50 })
    items.value = response.{resourceNames}
  } finally {
    isLoading.value = false
  }
}, 300)

function handleSearch(query: string) {
  searchQuery.value = query
  debouncedSearch(query)
}

function handleSelection(value: {ResourceNameAsReference} | null) {
  selectedValue.value = value
  emit("update:modelValue", value)
  emit("selection", value)
}

function syncSelectedValue(value: {ResourceNameAsReference} | null | undefined) {
  selectedValue.value = value ?? null
}

watch(() => props.modelValue, syncSelectedValue)
</script>
```

## Verification Checklist

- [ ] Search is debounced and skips blank queries.
- [ ] Loading and no-data states are visible.
- [ ] The selected object emits both `update:modelValue` and a semantic `selection` event when the project uses one.
- [ ] Reference results use a backend reference serializer instead of full show payloads.
- [ ] Parent filters reset pagination or dependent state when the selection changes.
