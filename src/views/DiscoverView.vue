<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { getGenres, getMovies, getTrending, getTvShows } from '@/api/tmdb'
import DiscoverFiltersPanel from '@/components/DiscoverFiltersPanel.vue'
import MediaCard from '@/components/MediaCard.vue'
import { useLibraryEntries } from '@/composables/useLibraryEntries'
import { useAuth } from '@/data/auth'
import { getLibraryDiscoverResults, getMovieIdsByStatus } from '@/domain/discoverResults'
import { readDiscoverFilters, writeDiscoverFilters } from '@/domain/discoverSession'
import { signInRoute } from '@/router/signInRoute'
import type { DiscoverFilters, Genre, MediaItem, MediaType } from '@/types/media'

const props = defineProps<{ heading: string; mediaType?: MediaType }>()
const savedFilters: DiscoverFilters = props.mediaType
  ? readDiscoverFilters(props.mediaType)
  : { sortBy: 'popularity' }

const items = ref<MediaItem[]>([])
const genres = ref<Genre[]>([])
const { account, authLoading } = useAuth()
const {
  entries: libraryEntries,
  loading: libraryLoading,
  error: libraryError,
  refresh: refreshLibrary,
} = useLibraryEntries()
const libraryStatuses = computed(() => new Map(libraryEntries.value.map((entry) => [entry.key, entry.status])))

const currentPage = ref(1)
const hasMore = ref(true)
const needsMore = ref(false)
const loading = ref(false)
const error = ref<string | null>(null)
const appliedFilters = ref(savedFilters)
const loadMoreTrigger = ref<HTMLElement | null>(null)

const libraryOnly = computed(() => !!appliedFilters.value.libraryStatuses?.length)
const libraryIds = computed(() => libraryEntries.value
  .filter((entry) => entry.mediaType === props.mediaType && appliedFilters.value.libraryStatuses?.includes(entry.status))
  .map(({ tmdbId }) => tmdbId))
const librarySelectionKey = computed(() => {
  if (!libraryOnly.value || !account.value || libraryError.value) return null
  if (libraryLoading.value && !libraryEntries.value.length) return null
  return `${account.value.userId}:${libraryIds.value.join(',')}`
})
const waitingForLibrary = computed(() => libraryOnly.value &&
  (authLoading.value || (libraryLoading.value && librarySelectionKey.value === null)))

let activeRequest: AbortController | undefined

watch(appliedFilters, (filters) => {
  if (props.mediaType) writeDiscoverFilters(props.mediaType, filters)
}, { flush: 'sync' })

async function loadMedia() {
  if (loading.value || !hasMore.value || (libraryOnly.value && librarySelectionKey.value === null)) return

  const controller = new AbortController()
  activeRequest = controller
  const { signal } = controller
  const page = currentPage.value
  const type = props.mediaType
  const filters = appliedFilters.value

  try {
    loading.value = true
    error.value = null

    if (type && libraryOnly.value) {
      const results = await getLibraryDiscoverResults(type, libraryIds.value, filters, signal)
      if (signal.aborted) return
      items.value = results
      hasMore.value = false
      return
    }

    const data = await (type === 'movie'
      ? getMovies(page, filters, signal)
      : type === 'tv'
        ? getTvShows(page, filters, signal)
        : getTrending(page, signal))
    if (signal.aborted) return

    let results = data.results
    if (type === 'movie' && filters.releaseStatuses?.length && results.length) {
      const matchingIds = await getMovieIdsByStatus(results.map(({ id }) => id), filters.releaseStatuses, signal)
      if (signal.aborted) return
      results = results.filter(({ id }) => matchingIds.has(id))
    }

    items.value.push(...results)
    hasMore.value = data.page < Math.min(data.total_pages, 500)
    needsMore.value = results.length === 0 && hasMore.value
    currentPage.value = data.page + 1
  } catch (err) {
    if (signal.aborted) return
    console.error(err)
    error.value = 'Failed to load media.'
  } finally {
    if (activeRequest === controller) {
      controller.abort()
      activeRequest = undefined
      loading.value = false
    }
  }
}

function resetAndLoad() {
  activeRequest?.abort()
  activeRequest = undefined
  items.value = []
  currentPage.value = 1
  hasMore.value = true
  needsMore.value = false
  error.value = null
  loading.value = false
  void loadMedia()
}

async function loadGenres() {
  if (!props.mediaType) return

  try {
    genres.value = await getGenres(props.mediaType)
  } catch (err) {
    console.error('Failed to load genres:', err)
  }
}

function applyFilters(filters: DiscoverFilters) {
  appliedFilters.value = filters
}

watch([appliedFilters, librarySelectionKey], resetAndLoad)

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
  activeRequest?.abort()
  activeRequest = undefined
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
        :media-type="mediaType"
        :signed-in="!!account"
        class="lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto"
        @apply="applyFilters"
      />

      <div class="min-w-0" :class="{ 'lg:col-start-1 lg:row-start-1': mediaType }">
        <div v-if="libraryError" class="mb-4 space-y-1 text-sm">
          <p role="alert" class="text-red-600 dark:text-red-400">Failed to load your library statuses.</p>
          <button type="button" class="font-medium underline" @click="refreshLibrary">Try again</button>
        </div>

        <p v-if="libraryOnly && !account && !authLoading" class="py-12 text-center text-gray-500 dark:text-gray-400">
          <RouterLink :to="signInRoute($route.fullPath)" class="underline">Sign in</RouterLink>
          to see results from your Library.
        </p>

        <div
          v-if="items.length"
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

        <p v-if="!loading && !error && !hasMore && items.length === 0" class="py-12 text-center text-gray-500 dark:text-gray-400">
          No results found.
        </p>

        <div v-if="!loading && !error && hasMore && !needsMore && !libraryOnly" ref="loadMoreTrigger" class="h-1" />
        <p v-if="loading || waitingForLibrary" role="status" class="py-6 text-center text-gray-500 dark:text-gray-400">Loading...</p>
        <div v-else-if="error" class="py-6 text-center text-red-600 dark:text-red-400">
          <p role="alert">{{ error }}</p>
          <button type="button" class="mt-2 text-sm font-medium underline" @click="loadMedia">Try again</button>
        </div>
        <div v-else-if="needsMore" class="space-y-2 py-6 text-center text-gray-500 dark:text-gray-400">
          <p v-if="!items.length">No matches on the pages searched so far.</p>
          <button type="button" class="text-sm font-medium underline" @click="loadMedia">Search more titles</button>
        </div>
        <p v-else-if="!hasMore && items.length > 0 && !libraryOnly" class="py-6 text-center text-gray-500 dark:text-gray-400">
          No more results.
        </p>
      </div>
    </div>
  </main>
</template>
