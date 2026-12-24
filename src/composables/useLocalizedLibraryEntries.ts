import { computed, ref, shallowReactive, watch, type Ref } from 'vue'

import { getMovie, getTvShow, TmdbRequestError } from '@/api/tmdb'
import { locale } from '@/i18n'
import type { LibraryEntry } from '@/types/library'

const batchSize = 6
const titles = shallowReactive(new Map<string, string | null>())

export function useLocalizedLibraryEntries(entries: Ref<LibraryEntry[]>) {
  const loadingTitles = ref(false)
  const targets = computed((previous?: LibraryEntry[]) => {
    const current = entries.value
    if (
      previous?.length === current.length &&
      previous.every(({ key }, index) => key === current[index]?.key)
    ) {
      return previous
    }
    return current
  })

  watch(
    [targets, locale],
    async ([savedEntries, language], _previous, onCleanup) => {
      const controller = new AbortController()
      const { signal } = controller
      onCleanup(() => controller.abort())

      const pending = savedEntries.filter(({ key }) => !titles.has(`${language}:${key}`))
      loadingTitles.value = pending.length > 0
      try {
        for (let offset = 0; offset < pending.length && !signal.aborted; offset += batchSize) {
          const batch = pending.slice(offset, offset + batchSize)
          const rateLimited = await Promise.all(
            batch.map(async ({ key, mediaType, tmdbId }) => {
              const cacheKey = `${language}:${key}`
              const load = mediaType === 'movie' ? getMovie : getTvShow

              try {
                const { title } = await load(tmdbId, signal)
                if (!signal.aborted) titles.set(cacheKey, title.trim() || null)
              } catch (error) {
                if (!signal.aborted && error instanceof TmdbRequestError) {
                  if (error.status === 404) titles.set(cacheKey, null)
                  if (error.status === 429) return true
                }
              }
              return false
            }),
          )
          if (rateLimited.some(Boolean)) break
        }
      } finally {
        if (!signal.aborted) loadingTitles.value = false
      }
    },
    { immediate: true, flush: 'sync' },
  )

  const localizedEntries = computed(() =>
    entries.value.map((entry) => {
      const title = titles.get(`${locale.value}:${entry.key}`)
      return title ? { ...entry, title } : entry
    }),
  )

  return { localizedEntries, loadingTitles }
}
