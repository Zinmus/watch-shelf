import { cachedJsonResponse, handleGet } from '../_lib/http.js'
import { requestTmdb } from '../_lib/tmdb.js'
import { getSearchParams, parseId, parseLanguage, parseMediaType } from '../_lib/validation.js'

interface TitleOverview {
  overview?: string | null
}

export default {
  async fetch(request: Request): Promise<Response> {
    return handleGet(request, async () => {
      const searchParams = getSearchParams(request, ['type', 'id', 'language'])
      const mediaType = parseMediaType(searchParams)
      const id = parseId(searchParams)
      const language = parseLanguage(searchParams)
      const path = `/${mediaType}/${id}`
      const data = await requestTmdb<TitleOverview>(path, { language })

      if (language !== 'en-US' && !data.overview?.trim()) {
        const english = await requestTmdb<TitleOverview>(path, { language: 'en-US' }).catch(() => null)
        if (english?.overview?.trim()) data.overview = english.overview
      }

      return cachedJsonResponse(data, 'medium')
    })
  },
}
