import type { ComputedRef, Ref } from 'vue'
import { z } from 'zod'
import type { AsyncDataRequestStatus } from '#app'
import type { Movie } from '#shared/types/movie'

export const FAVORITES_KEY = 'favorites'
const FAVORITES_PENDING_KEY = 'favorites:pending'

const fetchErrorStatusSchema = z.object({ statusCode: z.number() })

/** Client-side safety net: stop showing the spinner if the API never answers. */
const FAVORITES_TIMEOUT_MS = 15000

interface UseFavorites {
  favorites: Ref<Movie[]>
  status: Ref<AsyncDataRequestStatus>
  errorMessage: ComputedRef<string | null>
  refresh: () => Promise<void>
  whenReady: () => Promise<void>
  isFavorite: (movieId: number) => boolean
  isPending: (movieId: number) => boolean
  toggleFavorite: (movie: Movie) => Promise<void>
}

/**
 * Favourites state shared under one `useFetch` key. `favoriteIds` is derived
 * (computed) instead of a mutated `Set`, which avoids the reactivity gotcha
 * documented in `.agents/memory/gotchas.md`.
 *
 * `toggleFavorite` is optimistic: local state flips first so the UI updates
 * instantly, then the API call runs and the change is rolled back if it fails.
 */
export function useFavorites(): UseFavorites {
  const { isAuthenticated } = useAuth()

  const asyncData = useFetch<Movie[]>('/api/favorites', {
    key: FAVORITES_KEY,
    default: () => [],
    immediate: isAuthenticated.value,
    timeout: FAVORITES_TIMEOUT_MS,
  })
  const { data, status, error, refresh } = asyncData
  const whenReady = async (): Promise<void> => {
    await asyncData
  }

  watch(isAuthenticated, (authenticated) => {
    if (!authenticated) {
      data.value = []
    } else if (status.value === 'idle') {
      // `immediate` is only read once; load the list if the user logged in after this ran.
      void refresh()
    }
  })

  const favoriteIds = computed(() => new Set(data.value.map((movie) => movie.id)))
  const errorMessage = computed(() => (error.value ? 'Eroare la încărcarea listei de favorite' : null))

  const isFavorite = (movieId: number): boolean => favoriteIds.value.has(movieId)

  // Movie ids with a request in flight, so repeated clicks don't send duplicate requests.
  const pendingIds = useState<number[]>(FAVORITES_PENDING_KEY, () => [])
  const isPending = (movieId: number): boolean => pendingIds.value.includes(movieId)

  async function toggleFavorite(movie: Movie): Promise<void> {
    if (pendingIds.value.includes(movie.id)) return

    const wasFavorite = isFavorite(movie.id)
    const previousIndex = data.value.findIndex((favorite) => favorite.id === movie.id)
    const { id, title, year, image } = movie
    const summary = movieSummary(id, title, year, image)

    data.value = wasFavorite
      ? data.value.filter((favorite) => favorite.id !== id)
      : [summary, ...data.value]
    pendingIds.value = [...pendingIds.value, id]

    try {
      if (wasFavorite) {
        await removeFavoriteOnServer(id)
      } else {
        await addFavoriteOnServer(summary)
      }
    } catch (error) {
      data.value = wasFavorite
        ? insertAt(data.value, summary, previousIndex)
        : data.value.filter((favorite) => favorite.id !== id)
      throw error
    } finally {
      pendingIds.value = pendingIds.value.filter((pendingId) => pendingId !== id)
    }
  }

  return { favorites: data, status, errorMessage, refresh, whenReady, isFavorite, isPending, toggleFavorite }
}

function movieSummary(id: number, title: string, year: number | null, image: string): Movie {
  return { id, title, year, image }
}

/** 409 means the movie is already saved, which is the state we wanted. */
async function addFavoriteOnServer(movie: Movie): Promise<void> {
  try {
    await $fetch('/api/favorites', { method: 'POST', body: movie })
  } catch (error) {
    if (!hasStatusCode(error, 409)) throw error
  }
}

/** 404 means the movie is already gone, which is the state we wanted. */
async function removeFavoriteOnServer(movieId: number): Promise<void> {
  try {
    await $fetch(`/api/favorites/${movieId}`, { method: 'DELETE' })
  } catch (error) {
    if (!hasStatusCode(error, 404)) throw error
  }
}

function hasStatusCode(error: unknown, statusCode: number): boolean {
  const parsed = fetchErrorStatusSchema.safeParse(error)
  return parsed.success && parsed.data.statusCode === statusCode
}

function insertAt(movies: Movie[], movie: Movie, index: number): Movie[] {
  if (movies.some((existing) => existing.id === movie.id)) return movies
  const position = index < 0 ? 0 : Math.min(index, movies.length)
  return [...movies.slice(0, position), movie, ...movies.slice(position)]
}
