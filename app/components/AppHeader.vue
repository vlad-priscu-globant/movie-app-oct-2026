<script setup lang="ts">
withDefaults(defineProps<{
  username: string | null
  email?: string | null
  avatarUrl?: string | null
  favoritesCount?: number | null
}>(), {
  email: null,
  avatarUrl: null,
  favoritesCount: null,
})

const emit = defineEmits<{
  (e: 'logout'): void
}>()

const isProfileOpen = ref(false)

function handleProfileLogout(): void {
  isProfileOpen.value = false
  emit('logout')
}
</script>

<template>
  <header class="flex justify-between items-center px-4 sm:px-8 py-3 sm:py-4 bg-linear-to-b from-black via-zinc-950 to-transparent sticky top-0 z-50 backdrop-blur-sm">
    <NuxtLink to="/" class="text-xl sm:text-2xl md:text-3xl font-bold text-red-600 hover:text-red-500 transition-colors shrink-0">
      MovieApp
    </NuxtLink>

    <nav class="flex gap-2 sm:gap-4 items-center">
      <template v-if="username">
        <NuxtLink
          to="/favorites"
          class="flex items-center gap-1 text-xs sm:text-sm font-semibold text-gray-300 hover:text-red-500 transition-colors px-2 py-1"
          data-testid="favorites-link"
        >
          <span class="text-red-500">★</span>
          <span class="hidden sm:inline">Favorite</span>
          <span v-if="favoritesCount !== null" data-testid="favorites-count">
            <span class="hidden sm:inline">({{ favoritesCount }})</span>
            <span class="sm:hidden">{{ favoritesCount }}</span>
          </span>
        </NuxtLink>

        <button
          type="button"
          class="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 hover:border-red-600 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-xs sm:text-sm text-gray-200 transition-colors cursor-pointer"
          aria-haspopup="dialog"
          :aria-expanded="isProfileOpen"
          aria-label="Deschide profilul"
          data-testid="profile-trigger"
          @click="isProfileOpen = true"
        >
          <UserAvatar :name="username" :avatar-url="avatarUrl" />
          <span class="font-medium max-w-[60px] sm:max-w-[150px] truncate">{{ username }}</span>
        </button>

        <button
          type="button"
          class="text-xs sm:text-sm bg-zinc-800 border border-zinc-700 hover:bg-red-600 hover:border-red-600 px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg font-semibold active:scale-95 transition-all text-white cursor-pointer"
          @click="emit('logout')"
        >
          <span class="hidden sm:inline">Deconectare</span>
          <span class="sm:hidden">Ieșire</span>
        </button>
      </template>

      <NuxtLink
        v-else
        to="/login"
        class="text-xs sm:text-sm bg-red-600 px-3.5 sm:px-5 py-1.5 rounded-lg font-semibold hover:bg-red-700 active:scale-95 transition-all text-white"
      >
        Autentificare
      </NuxtLink>
    </nav>

    <UserProfileModal
      v-if="username && isProfileOpen"
      :username="username"
      :email="email"
      :avatar-url="avatarUrl"
      @close="isProfileOpen = false"
      @logout="handleProfileLogout"
    />
  </header>
</template>
