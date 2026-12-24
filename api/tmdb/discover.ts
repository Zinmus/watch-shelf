import { cachedJsonResponse, handleGet } from '../_lib/http.js'
import { requestTmdb } from '../_lib/tmdb.js'
import {
  getSearchParams,
  parseDiscoverSort,
  parseGenreId,
  parseLanguage,
  parseIntegerList,
  parseMediaType,
  parsePage,
  parseRatingRange,
  parseYearRange,
} from '../_lib/validation.js'

export default {
  async fetch(request: Request): Promise<Response> {
    return handleGet(request, async () => {
      const searchParams = getSearchParams(request, [
        'type',
        'page',
        'language',
        'sort',
        'genreId',
        'genreIds',
        'companyIds',
        'tvStatuses',
        'ratingFrom',
        'ratingTo',
        'year',
        'yearFrom',
        'yearTo',
      ])
      const mediaType = parseMediaType(searchParams)
      const page = parsePage(searchParams)
      const sort = parseDiscoverSort(searchParams)
      const genreId = parseGenreId(searchParams)
      const genreIds = parseIntegerList(searchParams, 'genreIds', 1, 2_147_483_647)
      const companyIds = parseIntegerList(searchParams, 'companyIds', 1, 2_147_483_647)
      const tvStatuses = parseIntegerList(searchParams, 'tvStatuses', 0, 5)
      const { ratingFrom, ratingTo } = parseRatingRange(searchParams)
      const { yearFrom, yearTo } = parseYearRange(searchParams)
      const dateField = mediaType === 'movie' ? 'primary_release_date' : 'first_air_date'
      const tmdbParams: Record<string, string | number | boolean> = {
        include_adult: false,
        language: parseLanguage(searchParams),
        page,
        sort_by:
          sort === 'rating'
            ? 'vote_average.desc'
            : sort === 'date'
              ? `${dateField}.desc`
              : 'popularity.desc',
      }

      if (genreIds.length > 0) {
        tmdbParams.with_genres = genreIds.join('|')
      } else if (genreId !== undefined) {
        tmdbParams.with_genres = genreId
      }

      if (companyIds.length > 0) tmdbParams.with_companies = companyIds.join('|')
      if (mediaType === 'tv' && tvStatuses.length > 0) {
        tmdbParams.with_status = tvStatuses.join('|')
        tmdbParams.include_null_first_air_dates = yearFrom === undefined && yearTo === undefined
      }

      if (yearFrom !== undefined) {
        tmdbParams[`${dateField}.gte`] = `${yearFrom}-01-01`
      }

      if (yearTo !== undefined) {
        tmdbParams[`${dateField}.lte`] = `${yearTo}-12-31`
      }

      if (sort === 'rating') {
        tmdbParams['vote_count.gte'] = 200
      } else if (ratingFrom !== undefined || ratingTo !== undefined) {
        tmdbParams['vote_count.gte'] = 1
      }

      if (ratingFrom !== undefined) tmdbParams['vote_average.gte'] = ratingFrom
      if (ratingTo !== undefined) tmdbParams['vote_average.lte'] = ratingTo

      const data = await requestTmdb(`/discover/${mediaType}`, tmdbParams)

      return cachedJsonResponse(data, 'short')
    })
  },
}
