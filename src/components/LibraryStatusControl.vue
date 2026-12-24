<script setup lang="ts">
import { t } from '@/i18n'
import { computed, nextTick, onMounted, onUnmounted, ref, useId } from 'vue'

import { isTvLibraryStatusAvailable } from '@/domain/tvLibraryState'
import type { LibraryStatus } from '@/types/library'
import type { MediaType } from '@/types/media'

const props = defineProps<{
  status?: LibraryStatus
  mediaType: MediaType
  totalEpisodeCount: number | null
  disabled?: boolean
}>()

const emit = defineEmits<{
  select: [status: LibraryStatus]
  remove: []
}>()

const STATUS_OPTIONS: { value: LibraryStatus; icon: string }[] = [
  { value: 'planned', icon: 'M6 4h12v16l-6-4-6 4z' },
  { value: 'watching', icon: 'm8 5 12 7-12 7z' },
  { value: 'completed', icon: 'm5 12 4 4L19 6' },
]
const ADD_ICON = 'M12 5v14M5 12h14'

const options = computed(() =>
  STATUS_OPTIONS.filter((option) => props.mediaType === 'tv' || option.value !== 'watching'),
)
const current = computed(() => options.value.find((option) => option.value === props.status))
const control = ref<HTMLElement | null>(null)
const menu = ref<HTMLElement | null>(null)
const open = ref(false)
const menuId = useId()
let opener: HTMLButtonElement | null = null

function isAvailable(status: LibraryStatus) {
  return props.mediaType === 'movie' || isTvLibraryStatusAvailable(status, props.totalEpisodeCount)
}

function closeMenu(restoreFocus = false) {
  if (!open.value) {
    return
  }

  open.value = false
  if (restoreFocus) {
    opener?.focus()
  }
}

async function toggleMenu(event: MouseEvent) {
  if (props.disabled) {
    return
  }
  if (open.value) {
    closeMenu()
    return
  }

  opener = event.currentTarget as HTMLButtonElement
  open.value = true
  await nextTick()
  menu.value?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
}

function handlePrimaryClick(event: MouseEvent) {
  if (props.status) {
    void toggleMenu(event)
  } else {
    selectStatus('planned')
  }
}

function selectStatus(status: LibraryStatus) {
  if (!props.disabled && isAvailable(status)) {
    closeMenu(true)
    emit('select', status)
  }
}

function removeTitle() {
  if (!props.disabled) {
    closeMenu(true)
    emit('remove')
  }
}

function closeOnBlur(event: FocusEvent) {
  if (!control.value?.contains(event.relatedTarget as Node | null)) {
    closeMenu()
  }
}

function closeOnOutsideClick(event: PointerEvent) {
  if (!control.value?.contains(event.target as Node)) {
    closeMenu()
  }
}

onMounted(() => document.addEventListener('pointerdown', closeOnOutsideClick))
onUnmounted(() => document.removeEventListener('pointerdown', closeOnOutsideClick))
</script>

<template>
  <div
    ref="control"
    class="relative"
    @focusout="closeOnBlur"
    @keydown.esc.stop="closeMenu(true)"
  >
    <div class="flex rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
      <button
        type="button"
        class="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-l-lg px-2.5 text-left hover:bg-gray-100 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-inset aria-disabled:cursor-wait aria-disabled:opacity-50 dark:hover:bg-gray-800"
        :aria-label="current ? t('currentLibraryStatus', { status: t(current.value) }) : t('addToLibrary')"
        :aria-disabled="disabled || undefined"
        :aria-controls="status ? menuId : undefined"
        :aria-expanded="status ? open : undefined"
        @click="handlePrimaryClick"
      >
        <svg aria-hidden="true" class="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path :d="current?.icon ?? ADD_ICON" />
        </svg>
        {{ current ? t(current.value) : t('addToLibrary') }}
      </button>

      <button
        type="button"
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-r-lg border-l border-gray-200 hover:bg-gray-100 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-inset aria-disabled:cursor-wait aria-disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-800"
        :aria-label="t('chooseLibraryStatus')"
        :aria-disabled="disabled || undefined"
        :aria-expanded="open"
        :aria-controls="menuId"
        @click="toggleMenu"
      >
        <svg aria-hidden="true" class="size-3 shrink-0" :class="{ 'rotate-180': open }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>

    <div v-show="open" :id="menuId" ref="menu" class="absolute inset-x-0 top-full z-10 pt-1">
      <ul class="rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:shadow-black/30">
        <li v-for="option in options" :key="option.value">
          <button
            type="button"
            :disabled="disabled || !isAvailable(option.value)"
            :aria-current="status === option.value ? 'true' : undefined"
            class="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-gray-700 enabled:hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-inset disabled:cursor-not-allowed disabled:opacity-50 aria-[current=true]:bg-gray-100 aria-[current=true]:font-medium dark:text-gray-300 dark:enabled:hover:bg-gray-800 dark:aria-[current=true]:bg-gray-800"
            @click="selectStatus(option.value)"
          >
            <svg aria-hidden="true" class="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path :d="option.icon" />
            </svg>
            {{ t(option.value) }}
          </button>
        </li>
        <li v-if="status" class="mt-1 border-t border-gray-200 pt-1 dark:border-gray-700">
          <button
            type="button"
            :disabled="disabled"
            class="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-red-600 enabled:hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-inset dark:text-red-400 dark:enabled:hover:bg-red-950/50"
            @click="removeTitle"
          >
            <svg aria-hidden="true" class="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" />
            </svg>
            {{ t('removeFromLibrary') }}
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>
