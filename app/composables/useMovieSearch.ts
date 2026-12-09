export function useMovieSearch() {
  const route = useRoute()
  const searchQuery = useState<string>('movie-search-query', () => {
    const query = route.query.q
    return typeof query === 'string' ? query : ''
  })

  watch(() => route.fullPath, () => {
    const query = route.query.q
    searchQuery.value = typeof query === 'string' ? query : ''
  })

  const committedSearchQuery = computed(() => {
    const query = route.query.q
    return typeof query === 'string' ? query : ''
  })

  return { searchQuery, committedSearchQuery }
}
