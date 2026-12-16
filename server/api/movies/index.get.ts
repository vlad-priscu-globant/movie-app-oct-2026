import { z } from 'zod'
import { MAX_MOVIE_PAGE, movieSortSchema } from '#shared/types/movie'
import type { PaginatedMovies } from '#shared/types/movie'

export const moviesQuerySchema = z.object({
  sort: movieSortSchema.default('popular'),
  page: z.coerce.number().int().min(1).max(MAX_MOVIE_PAGE).default(1),
})

export default defineCachedEventHandler(
  async (event): Promise<PaginatedMovies> => {
    const { sort, page } = await getValidatedQuery(event, (query) => moviesQuerySchema.parse(query))
    return getMovies(event, { sort, page })
  },
  {
    name: 'tmdb-movies',
    maxAge: 60 * 10,
    getKey: (event) => {
      const query = getQuery(event)
      const parsed = moviesQuerySchema.safeParse(query)
      if (!parsed.success) {
        return `invalid-${String(query.sort ?? '')}-${String(query.page ?? '')}`
      }
      return `${parsed.data.sort}-${parsed.data.page}`
    },
  },
)
