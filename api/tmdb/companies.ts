import { cachedJsonResponse, handleGet } from '../_lib/http.js'
import { requestTmdb } from '../_lib/tmdb.js'
import { getSearchParams, parseSearchQuery } from '../_lib/validation.js'

export default {
  async fetch(request: Request): Promise<Response> {
    return handleGet(request, async () => {
      const params = getSearchParams(request, ['query'])
      const data = await requestTmdb('/search/company', { query: parseSearchQuery(params) })
      return cachedJsonResponse(data, 'short')
    })
  },
}
