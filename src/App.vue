<script setup lang="ts">
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppHeader from '@/components/AppHeader.vue'
import ScrollToTop from '@/components/ScrollToTop.vue'
import { useAuth } from '@/data/auth'
import { signInRoute } from '@/router/signInRoute'

const route = useRoute()
const router = useRouter()
const { account } = useAuth()

watch(account, (current) => {
  if (!current && route.name === 'library') {
    void router.replace(signInRoute(route.fullPath))
  }
})
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <AppHeader />

    <div class="flex-1">
      <RouterView v-slot="{ Component, route }">
        <component
          :is="Component"
          :key="route.name === 'library' ? account?.userId ?? 'guest-library' : route.name"
        />
      </RouterView>
    </div>

    <footer class="border-t border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
      <section
        class="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
        aria-labelledby="credits-heading"
      >
        <h2
          id="credits-heading"
          class="text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400"
        >
          Credits
        </h2>

        <a
          href="https://www.themoviedb.org/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Visit The Movie Database (opens in a new tab)"
          class="w-fit rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:focus-visible:outline-gray-300"
        >
          <img
            src="/assets/tmdb/tmdb-primary-full-blue.svg"
            alt="The Movie Database (TMDB)"
            class="h-7 w-auto"
          />
        </a>

        <p class="text-xs leading-5 text-gray-600 dark:text-gray-400">
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </section>
    </footer>

    <ScrollToTop />
  </div>
</template>
