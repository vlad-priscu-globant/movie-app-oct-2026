<script setup lang="ts">
import {
  PaginationEllipsis,
  PaginationFirst,
  PaginationLast,
  PaginationList,
  PaginationListItem,
  PaginationNext,
  PaginationPrev,
  PaginationRoot,
} from 'reka-ui'
import { z } from 'zod'

const props = defineProps<{
  currentPage: number
  totalPages: number
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:currentPage' | 'pageChange', page: number): void
}>()

const jumpInput = ref<string | number>('')
const jumpError = ref(false)
const hasJumpInput = computed(() => String(jumpInput.value).trim().length > 0)

watch(
  () => props.currentPage,
  () => {
    jumpInput.value = ''
    jumpError.value = false
  },
)

const goToPage = (page: number): void => {
  if (props.disabled) return
  if (page < 1 || page > props.totalPages || page === props.currentPage) return
  jumpError.value = false
  emit('update:currentPage', page)
  emit('pageChange', page)
}

const handleJumpSubmit = (): void => {
  if (props.disabled) return
  const rawValue = String(jumpInput.value).trim()
  if (!rawValue) {
    jumpError.value = true
    return
  }

  const jumpSchema = z.coerce.number().int().min(1).max(props.totalPages)
  const parsed = jumpSchema.safeParse(rawValue)
  if (!parsed.success) {
    jumpError.value = true
    return
  }

  jumpError.value = false
  const targetPage = parsed.data
  jumpInput.value = ''
  goToPage(targetPage)
}
</script>

