import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import AppHeader from '~/components/AppHeader.vue'

const navigateToMock = vi.hoisted(() => vi.fn())
mockNuxtImport('navigateTo', () => navigateToMock)

describe('AppHeader movie search', () => {
  afterEach(() => {
    clearNuxtState('movie-search-query')
    vi.useRealTimers()
    navigateToMock.mockReset()
  })

  it('debounces eligible input and does not search for one or two characters', async () => {
    const wrapper = await mountSuspended(AppHeader, { props: { username: null } })
    const input = wrapper.find<HTMLInputElement>('input[type="search"]')
    vi.useFakeTimers()

    await input.setValue('ab')
    expect(navigateToMock).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(500)
    expect(navigateToMock).toHaveBeenCalledTimes(1)

    navigateToMock.mockReset()
    await input.setValue('Star ')
    await vi.advanceTimersByTimeAsync(300)
    await input.setValue('Star Wars')
    await vi.advanceTimersByTimeAsync(399)
    expect(navigateToMock).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(navigateToMock).toHaveBeenCalledOnce()
    expect(navigateToMock).toHaveBeenCalledWith(
      { path: '/', query: { q: 'Star Wars' } },
      { replace: true },
    )

    wrapper.unmount()
  })

  it('submits an eligible query immediately and cancels its pending debounce', async () => {
    const wrapper = await mountSuspended(AppHeader, { props: { username: null } })
    const input = wrapper.find<HTMLInputElement>('input[type="search"]')
    vi.useFakeTimers()

    await input.setValue('Alien')
    await wrapper.find('form').trigger('submit')

    expect(navigateToMock).toHaveBeenCalledOnce()
    expect(navigateToMock).toHaveBeenCalledWith(
      { path: '/', query: { q: 'Alien' } },
      { replace: false },
    )

    await vi.advanceTimersByTimeAsync(500)
    expect(navigateToMock).toHaveBeenCalledOnce()

    wrapper.unmount()
  })
})
