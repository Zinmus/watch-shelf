<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { signInWithGoogle, takeAuthError, useAuth } from '@/data/auth'
import { supabase } from '@/data/supabase'

const route = useRoute()
const router = useRouter()
const { account, authLoading } = useAuth()
const pending = ref(false)
const error = ref('')

function destination() {
  const path = route.query.next
  if (
    typeof path === 'string' &&
    path.startsWith('/') &&
    !path.startsWith('//') &&
    !path.includes('\\')
  ) {
    const resolved = router.resolve(path)
    if (resolved.name === 'library' || resolved.name === 'media-details') return resolved.fullPath
  }
  return router.resolve({ name: 'library' }).fullPath
}

watch(
  [account, authLoading],
  ([current, loading]) => {
    if (!loading && current) {
      void router.replace(destination())
    } else if (!loading) {
      error.value = takeAuthError()
    }
  },
  { immediate: true },
)

function resetGoogleButton(event: PageTransitionEvent) {
  if (event.persisted) pending.value = false
}

onMounted(() => {
  window.addEventListener('pageshow', resetGoogleButton)
})
onUnmounted(() => {
  window.removeEventListener('pageshow', resetGoogleButton)
})

async function continueWithGoogle() {
  if (!supabase || pending.value) return
  error.value = ''
  pending.value = true
  try {
    await signInWithGoogle(destination())
  } catch {
    error.value = 'Could not start Google sign-in. Please try again.'
    pending.value = false
  }
}
</script>

<template>
  <main class="mx-auto max-w-md px-4 py-12 sm:py-20">
    <section
      class="space-y-5 rounded-xl border border-gray-200 bg-white p-6 sm:p-8 dark:border-gray-800 dark:bg-gray-900"
    >
      <h1 class="text-2xl font-bold tracking-tight text-gray-950 dark:text-white">Sign in</h1>
      <p
        v-if="authLoading || account"
        role="status"
        class="text-sm text-gray-600 dark:text-gray-400"
      >
        {{ account ? 'Opening WatchShelf...' : 'Checking your session...' }}
      </p>
      <p v-else-if="!supabase" role="alert" class="text-sm text-red-700 dark:text-red-300">
        Sign-in is unavailable because Supabase is not configured.
      </p>
      <template v-else>
        <p v-if="error" role="alert" class="text-sm text-red-700 dark:text-red-300">{{ error }}</p>
        <p class="text-sm text-gray-600 dark:text-gray-400">
          Sign in to save titles and sync your library across devices.
        </p>
        <button
          type="button"
          class="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-800"
          :disabled="pending"
          @click="continueWithGoogle"
        >
          {{ pending ? 'Opening Google...' : 'Continue with Google' }}
        </button>
      </template>
    </section>
  </main>
</template>
