<script setup lang="ts">
const props = defineProps<{
  username: string | null
}>()

const emit = defineEmits<{
  (e: 'logout'): void
}>()

const route = useRoute()
const isMenuOpen = ref(false)

function toggleMenu(): void {
  isMenuOpen.value = !isMenuOpen.value
}

function closeMenu(): void {
  isMenuOpen.value = false
}

function handleLogout(): void {
  closeMenu()
  emit('logout')
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && isMenuOpen.value) {
    closeMenu()
  }
}

watch(() => route.fullPath, () => {
  closeMenu()
})

watch(() => props.username, () => {
  closeMenu()
})

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <header class="bg-linear-to-b from-black via-zinc-950 to-transparent sticky top-0 z-50 backdrop-blur-sm">
    <div class="flex justify-between items-center px-4 sm:px-8 py-3 sm:py-4">
      <NuxtLink
        to="/"
        class="text-xl sm:text-2xl md:text-3xl font-bold text-red-600 hover:text-red-500 transition-colors shrink-0"
        @click="closeMenu"
      >
        MovieApp
      </NuxtLink>

      <nav class="hidden md:flex gap-4 items-center" aria-label="Navigare principală">
        <template v-if="username">
          <NuxtLink
            to="/favorites"
            class="flex items-center gap-1 text-sm font-semibold text-gray-300 hover:text-red-500 transition-colors px-2 py-1"
          >
            <span class="text-red-500">★</span>
            <span>Favorite</span>
          </NuxtLink>

          <div class="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-lg text-sm text-gray-200">
            <svg class="w-3.5 h-3.5 text-red-500 fill-current shrink-0" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
            </svg>
            <span class="font-medium max-w-[150px] truncate">{{ username }}</span>
          </div>

          <button
            type="button"
            class="text-sm bg-zinc-800 border border-zinc-700 hover:bg-red-600 hover:border-red-600 px-4 py-1.5 rounded-lg font-semibold active:scale-95 transition-all text-white cursor-pointer"
            @click="handleLogout"
          >
            Deconectare
          </button>
        </template>

        <NuxtLink
          v-else
          to="/login"
          class="text-sm bg-red-600 px-5 py-1.5 rounded-lg font-semibold hover:bg-red-700 active:scale-95 transition-all text-white"
        >
          Autentificare
        </NuxtLink>
      </nav>

      <button
        type="button"
        class="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 text-gray-200 hover:text-white hover:border-zinc-700 transition-colors cursor-pointer shrink-0"
        :aria-expanded="isMenuOpen"
        aria-controls="mobile-navigation"
        :aria-label="isMenuOpen ? 'Închide meniul de navigare' : 'Deschide meniul de navigare'"
        @click="toggleMenu"
      >
        <svg
          v-if="!isMenuOpen"
          class="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
        <svg
          v-else
          class="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>

    <nav
      v-show="isMenuOpen"
      id="mobile-navigation"
      aria-label="Navigare mobilă"
      class="md:hidden border-t border-zinc-800 bg-zinc-950/95 backdrop-blur-md px-4 py-4 flex flex-col gap-3"
    >
      <NuxtLink
        to="/"
        class="flex items-center gap-2 text-sm font-semibold text-gray-200 hover:text-red-500 transition-colors px-3 py-2 rounded-lg hover:bg-zinc-900"
        @click="closeMenu"
      >
        Filme
      </NuxtLink>

      <template v-if="username">
        <NuxtLink
          to="/favorites"
          class="flex items-center gap-2 text-sm font-semibold text-gray-200 hover:text-red-500 transition-colors px-3 py-2 rounded-lg hover:bg-zinc-900"
          @click="closeMenu"
        >
          <span class="text-red-500">★</span>
          <span>Favorite</span>
        </NuxtLink>

        <div class="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-3 py-2 rounded-lg text-sm text-gray-200 min-w-0">
          <svg class="w-4 h-4 text-red-500 fill-current shrink-0" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
          </svg>
          <span class="font-medium truncate">{{ username }}</span>
        </div>

        <button
          type="button"
          class="w-full text-left text-sm bg-zinc-800 border border-zinc-700 hover:bg-red-600 hover:border-red-600 px-3 py-2 rounded-lg font-semibold active:scale-95 transition-all text-white cursor-pointer"
          @click="handleLogout"
        >
          Deconectare
        </button>
      </template>

      <NuxtLink
        v-else
        to="/login"
        class="text-center text-sm bg-red-600 px-4 py-2.5 rounded-lg font-semibold hover:bg-red-700 active:scale-95 transition-all text-white"
        @click="closeMenu"
      >
        Autentificare
      </NuxtLink>
    </nav>
  </header>
</template>
