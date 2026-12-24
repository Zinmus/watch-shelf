<script setup lang="ts">
import { t } from '@/i18n'
const props = withDefaults(defineProps<{
  label: string
  min: number
  max: number
  step?: number
  fieldClass: string
}>(), { step: 1 })

const from = defineModel<number | ''>('from', { required: true })
const to = defineModel<number | ''>('to', { required: true })
</script>

<template>
  <fieldset class="min-w-0">
    <legend class="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">{{ label }}</legend>
    <div class="grid grid-cols-2 gap-2">
      <label :class="fieldClass" class="flex cursor-text items-center gap-1.5 focus-within:outline-2 focus-within:outline-offset-2">
        <span class="shrink-0 text-gray-600 dark:text-gray-400">{{ t('from') }}</span>
        <input v-model.number="from" type="number" :min="props.min" :max="max" :step="step" class="min-w-0 flex-1 bg-transparent focus:outline-none" />
      </label>
      <label :class="fieldClass" class="flex cursor-text items-center gap-1.5 focus-within:outline-2 focus-within:outline-offset-2">
        <span class="shrink-0 text-gray-600 dark:text-gray-400">{{ t('to') }}</span>
        <input v-model.number="to" type="number" :min="from === '' ? props.min : from" :max="max" :step="step" class="min-w-0 flex-1 bg-transparent focus:outline-none" />
      </label>
    </div>
  </fieldset>
</template>
