import { shallowRef, type ShallowRef } from 'vue'

import type { LibraryAccount } from '@/data/auth'
import { supabase } from '@/data/supabase'
import { applyTvStatusChange, deriveTvLibraryState } from '@/domain/tvLibraryState'
import type { LibraryEntry, LibraryEntryInput, LibraryStatus } from '@/types/library'
import type { MediaType } from '@/types/media'

interface LibraryRow {
  tmdb_id: number
  media_type: MediaType
  title: string
  status: LibraryStatus
  added_at: string
  updated_at: string
  watched_episode_count: number | null
  total_episode_count: number | null
  revision: number
}

type LibraryChanges = Pick<LibraryRow, 'status' | 'watched_episode_count' | 'total_episode_count'>
type NewLibraryRow = Omit<LibraryRow, 'revision' | 'added_at' | 'updated_at'>

const columns =
  'tmdb_id,media_type,title,status,added_at,updated_at,watched_episode_count,total_episode_count,revision'
const primaryKey = 'user_id,media_type,tmdb_id'
const pageSize = 100

interface LibraryCache {
  entries: ShallowRef<LibraryEntry[] | undefined>
  request?: Promise<void>
  revision: number
}

const libraryCache = new WeakMap<AbortSignal, LibraryCache>()

function getLibraryCache(account: LibraryAccount): LibraryCache {
  const cached = libraryCache.get(account.signal)
  if (cached) return cached

  const cache = { entries: shallowRef<LibraryEntry[]>(), revision: 0 }
  libraryCache.set(account.signal, cache)
  return cache
}

export function getCachedLibraryEntries(account: LibraryAccount) {
  if (!account.signal.aborted) return getLibraryCache(account).entries.value
}

function updateLibraryCache(account: LibraryAccount, key: string, entry?: LibraryEntry) {
  if (account.signal.aborted) return
  const cache = getLibraryCache(account)
  cache.revision++

  const entries = cache.entries.value
  if (!entries) return
  const index = entries.findIndex((saved) => saved.key === key)
  if (index === -1) {
    if (entry) cache.entries.value = [...entries, entry]
    return
  }

  const updated = [...entries]
  updated.splice(index, 1, ...(entry ? [entry] : []))
  cache.entries.value = updated
}

function table(account: LibraryAccount) {
  account.signal.throwIfAborted()
  if (!supabase) throw new Error('Library is unavailable.')
  return supabase.from('library_entries')
}

function forTitle(account: LibraryAccount, type: MediaType, id: number) {
  return { user_id: account.userId, media_type: type, tmdb_id: id }
}

function toEntry(row: LibraryRow): LibraryEntry {
  const entry = {
    key: `${row.media_type}:${row.tmdb_id}`,
    tmdbId: row.tmdb_id,
    title: row.title,
    status: row.status,
    addedAt: row.added_at,
    updatedAt: row.updated_at,
  }
  return row.media_type === 'tv'
    ? {
        ...entry,
        mediaType: 'tv',
        watchedEpisodeCount: row.watched_episode_count ?? 0,
        totalEpisodeCount: row.total_episode_count,
      }
    : { ...entry, mediaType: 'movie' }
}

function toProgress(state: ReturnType<typeof deriveTvLibraryState>): LibraryChanges {
  return {
    status: state.status,
    watched_episode_count: state.watchedEpisodeCount,
    total_episode_count: state.totalEpisodeCount,
  }
}

async function getRow(account: LibraryAccount, type: MediaType, id: number) {
  const { data, error } = await table(account)
    .select(columns)
    .match(forTitle(account, type, id))
    .abortSignal(account.signal)
    .maybeSingle<LibraryRow>()
  if (error) throw error
  return data
}

export async function getLibraryEntry(
  account: LibraryAccount,
  type: MediaType,
  id: number,
  totalEpisodeCount?: number | null,
): Promise<LibraryEntry | null> {
  const row = await getRow(account, type, id)
  if (!row) return null
  if (
    row.media_type === 'movie' ||
    totalEpisodeCount === undefined ||
    row.total_episode_count === totalEpisodeCount
  )
    return toEntry(row)

  const changes = toProgress(
    deriveTvLibraryState(row.watched_episode_count ?? 0, totalEpisodeCount),
  )
  return updateRow(account, row, changes)
}

