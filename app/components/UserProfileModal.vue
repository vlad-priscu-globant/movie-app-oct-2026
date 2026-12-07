<script setup lang="ts">
defineProps<{
  username: string
  email: string | null
  avatarUrl: string | null
}>()

const emit = defineEmits<{
  (e: 'close' | 'logout'): void
}>()

// Focus the dialog when it opens so the Esc key works right away.
const dialogRef = useTemplateRef<HTMLElement>('dialog')
onMounted(() => {
  dialogRef.value?.focus()
})
</script>

<template>
  <!-- Teleported to <body>: the header's backdrop-blur would otherwise trap `fixed` positioning inside it. -->
  <Teleport to="body">
    <div
      class="fixed inset-0 z-100 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      data-testid="profile-backdrop"
      @click.self="emit('close')"
    >
      <section
        ref="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        tabindex="-1"
        class="relative w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-2xl p-6 shadow-2xl text-white outline-none"
        @keydown.esc="emit('close')"
      >
        <button
          type="button"
          class="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          aria-label="Închide"
          data-testid="profile-close-icon"
          @click="emit('close')"
        >
          ✕
        </button>

        <h2 id="profile-modal-title" class="text-lg font-bold mb-5">
          Profilul meu
        </h2>

        <div class="flex flex-col items-center text-center gap-3">
          <UserAvatar :name="username" :avatar-url="avatarUrl" size="lg" />
          <p class="text-xl font-semibold break-all">
            {{ username }}
          </p>
          <div class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-left">
            <p class="text-xs uppercase tracking-wide text-gray-500">
              Email
            </p>
            <p class="text-sm text-gray-200 break-all" data-testid="profile-email">
              {{ email ?? 'Email indisponibil' }}
            </p>
          </div>
        </div>

        <div class="mt-6 flex gap-3">
          <button
            type="button"
            class="flex-1 text-sm bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 px-4 py-2 rounded-lg font-semibold transition-colors cursor-pointer"
            data-testid="profile-close"
            @click="emit('close')"
          >
            Închide
          </button>
          <button
            type="button"
            class="flex-1 text-sm bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg font-semibold transition-colors cursor-pointer"
            data-testid="profile-logout"
            @click="emit('logout')"
          >
            Deconectare
          </button>
        </div>
      </section>
    </div>
  </Teleport>
</template>