<template>
  <div
    v-if="totalPages > 1"
    class="mt-12 flex flex-col items-center gap-3.5"
  >
    <PaginationRoot
      aria-label="Paginare"
      :page="currentPage"
      :total="totalPages"
      :items-per-page="1"
      :sibling-count="1"
      :disabled="disabled"
      show-edges
      class="inline-flex max-w-full flex-wrap items-center justify-center rounded-2xl border border-zinc-800/90 bg-zinc-900/85 p-1.5 shadow-xl shadow-black/40 backdrop-blur-md"
      @update:page="goToPage"
    >
      <PaginationList
        v-slot="{ items }"
        class="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5"
      >
        <PaginationFirst
          data-testid="pagination-first"
          aria-label="Prima pagină"
          title="Prima pagină"
          class="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-zinc-400 transition-all hover:bg-zinc-800 hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500 cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            class="h-4 w-4"
            aria-hidden="true"
          >
            <path
              fill-rule="evenodd"
              d="M15.79 14.77a.75.75 0 0 1-1.06.02l-4.5-4.25a.75.75 0 0 1 0-1.08l4.5-4.25a.75.75 0 1 1 1.04 1.08L11.832 10l3.938 3.71a.75.75 0 0 1 .02 1.06Zm-6 0a.75.75 0 0 1-1.06.02l-4.5-4.25a.75.75 0 0 1 0-1.08l4.5-4.25a.75.75 0 1 1 1.04 1.08L5.832 10l3.938 3.71a.75.75 0 0 1 .02 1.06Z"
              clip-rule="evenodd"
            />
          </svg>
        </PaginationFirst>

        <PaginationPrev
          data-testid="pagination-prev"
          aria-label="Pagina anterioară"
          class="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-xl px-2.5 sm:px-3.5 text-sm font-medium text-zinc-300 transition-all hover:bg-zinc-800 hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500 cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            class="h-4 w-4"
            aria-hidden="true"
          >
            <path
              fill-rule="evenodd"
              d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z"
              clip-rule="evenodd"
            />
          </svg>
          <span class="hidden sm:inline">Înapoi</span>
        </PaginationPrev>

        <span
          aria-hidden="true"
          class="mx-0.5 hidden h-5 w-px bg-zinc-800 sm:inline-block"
        />

        <template
          v-for="(item, index) in items"
          :key="item.type === 'page' ? `page-${item.value}` : `ellipsis-${index}`"
        >
          <PaginationListItem
            v-if="item.type === 'page'"
            :value="item.value"
            data-testid="pagination-page"
            :aria-label="`Pagina ${item.value}`"
            class="inline-flex h-9 min-w-9 sm:h-10 sm:min-w-10 items-center justify-center rounded-xl px-2.5 sm:px-3 text-sm tabular-nums transition-all duration-200 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-40 disabled:cursor-not-allowed"
            :class="
              item.value === currentPage
                ? 'bg-red-600 text-white font-bold shadow-lg shadow-red-600/30 ring-1 ring-red-400/40'
                : 'text-zinc-300 hover:bg-zinc-800 hover:text-white active:scale-95'
            "
          >
            {{ item.value }}
          </PaginationListItem>

          <PaginationEllipsis
            v-else
            as="span"
            data-testid="pagination-ellipsis"
            class="inline-flex h-9 w-8 sm:h-10 sm:w-9 items-center justify-center text-sm font-semibold tracking-wider text-zinc-500 select-none"
          >
            …
          </PaginationEllipsis>
        </template>

        <span
          aria-hidden="true"
          class="mx-0.5 hidden h-5 w-px bg-zinc-800 sm:inline-block"
        />

        <PaginationNext
          data-testid="pagination-next"
          aria-label="Pagina următoare"
          class="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-xl px-2.5 sm:px-3.5 text-sm font-medium text-zinc-300 transition-all hover:bg-zinc-800 hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500 cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
        >
          <span class="hidden sm:inline">Înainte</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            class="h-4 w-4"
            aria-hidden="true"
          >
            <path
              fill-rule="evenodd"
              d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z"
              clip-rule="evenodd"
            />
          </svg>
        </PaginationNext>

        <PaginationLast
          data-testid="pagination-last"
          aria-label="Ultima pagină"
          title="Ultima pagină"
          class="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-zinc-400 transition-all hover:bg-zinc-800 hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-red-500 cursor-pointer disabled:opacity-30 disabled:pointer-events-none"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            class="h-4 w-4"
            aria-hidden="true"
          >
            <path
              fill-rule="evenodd"
              d="M4.21 5.23a.75.75 0 0 1 1.06-.02l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.04-1.08L8.168 10 4.23 6.29a.75.75 0 0 1-.02-1.06Zm6 0a.75.75 0 0 1 1.06-.02l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 1 1-1.04-1.08L14.168 10 10.23 6.29a.75.75 0 0 1-.02-1.06Z"
              clip-rule="evenodd"
            />
          </svg>
        </PaginationLast>
      </PaginationList>
    </PaginationRoot>

    <div class="flex flex-wrap items-center justify-center gap-3 text-xs text-zinc-400">
      <span
        data-testid="pagination-status"
        class="inline-flex items-center gap-1.5 rounded-full border border-zinc-800/80 bg-zinc-900/60 px-3 py-1 tabular-nums"
      >
        Pagina <strong class="font-semibold text-white">{{ currentPage }}</strong> din
        <strong class="font-semibold text-zinc-200">{{ totalPages }}</strong>
      </span>

      <form
        v-if="totalPages > 7"
        data-testid="pagination-jump-form"
        class="inline-flex items-center gap-1.5"
        @submit.prevent="handleJumpSubmit"
      >
        <label for="pagination-jump-input" class="text-zinc-400">
          Mergi la:
        </label>
        <input
          id="pagination-jump-input"
          v-model="jumpInput"
          data-testid="pagination-jump-input"
          type="number"
          inputmode="numeric"
          :min="1"
          :max="totalPages"
          :disabled="disabled"
          :placeholder="String(currentPage)"
          :aria-invalid="jumpError ? 'true' : undefined"
          class="h-7 w-16 rounded-lg border bg-zinc-900/90 px-2 text-center text-xs text-white tabular-nums transition-colors focus:outline-hidden disabled:opacity-40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          :class="
            jumpError
              ? 'border-red-500 focus:border-red-500'
              : 'border-zinc-700/80 focus:border-red-600'
          "
          @input="jumpError = false"
        >
        <button
          type="submit"
          data-testid="pagination-jump-submit"
          :disabled="disabled || !hasJumpInput"
          class="h-7 rounded-lg border border-zinc-700/80 bg-zinc-800 px-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-red-600 hover:bg-red-600 hover:text-white cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
        >
          OK
        </button>
      </form>
    </div>
  </div>
</template>
