import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PaginationControls from '~/components/PaginationControls.vue'
import { pageQuerySchema } from '#shared/types/movie'
import { clampTotalPages } from '~~/server/utils/tmdb'

describe('PaginationControls.vue', () => {
  describe('1. Rendering & Page Windowing', () => {
    it('does not render navigation when totalPages is 1 or 0', () => {
      const singlePage = mount(PaginationControls, {
        props: { currentPage: 1, totalPages: 1 },
      })
      const zeroPages = mount(PaginationControls, {
        props: { currentPage: 1, totalPages: 0 },
      })

      expect(singlePage.find('nav').exists()).toBe(false)
      expect(zeroPages.find('nav').exists()).toBe(false)
    })

    it('renders all page numbers without ellipsis when totalPages <= 7', () => {
      const wrapper = mount(PaginationControls, {
        props: { currentPage: 2, totalPages: 5 },
      })

      const pages = wrapper.findAll('[data-testid="pagination-page"]').map((btn) => btn.text())
      expect(pages).toEqual(['1', '2', '3', '4', '5'])
      expect(wrapper.findAll('[data-testid="pagination-ellipsis"]')).toHaveLength(0)
    })

    it('renders start window with trailing ellipsis (1 2 3 4 5 ... 500) near page 1', () => {
      const wrapper = mount(PaginationControls, {
        props: { currentPage: 1, totalPages: 500 },
      })

      const pages = wrapper.findAll('[data-testid="pagination-page"]').map((btn) => btn.text())
      expect(pages).toEqual(['1', '2', '3', '4', '5', '500'])
      expect(wrapper.findAll('[data-testid="pagination-ellipsis"]')).toHaveLength(1)
    })

    it('renders centered window with two ellipses (1 ... 9 10 11 ... 500) in the middle', () => {
      const wrapper = mount(PaginationControls, {
        props: { currentPage: 10, totalPages: 500 },
      })

      const pages = wrapper.findAll('[data-testid="pagination-page"]').map((btn) => btn.text())
      expect(pages).toEqual(['1', '9', '10', '11', '500'])
      expect(wrapper.findAll('[data-testid="pagination-ellipsis"]')).toHaveLength(2)
    })

    it('renders end window with leading ellipsis near the last page', () => {
      const wrapper = mount(PaginationControls, {
        props: { currentPage: 499, totalPages: 500 },
      })

      const pages = wrapper.findAll('[data-testid="pagination-page"]').map((btn) => btn.text())
      expect(pages).toEqual(['1', '496', '497', '498', '499', '500'])
      expect(wrapper.findAll('[data-testid="pagination-ellipsis"]')).toHaveLength(1)
    })
  })

  describe('2. Visual Highlighting & Boundary States', () => {
    it('visually highlights only the current page with aria-current="page" and active styling', () => {
      const wrapper = mount(PaginationControls, {
        props: { currentPage: 3, totalPages: 5 },
      })

      const pageButtons = wrapper.findAll('[data-testid="pagination-page"]')
      const activeBtn = pageButtons.find((btn) => btn.text() === '3')
      const inactiveBtn = pageButtons.find((btn) => btn.text() === '2')

      expect(activeBtn?.attributes('aria-current')).toBe('page')
      expect(activeBtn?.classes()).toContain('bg-red-600')
      expect(inactiveBtn?.attributes('aria-current')).toBeUndefined()
      expect(inactiveBtn?.classes()).not.toContain('bg-red-600')
    })

    it('disables Previous and First on page 1, and Next and Last on last page', () => {
      const firstPage = mount(PaginationControls, {
        props: { currentPage: 1, totalPages: 5 },
      })
      expect(firstPage.find('[data-testid="pagination-first"]').attributes('disabled')).toBeDefined()
      expect(firstPage.find('[data-testid="pagination-prev"]').attributes('disabled')).toBeDefined()
      expect(firstPage.find('[data-testid="pagination-next"]').attributes('disabled')).toBeUndefined()
      expect(firstPage.find('[data-testid="pagination-last"]').attributes('disabled')).toBeUndefined()

      const lastPage = mount(PaginationControls, {
        props: { currentPage: 5, totalPages: 5 },
      })
      expect(lastPage.find('[data-testid="pagination-first"]').attributes('disabled')).toBeUndefined()
      expect(lastPage.find('[data-testid="pagination-prev"]').attributes('disabled')).toBeUndefined()
      expect(lastPage.find('[data-testid="pagination-next"]').attributes('disabled')).toBeDefined()
      expect(lastPage.find('[data-testid="pagination-last"]').attributes('disabled')).toBeDefined()
    })
  })

  describe('3. Event Emissions, First/Last & Quick Jump', () => {
    it('emits update:currentPage and pageChange when clicking page numbers, Next, Previous, First, and Last', async () => {
      const wrapper = mount(PaginationControls, {
        props: { currentPage: 2, totalPages: 5 },
      })

      const page4 = wrapper.findAll('[data-testid="pagination-page"]').find((btn) => btn.text() === '4')
      await page4?.trigger('click')
      await wrapper.find('[data-testid="pagination-next"]').trigger('click')
      await wrapper.find('[data-testid="pagination-prev"]').trigger('click')
      await wrapper.find('[data-testid="pagination-first"]').trigger('click')
      await wrapper.find('[data-testid="pagination-last"]').trigger('click')

      expect(wrapper.emitted('pageChange')).toEqual([[4], [3], [1], [1], [5]])
      expect(wrapper.emitted('update:currentPage')).toEqual([[4], [3], [1], [1], [5]])
    })

    it('renders page status indicator and jumps to a valid page via quick-jump form when totalPages > 7', async () => {
      const wrapper = mount(PaginationControls, {
        props: { currentPage: 3, totalPages: 120 },
      })

      expect(wrapper.find('[data-testid="pagination-status"]').text()).toContain('Pagina 3 din 120')

      const jumpInput = wrapper.find('[data-testid="pagination-jump-input"]')
      await jumpInput.setValue('42')
      await wrapper.find('[data-testid="pagination-jump-form"]').trigger('submit')

      expect(wrapper.emitted('pageChange')).toEqual([[42]])
      expect(wrapper.emitted('update:currentPage')).toEqual([[42]])
    })

    it('marks quick-jump input invalid and blocks emission for out-of-range page numbers', async () => {
      const wrapper = mount(PaginationControls, {
        props: { currentPage: 3, totalPages: 50 },
      })

      const jumpInput = wrapper.find('[data-testid="pagination-jump-input"]')
      await jumpInput.setValue('999')
      await wrapper.find('[data-testid="pagination-jump-form"]').trigger('submit')

      expect(wrapper.emitted('pageChange')).toBeUndefined()
      expect(jumpInput.attributes('aria-invalid')).toBe('true')
    })

    it('does not emit events when clicking the active page or when disabled', async () => {
      const activeWrapper = mount(PaginationControls, {
        props: { currentPage: 2, totalPages: 5 },
      })
      const page2 = activeWrapper.findAll('[data-testid="pagination-page"]').find((btn) => btn.text() === '2')
      await page2?.trigger('click')
      expect(activeWrapper.emitted('pageChange')).toBeUndefined()

      const disabledWrapper = mount(PaginationControls, {
        props: { currentPage: 2, totalPages: 5, disabled: true },
      })
      const page3 = disabledWrapper.findAll('[data-testid="pagination-page"]').find((btn) => btn.text() === '3')
      await page3?.trigger('click')
      expect(disabledWrapper.emitted('pageChange')).toBeUndefined()
    })
  })
})

describe('Pagination Schema & TMDB Page Clamping', () => {
  it('defaults omitted page query to 1 and rejects out-of-range pages', () => {
    expect(pageQuerySchema.parse({})).toEqual({ page: 1 })
    expect(pageQuerySchema.parse({ page: '12' })).toEqual({ page: 12 })
    expect(pageQuerySchema.safeParse({ page: '0' }).success).toBe(false)
    expect(pageQuerySchema.safeParse({ page: '501' }).success).toBe(false)
  })

  it('clamps TMDB total_pages at 500', () => {
    expect(clampTotalPages(48210)).toBe(500)
    expect(clampTotalPages(14)).toBe(14)
    expect(clampTotalPages(-3)).toBe(0)
  })
})
