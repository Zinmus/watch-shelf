import { cachedJsonResponse, handleGet } from '../_lib/http.js'
import { requestTmdb } from '../_lib/tmdb.js'
import { getSearchParams, parseLanguage, parseSearchQuery } from '../_lib/validation.js'

export default {
  async fetch(request: Request): Promise<Response> {
    return handleGet(request, async () => {
      const searchParams = getSearchParams(request, ['query', 'language'])
      const data = await requestTmdb('/search/multi', {
        include_adult: false,
        language: parseLanguage(searchParams),
        query: parseSearchQuery(searchParams),
      })

      return cachedJsonResponse(data, 'short')
    })
  },
}
