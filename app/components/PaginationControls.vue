<script setup lang="ts">
type PaginationItem = number | 'ellipsis-start' | 'ellipsis-end'

const props = defineProps<{
  currentPage: number
  totalPages: number
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:currentPage' | 'pageChange', page: number): void
}>()

const pageItems = computed<PaginationItem[]>(() => {
  const { currentPage, totalPages } = props
  if (totalPages <= 1) return []

  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis-end', totalPages]
  }

  if (currentPage >= totalPages - 3) {
    return [1, 'ellipsis-start', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
  }

  return [1, 'ellipsis-start', currentPage - 1, currentPage, currentPage + 1, 'ellipsis-end', totalPages]
})

const isPrevDisabled = computed(() => Boolean(props.disabled) || props.currentPage <= 1)
const isNextDisabled = computed(() => Boolean(props.disabled) || props.currentPage >= props.totalPages)

const goToPage = (page: number): void => {
  if (props.disabled) return
  if (page < 1 || page > props.totalPages || page === props.currentPage) return
  emit('update:currentPage', page)
  emit('pageChange', page)
}
</script>

<template>
  <nav
    v-if="totalPages > 1"
    aria-label="Paginare"
    class="mt-10 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
  >
    <button
      type="button"
      data-testid="pagination-prev"
      aria-label="Pagina anterioară"
      :disabled="isPrevDisabled"
      class="px-3.5 py-2 rounded-lg border text-sm font-medium bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700 hover:text-white hover:border-red-600 transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
      @click="goToPage(currentPage - 1)"
    >
      ← Înapoi
    </button>

    <template v-for="item in pageItems" :key="item">
      <span
        v-if="typeof item === 'string'"
        data-testid="pagination-ellipsis"
        aria-hidden="true"
        class="px-2 py-2 text-sm text-gray-400 select-none"
      >
        ...
      </span>

      <button
        v-else
        type="button"
        data-testid="pagination-page"
        :aria-label="`Pagina ${item}`"
        :aria-current="item === currentPage ? 'page' : undefined"
        :disabled="disabled"
        class="min-w-10 px-3 py-2 rounded-lg border text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        :class="
          item === currentPage
            ? 'bg-red-600 border-red-600 text-white font-bold shadow-md shadow-red-950/50'
            : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700 hover:text-white hover:border-red-600'
        "
        @click="goToPage(item)"
      >
        {{ item }}
      </button>
    </template>

    <button
      type="button"
      data-testid="pagination-next"
      aria-label="Pagina următoare"
      :disabled="isNextDisabled"
      class="px-3.5 py-2 rounded-lg border text-sm font-medium bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700 hover:text-white hover:border-red-600 transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
      @click="goToPage(currentPage + 1)"
    >
      Înainte →
    </button>
  </nav>
</template>
