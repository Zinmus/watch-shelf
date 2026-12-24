<script setup lang="ts">
import { t } from '@/i18n'
import { computed, ref, watch } from 'vue'

import { searchCompanies } from '@/api/tmdb'
import type { CompanyOption } from '@/types/media'

defineProps<{ fieldClass: string }>()
const selected = defineModel<CompanyOption[]>({ required: true })
const query = ref('')
const results = ref<CompanyOption[]>([])
const loading = ref(false)
const failed = ref(false)
const searched = ref(false)
const available = computed(() => results.value.filter(({ id }) =>
  !selected.value.some((company) => company.id === id),
))

watch(() => query.value.trim(), (value, _oldValue, onCleanup) => {
  results.value = []
  failed.value = false
  searched.value = false
  loading.value = value.length >= 2
  if (!loading.value) return

  const controller = new AbortController()
  const timer = setTimeout(async () => {
    try {
      results.value = await searchCompanies(value, controller.signal)
      searched.value = true
    } catch {
      if (!controller.signal.aborted) failed.value = true
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }, 300)
  onCleanup(() => {
    clearTimeout(timer)
    controller.abort()
  })
})

function toggle(company: CompanyOption) {
  if (selected.value.some(({ id }) => id === company.id)) {
    selected.value = selected.value.filter(({ id }) => id !== company.id)
  } else if (selected.value.length < 100) {
    selected.value = [...selected.value, company]
  }
}
</script>

<template>
  <details class="min-w-0 rounded-lg border border-gray-200 dark:border-gray-700">
    <summary class="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300">
      {{ t('productionCompanies') }}<span v-if="selected.length"> ({{ selected.length }})</span>
    </summary>
    <div class="space-y-2 px-3 pb-3">
      <label class="block">
        <span class="sr-only">{{ t('searchProductionCompanies') }}</span>
        <input
          v-model="query"
          type="search"
          maxlength="100"
          :placeholder="t('searchCompanies')"
          :class="fieldClass"
          @keydown.enter.prevent
        />
      </label>
      <div v-if="selected.length || available.length" class="max-h-44 space-y-0.5 overflow-y-auto">
        <label v-for="company in selected" :key="company.id" class="flex items-start gap-2 py-1 text-sm wrap-anywhere">
          <input type="checkbox" checked class="mt-1 shrink-0" @change="toggle(company)" />
          {{ company.name }}
        </label>
        <label v-for="company in available" :key="company.id" class="flex items-start gap-2 py-1 text-sm wrap-anywhere">
          <input type="checkbox" :disabled="selected.length >= 100" class="mt-1 shrink-0" @change="toggle(company)" />
          {{ company.name }}
        </label>
      </div>
      <p v-if="loading" role="status" class="text-xs text-gray-500 dark:text-gray-400">{{ t('searching') }}</p>
      <p v-else-if="failed" role="alert" class="text-xs text-red-600 dark:text-red-400">{{ t('companyError') }}</p>
      <p v-else-if="searched && !results.length" role="status" class="text-xs text-gray-500 dark:text-gray-400">{{ t('noCompanies') }}</p>
    </div>
  </details>
</template>
