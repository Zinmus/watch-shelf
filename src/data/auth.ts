import { readonly, ref, shallowReadonly, shallowRef } from 'vue'

import { supabase } from '@/data/supabase'

export interface LibraryAccount {
  userId: string
  signal: AbortSignal
}

const signInUrl = new URL('sign-in', new URL(import.meta.env.BASE_URL, location.origin))
const returnPathKey = 'watch-shelf:google-return'
const account = shallowRef<LibraryAccount | null>(null)
const authLoading = ref(true)
let authError = ''
let accountController: AbortController | undefined

function updateAccount(userId?: string) {
  if (account.value?.userId === userId) return

  accountController?.abort()
  accountController = userId ? new AbortController() : undefined
  account.value = userId && accountController ? { userId, signal: accountController.signal } : null
}

async function initializeAuth() {
  try {
    if (!supabase) return

    let receivedAuthEvent = false
    supabase.auth.onAuthStateChange((_event, session) => {
      receivedAuthEvent = true
      updateAccount(session?.user.id)
    })

    const url = new URL(location.href)
    if (url.pathname === signInUrl.pathname) {
      const code = url.searchParams.get('code')
      const failed =
        url.searchParams.has('error') || new URLSearchParams(url.hash.slice(1)).has('error')
      if (code || failed) {
        // Consume the callback before Vue Router reads the URL.
        const returnPath = sessionStorage.getItem(returnPathKey)
        sessionStorage.removeItem(returnPathKey)
        if (returnPath) url.searchParams.set('next', returnPath)
        for (const key of ['code', 'error', 'error_code', 'error_description']) {
          url.searchParams.delete(key)
        }
        url.hash = ''
        history.replaceState(history.state, '', url)
        if (failed || !code) throw new Error('Google sign-in failed.')
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (error) throw error
        return
      }
    }

    const { data, error } = await supabase.auth.getSession()
    if (error) throw error
    if (!receivedAuthEvent) updateAccount(data.session?.user.id)
  } catch {
    authError =
      location.pathname === signInUrl.pathname
        ? 'Could not complete sign-in. Please try again.'
        : 'Could not restore your session. Please sign in again.'
  } finally {
    authLoading.value = false
  }
}

export const authReady = initializeAuth()

export function takeAuthError() {
  const message = authError
  authError = ''
  return message
}

export async function signInWithGoogle(returnPath: string) {
  if (!supabase) return
  sessionStorage.setItem(returnPathKey, returnPath)
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: signInUrl.href },
  })
  if (error) throw error
}

export function useAuth() {
  return {
    account: shallowReadonly(account),
    authLoading: readonly(authLoading),
  }
}
