<script setup lang="ts">
import { t } from '@/i18n'
</script>

<template>
  <main class="mx-auto max-w-3xl px-4 py-8 sm:py-12">
    <article
      class="space-y-6 rounded-xl border border-gray-200 bg-white p-5 text-base leading-7 text-gray-700 sm:p-8 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
    >
      <header class="space-y-3">
        <h1 class="text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl dark:text-white">
          {{ t('privacy') }}
        </h1>
        <p>
          {{ t('privacyIntro') }}
        </p>
      </header>

      <section class="space-y-2">
        <h2 class="text-xl font-semibold text-gray-950 dark:text-white">{{ t('privacySigningIn') }}</h2>
        <p>
          {{ t('privacyGoogle') }}
        </p>
        <p>
          {{ t('privacySession') }}
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-xl font-semibold text-gray-950 dark:text-white">{{ t('privacyYourLibrary') }}</h2>
        <p>
          {{ t('privacyStoredTitles') }}
        </p>
        <p>
          {{ t('privacyBackup') }}
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-xl font-semibold text-gray-950 dark:text-white">{{ t('privacyBrowsing') }}</h2>
        <p>{{ t('privacyBrowseGuest') }} {{ t('privacyLanguage') }}</p>
        <p>
          {{ t('privacyServices') }}
        </p>
      </section>

      <section class="space-y-2">
        <h2 class="text-xl font-semibold text-gray-950 dark:text-white">
          {{ t('privacyDataRequests') }}
        </h2>
        <p>
          {{ t('privacyDeleteTitles') }}
        </p>
        <!-- TODO: Before publishing, replace the paragraph below with a mailto link to a confirmed,
          monitored email address for data access and deletion requests. -->
        <p>{{ t('privacyContact') }}</p>
      </section>
    </article>
  </main>
</template>
