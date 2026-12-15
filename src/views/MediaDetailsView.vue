<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import LibraryStatusControl from '@/components/LibraryStatusControl.vue'
import ReleaseStatusBadge from '@/components/ReleaseStatusBadge.vue'
import TvProgressControl from '@/components/TvProgressControl.vue'
import TvSeasonProgressList from '@/components/TvSeasonProgressList.vue'

import { getMovie, getTvShow } from '@/api/tmdb'
import {
  getLibraryEntry,
  refreshTvLibraryMetadata,
  removeLibraryEntry,
  saveLibraryEntry,
  updateTvLibraryProgress,
} from '@/data/library'
import { normalizeReleaseStatus } from '@/domain/releaseStatus'
import { normalizeTotalEpisodeCount } from '@/domain/tvLibraryState'
import {
  clampWatchedEpisodeCount,
  deriveSeasonProgress,
  getGlobalProgressForSeason,
  getTotalMainEpisodeCount,
} from '@/domain/tvProgress'
import { setMediaDocumentTitle } from '@/router/documentTitle'

import type { LibraryEntry, LibraryEntryInput, LibraryStatus } from '@/types/library'
import type { MediaDetails, MediaType } from '@/types/media'

const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500'

const route = useRoute()
const router = useRouter()

const media = ref<MediaDetails | null>(null)
const libraryEntry = ref<LibraryEntry | null>(null)
const loading = ref(false)
const libraryLoading = ref(false)
const savingLibrary = ref(false)
const error = ref<string | null>(null)
const libraryError = ref<string | null>(null)
const libraryNotice = ref<string | null>(null)

const totalMainEpisodeCount = computed(() =>
  media.value?.mediaType === 'tv'
    ? normalizeTotalEpisodeCount(getTotalMainEpisodeCount(media.value.seasons))
    : null,
)

const libraryEpisodeTotal = computed(() =>
  libraryEntry.value?.mediaType === 'tv'
    ? libraryEntry.value.totalEpisodeCount
    : totalMainEpisodeCount.value,
)

const watchedEpisodeCount = computed(() =>
  libraryEntry.value?.mediaType === 'tv' ? libraryEntry.value.watchedEpisodeCount : 0,
)

const seasonProgress = computed(() =>
  media.value?.mediaType === 'tv'
    ? deriveSeasonProgress(watchedEpisodeCount.value, media.value.seasons)
    : [],
)

const releaseStatus = computed(() =>
  media.value ? normalizeReleaseStatus(media.value.mediaType, media.value.status) : null,
)

const showTvProgress = computed(
  () => media.value?.mediaType === 'tv' && libraryEntry.value?.mediaType === 'tv',
)

let loadVersion = 0

function isMediaType(value: string): value is MediaType {
  return value === 'movie' || value === 'tv'
}

function getYear(date: string) {
  return date ? date.slice(0, 4) : 'Unknown'
}

function goBack() {
  if (typeof router.options.history.state.back === 'string') {
    router.back()
    return
  }

  void router.replace({ name: 'home' })
}

function getLibraryEntryInput(title: MediaDetails): LibraryEntryInput {
  const details = { tmdbId: title.id, title: title.title }
  return title.mediaType === 'tv'
    ? { ...details, mediaType: 'tv', totalEpisodeCount: totalMainEpisodeCount.value }
    : { ...details, mediaType: 'movie' }
}

async function refreshTvEpisodeTotal(version: number) {
  if (media.value?.mediaType !== 'tv' || libraryEntry.value?.mediaType !== 'tv') {
    return
  }

  try {
    const updatedEntry = await refreshTvLibraryMetadata(
      media.value.id,
      totalMainEpisodeCount.value,
    )

    if (version !== loadVersion) {
      return
    }

    libraryEntry.value = updatedEntry ?? null
  } catch (cause) {
    if (version === loadVersion) {
      console.error(cause)
      libraryError.value = 'Failed to refresh this title\'s episode total.'
    }
  }
}

