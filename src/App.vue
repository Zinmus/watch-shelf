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
      <div
        class="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
      >
        <section
          class="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4"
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
            class="w-fit shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:focus-visible:outline-gray-300"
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

        <RouterLink
          :to="{ name: 'privacy' }"
          class="w-fit shrink-0 rounded-sm py-1 text-sm font-medium text-gray-700 underline underline-offset-4 hover:text-gray-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:text-gray-300 dark:hover:text-white dark:focus-visible:outline-gray-300"
        >
          Privacy Policy
        </RouterLink>
      </div>
    </footer>

    <ScrollToTop />
  </div>
</template>
