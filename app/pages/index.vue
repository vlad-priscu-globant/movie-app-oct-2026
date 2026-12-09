<script setup lang="ts">
import type { Movie, MovieSort } from '#shared/types/movie'

useSeoMeta({
  title: 'Filme populare | MovieApp',
  description: 'Descoperă cele mai populare filme ale momentului.',
})

const { isAuthenticated } = useAuth()
const { isFavorite, toggleFavorite } = useFavorites()
const { committedSearchQuery } = useMovieSearch()

const selectedSort = ref<MovieSort>('popular')
const normalizedSearchQuery = computed(() => committedSearchQuery.value.trim())
const isSearching = computed(() => normalizedSearchQuery.value.length >= 3)
const moviesEndpoint = computed(() => isSearching.value ? '/api/movies/search' : '/api/movies')
const moviesQuery = computed(() => isSearching.value
  ? { q: normalizedSearchQuery.value }
  : { sort: selectedSort.value })

const { data: movies, status, error, refresh } = await useFetch<Movie[]>(moviesEndpoint, {
  key: 'movies:list',
  query: moviesQuery,
  default: () => [],
  dedupe: 'cancel',
  watch: [moviesEndpoint, moviesQuery],
})

const favoriteActionError = ref('')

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
      <SortDropdown v-model="selectedSort" :disabled="status === 'pending' || isSearching" />
    </div>

    <p v-if="favoriteActionError" class="mb-4 text-sm text-red-400 font-medium" role="alert">
      {{ favoriteActionError }}
    </p>

    <LoadingSpinner
      v-if="status === 'pending'"
      :message="isSearching ? 'Se caută filmele...' : 'Se încarcă filmele...'"
    />

    <ErrorPanel
      v-else-if="error"
      :message="isSearching ? 'Nu s-au putut căuta filmele.' : 'Nu s-au putut încărca filmele.'"
      @retry="refresh()"
    />

    <p v-else-if="movies.length === 0" class="text-center text-gray-400 py-20">
      {{ isSearching ? `Nu am găsit filme pentru „${normalizedSearchQuery}”.` : 'Nu au fost găsite filme.' }}
    </p>

    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-5 md:gap-6">
      <MovieCard
        v-for="movie in movies"
        :key="movie.id"
        :movie="movie"
        :is-favorite="isFavorite(movie.id)"
        @select-movie="handleSelectMovie"
        @toggle-favorite="handleToggleFavorite(movie)"
      />
    </div>
  </div>
</template>
