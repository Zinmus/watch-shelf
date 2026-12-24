<script setup lang="ts">
import { t } from '@/i18n'
import { computed, ref } from 'vue'

import DiscoverCheckboxGroup from '@/components/DiscoverCheckboxGroup.vue'
import DiscoverCompanyFilter from '@/components/DiscoverCompanyFilter.vue'
import DiscoverNumberRange from '@/components/DiscoverNumberRange.vue'
import { LIBRARY_STATUS_OPTIONS } from '@/domain/libraryStatus'
import { RELEASE_STATUS_OPTIONS } from '@/domain/releaseStatus'
import { signInRoute } from '@/router/signInRoute'
import type { DiscoverFilters, Genre, MediaType } from '@/types/media'

const props = defineProps<{
  genres: Genre[]
  initialFilters: DiscoverFilters
  mediaType: MediaType
  signedIn: boolean
}>()
const emit = defineEmits<{ apply: [filters: DiscoverFilters] }>()

const genreIds = ref(props.initialFilters.genreIds ?? [])
const companies = ref(props.initialFilters.companies ?? [])
const libraryStatuses = ref(props.initialFilters.libraryStatuses ?? [])
const releaseStatuses = ref(props.initialFilters.releaseStatuses ?? [])
const yearFrom = ref<number | ''>(props.initialFilters.yearFrom ?? '')
const yearTo = ref<number | ''>(props.initialFilters.yearTo ?? '')
const ratingFrom = ref<number | ''>(props.initialFilters.ratingFrom ?? '')
const ratingTo = ref<number | ''>(props.initialFilters.ratingTo ?? '')
const sortBy = ref(props.initialFilters.sortBy)
const companySearchKey = ref(0)

const genreOptions = computed(() => props.genres.map(({ id, name }) => ({ value: id, label: name })))
const libraryOptions = computed(() => LIBRARY_STATUS_OPTIONS[props.mediaType]
  .map((value) => ({ value, label: t(value) })))
const releaseOptions = computed(() => RELEASE_STATUS_OPTIONS[props.mediaType]
  .map((value) => ({ value, label: t(value) })))

const fieldClass = 'w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-950 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100'

function applyFilters() {
  emit('apply', {
    genreIds: genreIds.value,
    companies: companies.value,
    libraryStatuses: props.signedIn ? libraryStatuses.value : [],
    releaseStatuses: releaseStatuses.value,
    yearFrom: yearFrom.value === '' ? undefined : yearFrom.value,
    yearTo: yearTo.value === '' ? undefined : yearTo.value,
    ratingFrom: ratingFrom.value === '' ? undefined : ratingFrom.value,
    ratingTo: ratingTo.value === '' ? undefined : ratingTo.value,
    sortBy: sortBy.value,
  })
}

function resetFilters() {
  genreIds.value = []
  companies.value = []
  libraryStatuses.value = []
  releaseStatuses.value = []
  yearFrom.value = ''
  yearTo.value = ''
  ratingFrom.value = ''
  ratingTo.value = ''
  sortBy.value = 'popularity'
  companySearchKey.value++
  applyFilters()
}
</script>

<template>
  <aside
    aria-labelledby="discover-filters-heading"
    class="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900"
  >
    <h2 id="discover-filters-heading" class="mb-4 font-semibold text-gray-950 dark:text-white">
      {{ t('filtersAndSorting') }}
    </h2>

    <form class="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-1" @submit.prevent="applyFilters">
      <DiscoverCheckboxGroup v-model="genreIds" :label="t('genres')" :options="genreOptions">
        <p class="py-1 text-sm text-gray-500 dark:text-gray-400">{{ t('genresUnavailable') }}</p>
      </DiscoverCheckboxGroup>
      <DiscoverCheckboxGroup v-model="releaseStatuses" :label="t('releaseStatus')" :options="releaseOptions" />
      <DiscoverCheckboxGroup
        v-if="signedIn"
        v-model="libraryStatuses"
        :label="t('libraryStatus')"
        :options="libraryOptions"
      />
      <DiscoverCheckboxGroup v-else v-model="libraryStatuses" :label="t('libraryStatus')" :options="[]">
        <RouterLink :to="signInRoute($route.fullPath)" class="text-sm underline">
          {{ t('signInToFilter') }}
        </RouterLink>
      </DiscoverCheckboxGroup>
      <DiscoverCompanyFilter :key="companySearchKey" v-model="companies" :field-class="fieldClass" />

      <DiscoverNumberRange
        v-model:from="yearFrom"
        v-model:to="yearTo"
        :label="t('year')"
        :min="1900"
        :max="2100"
        :field-class="fieldClass"
      />
      <DiscoverNumberRange
        v-model:from="ratingFrom"
        v-model:to="ratingTo"
        :label="t('tmdbRating')"
        :min="0"
        :max="10"
        :step="0.1"
        :field-class="fieldClass"
      />

      <label class="grid min-w-0 gap-1">
        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">{{ t('sortBy') }}</span>
        <select v-model="sortBy" :class="fieldClass">
          <option value="popularity">{{ t('popularity') }}</option>
          <option value="rating">{{ t('rating') }}</option>
          <option value="date">{{ t('releaseDate') }}</option>
        </select>
      </label>

      <div class="mt-1 flex flex-wrap justify-end gap-2 sm:col-span-full">
        <button
          type="button"
          class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          @click="resetFilters"
        >
          {{ t('reset') }}
        </button>
        <button
          type="submit"
          class="rounded-lg bg-gray-950 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-950 dark:hover:bg-white"
        >
          {{ t('apply') }}
        </button>
      </div>
    </form>
  </aside>
</template>
