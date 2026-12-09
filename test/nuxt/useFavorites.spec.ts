import { describe, it, expect, beforeEach, vi } from 'vitest'
import { computed } from 'vue'
import { mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'
import type { Movie } from '#shared/types/movie'

mockNuxtImport('useAuth', () => () => ({ isAuthenticated: computed(() => true) }))

const inception: Movie = { id: 101, title: 'Inception', year: 2010, image: '' }
const matrix: Movie = { id: 202, title: 'The Matrix', year: 1999, image: '' }

const listHandler = vi.fn<() => Movie[]>()
const addHandler = vi.fn<() => Movie>()
const removeHandler = vi.fn<() => null>()

registerEndpoint('/api/favorites', { method: 'GET', handler: () => listHandler() })
registerEndpoint('/api/favorites', { method: 'POST', handler: () => addHandler() })
registerEndpoint(`/api/favorites/${inception.id}`, { method: 'DELETE', handler: () => removeHandler() })
registerEndpoint(`/api/favorites/${matrix.id}`, { method: 'DELETE', handler: () => removeHandler() })

async function setup(initial: Movie[]) {
  listHandler.mockReturnValue(initial)
  const favorites = useFavorites()
  await favorites.refresh()
  return favorites
}

function httpError(statusCode: number) {
  return () => {
    throw createError({ statusCode })
  }
}

describe('useFavorites', () => {
  beforeEach(() => {
    clearNuxtData(FAVORITES_KEY)
    listHandler.mockReset()
    addHandler.mockReset().mockReturnValue(inception)
    removeHandler.mockReset().mockReturnValue(null)
  })

  it('marks a movie as favorite instantly, before the server answers', async () => {
    const { isFavorite, toggleFavorite } = await setup([])

    const request = toggleFavorite(inception)
    expect(isFavorite(inception.id)).toBe(true)

    await request
    expect(isFavorite(inception.id)).toBe(true)
    expect(addHandler).toHaveBeenCalledTimes(1)
  })

  it('removes a favorite instantly, before the server answers', async () => {
    const { favorites, isFavorite, toggleFavorite } = await setup([inception, matrix])

    const request = toggleFavorite(inception)
    expect(isFavorite(inception.id)).toBe(false)

    await request
    expect(favorites.value.map((movie) => movie.id)).toEqual([matrix.id])
    expect(removeHandler).toHaveBeenCalledTimes(1)
  })

  it('rolls back an add when the server fails', async () => {
    addHandler.mockImplementation(httpError(500))
    const { isFavorite, toggleFavorite } = await setup([])

    await expect(toggleFavorite(inception)).rejects.toThrow()
    expect(isFavorite(inception.id)).toBe(false)
  })

  it('rolls back a remove to the same position when the server fails', async () => {
    removeHandler.mockImplementation(httpError(500))
    const { favorites, toggleFavorite } = await setup([matrix, inception])

    await expect(toggleFavorite(inception)).rejects.toThrow()
    expect(favorites.value.map((movie) => movie.id)).toEqual([matrix.id, inception.id])
  })

  it('treats 409 on add as success, since the movie is already saved', async () => {
    addHandler.mockImplementation(httpError(409))
    const { isFavorite, toggleFavorite } = await setup([])

    await expect(toggleFavorite(inception)).resolves.toBeUndefined()
    expect(isFavorite(inception.id)).toBe(true)
  })

  it('treats 404 on remove as success, since the movie is already gone', async () => {
    removeHandler.mockImplementation(httpError(404))
    const { isFavorite, toggleFavorite } = await setup([inception])

    await expect(toggleFavorite(inception)).resolves.toBeUndefined()
    expect(isFavorite(inception.id)).toBe(false)
  })

  it('ignores repeated clicks while a request for the same movie is running', async () => {
    const { isFavorite, isPending, toggleFavorite } = await setup([])

    const firstRequest = toggleFavorite(inception)
    expect(isPending(inception.id)).toBe(true)

    await Promise.all([firstRequest, toggleFavorite(inception)])

    expect(isPending(inception.id)).toBe(false)
    expect(addHandler).toHaveBeenCalledTimes(1)
    expect(isFavorite(inception.id)).toBe(true)
  })
})
