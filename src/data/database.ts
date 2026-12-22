import { deriveTvLibraryState } from '@/domain/tvLibraryState'
import type { LibraryEntry } from '@/types/library'

const DATABASE_NAME = 'watch-shelf'
const LIBRARY_STORE = 'library'
const WATCHED_EPISODES_STORE = 'watchedEpisodes'

function openLegacyDatabase(): Promise<IDBDatabase | null> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME)
    request.onupgradeneeded = () => {
      // A fresh browser has no library. Abort to avoid creating an empty database.
      request.transaction?.abort()
      resolve(null)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function readAll<T>(store: IDBObjectStore): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const request = store.getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

interface LegacyEpisode {
  showTmdbId?: number
  seasonNumber?: number
}

export async function getLocalLibraryEntries(): Promise<LibraryEntry[]> {
  const database = await openLegacyDatabase()
  if (!database) return []

  try {
    if (!database.objectStoreNames.contains(LIBRARY_STORE)) return []

    const hasEpisodeStore =
      database.version === 2 && database.objectStoreNames.contains(WATCHED_EPISODES_STORE)
    const transaction = database.transaction(
      hasEpisodeStore ? [LIBRARY_STORE, WATCHED_EPISODES_STORE] : LIBRARY_STORE,
      'readonly',
    )
    const [entries, episodes] = await Promise.all([
      readAll<LibraryEntry>(transaction.objectStore(LIBRARY_STORE)),
      hasEpisodeStore
        ? readAll<LegacyEpisode>(transaction.objectStore(WATCHED_EPISODES_STORE))
        : [],
    ])

    const watchedCounts = new Map<number, number>()
    for (const { showTmdbId, seasonNumber } of episodes) {
      if (typeof showTmdbId === 'number' && typeof seasonNumber === 'number' && seasonNumber > 0) {
        watchedCounts.set(showTmdbId, (watchedCounts.get(showTmdbId) ?? 0) + 1)
      }
    }

    return entries.map((entry) => {
      if (entry?.mediaType === 'tv') {
        const watched = hasEpisodeStore
          ? (watchedCounts.get(entry.tmdbId) ?? 0)
          : entry.watchedEpisodeCount
        return {
          ...entry,
          ...deriveTvLibraryState(watched, database.version < 4 ? null : entry.totalEpisodeCount),
        }
      }
      if (entry?.mediaType === 'movie' && entry.status === 'watching') {
        return { ...entry, status: 'planned' }
      }
      return entry
    })
  } finally {
    database.close()
  }
}
