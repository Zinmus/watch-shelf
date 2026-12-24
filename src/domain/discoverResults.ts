import { getMovie, getTvShow, TmdbRequestError } from '@/api/tmdb'
import { normalizeReleaseStatus } from '@/domain/releaseStatus'
import type { DiscoverFilters, MediaDetails, MediaType } from '@/types/media'

async function loadDetails(type: MediaType, ids: number[], signal: AbortSignal) {
  const load = type === 'movie' ? getMovie : getTvShow
  const details: MediaDetails[] = []
  const batchSize = 6

  for (let offset = 0; offset < ids.length; offset += batchSize) {
    signal.throwIfAborted()
    const batch = await Promise.all(ids.slice(offset, offset + batchSize).map(async (id) => {
      try {
        return await load(id, signal)
      } catch (error) {
        if (error instanceof TmdbRequestError && error.status === 404) return null
        throw error
      }
    }))
    details.push(...batch.filter((item) => item !== null))
  }

  return details
}

function matchesReleaseStatus(item: MediaDetails, statuses: DiscoverFilters['releaseStatuses']) {
  if (!statuses?.length) return true
  const status = normalizeReleaseStatus(item.mediaType, item.status)
  return status !== null && statuses.includes(status)
}

export async function getMovieIdsByStatus(
  ids: number[],
  statuses: DiscoverFilters['releaseStatuses'],
  signal: AbortSignal,
) {
  const details = await loadDetails('movie', ids, signal)
  return new Set(details.filter((item) => matchesReleaseStatus(item, statuses)).map(({ id }) => id))
}

function matchesFilters(item: MediaDetails, filters: DiscoverFilters) {
  const { genreIds, companies, releaseStatuses, yearFrom, yearTo, ratingFrom, ratingTo } = filters

  if (!matchesReleaseStatus(item, releaseStatuses)) return false
  if (genreIds?.length && !item.genres.some(({ id }) => genreIds.includes(id))) return false
  if (companies?.length &&
    !item.productionCompanies.some(({ id }) => companies.some((company) => company.id === id))) {
    return false
  }

  if (yearFrom !== undefined || yearTo !== undefined) {
    const year = Number(item.date?.slice(0, 4))
    if (!year || year < (yearFrom ?? 0) || year > (yearTo ?? Infinity)) return false
  }

  if (ratingFrom !== undefined || ratingTo !== undefined) {
    const rating = item.voteAverage
    if (item.voteCount <= 0 || rating === null ||
      rating < (ratingFrom ?? 0) || rating > (ratingTo ?? 10)) return false
  }

  return true
}

function ratingForSort(item: MediaDetails) {
  return item.voteCount > 0 ? item.voteAverage ?? -1 : -1
}

export async function getLibraryDiscoverResults(
  type: MediaType,
  ids: number[],
  filters: DiscoverFilters,
  signal: AbortSignal,
) {
  const details = await loadDetails(type, ids, signal)
  return details.filter((item) => matchesFilters(item, filters)).sort((a, b) => {
    if (filters.sortBy === 'rating') return ratingForSort(b) - ratingForSort(a)
    if (filters.sortBy === 'date') return (b.date ?? '').localeCompare(a.date ?? '')
    return b.popularity - a.popularity
  })
}
