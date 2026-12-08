<script setup lang="ts">
import { movieSortSchema } from '#shared/types/movie'
import type { MovieSort, SortOption } from '#shared/types/movie'

const DEFAULT_OPTIONS: readonly SortOption[] = [
  { value: 'popular', label: 'Populare' },
  { value: 'top_rated', label: 'Cele mai apreciate' },
  { value: 'newest', label: 'Cele mai noi' },
  { value: 'oldest', label: 'Cele mai vechi' },
]

const props = defineProps<{
  modelValue: MovieSort
  options?: readonly SortOption[]
  disabled?: boolean
}>()

const sortOptions = computed(() => props.options ?? DEFAULT_OPTIONS)

const emit = defineEmits<{
  (e: 'update:modelValue', value: MovieSort): void
}>()

const handleChange = (event: Event): void => {
  if (!(event.target instanceof HTMLSelectElement)) return
  const parsed = movieSortSchema.safeParse(event.target.value)
  if (parsed.success) {
    emit('update:modelValue', parsed.data)
  }
}
</script>

<template>
  <div class="flex items-center gap-2.5 w-full sm:w-auto">
    <label for="movie-sort" class="text-sm font-medium text-gray-400 whitespace-nowrap">
      Sortează după:
    </label>
    <select
      id="movie-sort"
      :value="modelValue"
      :disabled="disabled"
      class="w-full sm:w-auto bg-gray-800 text-white px-4 py-2.5 rounded-lg border border-gray-700 focus:outline-hidden focus:border-red-600 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      @change="handleChange"
    >
      <option
        v-for="option in sortOptions"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>
  </div>
</template>
