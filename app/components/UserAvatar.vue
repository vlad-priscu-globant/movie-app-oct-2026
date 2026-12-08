<script setup lang="ts">
const props = withDefaults(defineProps<{
  name: string
  avatarUrl?: string | null
  size?: 'sm' | 'lg'
}>(), {
  avatarUrl: null,
  size: 'sm',
})

// Avatars come from OAuth providers (e.g. Google), not TMDB, so a plain <img>
// is used instead of <NuxtImg>, whose proxy only allows image.tmdb.org.
const hasImageError = ref(false)
const showImage = computed(() => Boolean(props.avatarUrl) && !hasImageError.value)
const initial = computed(() => props.name.trim().charAt(0).toUpperCase() || '?')
const sizeClasses = computed(() => (props.size === 'lg' ? 'w-20 h-20 text-3xl' : 'w-6 h-6 text-xs'))

watch(() => props.avatarUrl, () => {
  hasImageError.value = false
})
</script>

<template>
  <img
    v-if="showImage && avatarUrl"
    :src="avatarUrl"
    :alt="`Avatar ${name}`"
    referrerpolicy="no-referrer"
    class="rounded-full object-cover shrink-0 border border-zinc-700"
    :class="sizeClasses"
    @error="hasImageError = true"
  >
  <span
    v-else
    class="rounded-full bg-red-600 text-white font-bold flex items-center justify-center shrink-0 select-none"
    :class="sizeClasses"
    aria-hidden="true"
    data-testid="avatar-fallback"
  >
    {{ initial }}
  </span>
</template>
