import { clampWatchedEpisodeCount } from '@/domain/tvProgress'
import type { LibraryStatus } from '@/types/library'

export interface TvLibraryState {
  status: LibraryStatus
  watchedEpisodeCount: number
  totalEpisodeCount: number | null
}

export function normalizeTotalEpisodeCount(value: number | null) {
  if (value === null || !Number.isFinite(value)) {
    return null
  }

  const normalizedValue = Math.trunc(value)
  return normalizedValue > 0 ? normalizedValue : null
}

export function deriveTvLibraryState(
  watchedEpisodeCount: number,
  totalEpisodeCount: number | null,
): TvLibraryState {
  const total = normalizeTotalEpisodeCount(totalEpisodeCount)
  const watched = clampWatchedEpisodeCount(watchedEpisodeCount, total)
  const status = watched === total ? 'completed' : watched > 0 ? 'watching' : 'planned'

  return { status, watchedEpisodeCount: watched, totalEpisodeCount: total }
}

export function isTvLibraryStatusAvailable(status: LibraryStatus, totalEpisodeCount: number | null) {
  const total = normalizeTotalEpisodeCount(totalEpisodeCount)
  return (
    status === 'planned' ||
    (status === 'watching' && total !== 1) ||
    (status === 'completed' && total !== null)
  )
}

export function applyTvStatusChange(
  watchedEpisodeCount: number,
  totalEpisodeCount: number | null,
  status: LibraryStatus,
): TvLibraryState | null {
  if (!isTvLibraryStatusAvailable(status, totalEpisodeCount)) {
    return null
  }

  const current = deriveTvLibraryState(watchedEpisodeCount, totalEpisodeCount)
  const total = current.totalEpisodeCount
  if (status === 'planned') {
    return deriveTvLibraryState(0, total)
  }
  if (status === 'completed' && total !== null) {
    return deriveTvLibraryState(total, total)
  }

  const nextCount = Math.max(1, current.watchedEpisodeCount)
  return deriveTvLibraryState(total === null ? nextCount : Math.min(nextCount, total - 1), total)
}
