<script setup lang="ts">
import { t } from '@/i18n'
import { onMounted, onUnmounted, ref } from 'vue'

const visible = ref(false)

function updateVisibility() {
  visible.value = window.scrollY > 600
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  updateVisibility()
  window.addEventListener('scroll', updateVisibility, { passive: true })
})

onUnmounted(() => window.removeEventListener('scroll', updateVisibility))
</script>

<template>
  <button
    v-if="visible"
    type="button"
    :aria-label="t('scrollTop')"
    class="fixed right-6 bottom-6 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-gray-950 text-xl text-white shadow-lg transition hover:scale-105 dark:bg-gray-100 dark:text-gray-950 dark:shadow-black/30"
    @click="scrollToTop"
  >
    &#8593;
  </button>
</template>
