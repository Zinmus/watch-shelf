<script setup lang="ts">
import { t, locale, formatResultCount } from '@/i18n'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { searchMedia } from '@/api/tmdb'
import type { MediaItem } from '@/types/media'

const route = useRoute()
const search = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const query = ref('')
const trimmedQuery = computed(() => query.value.trim())
const open = ref(false)
const panelVisible = computed(() => open.value && trimmedQuery.value.length >= 2)
const results = ref<MediaItem[]>([])
const loading = ref(false)
const error = ref(false)

watch([trimmedQuery, locale], ([value], _previous, onCleanup) => {
  results.value = []
  error.value = false
  loading.value = value.length >= 2
  if (!loading.value) return

  const controller = new AbortController()
  const timer = window.setTimeout(async () => {
    try {
      const matches = await searchMedia(value, controller.signal)
      if (!controller.signal.aborted) results.value = matches
    } catch {
      if (!controller.signal.aborted) error.value = true
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }, 300)

  onCleanup(() => {
    window.clearTimeout(timer)
    controller.abort()
  })
}, { flush: 'sync' })

function clearSearch() {
  query.value = ''
  open.value = false
}

function clearAndFocus() {
  clearSearch()
  input.value?.focus()
}

function closeOnOutsideClick(event: PointerEvent) {
  if (!search.value?.contains(event.target as Node)) open.value = false
}

function closeOnBlur(event: FocusEvent) {
  if (!search.value?.contains(event.relatedTarget as Node | null)) open.value = false
}

function closeOnEscape(event: KeyboardEvent) {
  if (!panelVisible.value) return

  event.preventDefault()
  event.stopPropagation()
  input.value?.focus()
  open.value = false
}

watch(() => route.fullPath, clearSearch)
onMounted(() => document.addEventListener('pointerdown', closeOnOutsideClick))
onUnmounted(() => document.removeEventListener('pointerdown', closeOnOutsideClick))
</script>

<template>
  <div
    ref="search"
    role="search"
    class="relative min-w-0"
    @focusout="closeOnBlur"
    @keydown.esc="closeOnEscape"
  >
    <svg aria-hidden="true" class="pointer-events-none absolute top-3 left-3 size-4 text-gray-500 dark:text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>

    <input
      ref="input"
      v-model="query"
      type="search"
      :aria-label="t('searchMedia')"
      aria-controls="global-search-results"
      :placeholder="t('searchMedia')"
      autocomplete="off"
      maxlength="100"
      class="h-10 w-full appearance-none rounded-lg border border-gray-200 bg-gray-50 pr-10 pl-9 text-sm text-gray-950 placeholder:text-gray-500 [&::-webkit-search-cancel-button]:hidden dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-400"
      @focus="open = true"
      @click="open = true"
      @input="open = true"
    />

    <button
      v-if="query"
      type="button"
      :aria-label="t('clearSearch')"
      class="absolute top-1 right-1 flex size-8 items-center justify-center rounded-md text-gray-500 hover:bg-gray-200 hover:text-gray-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
      @click="clearAndFocus"
    >
      <svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="m6 6 12 12M18 6 6 18" />
      </svg>
    </button>

    <div
      v-show="panelVisible"
      id="global-search-results"
      class="absolute inset-x-0 top-full z-10 mt-1 max-h-[min(26rem,55vh)] overflow-y-auto overscroll-contain rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:shadow-black/30"
    >
      <div role="status" class="text-sm text-gray-600 dark:text-gray-400">
        <p v-if="loading" class="px-3 py-2">{{ t('searching') }}</p>
        <p v-else-if="error" class="px-3 py-2">{{ t('searchError') }}</p>
        <p v-else-if="!results.length" class="px-3 py-2">{{ t('noResults') }}</p>
        <span v-else class="sr-only">{{ formatResultCount(results.length) }}</span>
      </div>

      <ul v-if="results.length" :aria-label="t('results')">
        <li v-for="item in results" :key="`${item.mediaType}:${item.id}`">
          <RouterLink
            :to="{ name: 'media-details', params: { type: item.mediaType, id: item.id } }"
            class="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-inset dark:hover:bg-gray-800"
            @click="clearSearch"
          >
            <img
              v-if="item.posterPath"
              :src="`https://image.tmdb.org/t/p/w92${item.posterPath}`"
              alt=""
              class="h-13 w-9 shrink-0 rounded bg-gray-100 object-cover dark:bg-gray-800"
            />
            <span v-else class="h-13 w-9 shrink-0 rounded bg-gray-100 dark:bg-gray-800" />
            <span class="min-w-0">
              <span class="block truncate text-sm font-medium text-gray-950 dark:text-white">{{ item.title }}</span>
              <span class="block text-xs text-gray-600 dark:text-gray-400">{{ t(item.mediaType) }}</span>
              <span class="block text-xs text-gray-600 dark:text-gray-400">{{ item.date?.slice(0, 4) || t('unknownYear') }}</span>
            </span>
          </RouterLink>
        </li>
      </ul>
    </div>
  </div>
</template>
