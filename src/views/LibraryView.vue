<script setup lang="ts">
import { t, locale, type MessageKey } from '@/i18n'
import { computed, ref } from 'vue'
import LibraryRow from '@/components/LibraryRow.vue'
import { useLibraryEntries } from '@/composables/useLibraryEntries'
import { useLocalizedLibraryEntries } from '@/composables/useLocalizedLibraryEntries'
import { useAuth } from '@/data/auth'
import type { LibraryEntry, LibraryStatus } from '@/types/library'
import type { MediaType } from '@/types/media'

type MediaFilter = 'all' | MediaType
type SortOrder = 'updated' | 'title'
interface LibrarySection {
  status: LibraryStatus
  entries: LibraryEntry[]
}
interface SortOption {
  value: SortOrder
  label: MessageKey
}

const MEDIA_FILTERS: { value: MediaFilter; label: MessageKey }[] = [
  { value: 'all', label: 'all' },
  { value: 'movie', label: 'movies' },
  { value: 'tv', label: 'series' },
]
const SORT_OPTIONS: SortOption[] = [
  { value: 'title', label: 'titleSort' },
  { value: 'updated', label: 'recentlyUpdated' },
]
const SECTION_ORDER: LibraryStatus[] = ['watching', 'planned', 'completed']
const activeType = ref<MediaFilter>('all')
const sortOrder = ref<SortOrder>('title')
const { account } = useAuth()
const { entries, hasCachedEntries, loading, error, refresh } = useLibraryEntries()
const { localizedEntries, loadingTitles } = useLocalizedLibraryEntries(entries)

const hasEntries = computed(() => entries.value.length > 0)
const movieCount = computed(
  () => entries.value.filter((entry) => entry.mediaType === 'movie').length,
)
const seriesCount = computed(() => entries.value.filter((entry) => entry.mediaType === 'tv').length)
const totalCount = computed(() => entries.value.length)
const moviePercentage = computed(() =>
  totalCount.value ? (movieCount.value / totalCount.value) * 100 : 0,
)
const seriesPercentage = computed(() =>
  totalCount.value ? (seriesCount.value / totalCount.value) * 100 : 0,
)
const filteredEntries = computed(() =>
  localizedEntries.value.filter(
    (entry) => activeType.value === 'all' || entry.mediaType === activeType.value,
  ),
)
const visibleSections = computed<LibrarySection[]>(() =>
  SECTION_ORDER.map((status) => ({
    status,
    entries: filteredEntries.value
      .filter((entry) => entry.status === status)
      .sort((a, b) =>
        sortOrder.value === 'title'
          ? a.title.localeCompare(b.title, locale.value, { sensitivity: 'base' })
          : Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
      ),
  })).filter((section) => section.entries.length > 0),
)

function resetMediaFilter() {
  activeType.value = 'all'
}
</script>