async function reconcileMovieState(version: number) {
  if (media.value?.mediaType !== 'movie' || libraryEntry.value?.status !== 'watching') {
    return
  }

  try {
    const updatedEntry = await saveLibraryEntry(getLibraryEntryInput(media.value), 'planned')

    if (version !== loadVersion) {
      return
    }

    libraryEntry.value = updatedEntry
    libraryNotice.value = 'Status was updated to Planned for this movie.'
  } catch (cause) {
    if (version === loadVersion) {
      console.error(cause)
      libraryError.value = 'Failed to normalize this movie\'s library state.'
    }
  }
}

async function loadMedia() {
  const version = ++loadVersion
  const type = String(route.params.type)
  const id = Number(route.params.id)

  media.value = null
  libraryEntry.value = null
  error.value = null
  libraryError.value = null
  libraryNotice.value = null
  loading.value = false
  libraryLoading.value = false
  savingLibrary.value = false

  if (!isMediaType(type) || !Number.isFinite(id)) {
    error.value = 'Invalid media URL.'
    return
  }

  loading.value = true
  libraryLoading.value = true

  const detailsPromise = type === 'movie' ? getMovie(id) : getTvShow(id)
  const libraryPromise = getLibraryEntry(type, id)
  const [detailsResult, libraryResult] = await Promise.allSettled([
    detailsPromise,
    libraryPromise,
  ])

  if (version !== loadVersion) {
    return
  }

  if (detailsResult.status === 'fulfilled') {
    media.value = detailsResult.value

    if (
      route.name === 'media-details' &&
      String(route.params.type) === type &&
      Number(route.params.id) === id
    ) {
      setMediaDocumentTitle(detailsResult.value.title, detailsResult.value.mediaType)
    }
  } else {
    console.error(detailsResult.reason)
    error.value = 'Failed to load media details.'
  }

  if (libraryResult.status === 'fulfilled') {
    libraryEntry.value = libraryResult.value ?? null
  } else {
    console.error(libraryResult.reason)
    libraryError.value = 'Failed to load this title\'s library state.'
  }

  loading.value = false

  if (detailsResult.status === 'fulfilled' && libraryResult.status === 'fulfilled') {
    if (type === 'movie') {
      await reconcileMovieState(version)
    } else {
      await refreshTvEpisodeTotal(version)
    }
  }

  if (version === loadVersion) {
    libraryLoading.value = false
  }
}

async function changeLibraryEntry(
  change: () => Promise<LibraryEntry | null>,
  errorMessage: string,
) {
  const version = loadVersion
  try {
    savingLibrary.value = true
    libraryError.value = null
    libraryNotice.value = null
    const updatedEntry = await change()
    if (version === loadVersion) {
      libraryEntry.value = updatedEntry
    }
  } catch (cause) {
    console.error(cause)
    if (version === loadVersion) {
      libraryError.value = errorMessage
    }
  } finally {
    if (version === loadVersion) {
      savingLibrary.value = false
    }
  }
}

function handleStatusChange(status: LibraryStatus) {
  if (!media.value || savingLibrary.value || status === libraryEntry.value?.status) {
    return
  }

  const input = getLibraryEntryInput(media.value)
  void changeLibraryEntry(
    () => saveLibraryEntry(input, status),
    "Failed to update this title's library state.",
  )
}

function handleRemove() {
  const entry = libraryEntry.value
  if (!entry || savingLibrary.value) {
    return
  }

  const message = entry.mediaType === 'tv'
    ? 'Remove this title and delete its episode progress?'
    : 'Remove this title from your library?'
  if (!window.confirm(message)) {
    return
  }

  void changeLibraryEntry(async () => {
    await removeLibraryEntry(entry.mediaType, entry.tmdbId)
    return null
  }, 'Failed to remove this title from your library.')
}

function updateProgress(requestedCount: number) {
  const entry = libraryEntry.value
  if (entry?.mediaType !== 'tv' || savingLibrary.value) {
    return
  }

  const nextCount = clampWatchedEpisodeCount(requestedCount, entry.totalEpisodeCount)
  if (nextCount === entry.watchedEpisodeCount) {
    return
  }

  void changeLibraryEntry(
    () => updateTvLibraryProgress(entry.tmdbId, nextCount),
    'Failed to update episode progress.',
  )
}

