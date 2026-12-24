import type { LibraryStatus } from '@/types/library'
import type { MediaType } from '@/types/media'

export const LIBRARY_STATUS_LABELS: Record<LibraryStatus, string> = {
  planned: 'Planned',
  watching: 'Watching',
  completed: 'Completed',
}

export const LIBRARY_STATUS_OPTIONS: Record<MediaType, readonly LibraryStatus[]> = {
  movie: ['planned', 'completed'],
  tv: ['planned', 'watching', 'completed'],
}
