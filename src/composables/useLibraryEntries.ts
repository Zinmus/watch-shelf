import { computed, onScopeDispose, ref, watch } from 'vue'

import { useVisibleRefresh } from '@/composables/useVisibleRefresh'
import { useAuth } from '@/data/auth'
import { getCachedLibraryEntries, refreshLibraryEntries } from '@/data/library'
import type { LibraryEntry } from '@/types/library'

const emptyEntries: LibraryEntry[] = []

export function useLibraryEntries() {
  const { account } = useAuth()
  const cachedEntries = computed(() =>
    account.value ? getCachedLibraryEntries(account.value) : undefined,
  )
  const entries = computed(() => cachedEntries.value ?? emptyEntries)
  const hasCachedEntries = computed(() => cachedEntries.value !== undefined)
  const loading = ref(false)
  const error = ref(false)
  let version = 0

  async function refresh() {
    const request = ++version
    const current = account.value
    error.value = false
    loading.value = !!current
    if (!current) return

    try {
      await refreshLibraryEntries(current)
    } catch {
      if (request === version) error.value = true
    } finally {
      if (request === version) loading.value = false
    }
  }

  watch(account, refresh, { immediate: true, flush: 'sync' })
  useVisibleRefresh(refresh)
  onScopeDispose(() => {
    version++
  })

  return { entries, error, hasCachedEntries, loading, refresh }
}
