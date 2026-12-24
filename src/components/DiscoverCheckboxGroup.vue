<script setup lang="ts" generic="Value extends string | number">
defineProps<{
  label: string
  options: { value: Value; label: string }[]
}>()
const selected = defineModel<Value[]>({ required: true })
</script>

<template>
  <details class="min-w-0 rounded-lg border border-gray-200 dark:border-gray-700">
    <summary class="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300">
      {{ label }}<span v-if="selected.length"> ({{ selected.length }})</span>
    </summary>
    <div role="group" :aria-label="label" class="max-h-44 space-y-0.5 overflow-y-auto px-3 pb-2">
      <label v-for="option in options" :key="option.value" class="flex items-start gap-2 py-1 text-sm">
        <input v-model="selected" type="checkbox" :value="option.value" class="mt-1 shrink-0" />
        {{ option.label }}
      </label>
      <slot v-if="!options.length" />
    </div>
  </details>
</template>
