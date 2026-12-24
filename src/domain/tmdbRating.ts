import { locale } from '@/i18n'

export function formatTmdbRating(
  rating: number | null | undefined,
  voteCount: number | undefined,
): string | null {
  if (
    rating == null ||
    !Number.isFinite(rating) ||
    rating < 0 ||
    rating > 10 ||
    voteCount == null ||
    !Number.isFinite(voteCount) ||
    voteCount <= 0
  ) {
    return null
  }

  return new Intl.NumberFormat(locale.value, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(rating)
}
