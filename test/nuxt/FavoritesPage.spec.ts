import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mountSuspended, mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'
import { createError } from 'h3'
import FavoritesPage from '~/pages/favorites.vue'
import type { Movie } from '#shared/types/movie'

const mockMovies: Movie[] = [
  { id: 101, title: 'Inception', year: 2010, image: 'https://image.tmdb.org/t/p/w500/inception.jpg' },
  { id: 102, title: 'Interstellar', year: 2014, image: 'https://image.tmdb.org/t/p/w500/interstellar.jpg' },
]

// The real useAuth needs a configured Supabase client; the page only needs a logged-in user.
mockNuxtImport('useAuth', () => () => ({
  isAuthenticated: computed(() => true),
  username: computed(() => 'daniel'),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
}))

type Responder = () => Movie[] | Promise<Movie[]>
let respond: Responder = () => []
registerEndpoint('/api/favorites', () => respond())

async function settle(): Promise<void> {
  for (let i = 0; i < 5; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
}

describe('favorites page (MO2-4)', () => {
  beforeEach(() => {
    clearNuxtData(FAVORITES_KEY)
  })

  it('shows the movies in a grid when the request succeeds', async () => {
    respond = () => mockMovies
    const wrapper = await mountSuspended(FavoritesPage)
    await settle()

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(wrapper.findAll('h3').map((el) => el.text())).toEqual(['Inception', 'Interstellar'])
  })

  it('shows the empty state when the user has no favorites', async () => {
    respond = () => []
    const wrapper = await mountSuspended(FavoritesPage)
    await settle()

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Nu ai adăugat încă niciun film la favorite')
  })

  it('shows the error panel with a retry button when the request fails, and retry recovers', async () => {
    respond = () => {
      throw createError({ statusCode: 502, statusMessage: 'Failed to load favorite movie details' })
    }
    const wrapper = await mountSuspended(FavoritesPage)
    await settle()

    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(wrapper.find('[role="alert"]').text()).toContain('Eroare la încărcarea listei de favorite')

    respond = () => mockMovies
    await wrapper.find('[role="alert"] button').trigger('click')
    await settle()

    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.findAll('h3')).toHaveLength(2)
  })

  it('shows the spinner only while the request is in flight', async () => {
    respond = () => mockMovies
    const wrapper = await mountSuspended(FavoritesPage)
    await settle()
    expect(wrapper.find('[role="status"]').exists()).toBe(false)

    // Make the next request hang until we release it, then trigger a refetch.
    let release: () => void = () => {}
    respond = () => new Promise<Movie[]>((resolve) => {
      release = () => resolve(mockMovies)
    })
    const { refresh } = useFavorites()
    const inFlight = refresh()
    await settle()
    expect(wrapper.find('[role="status"]').exists()).toBe(true)

    release()
    await inFlight
    await settle()
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(wrapper.findAll('h3')).toHaveLength(2)
  })
})
