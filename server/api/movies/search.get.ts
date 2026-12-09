import { z } from 'zod'
import type { Movie } from '#shared/types/movie'

const searchMoviesQuerySchema = z.object({
  q: z.string().trim().min(3).max(200),
  page: z.coerce.number().int().min(1).max(500).default(1),
})

export default defineCachedEventHandler(
  async (event): Promise<Movie[]> => {
    const { q, page } = await getValidatedQuery(event, (query) => searchMoviesQuerySchema.parse(query))
    return getSearchMovies(event, q, page)
  },
  {
    name: 'tmdb-movie-search',
    maxAge: 60 * 10,
    getKey: (event) => {
      const parsed = searchMoviesQuerySchema.safeParse(getQuery(event))
      if (!parsed.success) {
        return `invalid-${String(getQuery(event).q ?? '')}`
      }
      return `${parsed.data.q.toLowerCase()}-${parsed.data.page}`
    },
  },
)
