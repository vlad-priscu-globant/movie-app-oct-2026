<script setup lang="ts">
import { forgotPasswordFormSchema } from '#shared/types/auth'
import type { ForgotPasswordForm } from '#shared/types/auth'

useSeoMeta({ title: 'Resetare parolă | MovieApp' })

const { requestPasswordReset } = useAuth()

const form = ref<ForgotPasswordForm>({ email: '' })
const emailError = ref('')
const submitError = ref('')
const successMessage = ref('')
const isSubmitting = ref(false)

watch(() => form.value.email, () => {
  emailError.value = ''
  submitError.value = ''
})

async function handleSubmit(): Promise<void> {
  emailError.value = ''
  submitError.value = ''
  successMessage.value = ''

  const result = forgotPasswordFormSchema.safeParse(form.value)
  if (!result.success) {
    const { fieldErrors } = result.error.flatten()
    emailError.value = fieldErrors.email?.[0] ?? ''
    return
  }

  isSubmitting.value = true
  try {
    await requestPasswordReset(result.data.email)
    // Neutral message prevents email enumeration.
    successMessage.value = 'Dacă există un cont asociat cu această adresă de email, vei primi un link de resetare a parolei. Verifică și folderul Spam.'
    form.value.email = ''
  } catch (error) {
    submitError.value = error instanceof Error
      ? error.message
      : 'Nu am putut trimite email-ul de resetare. Încearcă din nou.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="max-w-md mx-auto mt-10 bg-gray-900 p-8 rounded-xl shadow-2xl border border-gray-800">
    <h1 class="text-2xl font-bold mb-2 text-center text-white">
      Resetare parolă
    </h1>
    <p class="text-sm text-gray-400 text-center mb-6">
      Introdu adresa de email asociată contului tău și îți vom trimite un link pentru a seta o parolă nouă.
    </p>

    <p
      v-if="successMessage"
      class="mb-5 text-center text-sm font-medium text-green-400 bg-green-950/50 p-3 rounded-lg border border-green-800"
      role="status"
    >
      {{ successMessage }}
    </p>

    <form class="flex flex-col gap-5" novalidate @submit.prevent="handleSubmit">
      <div>
        <label for="forgot-email" class="block text-sm font-medium text-gray-400 mb-1">Email</label>
        <input
          id="forgot-email"
          v-model="form.email"
          type="email"
          autocomplete="email"
          placeholder="exemplu@adresa.ro"
          :aria-invalid="Boolean(emailError)"
          :aria-describedby="emailError ? 'forgot-email-error' : undefined"
          class="w-full bg-gray-950 text-white placeholder-gray-600 px-4 py-2 rounded-lg border focus:outline-hidden transition-colors"
          :class="emailError ? 'border-red-500 focus:border-red-500' : 'border-gray-700 focus:border-red-600'"
        >
        <p v-if="emailError" id="forgot-email-error" class="text-red-500 text-xs mt-1.5 font-medium">
          {{ emailError }}
        </p>
      </div>

      <p v-if="submitError" class="text-red-400 text-sm font-medium text-center" role="alert">
        {{ submitError }}
      </p>

      <button
        type="submit"
        :disabled="isSubmitting"
        class="mt-2 text-white font-semibold py-2.5 rounded-lg transition-all bg-red-600 hover:bg-red-700 active:scale-95 disabled:opacity-50 cursor-pointer"
      >
        {{ isSubmitting ? 'Se trimite...' : 'Trimite link de resetare' }}
      </button>

      <NuxtLink
        to="/login"
        class="text-sm text-center text-gray-400 hover:text-white transition-colors"
      >
        Înapoi la autentificare
      </NuxtLink>
    </form>
  </div>
</template>
