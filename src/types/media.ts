import type { ReleaseStatus } from '@/domain/releaseStatus'
import type { LibraryStatus } from '@/types/library'
import type { TvSeasonSummary } from '@/types/tv'

export type MediaType = 'movie' | 'tv'

export type DiscoverSort = 'popularity' | 'rating' | 'date'

export interface Genre {
  id: number
  name: string
}

export interface CompanyOption {
  id: number
  name: string
}

export interface ProductionCompany extends CompanyOption {
  logoPath: string | null
}

export interface DiscoverFilters {
  genreIds?: number[]
  companies?: CompanyOption[]
  libraryStatuses?: LibraryStatus[]
  releaseStatuses?: ReleaseStatus[]
  yearFrom?: number
  yearTo?: number
  ratingFrom?: number
  ratingTo?: number
  sortBy: DiscoverSort
}

export interface MediaItem {
  id: number
  mediaType: MediaType

  title: string
  overview: string

  posterPath: string | null
  date: string
  voteAverage: number | null
  voteCount: number
}

interface MediaDetailsBase extends MediaItem {
  backdropPath: string | null
  popularity: number

  status: string
  genres: Genre[]
  productionCompanies: ProductionCompany[]
}

export interface MovieDetails extends MediaDetailsBase {
  mediaType: 'movie'
}

export interface TvShowDetails extends MediaDetailsBase {
  mediaType: 'tv'
  numberOfEpisodes: number | null
  seasons: TvSeasonSummary[]
}

export type MediaDetails = MovieDetails | TvShowDetails
