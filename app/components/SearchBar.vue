<script setup lang="ts">
defineProps<{
  modelValue: string
  placeholder?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'clear' | 'submit'): void
}>()

function handleInput(event: Event): void {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.value)
}

function handleClear(): void {
  emit('update:modelValue', '')
  emit('clear')
}
</script>

<template>
  <form class="flex w-full min-w-0" role="search" @submit.prevent="emit('submit')">
    <input
      :value="modelValue"
      type="search"
      aria-label="Caută filme după titlu"
      :placeholder="placeholder || 'Caută...'"
      class="min-w-0 grow bg-gray-800 text-white placeholder-gray-400 px-4 py-2.5 rounded-l-lg border border-gray-700 focus:outline-hidden focus:border-red-600 transition-colors"
      @input="handleInput"
    >
    <button
      v-if="modelValue"
      type="button"
      aria-label="Șterge căutarea"
      class="shrink-0 bg-gray-800 border-y border-gray-700 px-3 text-gray-400 hover:text-white transition-colors"
      @click="handleClear"
    >
      ✕
    </button>
    <button
      type="submit"
      class="shrink-0 bg-red-600 hover:bg-red-700 px-3 sm:px-4 rounded-r-lg font-semibold text-white transition-colors"
    >
      Caută
    </button>
  </form>
</template>