<template>
  <main v-if="account" class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
    <header class="mb-6 border-b border-gray-200 pb-5 dark:border-gray-800">
      <h1 class="text-3xl font-bold tracking-tight text-gray-950 dark:text-white">{{ t('library') }}</h1>
      <p class="mt-2 text-gray-600 dark:text-gray-400">
        {{ t('libraryDescription') }}
      </p>
    </header>
    <div
      v-if="error"
      class="rounded-lg border border-red-100 bg-red-50 mb-4 px-4 py-3 text-center dark:border-red-900/60 dark:bg-red-950/40"
    >
      <p role="alert" class="text-red-700 dark:text-red-300">{{ t(hasCachedEntries ? 'libraryRefreshError' : 'libraryError') }}</p>
      <button
        type="button"
        class="mt-4 rounded-lg bg-gray-950 px-4 py-2 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-950 dark:hover:bg-white"
        @click="refresh"
      >
        {{ t('retry') }}
      </button>
    </div>
    <div v-if="!error || hasCachedEntries" class="grid items-start gap-6 md:grid-cols-[minmax(0,3fr)_minmax(14rem,1fr)]">
      <aside class="order-first space-y-4 md:order-last">
        <section
          class="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
        >
          <h2 class="text-sm font-semibold text-gray-950 dark:text-gray-100">{{ t('statistics') }}</h2>
          <p
            class="mt-2 flex items-baseline justify-between gap-3 text-sm text-gray-600 dark:text-gray-400"
          >
            <span>{{ t('totalTitles') }}</span>
            <span class="tabular-nums">{{ totalCount }}</span>
          </p>
          <div
            class="mt-4 flex h-[22px] overflow-hidden rounded-md bg-gray-100 dark:bg-gray-800"
            :aria-label="t('mediaRatio')"
          >
            <div
              v-if="movieCount"
              class="flex items-center justify-center bg-indigo-500 text-[10px] font-semibold text-white"
              :style="{ width: `${moviePercentage}%` }"
            >
              <span v-if="moviePercentage >= 12">{{ Math.round(moviePercentage) }}%</span>
            </div>
            <div
              v-if="seriesCount"
              class="flex items-center justify-center bg-emerald-500 text-[10px] font-semibold text-white"
              :style="{ width: `${seriesPercentage}%` }"
            >
              <span v-if="seriesPercentage >= 12">{{ Math.round(seriesPercentage) }}%</span>
            </div>
          </div>
          <div class="mt-3 space-y-2 text-sm">
            <div class="flex items-center justify-between text-gray-600 dark:text-gray-400">
              <span class="flex items-center gap-2"
                ><i class="h-2 w-2 rounded-full bg-indigo-500" />{{ t('movies') }}</span
              ><span class="tabular-nums">{{ movieCount }}</span>
            </div>
            <div class="flex items-center justify-between text-gray-600 dark:text-gray-400">
              <span class="flex items-center gap-2"
                ><i class="h-2 w-2 rounded-full bg-emerald-500" />{{ t('series') }}</span
              ><span class="tabular-nums">{{ seriesCount }}</span>
            </div>
          </div>
        </section>
        <section
          class="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
        >
          <h2 class="text-sm font-semibold text-gray-950 dark:text-gray-100">{{ t('filters') }}</h2>
          <div class="mt-2 space-y-1" :aria-label="t('filterMedia')">
            <button
              v-for="filter in MEDIA_FILTERS"
              :key="filter.value"
              type="button"
              :aria-pressed="activeType === filter.value"
              class="block w-full rounded-md px-3 py-1.5 text-left text-sm transition-colors"
              :class="
                activeType === filter.value
                  ? 'bg-gray-950 font-medium text-white dark:bg-gray-100 dark:text-gray-950'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white'
              "
              @click="activeType = filter.value"
            >
              {{ t(filter.label) }}
            </button>
          </div>
        </section>
        <section
          class="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
        >
          <h2 class="text-sm font-semibold text-gray-950 dark:text-gray-100">{{ t('sortBy') }}</h2>
          <div class="mt-2 space-y-1">
            <button
              v-for="sort in SORT_OPTIONS"
              :key="sort.value"
              type="button"
              :aria-pressed="sortOrder === sort.value"
              class="block w-full rounded-md px-3 py-1.5 text-left text-sm transition-colors"
              :class="
                sortOrder === sort.value
                  ? 'bg-gray-950 font-medium text-white dark:bg-gray-100 dark:text-gray-950'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white'
              "
              @click="sortOrder = sort.value"
            >
              {{ t(sort.label) }}
            </button>
          </div>
        </section>
      </aside>
      <p v-if="(loading && !hasCachedEntries) || loadingTitles" role="status" class="py-12 text-center text-gray-500 dark:text-gray-400">
        {{ t('loadingLibrary') }}
      </p>
      <div v-else-if="visibleSections.length > 0" class="space-y-6">
        <section v-for="section in visibleSections" :key="section.status">
          <div class="mb-2 flex items-baseline gap-2">
            <h2 class="text-base font-semibold text-gray-950 dark:text-gray-100">
              {{ t(section.status) }}
            </h2>
            <span class="text-xs tabular-nums text-gray-500 dark:text-gray-400">{{
              section.entries.length
            }}</span>
          </div>
          <div
            class="overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
          >
            <div
              class="grid h-8 grid-cols-[2rem_minmax(0,1fr)_minmax(5rem,auto)_minmax(4.5rem,auto)] items-center gap-x-2 border-b border-gray-200 px-3 text-[11px] font-medium uppercase tracking-wide text-gray-400 dark:border-gray-800 dark:text-gray-500 sm:px-4"
            >
              <span>#</span><span>{{ t('title') }}</span><span>{{ t('episodes') }}</span><span>{{ t('type') }}</span>
            </div>
            <div class="divide-y divide-gray-200 dark:divide-gray-800">
              <LibraryRow
                v-for="(entry, index) in section.entries"
                :key="entry.key"
                :entry="entry"
                :index="index"
              />
            </div>
          </div>
        </section>
      </div>
      <div
        v-else-if="!hasEntries"
        class="rounded-xl bg-gray-50 px-6 py-12 text-center dark:bg-gray-900"
      >
        <h2 class="text-xl font-semibold">{{ t('emptyLibrary') }}</h2>
        <p class="mt-2 text-gray-600 dark:text-gray-400">
          {{ t('emptyLibraryHint') }}
        </p>
        <RouterLink
          to="/"
          class="mt-5 inline-block rounded-lg bg-gray-950 px-4 py-2 text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-950 dark:hover:bg-white"
          >{{ t('browseCatalog') }}</RouterLink
        >
      </div>
      <div v-else class="rounded-xl bg-gray-50 px-6 py-12 text-center dark:bg-gray-900">
        <h2 class="text-xl font-semibold">{{ t('noMatchingTitles') }}</h2>
        <p class="mt-2 text-gray-600 dark:text-gray-400">
          {{ t('noMatchingTitlesHint') }}
        </p>
        <button
          type="button"
          class="mt-5 rounded-lg bg-gray-200 px-4 py-2 text-gray-800 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          @click="resetMediaFilter"
        >
          {{ t('showAllMedia') }}
        </button>
      </div>
    </div>
  </main>
</template>
