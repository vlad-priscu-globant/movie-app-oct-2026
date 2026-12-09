import { describe, it, expect, beforeEach, vi } from 'vitest'
import { computed } from 'vue'
import { mountSuspended, mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'
import AppHeader from '~/components/AppHeader.vue'
import DefaultLayout from '~/layouts/default.vue'
import type { Movie } from '#shared/types/movie'

const inception: Movie = { id: 101, title: 'Inception', year: 2010, image: '' }
const matrix: Movie = { id: 202, title: 'The Matrix', year: 1999, image: '' }

// The real useAuth needs a configured Supabase client; the layout only needs a logged-in user.
mockNuxtImport('useAuth', () => () => ({
  isAuthenticated: computed(() => true),
  username: computed(() => 'daniel'),
  email: computed(() => 'daniel@example.com'),
  avatarUrl: computed(() => null),
  logout: vi.fn(),
}))

const listHandler = vi.fn<() => Movie[]>()
registerEndpoint('/api/favorites', { method: 'GET', handler: () => listHandler() })
registerEndpoint('/api/favorites', { method: 'POST', handler: () => inception })
registerEndpoint(`/api/favorites/${inception.id}`, { method: 'DELETE', handler: () => null })

async function settle(): Promise<void> {
  for (let i = 0; i < 5; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
}

describe('favorites count in the header (MO2-12)', () => {
  describe('AppHeader.vue', () => {
    it('shows the count next to the Favorites link', async () => {
      const wrapper = await mountSuspended(AppHeader, { props: { username: 'daniel', favoritesCount: 3 } })

      expect(wrapper.find('[data-testid="favorites-link"]').text()).toContain('Favorite')
      expect(wrapper.find('[data-testid="favorites-count"]').text()).toContain('(3)')
    })

    it('hides the count while it is unknown, instead of showing a wrong (0)', async () => {
      const wrapper = await mountSuspended(AppHeader, { props: { username: 'daniel', favoritesCount: null } })

      expect(wrapper.find('[data-testid="favorites-link"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="favorites-count"]').exists()).toBe(false)
    })

    it('does not show the Favorites link for guests', async () => {
      const wrapper = await mountSuspended(AppHeader, { props: { username: null, favoritesCount: 3 } })

      expect(wrapper.find('[data-testid="favorites-link"]').exists()).toBe(false)
    })
  })

  describe('default layout', () => {
    beforeEach(() => {
      clearNuxtData(FAVORITES_KEY)
      listHandler.mockReset()
    })

    it('shows how many favorites the user has once the list loads', async () => {
      listHandler.mockReturnValue([inception, matrix])
      const wrapper = await mountSuspended(DefaultLayout)
      await settle()

      expect(wrapper.find('[data-testid="favorites-count"]').text()).toContain('(2)')
    })

    it('updates the count instantly when a favorite is added or removed elsewhere', async () => {
      listHandler.mockReturnValue([matrix])
      const wrapper = await mountSuspended(DefaultLayout)
      await settle()
      expect(wrapper.find('[data-testid="favorites-count"]').text()).toContain('(1)')

      // Same composable the movie details page uses, so this is what its star button does.
      const { toggleFavorite } = useFavorites()

      const adding = toggleFavorite(inception)
      await nextTick()
      expect(wrapper.find('[data-testid="favorites-count"]').text()).toContain('(2)')
      await adding

      const removing = toggleFavorite(inception)
      await nextTick()
      expect(wrapper.find('[data-testid="favorites-count"]').text()).toContain('(1)')
      await removing
    })
  })
})
