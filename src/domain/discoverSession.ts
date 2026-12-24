import { LIBRARY_STATUS_OPTIONS } from '@/domain/libraryStatus'
import { RELEASE_STATUS_OPTIONS } from '@/domain/releaseStatus'
import type { CompanyOption, DiscoverFilters, MediaType } from '@/types/media'

const STORAGE_KEY = 'watch-shelf:discover-state'
const DEFAULT_FILTERS: DiscoverFilters = { sortBy: 'popularity' }

function isId(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 2_147_483_647
}

function readBound(value: unknown, min: number, max: number, scale = 1): number | undefined {
  return typeof value === 'number' && Number.isInteger(value * scale) && value >= min && value <= max
    ? value
    : undefined
}

function validRange(from?: number, to?: number) {
  return from === undefined || to === undefined || from <= to
}

function readSelection<T>(value: unknown, options: readonly T[]): T[] {
  return Array.isArray(value) ? options.filter((option) => value.includes(option)) : []
}

function readCompanies(value: unknown): CompanyOption[] {
  if (!Array.isArray(value)) return []

  const companies = new Map<number, CompanyOption>()
  for (const company of value) {
    if (isId(company?.id) && typeof company.name === 'string' && company.name.trim()) {
      companies.set(company.id, { id: company.id, name: company.name })
    }
    if (companies.size === 100) break
  }
  return [...companies.values()]
}

function parseFilters(raw: string | null, type: MediaType, legacy = false): DiscoverFilters {
  const state = JSON.parse(raw ?? 'null')
  if (!state || (legacy && state.filterType !== type)) return { ...DEFAULT_FILTERS }

  const legacyYear = readBound(state.year, 1900, 2100)
  const yearFrom = readBound(state.yearFrom, 1900, 2100) ?? legacyYear
  const yearTo = readBound(state.yearTo, 1900, 2100) ?? legacyYear
  const ratingFrom = readBound(state.ratingFrom, 0, 10, 10)
  const ratingTo = readBound(state.ratingTo, 0, 10, 10)
  const validYears = validRange(yearFrom, yearTo)
  const validRatings = validRange(ratingFrom, ratingTo)
  const genreIds = Array.isArray(state.genreIds)
    ? [...new Set(state.genreIds.filter(isId))].slice(0, 100)
    : isId(state.genreId) ? [state.genreId] : []

  return {
    sortBy: state.sortBy === 'rating' || state.sortBy === 'date' ? state.sortBy : 'popularity',
    genreIds,
    companies: readCompanies(state.companies),
    libraryStatuses: readSelection(state.libraryStatuses, LIBRARY_STATUS_OPTIONS[type]),
    releaseStatuses: readSelection(state.releaseStatuses, RELEASE_STATUS_OPTIONS[type]),
    yearFrom: validYears ? yearFrom : undefined,
    yearTo: validYears ? yearTo : undefined,
    ratingFrom: validRatings ? ratingFrom : undefined,
    ratingTo: validRatings ? ratingTo : undefined,
  }
}

export function readDiscoverFilters(type: MediaType): DiscoverFilters {
  try {
    const saved = sessionStorage.getItem(`${STORAGE_KEY}:${type}`)
    return saved === null
      ? parseFilters(sessionStorage.getItem(STORAGE_KEY), type, true)
      : parseFilters(saved, type)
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
