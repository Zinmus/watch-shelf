import { onScopeDispose, ref, shallowRef, watch } from 'vue'

import { useVisibleRefresh } from '@/composables/useVisibleRefresh'
import { useAuth } from '@/data/auth'
import { getLibraryEntries } from '@/data/library'
import type { LibraryEntry } from '@/types/library'

export function useLibraryEntries() {
  const { account } = useAuth()
  const entries = shallowRef<LibraryEntry[]>([])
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
      const saved = await getLibraryEntries(current)
      if (request === version) entries.value = saved
    } catch {
      if (request === version) error.value = true
    } finally {
      if (request === version) loading.value = false
    }
  }

  watch(
    account,
    () => {
      entries.value = []
      void refresh()
    },
    { immediate: true, flush: 'sync' },
  )
  useVisibleRefresh(refresh)
  onScopeDispose(() => {
    version++
  })

  return { entries, error, loading, refresh }
}
