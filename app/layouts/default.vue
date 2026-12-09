<script setup lang="ts">
const { username, email, avatarUrl, logout } = useAuth()
const { favorites, status: favoritesStatus } = useFavorites()

// Shared with every page through `useFavorites`, so adding/removing a favorite updates the header instantly.
// `null` until the list has first loaded, so the header never shows a wrong "(0)". Pages re-fetch the list
// on navigation; during that refresh the current list is still valid, so the count stays visible.
const favoritesCount = computed<number | null>((previous) => {
  const loaded = favoritesStatus.value === 'success'
    || (favoritesStatus.value === 'pending' && typeof previous === 'number')
  return loaded ? favorites.value.length : null
})

async function handleLogout(): Promise<void> {
  await logout()
  await navigateTo('/')
}
</script>

<template>
  <div class="min-h-screen bg-black text-white font-sans flex flex-col justify-between">
    <AppHeader
      :username="username"
      :email="email"
      :avatar-url="avatarUrl"
      :favorites-count="favoritesCount"
      @logout="handleLogout"
    />

    <main class="grow p-6">
      <slot />
    </main>

    <footer class="text-center text-gray-500 text-xs p-6 border-t border-zinc-900 bg-zinc-950/30">
      &copy; 2026 MovieApp. Toate drepturile rezervate.
    </footer>
  </div>
</template>
