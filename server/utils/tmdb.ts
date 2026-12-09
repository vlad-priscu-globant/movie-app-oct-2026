import { z } from 'zod'
import type { H3Event } from 'h3'
import type { Movie, MovieDetail, MovieSort } from '#shared/types/movie'

/**
 * TMDB integration boundary. This is the only module that knows TMDB's URLs,
 * auth scheme and response shape. Handlers only ever see app DTOs.
 */

const tmdbMovieSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  release_date: z.string().nullish(),
  poster_path: z.string().nullish(),
  backdrop_path: z.string().nullish(),
  overview: z.string().nullish(),
  vote_average: z.number().nullish(),
  runtime: z.number().nullish(),
  genres: z.array(z.object({ id: z.number(), name: z.string() })).nullish(),
})

export type TmdbMovie = z.infer<typeof tmdbMovieSchema>

const tmdbMoviePageSchema = z.object({
  results: z.array(tmdbMovieSchema),
})

type TmdbQuery = Record<string, string | number>

/** Upper bound for a single TMDB call, so a slow upstream fails fast instead of hanging the page. */
const TMDB_TIMEOUT_MS = 8000

/** v4 "Read Access Tokens" are JWTs. Anything else is treated as a v3 api_key. */
function isBearerToken(token: string): boolean {
  return token.startsWith('eyJ')
}

async function tmdbGet<T>(event: H3Event, path: string, schema: z.ZodType<T>, query: TmdbQuery = {}): Promise<T> {
  const { tmdb } = useRuntimeConfig(event)

  if (!tmdb.apiToken) {
    console.error('[tmdb] NUXT_TMDB_API_TOKEN is not configured')
    throw createError({ statusCode: 500, statusMessage: 'Movie service is not configured' })
  }

  const useBearer = isBearerToken(tmdb.apiToken)
  const url = new URL(`${tmdb.baseUrl.replace(/\/$/, '')}${path}`)
  url.searchParams.set('language', 'en-US')
  for (const [key, value] of Object.entries(query)) {
    url.searchParams.set(key, String(value))
  }
  if (!useBearer) {
    url.searchParams.set('api_key', tmdb.apiToken)
  }

  let response: Response
  try {
    response = await fetch(url, {
      headers: useBearer ? { Authorization: `Bearer ${tmdb.apiToken}` } : {},
      signal: AbortSignal.timeout(TMDB_TIMEOUT_MS),
    })
  } catch (error) {
    console.error(`[tmdb] network error on ${path}:`, error)
    throw createError({ statusCode: 502, statusMessage: 'Movie service unavailable' })
  }

  if (response.status === 404) {
    throw createError({ statusCode: 404, statusMessage: 'Movie not found' })
  }
  if (!response.ok) {
    console.error(`[tmdb] ${path} responded with ${response.status}`)
    throw createError({ statusCode: 502, statusMessage: 'Movie service unavailable' })
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch (error) {
    console.error(`[tmdb] invalid JSON on ${path}:`, error)
    throw createError({ statusCode: 502, statusMessage: 'Movie service returned invalid data' })
  }

  const parsed = schema.safeParse(payload)
  if (!parsed.success) {
    console.error(`[tmdb] unexpected payload on ${path}:`, z.prettifyError(parsed.error))
    throw createError({ statusCode: 502, statusMessage: 'Movie service returned invalid data' })
  }

  return parsed.data
}

export async function getPopularMovies(event: H3Event, page: number): Promise<Movie[]> {
  const data = await tmdbGet(event, '/movie/popular', tmdbMoviePageSchema, { page })
  return data.results.map(toMovie)
}

export async function getSearchMovies(event: H3Event, query: string, page: number): Promise<Movie[]> {
  const data = await tmdbGet(event, '/search/movie', tmdbMoviePageSchema, {
    query,
    page,
    include_adult: 'false',
  })
  return data.results.map(toMovie)
}

const EARLIEST_CINEMA_DATE = '1874-01-01'
const TOP_RATED_MIN_VOTES = 200

export function buildDiscoverQuery(sort: Exclude<MovieSort, 'popular'>, page: number, today?: string): TmdbQuery {
  const baseQuery: TmdbQuery = {
    page,
    include_adult: 'false',
    include_video: 'false',
  }

  switch (sort) {
    case 'top_rated':
      return {
        ...baseQuery,
        sort_by: 'vote_average.desc',
        'vote_count.gte': TOP_RATED_MIN_VOTES,
      }
    case 'newest':
      return {
        ...baseQuery,
        sort_by: 'primary_release_date.desc',
        'primary_release_date.lte': today ?? new Date().toISOString().slice(0, 10),
      }
    case 'oldest':
      return {
        ...baseQuery,
        sort_by: 'primary_release_date.asc',
        'primary_release_date.gte': EARLIEST_CINEMA_DATE,
      }
  }
}

export async function getMovies(event: H3Event, options: { sort: MovieSort, page: number }): Promise<Movie[]> {
  if (options.sort === 'popular') {
    return getPopularMovies(event, options.page)
  }

  const query = buildDiscoverQuery(options.sort, options.page)
  const data = await tmdbGet(event, '/discover/movie', tmdbMoviePageSchema, query)
  return data.results.map(toMovie)
}

export async function getMovieDetail(event: H3Event, id: number): Promise<MovieDetail> {
  const data = await tmdbGet(event, `/movie/${id}`, tmdbMovieSchema)
  return toMovieDetail(data)
}
