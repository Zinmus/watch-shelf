<script setup lang="ts">
import { t } from '@/i18n'
import { reactive } from 'vue'

import type { ProductionCompany } from '@/types/media'

defineProps<{
  companies: ProductionCompany[]
}>()

const LOGO_BASE_URL = 'https://image.tmdb.org/t/p/w185'
const failedLogos = reactive(new Set<number>())
</script>

<template>
  <section aria-labelledby="production-companies-heading">
    <h2
      id="production-companies-heading"
      class="text-xl font-semibold text-gray-950 dark:text-gray-100"
    >
      {{ t('productionCompanies') }}
    </h2>

    <ul
      aria-labelledby="production-companies-heading"
      tabindex="0"
      class="mt-3 flex max-w-full gap-2 overflow-x-auto overscroll-x-contain rounded-sm pb-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:focus-visible:outline-gray-300"
    >
      <li
        v-for="company in companies"
        :key="company.id"
        class="flex min-h-18 max-w-[min(14rem,100%)] shrink-0 items-center rounded-lg border px-3 py-2"
        :class="
          company.logoPath && !failedLogos.has(company.id)
            ? 'border-gray-200 bg-white dark:border-gray-700'
            : 'border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900'
        "
      >
        <img
          v-if="company.logoPath && !failedLogos.has(company.id)"
          :src="`${LOGO_BASE_URL}${company.logoPath}`"
          :alt="company.name"
          class="h-14 w-36 object-contain"
          @error="failedLogos.add(company.id)"
        />
        <span v-else class="text-sm wrap-anywhere text-gray-700 dark:text-gray-300">
          {{ company.name }}
        </span>
      </li>
    </ul>
  </section>
</template>
