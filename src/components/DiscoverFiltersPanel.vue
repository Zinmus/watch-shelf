<script setup lang="ts">
import { ref } from 'vue'

import type { DiscoverFilters, Genre } from '@/types/media'

const props = defineProps<{
  genres: Genre[]
  initialFilters: DiscoverFilters
}>()
const emit = defineEmits<{ apply: [filters: DiscoverFilters] }>()

const genreId = ref<number | ''>(props.initialFilters.genreId ?? '')
const year = ref<number | ''>(props.initialFilters.year ?? '')
const sortBy = ref(props.initialFilters.sortBy)

const fieldClass = 'w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-950 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100'

function applyFilters() {
  emit('apply', {
    genreId: genreId.value === '' ? undefined : genreId.value,
    year: year.value === '' ? undefined : year.value,
    sortBy: sortBy.value,
  })
}

function resetFilters() {
  genreId.value = ''
  year.value = ''
  sortBy.value = 'popularity'
  applyFilters()
}
</script>

<template>
  <aside
    aria-labelledby="discover-filters-heading"
    class="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900"
  >
    <h2 id="discover-filters-heading" class="mb-4 font-semibold text-gray-950 dark:text-white">
      Filters and sorting
    </h2>

    <form class="grid gap-3 sm:grid-cols-3 lg:grid-cols-1" @submit.prevent="applyFilters">
      <label class="grid min-w-0 gap-1">
        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">Genre</span>
        <select v-model="genreId" :class="fieldClass">
          <option value="">All genres</option>
          <option v-for="genre in genres" :key="genre.id" :value="genre.id">
            {{ genre.name }}
          </option>
        </select>
      </label>

      <label class="grid min-w-0 gap-1">
        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">Year</span>
        <input
          v-model.number="year"
          type="number"
          min="1900"
          max="2100"
          placeholder="Any year"
          :class="fieldClass"
          class="placeholder:text-gray-400 dark:placeholder:text-gray-500"
        />
      </label>

      <label class="grid min-w-0 gap-1">
        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">Sort by</span>
        <select v-model="sortBy" :class="fieldClass">
          <option value="popularity">Popularity</option>
          <option value="rating">Rating</option>
          <option value="date">Release date</option>
        </select>
      </label>

      <div class="mt-1 flex justify-end gap-2 sm:col-span-full">
        <button
          type="button"
          class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          @click="resetFilters"
        >
          Reset
        </button>
        <button
          type="submit"
          class="rounded-lg bg-gray-950 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-950 dark:hover:bg-white"
        >
          Apply
        </button>
      </div>
    </form>
  </aside>
</template>
