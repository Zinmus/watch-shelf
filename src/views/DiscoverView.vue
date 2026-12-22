<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import MediaCard from '@/components/MediaCard.vue'
import { useLibraryEntries } from '@/composables/useLibraryEntries'
import { readDiscoverFilters, writeDiscoverFilters } from '@/domain/discoverSession'
import { getGenres, getMovies, getTrending, getTvShows } from '@/api/tmdb'

import type { DiscoverFilters, DiscoverSort, Genre, MediaItem, MediaType } from '@/types/media'

const props = defineProps<{ heading: string; mediaType?: MediaType }>()
const savedFilters: DiscoverFilters = props.mediaType
  ? readDiscoverFilters(props.mediaType)
  : { sortBy: 'popularity' }

const items = ref<MediaItem[]>([])
const genres = ref<Genre[]>([])
const { entries: libraryEntries, error: libraryError, refresh: refreshLibrary } = useLibraryEntries()
const libraryStatuses = computed(() => new Map(libraryEntries.value.map((entry) => [entry.key, entry.status])))

const currentPage = ref(1)
const hasMore = ref(true)

const loading = ref(false)
const error = ref<string | null>(null)

const filtersOpen = ref(false)
const filtersPanel = ref<HTMLElement | null>(null)
const filtersButton = ref<HTMLButtonElement | null>(null)

const filterGenreId = ref<number | ''>(savedFilters.genreId ?? '')
const filterYear = ref<number | ''>(savedFilters.year ?? '')
const filterSort = ref<DiscoverSort>(savedFilters.sortBy)
const appliedFilters = ref(savedFilters)

const loadMoreTrigger = ref<HTMLElement | null>(null)

const activeFilterCount = computed(() => {
  let count = 0

  if (appliedFilters.value.genreId !== undefined) count++
  if (appliedFilters.value.year !== undefined) count++
  if (appliedFilters.value.sortBy !== 'popularity') count++

  return count
})

// Ignore page responses from before a filter change or unmount.
let requestVersion = 0

watch(appliedFilters, (filters) => {
  if (props.mediaType) writeDiscoverFilters(props.mediaType, filters)
}, { flush: 'sync' })

async function loadMedia() {
  if (loading.value || !hasMore.value) {
    return
  }

  const version = requestVersion
  const page = currentPage.value
  const type = props.mediaType
  const filters = appliedFilters.value

  try {
    loading.value = true
    error.value = null

    const data = await (type === 'movie'
      ? getMovies(page, filters)
      : type === 'tv'
        ? getTvShows(page, filters)
        : getTrending(page))

    if (version !== requestVersion) {
      return
    }

    items.value.push(...data.results)

    hasMore.value = data.page < data.total_pages

    currentPage.value = data.page + 1
  } catch (err) {
    if (version !== requestVersion) {
      return
    }

    console.error(err)

    error.value = 'Failed to load media.'
  } finally {
    if (version === requestVersion) {
      loading.value = false
    }
  }
}

async function resetAndLoad() {
  /*
   * Invalidate requests belonging to the
   * previous Discover state.
   */
  requestVersion++

  items.value = []
  currentPage.value = 1
  hasMore.value = true
  error.value = null
  loading.value = false

  await loadMedia()
}

async function loadGenres() {
  if (!props.mediaType) {
    return
  }

  try {
    genres.value = await getGenres(props.mediaType)
  } catch (err) {
    console.error('Failed to load genres:', err)

    genres.value = []
  }
}

async function applyFilters() {
  appliedFilters.value = {
    sortBy: filterSort.value,

    genreId: filterGenreId.value === '' ? undefined : filterGenreId.value,

    year: filterYear.value === '' ? undefined : filterYear.value,
  }

  filtersOpen.value = false
  await resetAndLoad()
}

async function resetFilters() {
  filterGenreId.value = ''
  filterYear.value = ''
  filterSort.value = 'popularity'

  appliedFilters.value = {
    sortBy: 'popularity',
  }

  await resetAndLoad()
}

watch(loadMoreTrigger, (trigger, _previous, onCleanup) => {
  if (!trigger) return

  const observer = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) void loadMedia()
  }, { rootMargin: '300px' })

  observer.observe(trigger)
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })

