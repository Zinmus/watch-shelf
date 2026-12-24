<script setup lang="ts">
import { t } from '@/i18n'
import { computed } from 'vue'
import type { LibraryEntry } from '@/types/library'

const props = defineProps<{ entry: LibraryEntry; index: number }>()
const progressLabel = computed(() => {
  if (props.entry.mediaType !== 'tv') return '—'
  if (props.entry.totalEpisodeCount === null) return t('watchedCount', { count: props.entry.watchedEpisodeCount })
  return `${props.entry.watchedEpisodeCount} / ${props.entry.totalEpisodeCount}`
})
</script>

<template>
  <RouterLink :to="`/title/${entry.mediaType}/${entry.tmdbId}`" :aria-label="t('viewDetails', { title: entry.title })" class="group grid h-[30px] grid-cols-[2rem_minmax(0,1fr)_minmax(5rem,auto)_minmax(4.5rem,auto)] items-center gap-x-2 px-3 text-sm transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black dark:hover:bg-gray-800/70 dark:focus-visible:outline-gray-300 sm:px-4">
    <span class="tabular-nums text-gray-400 dark:text-gray-500">{{ index + 1 }}.</span>
    <div class="min-w-0"><h3 class="truncate font-medium leading-4 text-gray-950 group-hover:underline dark:text-gray-100">{{ entry.title }}</h3></div>
    <p class="tabular-nums text-gray-600 dark:text-gray-400">{{ progressLabel }}</p>
    <span class="text-gray-500 dark:text-gray-400">{{ t(entry.mediaType) }}</span>
  </RouterLink>
</template>