async function fetchLibraryEntries(account: LibraryAccount): Promise<LibraryEntry[]> {
  const entries: LibraryEntry[] = []
  let after: LibraryRow | undefined

  do {
    const query = table(account)
      .select(columns)
      .eq('user_id', account.userId)
      .order('media_type')
      .order('tmdb_id')
      .limit(pageSize)
      .abortSignal(account.signal)

    if (after) {
      const { media_type, tmdb_id } = after
      query.or(`media_type.gt.${media_type},and(media_type.eq.${media_type},tmdb_id.gt.${tmdb_id})`)
    }

    const { data, error } = await query.overrideTypes<LibraryRow[], { merge: false }>()
    if (error) throw error
    entries.push(...data.map(toEntry))
    after = data.length === pageSize ? data.at(-1) : undefined
  } while (after)

  return entries
}

export function refreshLibraryEntries(account: LibraryAccount): Promise<void> {
  const cache = getLibraryCache(account)
  if (cache.request) return cache.request

  cache.request = (async () => {
    let revision: number
    let entries: LibraryEntry[]
    // Start the read again if a confirmed write overtook it.
    do {
      revision = cache.revision
      entries = await fetchLibraryEntries(account)
      account.signal.throwIfAborted()
    } while (revision !== cache.revision)
    cache.entries.value = entries
  })().finally(() => {
    cache.request = undefined
  })

  return cache.request
}

async function updateRow(account: LibraryAccount, row: LibraryRow, changes: Partial<LibraryRow>) {
  const { data, error } = await table(account)
    .update(changes)
    .match(forTitle(account, row.media_type, row.tmdb_id))
    .eq('revision', row.revision)
    .eq('added_at', row.added_at)
    .select(columns)
    .abortSignal(account.signal)
    .maybeSingle<LibraryRow>()
  if (error) throw error
  if (!data) throw new Error('This title changed on another device. Please try again.')
  const entry = toEntry(data)
  updateLibraryCache(account, entry.key, entry)
  return entry
}

async function insertAbsent(account: LibraryAccount, entry: NewLibraryRow) {
  const { data, error } = await table(account)
    .upsert(
      { user_id: account.userId, ...entry },
      { onConflict: primaryKey, ignoreDuplicates: true },
    )
    .select(columns)
    .abortSignal(account.signal)
    .maybeSingle<LibraryRow>()
  if (error) throw error
  return data
}

export async function saveLibraryEntry(
  account: LibraryAccount,
  input: LibraryEntryInput,
  status: LibraryStatus,
  adding: boolean,
): Promise<LibraryEntry> {
  const { mediaType, tmdbId, title } = input
  const existing = adding ? null : await getRow(account, mediaType, tmdbId)
  if (!adding && !existing)
    throw new Error('This title was removed from your library. Refresh to continue.')

  let changes: LibraryChanges = {
    status,
    watched_episode_count: null,
    total_episode_count: null,
  }
  if (input.mediaType === 'tv') {
    const state = applyTvStatusChange(
      existing?.watched_episode_count ?? 0,
      existing ? existing.total_episode_count : input.totalEpisodeCount,
      status,
    )
    if (!state) throw new Error('This status is unavailable for this series.')
    changes = toProgress(state)
  }

  if (existing) {
    return updateRow(account, existing, { ...changes, title, updated_at: new Date().toISOString() })
  }

  const row =
    (await insertAbsent(account, { media_type: mediaType, tmdb_id: tmdbId, title, ...changes })) ??
    (await getRow(account, mediaType, tmdbId))
  if (!row) throw new Error('This title changed on another device. Please try again.')
  const entry = toEntry(row)
  updateLibraryCache(account, entry.key, entry)
  return entry
}

export async function updateTvLibraryProgress(
  account: LibraryAccount,
  tmdbId: number,
  watchedEpisodeCount: number,
): Promise<LibraryEntry> {
  const row = await getRow(account, 'tv', tmdbId)
  if (!row) throw new Error('This title was removed from your library. Refresh to continue.')
  const changes = toProgress(deriveTvLibraryState(watchedEpisodeCount, row.total_episode_count))
  return updateRow(account, row, { ...changes, updated_at: new Date().toISOString() })
}

export async function removeLibraryEntry(account: LibraryAccount, type: MediaType, id: number) {
  const { error } = await table(account)
    .delete()
    .match(forTitle(account, type, id))
    .abortSignal(account.signal)
  if (error) throw error
  updateLibraryCache(account, `${type}:${id}`)
}
