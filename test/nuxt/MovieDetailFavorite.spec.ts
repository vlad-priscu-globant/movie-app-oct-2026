import { describe, it, expect, vi, beforeEach } from 'vitest'
import { computed, ref } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import type { Movie, MovieDetail } from '#shared/types/movie'
import MovieDetailPage from '~/pages/movie/[id].vue'

const mockMovieDetail: MovieDetail = {
  id: 550,
  title: 'Fight Club',
  year: 1999,
  image: 'https://image.tmdb.org/t/p/w500/fight-club.jpg',
  backdropImage: 'https://image.tmdb.org/t/p/w1280/fight-club-bg.jpg',
  overview: 'An insomniac office worker and a soap maker form an underground fight club.',
  runtime: 139,
  voteAverage: 8.4,
  genres: ['Drama'],
}

const { mockToggleImpl } = vi.hoisted(() => ({
  mockToggleImpl: vi.fn<(movie: Movie) => Promise<void>>(),
}))

const reactiveFavorites = ref<Movie[]>([])
const reactivePendingIds = ref<number[]>([])

mockNuxtImport('useRoute', () => () => ({
  params: { id: String(mockMovieDetail.id) },
  fullPath: `/movie/${mockMovieDetail.id}`,
  query: {},
}))

mockNuxtImport('useAuth', () => () => ({
  isAuthenticated: computed(() => true),
  username: computed(() => 'tester'),
  email: computed(() => 'tester@example.com'),
  avatarUrl: computed(() => null),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  requestPasswordReset: vi.fn(),
  updatePassword: vi.fn(),
}))

mockNuxtImport('useFetch', () => () => ({
  data: ref<MovieDetail | null>(mockMovieDetail),
  status: ref<'success'>('success'),
  error: ref(null),
  refresh: vi.fn(),
}))

mockNuxtImport('useFavorites', () => () => ({
  favorites: reactiveFavorites,
  status: ref<'success'>('success'),
  errorMessage: computed(() => null),
  refresh: vi.fn(),
  whenReady: vi.fn(),
  isFavorite: (movieId: number) => reactiveFavorites.value.some(m => m.id === movieId),
  isPending: (movieId: number) => reactivePendingIds.value.includes(movieId),
  toggleFavorite: async (movie: Movie) => {
    if (reactivePendingIds.value.includes(movie.id)) return
    reactivePendingIds.value = [...reactivePendingIds.value, movie.id]
    try {
      await mockToggleImpl(movie)
    } finally {
      reactivePendingIds.value = reactivePendingIds.value.filter(id => id !== movie.id)
    }
  },
}))

describe('Movie detail favorite button pending state', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    reactiveFavorites.value = []
    reactivePendingIds.value = []
  })

  it('blocks rapid clicks while pending, shows loading feedback, and re-enables with updated status', async () => {
    const deferred: { resolve: (() => void) | null } = { resolve: null }
    mockToggleImpl.mockImplementationOnce(async (movie: Movie) => {
      await new Promise<void>((resolve) => {
        deferred.resolve = () => {
          reactiveFavorites.value = [movie]
          resolve()
        }
      })
    })

    const wrapper = await mountSuspended(MovieDetailPage)
    const favButton = wrapper.find('button[type="button"]')

    expect(favButton.attributes('disabled')).toBeUndefined()
    expect(favButton.attributes('aria-pressed')).toBe('false')
    expect(favButton.classes()).toContain('disabled:pointer-events-none')
    expect(favButton.classes()).toContain('disabled:opacity-50')

    await favButton.trigger('click')
    await favButton.trigger('click')

    expect(mockToggleImpl).toHaveBeenCalledTimes(1)
    expect(favButton.attributes('disabled')).toBeDefined()
    expect(favButton.attributes('aria-busy')).toBe('true')
    expect(favButton.find('.animate-spin').exists()).toBe(true)

    deferred.resolve?.()
    await flushPromises()

    expect(favButton.attributes('disabled')).toBeUndefined()
    expect(favButton.attributes('aria-busy')).toBe('false')
    expect(favButton.attributes('aria-pressed')).toBe('true')
    expect(favButton.find('.animate-spin').exists()).toBe(false)
    expect(favButton.text()).toContain('Șterge din Favorite')
  })

  it('re-enables the button and displays an error when toggleFavorite fails', async () => {
    mockToggleImpl.mockRejectedValueOnce(new Error('Network error'))

    const wrapper = await mountSuspended(MovieDetailPage)
    const favButton = wrapper.find('button[type="button"]')

    await favButton.trigger('click')
    await flushPromises()

    expect(favButton.attributes('disabled')).toBeUndefined()
    expect(favButton.attributes('aria-busy')).toBe('false')
    expect(favButton.attributes('aria-pressed')).toBe('false')
    expect(wrapper.text()).toContain('Nu am putut actualiza lista de favorite')
  })
})
