<script setup lang="ts">
import { pageQuerySchema } from '#shared/types/movie'
import type { Movie, MovieSort, PaginatedMovies } from '#shared/types/movie'

useSeoMeta({
  title: 'Filme populare | MovieApp',
  description: 'Descoperă cele mai populare filme ale momentului.',
})

const route = useRoute()
const { isAuthenticated } = useAuth()
const { isFavorite, toggleFavorite } = useFavorites()

function parseRoutePage(rawPage: unknown): number {
  const candidate = Array.isArray(rawPage) ? rawPage[0] : rawPage
  const parsed = pageQuerySchema.safeParse({ page: candidate })
  return parsed.success ? parsed.data.page : 1
}

const selectedSort = ref<MovieSort>('popular')
const currentPage = ref<number>(parseRoutePage(route.query.page))

watch(() => route.query.page, (newPage) => {
  const parsed = parseRoutePage(newPage)
  if (parsed !== currentPage.value) {
    currentPage.value = parsed
  }
})

const { data: moviePage, status, error, refresh } = await useFetch<PaginatedMovies>('/api/movies', {
  key: 'movies:list',
  query: { sort: selectedSort, page: currentPage },
  default: () => ({ results: [], page: 1, totalPages: 0, totalResults: 0 }),
})

const movies = computed(() => moviePage.value.results)
const totalPages = computed(() => moviePage.value.totalPages)

const searchQuery = ref('')
const favoriteActionError = ref('')

const filteredMovies = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return query ? movies.value.filter((movie) => movie.title.toLowerCase().includes(query)) : movies.value
})

async function handleSortChange(newSort: MovieSort): Promise<void> {
  selectedSort.value = newSort
  if (currentPage.value !== 1) {
    currentPage.value = 1
    const nextQuery = { ...route.query }
    delete nextQuery.page
    await navigateTo({ query: nextQuery })
  }
}

async function handlePageChange(page: number): Promise<void> {
  currentPage.value = page
  const nextQuery = { ...route.query }
  if (page <= 1) {
    delete nextQuery.page
  } else {
    nextQuery.page = String(page)
  }
  await navigateTo({ query: nextQuery })
}

async function handleSelectMovie(movie: Movie): Promise<void> {
  await navigateTo(`/movie/${movie.id}`)
}

async function handleToggleFavorite(movie: Movie): Promise<void> {
  if (!isAuthenticated.value) {
    await navigateTo({ path: '/login', query: { redirect: '/' } })
    return
  }

  favoriteActionError.value = ''
  try {
    await toggleFavorite(movie)
  } catch {
    favoriteActionError.value = 'Nu am putut actualiza lista de favorite. Încearcă din nou.'
  }
}
</script>

<template>
  <div>
    <div class="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <SearchBar v-model="searchQuery" placeholder="Filtrează filme după titlu..." />
      <SortDropdown
        :model-value="selectedSort"
        :disabled="status === 'pending'"
        @update:model-value="handleSortChange"
      />
    </div>

    <p v-if="favoriteActionError" class="mb-4 text-sm text-red-400 font-medium" role="alert">
      {{ favoriteActionError }}
    </p>

    <LoadingSpinner v-if="status === 'pending'" message="Se încarcă filmele..." />

    <ErrorPanel v-else-if="error" message="Nu s-au putut încărca filmele." @retry="refresh()" />

    <template v-else>
      <p v-if="filteredMovies.length === 0" class="text-center text-gray-400 py-20">
        Niciun film nu corespunde căutării.
      </p>

      <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-5 md:gap-6">
        <MovieCard
          v-for="movie in filteredMovies"
          :key="movie.id"
          :movie="movie"
          :is-favorite="isFavorite(movie.id)"
          @select-movie="handleSelectMovie"
          @toggle-favorite="handleToggleFavorite(movie)"
        />
      </div>

      <PaginationControls
        :current-page="currentPage"
        :total-pages="totalPages"
        @page-change="handlePageChange"
      />
    </template>
  </div>
</template>
