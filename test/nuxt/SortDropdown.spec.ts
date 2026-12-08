import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SortDropdown from '~/components/SortDropdown.vue'
import { movieSortSchema } from '#shared/types/movie'
import type { SortOption } from '#shared/types/movie'
import { buildDiscoverQuery } from '~~/server/utils/tmdb'

describe('SortDropdown.vue', () => {
  describe('1. Props Rendering & Defaults', () => {
    it('renders default Romanian sort options and binds initial modelValue', () => {
      const wrapper = mount(SortDropdown, {
        props: {
          modelValue: 'popular',
        },
      })

      const select = wrapper.find<HTMLSelectElement>('select#movie-sort')
      expect(select.exists()).toBe(true)
      expect(select.element.value).toBe('popular')

      const options = wrapper.findAll('option')
      expect(options.map((opt) => ({ value: opt.attributes('value'), label: opt.text() }))).toEqual([
        { value: 'popular', label: 'Populare' },
        { value: 'top_rated', label: 'Cele mai apreciate' },
        { value: 'newest', label: 'Cele mai noi' },
        { value: 'oldest', label: 'Cele mai vechi' },
      ])
    })

    it('renders custom options when provided', () => {
      const customOptions: SortOption[] = [
        { value: 'top_rated', label: 'Top Rated' },
        { value: 'newest', label: 'Newest' },
      ]

      const wrapper = mount(SortDropdown, {
        props: {
          modelValue: 'top_rated',
          options: customOptions,
        },
      })

      const options = wrapper.findAll('option')
      expect(options).toHaveLength(2)
      expect(options[0]?.text()).toBe('Top Rated')
      expect(options[1]?.text()).toBe('Newest')
    })

    it('disables the select element when disabled prop is true', () => {
      const wrapper = mount(SortDropdown, {
        props: {
          modelValue: 'popular',
          disabled: true,
        },
      })

      const select = wrapper.find('select#movie-sort')
      expect(select.attributes('disabled')).toBeDefined()
    })
  })

  describe('2. Two-Way Data Binding & Validation', () => {
    it('emits update:modelValue when user selects Top Rated, Newest, or Oldest', async () => {
      const wrapper = mount(SortDropdown, {
        props: {
          modelValue: 'popular',
        },
      })

      const select = wrapper.find('select#movie-sort')

      await select.setValue('top_rated')
      await select.setValue('newest')
      await select.setValue('oldest')

      expect(wrapper.emitted('update:modelValue')).toEqual([
        ['top_rated'],
        ['newest'],
        ['oldest'],
      ])
    })

    it('does not emit update:modelValue for an invalid sort value', async () => {
      const wrapper = mount(SortDropdown, {
        props: {
          modelValue: 'popular',
        },
      })

      const select = wrapper.find<HTMLSelectElement>('select#movie-sort')
      const bogusOption = document.createElement('option')
      bogusOption.value = 'invalid_sort'
      select.element.appendChild(bogusOption)

      select.element.value = 'invalid_sort'
      await select.trigger('change')

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })
  })
})

describe('TMDB Sort Schema & Discover Query Builder', () => {
  it('validates allowed sort values and rejects unknown values', () => {
    expect(movieSortSchema.safeParse('popular').success).toBe(true)
    expect(movieSortSchema.safeParse('top_rated').success).toBe(true)
    expect(movieSortSchema.safeParse('newest').success).toBe(true)
    expect(movieSortSchema.safeParse('oldest').success).toBe(true)
    expect(movieSortSchema.safeParse('random').success).toBe(false)
  })

  it('builds top_rated discover query with vote_average.desc and vote threshold', () => {
    expect(buildDiscoverQuery('top_rated', 1)).toEqual({
      page: 1,
      include_adult: 'false',
      include_video: 'false',
      sort_by: 'vote_average.desc',
      'vote_count.gte': 200,
    })
  })

  it('builds newest discover query capped at today release date', () => {
    expect(buildDiscoverQuery('newest', 1, '2026-12-08')).toEqual({
      page: 1,
      include_adult: 'false',
      include_video: 'false',
      sort_by: 'primary_release_date.desc',
      'primary_release_date.lte': '2026-12-08',
    })
  })

  it('builds oldest discover query starting from earliest cinema date', () => {
    expect(buildDiscoverQuery('oldest', 2)).toEqual({
      page: 2,
      include_adult: 'false',
      include_video: 'false',
      sort_by: 'primary_release_date.asc',
      'primary_release_date.gte': '1874-01-01',
    })
  })
})
