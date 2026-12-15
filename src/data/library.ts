import type {
  LibraryEntry,
  LibraryEntryInput,
  LibraryStatus,
  TvLibraryEntry,
} from '@/types/library'
import type { MediaType } from '@/types/media'

import {
  createLibraryEntryKey,
  LIBRARY_STORE,
  openDatabase,
  requestToPromise,
  transactionToPromise,
} from '@/data/database'
import { applyTvStatusChange, deriveTvLibraryState } from '@/domain/tvLibraryState'

function normalizeLibraryEntry(entry: LibraryEntry): LibraryEntry {
  if (entry.mediaType !== 'tv') {
    return entry
  }

  return {
    ...entry,
    ...deriveTvLibraryState(entry.watchedEpisodeCount, entry.totalEpisodeCount),
  }
}

export async function getLibraryEntry(
  mediaType: MediaType,
  tmdbId: number,
): Promise<LibraryEntry | undefined> {
  const database = await openDatabase()
  const transaction = database.transaction(LIBRARY_STORE, 'readonly')
  const request = transaction
    .objectStore(LIBRARY_STORE)
    .get(createLibraryEntryKey(mediaType, tmdbId))

  const entry = await requestToPromise<LibraryEntry | undefined>(request)
  return entry && normalizeLibraryEntry(entry)
}

export async function getLibraryEntries(): Promise<LibraryEntry[]> {
  const database = await openDatabase()
  const transaction = database.transaction(LIBRARY_STORE, 'readonly')
  const request = transaction.objectStore(LIBRARY_STORE).getAll()

  const entries = await requestToPromise<LibraryEntry[]>(request)
  return entries.map(normalizeLibraryEntry)
}

export async function saveLibraryEntry(
  input: LibraryEntryInput,
  status: LibraryStatus,
): Promise<LibraryEntry> {
  if (input.mediaType === 'movie' && status === 'watching') {
    throw new Error('Watching is unavailable for movies.')
  }

  const database = await openDatabase()
  const transaction = database.transaction(LIBRARY_STORE, 'readwrite')
  const transactionComplete = transactionToPromise(transaction)
  const store = transaction.objectStore(LIBRARY_STORE)
  const key = createLibraryEntryKey(input.mediaType, input.tmdbId)
  const existingEntry = await requestToPromise<LibraryEntry | undefined>(store.get(key))
  const now = new Date().toISOString()
  const sharedEntry = {
    key,
    tmdbId: input.tmdbId,
    title: input.title,
    status,
    addedAt: existingEntry?.addedAt ?? now,
    updatedAt: now,
  }
  let entry: LibraryEntry

  if (input.mediaType === 'tv') {
    const tvState = applyTvStatusChange(
      existingEntry?.mediaType === 'tv' ? existingEntry.watchedEpisodeCount : 0,
      input.totalEpisodeCount,
      status,
    )

    if (!tvState) {
      transaction.abort()
      await transactionComplete.catch(() => undefined)
      throw new Error('This TV library transition is not available.')
    }

    entry = {
      ...sharedEntry,
      ...tvState,
      mediaType: 'tv',
    }
  } else {
    entry = {
      ...sharedEntry,
      mediaType: 'movie',
    }
  }

  store.put(entry)
  await transactionComplete

  return entry
}

export async function updateTvLibraryProgress(
  tmdbId: number,
  watchedEpisodeCount: number,
): Promise<TvLibraryEntry> {
  const database = await openDatabase()
  const transaction = database.transaction(LIBRARY_STORE, 'readwrite')
  const transactionComplete = transactionToPromise(transaction)
  const store = transaction.objectStore(LIBRARY_STORE)
  const key = createLibraryEntryKey('tv', tmdbId)
  const existingEntry = await requestToPromise<LibraryEntry | undefined>(store.get(key))

  if (!existingEntry || existingEntry.mediaType !== 'tv') {
    transaction.abort()
    await transactionComplete.catch(() => undefined)
    throw new Error('TV library entry not found.')
  }

  const entry: TvLibraryEntry = {
    ...existingEntry,
    ...deriveTvLibraryState(watchedEpisodeCount, existingEntry.totalEpisodeCount),
    updatedAt: new Date().toISOString(),
  }

  store.put(entry)
  await transactionComplete

  return entry
}

export async function refreshTvLibraryMetadata(
  tmdbId: number,
  totalEpisodeCount: number | null,
): Promise<TvLibraryEntry | undefined> {
  const database = await openDatabase()
  const transaction = database.transaction(LIBRARY_STORE, 'readwrite')
  const transactionComplete = transactionToPromise(transaction)
  const store = transaction.objectStore(LIBRARY_STORE)
  const key = createLibraryEntryKey('tv', tmdbId)
  const existingEntry = await requestToPromise<LibraryEntry | undefined>(store.get(key))

  if (!existingEntry || existingEntry.mediaType !== 'tv') {
    await transactionComplete
    return undefined
  }

  const nextState = deriveTvLibraryState(existingEntry.watchedEpisodeCount, totalEpisodeCount)

  if (
    existingEntry.status === nextState.status &&
    existingEntry.watchedEpisodeCount === nextState.watchedEpisodeCount &&
    existingEntry.totalEpisodeCount === nextState.totalEpisodeCount
  ) {
    await transactionComplete
    return existingEntry
  }

  const entry: TvLibraryEntry = {
    ...existingEntry,
    ...nextState,
  }

  store.put(entry)
  await transactionComplete

  return entry
}

export async function removeLibraryEntry(mediaType: MediaType, tmdbId: number): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction(LIBRARY_STORE, 'readwrite')
  const transactionComplete = transactionToPromise(transaction)

  transaction.objectStore(LIBRARY_STORE).delete(createLibraryEntryKey(mediaType, tmdbId))

  await transactionComplete
}
