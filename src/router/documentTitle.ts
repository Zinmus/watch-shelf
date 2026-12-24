import { t } from '@/i18n'
import type { MediaType } from '@/types/media'

export const DEFAULT_DOCUMENT_TITLE = 'WatchShelf'

export function setDocumentTitle(title = DEFAULT_DOCUMENT_TITLE) {
  document.title = title
}

export function setMediaDocumentTitle(title: string, mediaType: MediaType) {
  setDocumentTitle(`${title} / ${t(mediaType)}`)
}
