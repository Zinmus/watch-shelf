<script setup lang="ts">
import { onMounted, onUnmounted, ref, useId } from 'vue'

import { languages, locale, setLocale, t } from '@/i18n'

const open = ref(false)
const control = ref<HTMLElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)
const listId = useId()

function closeAndFocus() {
  open.value = false
  button.value?.focus()
}

function selectLanguage(value: keyof typeof languages) {
  setLocale(value)
  closeAndFocus()
}

function closeOnBlur(event: FocusEvent) {
  if (!control.value?.contains(event.relatedTarget as Node | null)) open.value = false
}

function closeOnOutsideClick(event: PointerEvent) {
  if (!control.value?.contains(event.target as Node)) open.value = false
}

onMounted(() => document.addEventListener('pointerdown', closeOnOutsideClick))
onUnmounted(() => document.removeEventListener('pointerdown', closeOnOutsideClick))
</script>

<template>
  <div
    ref="control"
    class="relative shrink-0"
    @focusout="closeOnBlur"
    @keydown.esc.stop="open && closeAndFocus()"
  >
    <button
      ref="button"
      type="button"
      :aria-label="`${t('language')}: ${languages[locale].name}`"
      :title="t('language')"
      :aria-expanded="open"
      :aria-controls="listId"
      class="flex size-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-950 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
      @click="open = !open"
    >
      <svg
        aria-hidden="true"
        class="size-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
        <path d="M3 12h18" />
      </svg>
    </button>

    <ul
      v-show="open"
      :id="listId"
      :aria-label="t('language')"
      class="absolute top-full right-0 z-20 mt-1 min-w-36 rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-gray-700 dark:bg-gray-900"
    >
      <li v-for="(language, code) in languages" :key="code">
        <button
          type="button"
          :lang="code"
          :aria-pressed="locale === code"
          class="w-full rounded-md px-2 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-inset aria-pressed:bg-gray-100 aria-pressed:font-semibold dark:text-gray-300 dark:hover:bg-gray-800 dark:aria-pressed:bg-gray-800"
          @click="selectLanguage(code)"
        >
          {{ language.name }}
        </button>
      </li>
    </ul>
  </div>
</template>
