<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isAuthError } from '@supabase/supabase-js'

import { signInWithGoogle, takeAuthError, useAuth } from '@/data/auth'
import { supabase } from '@/data/supabase'

const route = useRoute()
const router = useRouter()
const { account, authLoading } = useAuth()
const form = ref<'choose' | 'email' | 'code'>('choose')
const email = ref('')
const sentTo = ref('')
const code = ref('')
const pending = ref<'google' | 'send' | 'verify' | null>(null)
const error = ref('')
const notice = ref('')
const now = ref(Date.now())
const resendAt = ref(0)
const resendSeconds = computed(() => Math.max(0, Math.ceil((resendAt.value - now.value) / 1000)))
const buttonClass =
  'w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-800'
const inputClass =
  'mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base dark:border-gray-700 dark:bg-gray-950'
let timer: number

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
  if (event.persisted && pending.value === 'google') pending.value = null
}

onMounted(() => {
  timer = window.setInterval(() => {
    now.value = Date.now()
  }, 1000)
  window.addEventListener('pageshow', resetGoogleButton)
})
onUnmounted(() => {
  window.clearInterval(timer)
  window.removeEventListener('pageshow', resetGoogleButton)
})

function resetMessages() {
  error.value = ''
  notice.value = ''
}

async function continueWithGoogle() {
  if (!supabase || pending.value) return
  resetMessages()
  pending.value = 'google'
  try {
    await signInWithGoogle(destination())
  } catch {
    error.value = 'Could not start Google sign-in. Please try again.'
    pending.value = null
  }
}

function showEmailForm() {
  resetMessages()
  form.value = 'email'
}

function showSignInOptions() {
  resetMessages()
  form.value = 'choose'
}

async function sendCode() {
  if (!supabase || pending.value) return
  const resending = form.value === 'code'
  const address = resending ? sentTo.value : email.value.trim()
  if (!address || (address === sentTo.value && resendSeconds.value > 0)) {
    if (address) form.value = 'code'
    return
  }

  resetMessages()
  pending.value = 'send'
  try {
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { shouldCreateUser: true },
    })
    if (error) throw error
    code.value = ''
    sentTo.value = address
    now.value = Date.now()
    resendAt.value = now.value + 60_000
    form.value = 'code'
    if (resending) notice.value = 'A new code was sent.'
  } catch (cause) {
    error.value =
      isAuthError(cause) && cause.status === 429
        ? 'Too many requests. Wait a minute before requesting another code.'
        : 'Could not send a sign-in code. Check your email address and try again.'
  } finally {
    pending.value = null
  }
}

async function verifyCode() {
  if (!supabase || pending.value) return
  resetMessages()
  pending.value = 'verify'
  try {
    const { error } = await supabase.auth.verifyOtp({
      email: sentTo.value,
      token: code.value.trim(),
      type: 'email',
    })
    if (error) throw error
  } catch (cause) {
    error.value =
      isAuthError(cause) && ['otp_expired', 'invalid_credentials'].includes(cause.code ?? '')
        ? 'That code is invalid or expired. Check it or request a new code.'
        : 'Could not verify the code. Please try again.'
  } finally {
    pending.value = null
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
        <p v-if="notice" role="status" class="text-sm text-gray-600 dark:text-gray-400">
          {{ notice }}
        </p>
        <div v-if="form === 'choose'" class="space-y-3">
          <p class="pb-2 text-sm text-gray-600 dark:text-gray-400">
            Sign in to save titles and sync your library across devices.
          </p>
          <button
            type="button"
            :class="buttonClass"
            :disabled="!!pending"
            @click="continueWithGoogle"
          >
            {{ pending === 'google' ? 'Opening Google...' : 'Continue with Google' }}
          </button>
          <button type="button" :class="buttonClass" :disabled="!!pending" @click="showEmailForm">
            Continue with email
          </button>
        </div>
        <form v-else-if="form === 'email'" class="space-y-4" @submit.prevent="sendCode">
          <label class="block text-sm font-medium" for="sign-in-email">
            Email address
            <input
              id="sign-in-email"
              v-model="email"
              :class="inputClass"
              type="email"
              autocomplete="email"
              required
              :disabled="!!pending"
            />
          </label>
          <button type="submit" :class="buttonClass" :disabled="!!pending">
            {{ pending === 'send' ? 'Sending code...' : 'Send code' }}
          </button>
          <button
            type="button"
            class="text-sm underline"
            :disabled="!!pending"
            @click="showSignInOptions"
          >
            Back to sign-in options
          </button>
        </form>
        <form v-else class="space-y-4" @submit.prevent="verifyCode">
          <p class="break-words text-sm text-gray-600 dark:text-gray-400">
            Enter the code sent to {{ sentTo }}.
          </p>
          <label class="block text-sm font-medium" for="sign-in-code">
            One-time code
            <input
              id="sign-in-code"
              v-model="code"
              :class="inputClass"
              type="text"
              inputmode="numeric"
              autocomplete="one-time-code"
              pattern="[0-9]{6}"
              maxlength="6"
              required
              :disabled="!!pending"
            />
          </label>
          <button type="submit" :class="buttonClass" :disabled="!!pending">
            {{ pending === 'verify' ? 'Verifying code...' : 'Verify code' }}
          </button>
          <div class="flex flex-wrap gap-x-4 gap-y-2 text-sm">
            <button
              type="button"
              class="underline disabled:text-gray-500"
              :disabled="!!pending || resendSeconds > 0"
              @click="sendCode"
            >
              {{
                pending === 'send'
                  ? 'Sending code...'
                  : resendSeconds > 0
                    ? `Resend in ${resendSeconds}s`
                    : 'Resend code'
              }}
            </button>
            <button type="button" class="underline" :disabled="!!pending" @click="showEmailForm">
              Change email
            </button>
          </div>
        </form>
      </template>
    </section>
  </main>
</template>
