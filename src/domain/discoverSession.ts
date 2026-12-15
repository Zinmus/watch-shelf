import type { DiscoverFilters, MediaType } from '@/types/media'

const STORAGE_KEY = 'watch-shelf:discover-state'
const DEFAULT_FILTERS: DiscoverFilters = { sortBy: 'popularity' }

function parseFilters(raw: string | null, legacyType?: MediaType): DiscoverFilters {
  const state = JSON.parse(raw ?? 'null')

  if (!state || (legacyType && state.filterType !== legacyType)) {
    return { ...DEFAULT_FILTERS }
  }

  return {
    sortBy: state.sortBy === 'rating' || state.sortBy === 'date' ? state.sortBy : 'popularity',
    genreId: Number.isInteger(state.genreId) && state.genreId > 0 ? state.genreId : undefined,
    year:
      Number.isInteger(state.year) && state.year >= 1900 && state.year <= 2100
        ? state.year
        : undefined,
  }
}

export function readDiscoverFilters(type: MediaType): DiscoverFilters {
  try {
    const saved = sessionStorage.getItem(`${STORAGE_KEY}:${type}`)
    return saved === null ? parseFilters(sessionStorage.getItem(STORAGE_KEY), type) : parseFilters(saved)
  } catch {
    return { ...DEFAULT_FILTERS }
  }
}

export function writeDiscoverFilters(type: MediaType, filters: DiscoverFilters) {
  try {
    sessionStorage.setItem(`${STORAGE_KEY}:${type}`, JSON.stringify(filters))
  } catch {
    // Discover remains usable when storage is unavailable or full.
  }
}