function handleDocumentPointerDown(event: PointerEvent) {
  const target = event.target as Node

  if (
    filtersOpen.value &&
    !filtersPanel.value?.contains(target) &&
    !filtersButton.value?.contains(target)
  ) {
    filtersOpen.value = false
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return

  if (filtersOpen.value) {
    filtersOpen.value = false
    filtersButton.value?.focus()
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown)
  document.addEventListener('keydown', handleKeydown)

  void loadGenres()
  void loadMedia()
})

onBeforeUnmount(() => {
  requestVersion++

  document.removeEventListener('pointerdown', handleDocumentPointerDown)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <main class="mx-auto max-w-7xl px-4 py-8">
    <div class="mb-6 flex items-center justify-between gap-3">
      <h1 class="text-3xl font-bold text-gray-950 dark:text-white">{{ heading }}</h1>

      <div v-if="mediaType" class="relative">
        <button
          ref="filtersButton"
          type="button"
          :aria-label="
            activeFilterCount ? `Open filters, ${activeFilterCount} active` : 'Open filters'
          "
          :aria-expanded="filtersOpen"
          aria-controls="discover-filters"
          class="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
          :class="{ 'border-gray-900 text-gray-900 dark:border-gray-400 dark:text-white': filtersOpen || activeFilterCount }"
          @click="filtersOpen = !filtersOpen"
        >
          <svg
            aria-hidden="true"
            class="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M4 7h16M7 12h10M10 17h4" />
          </svg>
          <span
            >Filters<span v-if="activeFilterCount"> ({{ activeFilterCount }})</span></span
          >
        </button>

        <form
          v-if="filtersOpen"
          id="discover-filters"
          ref="filtersPanel"
          class="absolute top-12 right-0 z-20 grid w-80 max-w-[calc(100vw-2rem)] gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:shadow-black/30 sm:w-96 sm:grid-cols-2"
          @submit.prevent="applyFilters"
        >
          <label class="flex flex-col gap-1">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-300">Genre</span>
            <select
              v-model="filterGenreId"
              class="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            >
              <option value="">All genres</option>
              <option v-for="genre in genres" :key="genre.id" :value="genre.id">
                {{ genre.name }}
              </option>
            </select>
          </label>

          <label class="flex flex-col gap-1">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-300">Year</span>
            <input
              v-model.number="filterYear"
              type="number"
              min="1900"
              max="2100"
              placeholder="Any year"
              class="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 placeholder:text-gray-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500"
            />
          </label>

          <label class="flex flex-col gap-1 sm:col-span-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-300">Sort by</span>
            <select
              v-model="filterSort"
              class="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            >
              <option value="popularity">Popularity</option>
              <option value="rating">Rating</option>
              <option value="date">Release date</option>
            </select>
          </label>

          <div class="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              class="rounded-lg bg-gray-100 px-4 py-2 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              @click="resetFilters"
            >
              Reset
            </button>
            <button type="submit" class="rounded-lg bg-gray-950 px-4 py-2 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-950 dark:hover:bg-white">Apply</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Results -->

    <div v-if="libraryError" class="mb-4 space-y-1 text-sm">
      <p role="alert" class="text-red-600 dark:text-red-400">Failed to load your library statuses.</p>
      <button type="button" class="font-medium underline" @click="refreshLibrary">Try again</button>
    </div>

    <p v-if="error && items.length === 0" class="text-red-600 dark:text-red-400">
      {{ error }}
    </p>

    <div v-else class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      <MediaCard
        v-for="item in items"
        :key="`${item.mediaType}-${item.id}`"
        :media="item"
        :library-status="libraryStatuses.get(`${item.mediaType}:${item.id}`)"
      />
    </div>

    <p v-if="!loading && !error && items.length === 0" class="py-12 text-center text-gray-500 dark:text-gray-400">
      No results found.
    </p>

    <!-- Infinite scroll trigger -->

    <div v-if="!loading && !error && hasMore" ref="loadMoreTrigger" class="h-1" />

    <p v-if="loading" class="py-6 text-center text-gray-500 dark:text-gray-400">Loading...</p>

    <p v-else-if="error" class="py-6 text-center text-red-600 dark:text-red-400">
      {{ error }}
    </p>

    <p v-else-if="!hasMore && items.length > 0" class="py-6 text-center text-gray-500 dark:text-gray-400">
      No more results.
    </p>
  </main>
</template>
