import { onMounted, onUnmounted } from 'vue'

export function useVisibleRefresh(refresh: () => void) {
  function onVisibilityChange() {
    if (document.visibilityState === 'visible') refresh()
  }

  onMounted(() => document.addEventListener('visibilitychange', onVisibilityChange))
  onUnmounted(() => document.removeEventListener('visibilitychange', onVisibilityChange))
}
