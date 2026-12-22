<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue'

import type { LibraryAccount } from '@/data/auth'
import { getLocalLibraryEntries } from '@/data/database'
import { importLocalLibrary } from '@/data/library'
import type { LibraryEntry } from '@/types/library'

const props = defineProps<{ account: LibraryAccount }>()
const emit = defineEmits<{ imported: [] }>()
const entries = shallowRef<LibraryEntry[]>([])
const checking = ref(false)
const importing = ref(false)
const readError = ref(false)
const result = ref<Awaited<ReturnType<typeof importLocalLibrary>> | null>(null)

async function checkLocalLibrary() {
  checking.value = true
  readError.value = false
  try {
    entries.value = await getLocalLibraryEntries()
  } catch {
    readError.value = true
  } finally {
    checking.value = false
  }
}

async function importEntries() {
  if (importing.value) return
  const account = props.account
  importing.value = true
  result.value = null
  try {
    const imported = await importLocalLibrary(account, entries.value)
    if (!account.signal.aborted) {
      result.value = imported
      emit('imported')
    }
  } finally {
    importing.value = false
  }
}

onMounted(checkLocalLibrary)
</script>

<template>
  <section
    v-if="entries.length || readError || checking"
    class="mb-6 space-y-3 rounded-lg border border-gray-200 bg-white p-4 text-sm dark:border-gray-800 dark:bg-gray-900"
  >
    <p v-if="checking" role="status" class="text-gray-600 dark:text-gray-400">
      Checking for a local library...
    </p>
    <template v-else-if="readError">
      <p role="alert" class="text-red-700 dark:text-red-300">
        Could not read the library stored in this browser.
      </p>
      <button type="button" class="font-medium underline" @click="checkLocalLibrary">
        Try again
      </button>
    </template>
    <template v-else>
      <p class="text-gray-600 dark:text-gray-400">
        Copy titles saved in this browser into your account. Existing titles in your account will be
        kept.
      </p>
      <button
        type="button"
        class="rounded-lg bg-gray-950 px-4 py-2 font-medium text-white hover:bg-gray-800 disabled:opacity-50 dark:bg-gray-100 dark:text-gray-950 dark:hover:bg-white"
        :disabled="importing"
        @click="importEntries"
      >
        {{ importing ? 'Importing local library...' : `Import local library (${entries.length})` }}
      </button>
      <p v-if="result" role="status" class="text-gray-700 dark:text-gray-300">
        Added {{ result.added }}. Skipped {{ result.skipped }}. Failed {{ result.failed }}.
        <span v-if="result.failed">You can run the import again to retry.</span>
      </p>
    </template>
  </section>
</template>
