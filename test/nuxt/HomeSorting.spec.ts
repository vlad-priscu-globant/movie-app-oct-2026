import { describe, it, expect, afterEach, vi } from 'vitest'
import { mountSuspended, mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'
import { getQuery } from 'h3'
import HomePage from '~/pages/index.vue'
import type { Movie, PaginatedMovies } from '#shared/types/movie'

mockNuxtImport('useSupabaseUser', () => () => ref(null))
mockNuxtImport('useSupabaseClient', () => () => ({ auth: {} }))

const MOVIES_BY_SORT: Record<string, Movie[]> = {
  popular: [{ id: 1, title: 'Dune: Part Two', year: 2024, image: '' }],
  top_rated: [{ id: 2, title: 'The Shawshank Redemption', year: 1994, image: '' }],
  newest: [{ id: 3, title: 'Project Hail Mary', year: 2026, image: '' }],
  oldest: [{ id: 4, title: 'Passage of Venus', year: 1874, image: '' }],
}

describe('Home Page Sorting Integration (index.vue)', () => {
  afterEach(() => {
    clearNuxtData('movies:list')
  })

  it('fetches sorted movies from /api/movies and updates the displayed list on selection change', async () => {
    const requestedSorts: string[] = []

    const unregister = registerEndpoint('/api/movies', (event): PaginatedMovies => {
      const query = getQuery(event)
      const sort = String(query.sort ?? 'popular')
      const page = Number(query.page ?? 1)
      requestedSorts.push(sort)
      return {
        results: MOVIES_BY_SORT[sort] ?? [],
        page,
        totalPages: 10,
        totalResults: 200,
      }
    })

    try {
      const wrapper = await mountSuspended(HomePage)

      await vi.waitFor(() => {
        expect(requestedSorts).toContain('popular')
        expect(wrapper.text()).toContain('Dune: Part Two')
      })

      const select = wrapper.find<HTMLSelectElement>('select#movie-sort')
      expect(select.exists()).toBe(true)

      await select.setValue('top_rated')
      await vi.waitFor(() => {
        expect(requestedSorts).toContain('top_rated')
        expect(wrapper.text()).toContain('The Shawshank Redemption')
        expect(wrapper.text()).not.toContain('Dune: Part Two')
      })

      await select.setValue('newest')
      await vi.waitFor(() => {
        expect(requestedSorts).toContain('newest')
        expect(wrapper.text()).toContain('Project Hail Mary')
      })

      await select.setValue('oldest')
      await vi.waitFor(() => {
        expect(requestedSorts).toContain('oldest')
        expect(wrapper.text()).toContain('Passage of Venus')
      })
    } finally {
      unregister()
    }
  })
})
