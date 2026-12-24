<script setup lang="ts">
import { t, locale, type MessageKey } from '@/i18n'
import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import LibraryStatusControl from '@/components/LibraryStatusControl.vue'
import ProductionCompanies from '@/components/ProductionCompanies.vue'
import ReleaseStatusBadge from '@/components/ReleaseStatusBadge.vue'
import TvProgressControl from '@/components/TvProgressControl.vue'
import TvSeasonProgressList from '@/components/TvSeasonProgressList.vue'

import { getMovie, getTvShow } from '@/api/tmdb'
import { useVisibleRefresh } from '@/composables/useVisibleRefresh'
import { useAuth, type LibraryAccount } from '@/data/auth'
import {
  getLibraryEntry,
  removeLibraryEntry,
  saveLibraryEntry,
  updateTvLibraryProgress,
} from '@/data/library'
import { normalizeReleaseStatus } from '@/domain/releaseStatus'
import { formatTmdbRating } from '@/domain/tmdbRating'
import { normalizeTotalEpisodeCount } from '@/domain/tvLibraryState'
import {
  clampWatchedEpisodeCount,
  deriveSeasonProgress,
  getGlobalProgressForSeason,
  getTotalMainEpisodeCount,
} from '@/domain/tvProgress'
import { setMediaDocumentTitle } from '@/router/documentTitle'
import { signInRoute } from '@/router/signInRoute'

import type { LibraryEntry, LibraryEntryInput, LibraryStatus } from '@/types/library'
import type { MediaDetails, MediaType } from '@/types/media'

const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500'

const route = useRoute()
const router = useRouter()
const { account, authLoading } = useAuth()

const media = ref<MediaDetails | null>(null)
const libraryEntry = ref<LibraryEntry | null>(null)
const loading = ref(false)
const libraryLoading = ref(false)
const savingLibrary = ref(false)
const error = ref<MessageKey | null>(null)
const libraryLoadError = ref(false)
const writeError = shallowRef<{ message: MessageKey; retry: () => void } | null>(null)

const totalMainEpisodeCount = computed(() =>
  media.value?.mediaType === 'tv'
    ? normalizeTotalEpisodeCount(getTotalMainEpisodeCount(media.value.seasons))
    : null,
)

