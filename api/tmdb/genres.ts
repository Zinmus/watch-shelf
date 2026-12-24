import { cachedJsonResponse, handleGet } from '../_lib/http.js'
import { requestTmdb } from '../_lib/tmdb.js'
import { getSearchParams, parseLanguage, parseMediaType } from '../_lib/validation.js'

export default {
  async fetch(request: Request): Promise<Response> {
    return handleGet(request, async () => {
      const searchParams = getSearchParams(request, ['type', 'language'])
      const mediaType = parseMediaType(searchParams)
      const data = await requestTmdb(`/genre/${mediaType}/list`, {
        language: parseLanguage(searchParams),
      })

      return cachedJsonResponse(data, 'long')
    })
  },
}
