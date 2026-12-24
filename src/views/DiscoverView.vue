<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import DiscoverFiltersPanel from '@/components/DiscoverFiltersPanel.vue'
import MediaCard from '@/components/MediaCard.vue'
import { useLibraryEntries } from '@/composables/useLibraryEntries'
import { readDiscoverFilters, writeDiscoverFilters } from '@/domain/discoverSession'
import { getGenres, getMovies, getTrending, getTvShows } from '@/api/tmdb'

import type { DiscoverFilters, Genre, MediaItem, MediaType } from '@/types/media'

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

const appliedFilters = ref(savedFilters)

const loadMoreTrigger = ref<HTMLElement | null>(null)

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

async function applyFilters(filters: DiscoverFilters) {
  appliedFilters.value = filters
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

onMounted(() => {
  void loadGenres()
  void loadMedia()
})

onBeforeUnmount(() => {
  requestVersion++
})
</script>

<template>
  <main class="mx-auto max-w-7xl px-4 py-8">
    <h1 class="mb-6 text-3xl font-bold text-gray-950 dark:text-white">{{ heading }}</h1>

    <div :class="{ 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]': mediaType }">
      <DiscoverFiltersPanel
        v-if="mediaType"
        :genres="genres"
        :initial-filters="savedFilters"
        class="lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1"
        @apply="applyFilters"
      />

      <div class="min-w-0" :class="{ 'lg:col-start-1 lg:row-start-1': mediaType }">
        <div v-if="libraryError" class="mb-4 space-y-1 text-sm">
          <p role="alert" class="text-red-600 dark:text-red-400">Failed to load your library statuses.</p>
          <button type="button" class="font-medium underline" @click="refreshLibrary">Try again</button>
        </div>

        <p v-if="error && items.length === 0" class="text-red-600 dark:text-red-400">
          {{ error }}
        </p>

        <div
          v-else
          class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4"
          :class="mediaType ? 'xl:grid-cols-5' : 'lg:grid-cols-5'"
        >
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
      </div>
    </div>
  </main>
</template>
