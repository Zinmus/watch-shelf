import { readonly, ref } from 'vue'

import en, { type MessageKey } from './messages/en'
import pl from './messages/pl'
import ru from './messages/ru'
import uk from './messages/uk'

export type { MessageKey } from './messages/en'

export const languages = {
  en: { name: 'English', tmdb: 'en-US' },
  uk: { name: 'Українська', tmdb: 'uk-UA' },
  ru: { name: 'Русский', tmdb: 'ru-RU' },
  pl: { name: 'Polski', tmdb: 'pl-PL' },
} as const

type Locale = keyof typeof languages

const messages = { en, uk, ru, pl }
const storageKey = 'watch-shelf-language'

function getSavedLocale(): Locale {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved && Object.hasOwn(languages, saved)) return saved as Locale
  } catch {
    // Language selection still works when storage is disabled.
  }
  return 'en'
}

const current = ref<Locale>(getSavedLocale())
export const locale = readonly(current)

document.documentElement.lang = current.value

export function setLocale(value: Locale) {
  current.value = value
  document.documentElement.lang = value
  try {
    localStorage.setItem(storageKey, value)
  } catch {
    // The selection remains active for the current page.
  }
}

export function t(key: MessageKey, values: Record<string, string | number> = {}): string {
  return messages[current.value][key].replace(/\{(\w+)\}/g, (match: string, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : match,
  )
}

export function formatResultCount(count: number) {
  const category = new Intl.PluralRules(locale.value).select(count)
  const key = category === 'one' ? 'resultsOne' : category === 'few' ? 'resultsFew' : 'resultsOther'
  return t(key, { count })
}
