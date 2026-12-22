import type {
  DiscoverFilters,
  Genre,
  MediaItem,
  MediaType,
  MovieDetails,
  TvShowDetails,
} from '@/types/media'
import type { TvSeasonSummary } from '@/types/tv'

const BASE_URL = '/api/tmdb'

interface PaginatedResponse<T> {
  page: number
  results: T[]
  total_pages: number
  total_results: number
}

interface GenreListResponse {
  genres: Genre[]
}

interface RatingResponse {
  vote_average?: number | null
  vote_count?: number | null
}

interface MovieResponse extends RatingResponse {
  id: number
  title: string
  overview: string

  poster_path: string | null
  release_date: string
}

interface TvShowResponse extends RatingResponse {
  id: number
  name: string
  overview: string

  poster_path: string | null
  first_air_date: string
}

type MixedMediaResponse =
  | (MovieResponse & { media_type: 'movie' })
  | (TvShowResponse & { media_type: 'tv' })
  | { media_type: 'person' }

interface DetailsResponse {
  backdrop_path: string | null

  status: string
  genres: Genre[]
  production_companies?: Array<{
    id: number
    name: string
    logo_path: string | null
  }> | null
}

type MovieDetailsResponse = MovieResponse & DetailsResponse

interface TvShowDetailsResponse extends TvShowResponse, DetailsResponse {
  number_of_episodes?: number | null
  seasons: TvSeasonSummaryResponse[]
}

interface TvSeasonSummaryResponse {
  id: number
  name: string
  air_date: string | null
  episode_count: number
  season_number: number
}

async function request<T>(
  endpoint: string,
  params: Record<string, string | number> = {},
  signal?: AbortSignal,
): Promise<T> {
  const url = new URL(`${BASE_URL}${endpoint}`, window.location.origin)

  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, String(value))
  })

  const response = await fetch(url, {
    signal,
    headers: {
      Accept: 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error(`Media request failed: ${response.status} ${response.statusText}`)
  }

  return response.json() as Promise<T>
}

function normalizeMovie(movie: MovieResponse): MediaItem {
  return {
    id: movie.id,
    mediaType: 'movie',

    title: movie.title,
    overview: movie.overview,

    posterPath: movie.poster_path,
    date: movie.release_date,
    voteAverage: movie.vote_average ?? null,
    voteCount: movie.vote_count ?? 0,
  }
}

function normalizeTvShow(show: TvShowResponse): MediaItem {
  return {
    id: show.id,
    mediaType: 'tv',

    title: show.name,
    overview: show.overview,

    posterPath: show.poster_path,
    date: show.first_air_date,
    voteAverage: show.vote_average ?? null,
    voteCount: show.vote_count ?? 0,
  }
}

function normalizeDetails(details: DetailsResponse) {
  return {
    backdropPath: details.backdrop_path,
    status: details.status,
    genres: details.genres,
    productionCompanies: (details.production_companies ?? []).map((company) => ({
      id: company.id,
      name: company.name,
      logoPath: company.logo_path,
    })),
  }
}

function normalizeTvSeasonSummary(season: TvSeasonSummaryResponse): TvSeasonSummary {
  return {
    id: season.id,
    name: season.name,
    airDate: season.air_date,
    episodeCount: season.episode_count,
    seasonNumber: season.season_number,
  }
}

function buildDiscoverParams(
  mediaType: MediaType,
  page: number,
  filters: DiscoverFilters,
): Record<string, string | number> {
  const params: Record<string, string | number> = {
    page,
    sort: filters.sortBy,
    type: mediaType,
  }

  if (filters.genreId) {
    params.genreId = filters.genreId
  }

  if (filters.year) {
    params.year = filters.year
  }

  return params
}

export async function getGenres(mediaType: MediaType): Promise<Genre[]> {
  const data = await request<GenreListResponse>('/genres', {
    type: mediaType,
  })

  return data.genres
}

export async function getMovies(
  page = 1,
  filters: DiscoverFilters = {
    sortBy: 'popularity',
  },
): Promise<PaginatedResponse<MediaItem>> {
  const data = await request<PaginatedResponse<MovieResponse>>(
    '/discover',
    buildDiscoverParams('movie', page, filters),
  )

  return {
    ...data,
    results: data.results.map(normalizeMovie),
  }
}

export async function getTvShows(
  page = 1,
  filters: DiscoverFilters = {
    sortBy: 'popularity',
  },
): Promise<PaginatedResponse<MediaItem>> {
  const data = await request<PaginatedResponse<TvShowResponse>>(
    '/discover',
    buildDiscoverParams('tv', page, filters),
  )

  return {
    ...data,
    results: data.results.map(normalizeTvShow),
  }
}

function normalizeMixedMedia(items: MixedMediaResponse[]): MediaItem[] {
  return items.flatMap((item) => {
    if (item.media_type === 'movie') {
      return [normalizeMovie(item)]
    }

    if (item.media_type === 'tv') {
      return [normalizeTvShow(item)]
    }

    return []
  })

}

export async function getTrending(page = 1): Promise<PaginatedResponse<MediaItem>> {
  const data = await request<PaginatedResponse<MixedMediaResponse>>('/trending', { page })

  return {
    ...data,
    results: normalizeMixedMedia(data.results),
  }
}

export async function searchMedia(query: string, signal: AbortSignal): Promise<MediaItem[]> {
  const data = await request<PaginatedResponse<MixedMediaResponse>>('/search', { query }, signal)
  return normalizeMixedMedia(data.results).slice(0, 10)
}

export async function getMovie(id: number): Promise<MovieDetails> {
  const movie = await request<MovieDetailsResponse>('/details', {
    id,
    type: 'movie',
  })

  return {
    ...normalizeMovie(movie),
    ...normalizeDetails(movie),
    mediaType: 'movie',
  }
}

export async function getTvShow(id: number): Promise<TvShowDetails> {
  const show = await request<TvShowDetailsResponse>('/details', {
    id,
    type: 'tv',
  })

  return {
    ...normalizeTvShow(show),
    ...normalizeDetails(show),
    mediaType: 'tv',
    numberOfEpisodes: show.number_of_episodes ?? null,
    seasons: show.seasons.map(normalizeTvSeasonSummary),
  }
}