function updateSeasonProgress(seasonNumber: number, requestedCount: number) {
  if (media.value?.mediaType !== 'tv') {
    return
  }

  updateProgress(
    getGlobalProgressForSeason(
      media.value.seasons,
      seasonNumber,
      requestedCount,
    ),
  )
}

watch(() => [route.params.type, route.params.id], loadMedia, {
  immediate: true,
})
</script>

<template>
  <main>
    <p v-if="loading" class="py-12 text-center text-gray-500 dark:text-gray-400">Loading...</p>

    <p v-else-if="error" class="py-12 text-center text-red-600 dark:text-red-400">
      {{ error }}
    </p>

    <template v-else-if="media">
      <div
        class="mx-auto grid max-w-5xl items-start gap-6 px-4 py-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:py-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8"
      >
        <div class="w-full max-w-[220px]">
          <img
            v-if="media.posterPath"
            :src="`${IMAGE_BASE_URL}${media.posterPath}`"
            :alt="media.title"
            class="w-full rounded-lg object-cover"
          />

          <div v-else class="flex aspect-[2/3] items-center justify-center rounded-lg bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
            No poster
          </div>

          <section class="mt-3 space-y-2">
            <p v-if="libraryLoading" class="text-sm text-gray-500 dark:text-gray-400">Loading library status...</p>

            <template v-else>
              <LibraryStatusControl
                :status="libraryEntry?.status"
                :media-type="media.mediaType"
                :total-episode-count="libraryEpisodeTotal"
                :disabled="savingLibrary"
                @select="handleStatusChange"
                @remove="handleRemove"
              />

              <div v-if="showTvProgress" class="space-y-4 pt-2">
                <TvProgressControl
                  :model-value="watchedEpisodeCount"
                  :total="libraryEpisodeTotal"
                  :disabled="savingLibrary"
                  @commit="updateProgress"
                />

                <TvSeasonProgressList
                  v-if="libraryEpisodeTotal !== null && seasonProgress.length > 1"
                  :seasons="seasonProgress"
                  :disabled="savingLibrary"
                  @commit="updateSeasonProgress"
                />
              </div>

              <p v-if="libraryError" class="text-sm text-red-600 dark:text-red-400">
                {{ libraryError }}
              </p>

              <p v-if="libraryNotice" class="text-sm text-gray-600 dark:text-gray-400">
                {{ libraryNotice }}
              </p>
            </template>
          </section>
        </div>

        <div class="min-w-0">
          <button
            type="button"
            class="mb-4 inline-block cursor-pointer text-sm text-gray-500 hover:text-black dark:text-gray-400 dark:hover:text-white"
            @click="goBack"
          >
            &larr; Back
          </button>

          <h1 class="text-3xl font-bold text-gray-950 dark:text-white sm:text-4xl">
            {{ media.title }}
          </h1>

          <div class="mt-3 flex flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400">
            <span>{{ getYear(media.date) }}</span>
            <span>{{ media.mediaType === 'movie' ? 'Movie' : 'Series' }}</span>
            <ReleaseStatusBadge v-if="releaseStatus" :status="releaseStatus" />
          </div>

          <div class="mt-4 flex flex-wrap gap-2">
            <span
              v-for="genre in media.genres"
              :key="genre.id"
              class="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-800 dark:bg-gray-800 dark:text-gray-300"
            >
              {{ genre.name }}
            </span>
          </div>

          <section class="mt-6">
            <h2 class="text-xl font-semibold text-gray-950 dark:text-gray-100">Overview</h2>

            <p class="mt-3 max-w-3xl leading-7 text-gray-700 dark:text-gray-300">
              {{ media.overview || 'No overview available.' }}
            </p>
          </section>
        </div>
      </div>
    </template>
  </main>
</template>
