import { describe, it, expect, afterEach, vi } from 'vitest'
import { mountSuspended, mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'
import { getQuery } from 'h3'
import HomePage from '~/pages/index.vue'
import type { PaginatedMovies } from '#shared/types/movie'

mockNuxtImport('useSupabaseUser', () => () => ref(null))
mockNuxtImport('useSupabaseClient', () => () => ({ auth: {} }))

const CATALOG: Record<string, Record<number, PaginatedMovies>> = {
  popular: {
    1: {
      page: 1,
      totalPages: 10,
      totalResults: 200,
      results: [{ id: 101, title: 'Dune: Part Two', year: 2024, image: '' }],
    },
    2: {
      page: 2,
      totalPages: 10,
      totalResults: 200,
      results: [{ id: 102, title: 'Oppenheimer', year: 2023, image: '' }],
    },
    3: {
      page: 3,
      totalPages: 10,
      totalResults: 200,
      results: [{ id: 103, title: 'Interstellar', year: 2014, image: '' }],
    },
  },
  top_rated: {
    1: {
      page: 1,
      totalPages: 10,
      totalResults: 200,
      results: [{ id: 201, title: 'The Shawshank Redemption', year: 1994, image: '' }],
    },
  },
}

describe('Home Page Pagination & Sorting Integration (index.vue)', () => {
  afterEach(async () => {
    clearNuxtData('movies:list')
    await navigateTo({ path: '/', query: {} })
  })

  it('navigates pages, highlights the active page, and resets to page 1 when changing sort order', async () => {
    const requests: Array<{ sort: string, page: number }> = []

    const unregister = registerEndpoint('/api/movies', (event): PaginatedMovies => {
      const query = getQuery(event)
      const sort = String(query.sort ?? 'popular')
      const page = Number(query.page ?? 1)
      requests.push({ sort, page })
      return CATALOG[sort]?.[page] ?? { page, totalPages: 10, totalResults: 200, results: [] }
    })

    try {
      const wrapper = await mountSuspended(HomePage)

      await vi.waitFor(() => {
        expect(requests).toContainEqual({ sort: 'popular', page: 1 })
        expect(wrapper.text()).toContain('Dune: Part Two')
      })

      expect(wrapper.find('[data-testid="pagination-page"][aria-current="page"]').text()).toBe('1')

      const page2Btn = wrapper.findAll('[data-testid="pagination-page"]').find((btn) => btn.text() === '2')
      await page2Btn?.trigger('click')

      await vi.waitFor(() => {
        expect(requests).toContainEqual({ sort: 'popular', page: 2 })
        expect(wrapper.text()).toContain('Oppenheimer')
        expect(wrapper.text()).not.toContain('Dune: Part Two')
        expect(wrapper.find('[data-testid="pagination-page"][aria-current="page"]').text()).toBe('2')
      })

      await wrapper.find('[data-testid="pagination-next"]').trigger('click')

      await vi.waitFor(() => {
        expect(requests).toContainEqual({ sort: 'popular', page: 3 })
        expect(wrapper.text()).toContain('Interstellar')
        expect(wrapper.find('[data-testid="pagination-page"][aria-current="page"]').text()).toBe('3')
      })

      const sortSelect = wrapper.find<HTMLSelectElement>('select#movie-sort')
      await sortSelect.setValue('top_rated')

      await vi.waitFor(() => {
        expect(requests).toContainEqual({ sort: 'top_rated', page: 1 })
        expect(wrapper.text()).toContain('The Shawshank Redemption')
        expect(wrapper.find('[data-testid="pagination-page"][aria-current="page"]').text()).toBe('1')
      })
    } finally {
      unregister()
    }
  })
})
