<script setup lang="ts">
import { ref, watch } from 'vue'

import GlobalSearch from '@/components/GlobalSearch.vue'
import SectionNavigation from '@/components/SectionNavigation.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import { useAuth } from '@/data/auth'
import { supabase } from '@/data/supabase'

const { account, authLoading } = useAuth()
const signingOut = ref(false)
const signOutError = ref('')
const linkClass = 'inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-gray-200 px-2 text-sm font-medium text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-3 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'

watch(account, () => { signOutError.value = '' })

async function signOut() {
  const current = account.value
  if (!current || !supabase || signingOut.value) return
  signingOut.value = true
  signOutError.value = ''
  try {
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) throw error
  } catch {
    if (account.value === current) signOutError.value = 'Could not sign out. Please try again.'
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <header class="relative z-30 border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
    <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 max-[400px]:grid max-[400px]:grid-cols-[7rem_minmax(0,1fr)_auto_auto] sm:flex-nowrap sm:gap-3">
      <RouterLink
        :to="{ name: 'home' }"
        class="mr-auto rounded-sm text-base font-bold tracking-tight text-gray-950 focus-visible:outline-2 focus-visible:outline-offset-4 sm:mr-1 sm:text-lg dark:text-white"
      >
        WatchShelf
      </RouterLink>

      <SectionNavigation class="max-[400px]:col-start-1 max-[400px]:row-start-2" />

      <GlobalSearch class="order-last w-full max-[400px]:col-span-3 max-[400px]:col-start-2 max-[400px]:row-start-2 sm:order-none sm:w-auto sm:flex-1" />

      <div class="flex items-center justify-end gap-2 max-[400px]:col-span-3 max-[400px]:col-start-2 max-[400px]:row-start-1 sm:gap-3">
        <ThemeToggle />
        <RouterLink :to="{ name: 'library' }" :class="linkClass" exact-active-class="bg-gray-100 dark:bg-gray-800">
          <svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 5h4v14H4zM8 5h4v14H8zM15 5l4-1 4 14-4 1z" />
          </svg>
          Library
        </RouterLink>
        <button v-if="account && !authLoading" type="button" :class="linkClass" :disabled="signingOut" @click="signOut">
          {{ signingOut ? 'Signing out...' : 'Sign out' }}
        </button>
        <RouterLink v-else-if="!authLoading && $route.name !== 'sign-in'" :to="{ name: 'sign-in' }" :class="linkClass">
          Sign in
        </RouterLink>
      </div>
    </div>
    <p v-if="signOutError && account" role="alert" class="mx-auto max-w-7xl px-4 pb-2 text-sm text-red-700 dark:text-red-300">
      {{ signOutError }}
    </p>
  </header>
</template>