const episodeTotal = computed(() =>
  media.value?.mediaType === 'tv'
    ? (normalizeTotalEpisodeCount(media.value.numberOfEpisodes) ?? totalMainEpisodeCount.value)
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

const tmdbRating = computed(() => formatTmdbRating(media.value?.voteAverage, media.value?.voteCount))

const showTvProgress = computed(
  () => media.value?.mediaType === 'tv' && libraryEntry.value?.mediaType === 'tv',
)

let mediaVersion = 0
let mediaRequest: AbortController | undefined
let libraryVersion = 0
let refreshAfterSave = false
let refreshEpisodeTotal = true

function isMediaType(value: string): value is MediaType {
  return value === 'movie' || value === 'tv'
}

function getYear(date: string) {
  return date ? date.slice(0, 4) : t('unknownYear')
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

async function loadMedia(refreshTranslation = false) {
  const version = ++mediaVersion
  const type = String(route.params.type)
  const id = Number(route.params.id)

  mediaRequest?.abort()
  if (!refreshTranslation) media.value = null
  error.value = null
  loading.value = false

  if (!isMediaType(type) || !Number.isSafeInteger(id) || id <= 0) {
    error.value = 'invalidMediaUrl'
    return
  }

  const controller = new AbortController()
  mediaRequest = controller
  loading.value = true
  try {
    const title = await (type === 'movie' ? getMovie(id, controller.signal) : getTvShow(id, controller.signal))
    if (version === mediaVersion) {
      media.value = title
      setMediaDocumentTitle(title.title, title.mediaType)
    }
  } catch (cause) {
    if (version === mediaVersion) {
      console.error(cause)
      error.value = 'detailsError'
    }
  } finally {
    if (version === mediaVersion) loading.value = false
  }
}

async function refreshLibrary() {
  if (libraryLoading.value) return
  if (savingLibrary.value) {
    refreshAfterSave = true
    return
  }

  const current = account.value
  const title = media.value
  const version = ++libraryVersion
  if (!current || !title) return

  libraryLoading.value = true
  libraryLoadError.value = false
  try {
    const entry = await getLibraryEntry(
      current,
      title.mediaType,
      title.id,
      refreshEpisodeTotal ? totalMainEpisodeCount.value : undefined,
    )
    if (version === libraryVersion) {
      libraryEntry.value = entry
      refreshEpisodeTotal = false
    }
  } catch {
    if (version === libraryVersion) libraryLoadError.value = true
  } finally {
    if (version === libraryVersion) libraryLoading.value = false
  }
}

async function changeLibraryEntry(
  change: (current: LibraryAccount) => Promise<LibraryEntry | null>,
  errorMessage: MessageKey,
) {
  const current = account.value
  if (!current || savingLibrary.value || libraryLoading.value) return

  const version = libraryVersion
  savingLibrary.value = true
  writeError.value = null
  try {
    const entry = await change(current)
    if (version === libraryVersion) libraryEntry.value = entry
  } catch {
    if (version === libraryVersion) {
      writeError.value = { message: errorMessage, retry: () => void changeLibraryEntry(change, errorMessage) }
      refreshAfterSave = true
    }
  } finally {
    if (version === libraryVersion) {
      savingLibrary.value = false
      if (refreshAfterSave) {
        refreshAfterSave = false
        void refreshLibrary()
      }
    }
  }
}

function handleStatusChange(status: LibraryStatus) {
  if (!media.value || savingLibrary.value || status === libraryEntry.value?.status) return
  if (!account.value) {
    void router.push(signInRoute(route.fullPath))
    return
  }

  const input = getLibraryEntryInput(media.value)
  const adding = !libraryEntry.value
  void changeLibraryEntry(
    (current) => saveLibraryEntry(current, input, status, adding),
    'updateLibraryError',
  )
}

function handleRemove() {
  const entry = libraryEntry.value
  if (!entry || savingLibrary.value) return

  const message = entry.mediaType === 'tv'
    ? 'confirmRemoveSeries'
    : 'confirmRemove'
  if (!window.confirm(t(message))) return

  void changeLibraryEntry(async (current) => {
    await removeLibraryEntry(current, entry.mediaType, entry.tmdbId)
    return null
  }, 'removeError')
}

function updateProgress(requestedCount: number) {
  const entry = libraryEntry.value
  if (entry?.mediaType !== 'tv' || savingLibrary.value) return

  const nextCount = clampWatchedEpisodeCount(requestedCount, entry.totalEpisodeCount)
  if (nextCount === entry.watchedEpisodeCount) return

  void changeLibraryEntry(
    (current) => updateTvLibraryProgress(current, entry.tmdbId, nextCount),
    'progressError',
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

watch(() => [route.params.type, route.params.id], () => void loadMedia(), { immediate: true })
watch(locale, () => {
  if (media.value) setMediaDocumentTitle(media.value.title, media.value.mediaType)
  void loadMedia(true)
}, { flush: 'sync' })
watch([() => media.value?.id, () => media.value?.mediaType, account], () => {
  libraryEntry.value = null
  libraryLoading.value = false
  savingLibrary.value = false
  libraryLoadError.value = false
  writeError.value = null
  refreshAfterSave = false
  refreshEpisodeTotal = true
  void refreshLibrary()
}, { flush: 'sync' })
useVisibleRefresh(refreshLibrary)
onScopeDispose(() => {
  mediaRequest?.abort()
  mediaVersion++
  libraryVersion++
})
</script>

<template>
  <main>
    <p v-if="loading" class="py-12 text-center text-gray-500 dark:text-gray-400">{{ t('loading') }}</p>

    <p v-else-if="error" class="py-12 text-center text-red-600 dark:text-red-400">
      {{ t(error) }}
    </p>

    <div v-else-if="media" class="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      <header class="mb-6 lg:mb-8">
        <button
          type="button"
          class="mb-4 inline-block cursor-pointer text-sm text-gray-500 hover:text-black dark:text-gray-400 dark:hover:text-white"
          @click="goBack"
        >
          &larr; {{ t('back') }}
        </button>

        <h1 class="text-3xl font-bold wrap-anywhere text-gray-950 dark:text-white sm:text-4xl">
          {{ media.title }}
        </h1>
      </header>

      <div
        class="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8"
      >
        <div class="w-full max-w-[220px]">
          <img
            v-if="media.posterPath"
            :src="`${IMAGE_BASE_URL}${media.posterPath}`"
            :alt="media.title"
            class="w-full rounded-lg object-cover"
          />

          <div v-else class="flex aspect-[2/3] items-center justify-center rounded-lg bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
            {{ t('noPoster') }}
          </div>

          <section class="mt-3 space-y-2">
            <p v-if="authLoading || libraryLoading" role="status" class="text-sm text-gray-500 dark:text-gray-400">{{ t('loadingLibraryStatus') }}</p>
            <div v-else-if="libraryLoadError" class="space-y-1 text-sm">
              <p role="alert" class="text-red-600 dark:text-red-400">{{ t('loadLibraryStateError') }}</p>
              <button type="button" class="font-medium underline" @click="refreshLibrary">{{ t('retry') }}</button>
            </div>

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

              <p v-if="savingLibrary" role="status" class="text-sm text-gray-600 dark:text-gray-400">{{ t('savingLibrary') }}</p>
            </template>

            <div v-if="writeError" class="space-y-1 text-sm">
              <p role="alert" class="text-red-600 dark:text-red-400">{{ t(writeError.message) }}</p>
              <button type="button" class="font-medium underline disabled:opacity-50" :disabled="savingLibrary || libraryLoading" @click="writeError.retry">{{ t('retryChange') }}</button>
            </div>
          </section>
        </div>

        <div
          class="grid min-w-0 items-start gap-6 lg:grid-cols-[288px_minmax(0,1fr)] lg:gap-x-8"
        >
          <section
            aria-labelledby="information-heading"
            class="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900"
          >
            <h2
              id="information-heading"
              class="text-xl font-semibold text-gray-950 dark:text-gray-100"
            >
              {{ t('information') }}
            </h2>

            <dl
              class="mt-2 divide-y divide-gray-200 text-sm text-gray-800 dark:divide-gray-800 dark:text-gray-200"
            >
              <div class="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-2 py-2">
                <dt class="text-gray-500 dark:text-gray-400">{{ t('type') }}</dt>
                <dd>{{ t(media.mediaType) }}</dd>
              </div>
              <div class="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-2 py-2">
                <dt class="text-gray-500 dark:text-gray-400">{{ t('year') }}</dt>
                <dd>{{ getYear(media.date) }}</dd>
              </div>
              <div class="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-2 py-2">
                <dt class="text-gray-500 dark:text-gray-400">{{ t('status') }}</dt>
                <dd class="wrap-anywhere">
                  <ReleaseStatusBadge v-if="releaseStatus" :status="releaseStatus" />
                  <template v-else>{{ t('unknown') }}</template>
                </dd>
              </div>
              <div v-if="episodeTotal !== null" class="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-2 py-2">
                <dt class="text-gray-500 dark:text-gray-400">{{ t('episodes') }}</dt>
                <dd>{{ episodeTotal }}</dd>
              </div>
              <div class="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-2 pt-2">
                <dt class="text-gray-500 dark:text-gray-400">{{ t('genres') }}</dt>
                <dd v-if="media.genres.length" class="flex flex-wrap gap-x-1 gap-y-0.5">
                  <span
                    v-for="(genre, index) in media.genres"
                    :key="genre.id"
                    class="whitespace-nowrap"
                  >
                    {{ genre.name }}{{ index < media.genres.length - 1 ? ',' : '' }}
                  </span>
                </dd>
                <dd v-else>{{ t('unknown') }}</dd>
              </div>
            </dl>
          </section>

          <div
            v-if="tmdbRating !== null || media.productionCompanies.length"
            class="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6"
          >
            <section v-if="tmdbRating !== null" aria-labelledby="tmdb-rating-heading">
              <h2 id="tmdb-rating-heading" class="text-xl font-semibold text-gray-950 dark:text-gray-100">
                {{ t('tmdbRating') }}
              </h2>
              <p class="mt-2 text-sm text-gray-500 tabular-nums dark:text-gray-400">
                <span class="text-3xl font-semibold text-gray-950 dark:text-gray-100">
                  {{ tmdbRating }}
                </span>
                / 10
              </p>
            </section>

            <ProductionCompanies
              v-if="media.productionCompanies.length"
              :companies="media.productionCompanies"
            />
          </div>

          <section aria-labelledby="overview-heading" class="lg:col-span-2">
            <h2 id="overview-heading" class="text-xl font-semibold text-gray-950 dark:text-gray-100">
              {{ t('overview') }}
            </h2>

            <p class="mt-3 leading-7 wrap-anywhere text-gray-700 dark:text-gray-300">
              {{ media.overview?.trim() || t('noOverview') }}
            </p>
          </section>
        </div>
      </div>
    </div>
  </main>
</template>
