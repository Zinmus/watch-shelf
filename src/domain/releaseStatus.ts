import type { MediaType } from '@/types/media'

export type ReleaseStatus =
  | 'announced'
  | 'upcoming'
  | 'on-air'
  | 'finished'
  | 'released'
  | 'canceled'
  | 'pilot'

export const TV_DISCOVER_STATUS_CODES = {
  'on-air': 0,
  announced: 1,
  upcoming: 2,
  finished: 3,
  canceled: 4,
  pilot: 5,
} satisfies Partial<Record<ReleaseStatus, number>>

export const RELEASE_STATUS_OPTIONS: Record<MediaType, readonly ReleaseStatus[]> = {
  movie: ['released', 'announced', 'upcoming', 'canceled'],
  tv: ['on-air', 'finished', 'announced', 'upcoming', 'canceled', 'pilot'],
}

const TV_RELEASE_STATUSES: Partial<Record<string, ReleaseStatus>> = {
  Planned: 'announced',
  'In Production': 'upcoming',
  'Returning Series': 'on-air',
  Ended: 'finished',
  Canceled: 'canceled',
  Pilot: 'pilot',
}

const MOVIE_RELEASE_STATUSES: Partial<Record<string, ReleaseStatus>> = {
  Rumored: 'announced',
  Planned: 'announced',
  'In Production': 'upcoming',
  'Post Production': 'upcoming',
  Released: 'released',
  Canceled: 'canceled',
}

export function normalizeReleaseStatus(
  mediaType: MediaType,
  status: string,
): ReleaseStatus | null {
  return (mediaType === 'tv' ? TV_RELEASE_STATUSES[status] : MOVIE_RELEASE_STATUSES[status]) ?? null
}

export function getReleaseStatusLabel(status: ReleaseStatus) {
  const labels: Record<ReleaseStatus, string> = {
    announced: 'Announced',
    upcoming: 'Upcoming',
    'on-air': 'On Air',
    finished: 'Finished',
    released: 'Released',
    canceled: 'Canceled',
    pilot: 'Pilot',
  }

  return labels[status]
}
