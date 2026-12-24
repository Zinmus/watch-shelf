<script setup lang="ts">
import { t } from '@/i18n'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const sections = [
  { name: 'home', label: 'home' as const, icon: 'm3 10 9-7 9 7M5 9v11h5v-6h4v6h5V9' },
  { name: 'movies', label: 'movies' as const, icon: 'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4' },
  { name: 'series', label: 'series' as const, icon: 'M3 4h18v13H3zM8 21h8m-4-4v4' },
]

const current = computed(() => sections.find((section) => section.name === route.name))
const open = ref(false)
const navigation = ref<HTMLElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)

function openOnHover(event: PointerEvent) {
  if (event.pointerType === 'mouse') open.value = true
}

function closeOnLeave(event: PointerEvent) {
  if (event.pointerType === 'mouse' && !navigation.value?.querySelector(':focus-visible')) {
    open.value = false
  }
}

function closeOnBlur(event: FocusEvent) {
  if (!navigation.value?.contains(event.relatedTarget as Node | null)) open.value = false
}

function closeOnOutsideClick(event: PointerEvent) {
  if (!navigation.value?.contains(event.target as Node)) open.value = false
}

function closeOnEscape() {
  if (!open.value) return

  open.value = false
  button.value?.focus()
}

watch(() => route.fullPath, () => { open.value = false })
onMounted(() => document.addEventListener('pointerdown', closeOnOutsideClick))
onUnmounted(() => document.removeEventListener('pointerdown', closeOnOutsideClick))
</script>

<template>
  <nav
    ref="navigation"
    :aria-label="t('navigation')"
    class="relative w-28 shrink-0 sm:w-32"
    @pointerenter="openOnHover"
    @pointerleave="closeOnLeave"
    @focusout="closeOnBlur"
    @keydown.esc.stop="closeOnEscape"
  >
    <button
      ref="button"
      type="button"
      :aria-expanded="open"
      aria-controls="header-sections"
      class="flex h-10 w-full items-center gap-1.5 rounded-lg border border-gray-200 px-2 text-sm font-medium text-gray-700 hover:bg-gray-100 sm:px-3 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
      @click="open = !open"
    >
      <svg aria-hidden="true" class="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path :d="current?.icon ?? 'M4 5h16M4 12h16M4 19h16'" />
      </svg>
      <span class="min-w-0 truncate">{{ t(current?.label ?? 'browse') }}</span>
      <svg aria-hidden="true" class="ml-auto size-3 shrink-0" :class="{ 'rotate-180': open }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>

    <div v-show="open" id="header-sections" class="absolute left-0 top-full min-w-full w-max z-10 pt-1">
      <ul class="rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:shadow-black/30">
        <li v-for="section in sections" :key="section.name">
          <RouterLink
            :to="{ name: section.name }"
            class="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-inset dark:text-gray-300 dark:hover:bg-gray-800"
            @click="open = false"
          >
            <svg aria-hidden="true" class="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path :d="section.icon" />
            </svg>
            {{ t(section.label) }}
          </RouterLink>
        </li>
      </ul>
    </div>
  </nav>
</template>
