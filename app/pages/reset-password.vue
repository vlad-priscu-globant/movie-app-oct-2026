<script setup lang="ts">
import { resetPasswordFormSchema } from '#shared/types/auth'
import type { ResetPasswordForm } from '#shared/types/auth'
import type { Database } from '#shared/types/database.types'

useSeoMeta({ title: 'Setare parolă nouă | MovieApp' })

type RecoveryStatus = 'verifying' | 'ready' | 'invalid'

const route = useRoute()
const supabase = useSupabaseClient<Database>()
const { updatePassword, logout } = useAuth()

const status = ref<RecoveryStatus>('verifying')
const invalidReason = ref('Link-ul de resetare este invalid sau a expirat. Solicită un link nou.')

const form = ref<ResetPasswordForm>({ password: '', confirmPassword: '' })
const errors = reactive<Record<keyof ResetPasswordForm, string>>({ password: '', confirmPassword: '' })
const submitError = ref('')
const isSubmitting = ref(false)

let unsubscribeAuthListener: (() => void) | null = null

watch(() => form.value.password, () => {
  errors.password = ''
  submitError.value = ''
})

watch(() => form.value.confirmPassword, () => {
  errors.confirmPassword = ''
  submitError.value = ''
})

function extractUrlError(): string | null {
  const queryErrorDesc = route.query.error_description
  const queryError = route.query.error
  if (typeof queryErrorDesc === 'string' && queryErrorDesc.length > 0) {
    return queryErrorDesc
  }
  if (typeof queryError === 'string' && queryError.length > 0) {
    return queryError
  }

  if (import.meta.client && window.location.hash.length > 1) {
    const hashParams = new URLSearchParams(window.location.hash.slice(1))
    const hashErrorDesc = hashParams.get('error_description')
    const hashError = hashParams.get('error')
    if (hashErrorDesc) return hashErrorDesc
    if (hashError) return hashError
  }

  return null
}

async function initializeRecoverySession(): Promise<void> {
  const urlError = extractUrlError()
  if (urlError) {
    invalidReason.value = 'Link-ul de resetare este invalid sau a expirat. Solicită un link nou.'
    status.value = 'invalid'
    return
  }

  const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
      status.value = 'ready'
    }
  })
  unsubscribeAuthListener = () => authListener.subscription.unsubscribe()

  // 1. Check if a recovery session was already established (e.g., via URL hash or module plugin).
  const { data: sessionData } = await supabase.auth.getSession()
  if (sessionData.session) {
    status.value = 'ready'
    return
  }

  // 2. PKCE flow: exchange the `code` query parameter for a session.
  const code = typeof route.query.code === 'string' ? route.query.code : null
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    status.value = error ? 'invalid' : 'ready'
    return
  }

  // 3. SSR/OTP flow: verify `token_hash` with `type=recovery`.
  const tokenHash = typeof route.query.token_hash === 'string' ? route.query.token_hash : null
  const tokenType = typeof route.query.type === 'string' ? route.query.type : null
  if (tokenHash && tokenType === 'recovery') {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: 'recovery',
    })
    status.value = error ? 'invalid' : 'ready'
    return
  }

  // 4. Implicit hash flow fallback: wait briefly if hash contains recovery tokens.
  if (import.meta.client && window.location.hash.includes('type=recovery')) {
    return
  }

  status.value = 'invalid'
}

onMounted(async () => {
  await initializeRecoverySession()
})

onUnmounted(() => {
  unsubscribeAuthListener?.()
})

async function handleSubmit(): Promise<void> {
  submitError.value = ''
  errors.password = ''
  errors.confirmPassword = ''

  const result = resetPasswordFormSchema.safeParse(form.value)
  if (!result.success) {
    const { fieldErrors } = result.error.flatten()
    errors.password = fieldErrors.password?.[0] ?? ''
    errors.confirmPassword = fieldErrors.confirmPassword?.[0] ?? ''
    return
  }

  isSubmitting.value = true
  try {
    await updatePassword(result.data.password)
    await logout()
    await navigateTo({ path: '/login', query: { reset: 'success' } })
  } catch (error) {
    submitError.value = error instanceof Error
      ? error.message
      : 'Nu am putut actualiza parola. Încearcă din nou.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="max-w-md mx-auto mt-10 bg-gray-900 p-8 rounded-xl shadow-2xl border border-gray-800">
    <h1 class="text-2xl font-bold mb-6 text-center text-white">
      Setare parolă nouă
    </h1>

    <div v-if="status === 'verifying'" class="py-6 text-center">
      <LoadingSpinner message="Se verifică link-ul de resetare..." />
    </div>

    <div v-else-if="status === 'invalid'" class="flex flex-col items-center gap-4 text-center">
      <p
        class="text-sm font-medium text-red-400 bg-red-950/40 p-4 rounded-lg border border-red-900 w-full"
        role="alert"
      >
        {{ invalidReason }}
      </p>

      <NuxtLink
        to="/forgot-password"
        class="w-full text-center text-white font-semibold py-2.5 rounded-lg transition-all bg-red-600 hover:bg-red-700 active:scale-95"
      >
        Solicită un nou link de resetare
      </NuxtLink>

      <NuxtLink
        to="/login"
        class="text-sm text-gray-400 hover:text-white transition-colors"
      >
        Înapoi la autentificare
      </NuxtLink>
    </div>

    <form v-else class="flex flex-col gap-5" novalidate @submit.prevent="handleSubmit">
      <div>
        <label for="reset-password" class="block text-sm font-medium text-gray-400 mb-1">
          Parolă nouă
        </label>
        <input
          id="reset-password"
          v-model="form.password"
          type="password"
          autocomplete="new-password"
          placeholder="••••••"
          :aria-invalid="Boolean(errors.password)"
          :aria-describedby="errors.password ? 'reset-password-error' : undefined"
          class="w-full bg-gray-950 text-white placeholder-gray-600 px-4 py-2 rounded-lg border focus:outline-hidden transition-colors"
          :class="errors.password ? 'border-red-500 focus:border-red-500' : 'border-gray-700 focus:border-red-600'"
        >
        <p v-if="errors.password" id="reset-password-error" class="text-red-500 text-xs mt-1.5 font-medium">
          {{ errors.password }}
        </p>
      </div>

      <div>
        <label for="reset-confirm-password" class="block text-sm font-medium text-gray-400 mb-1">
          Confirmă parola nouă
        </label>
        <input
          id="reset-confirm-password"
          v-model="form.confirmPassword"
          type="password"
          autocomplete="new-password"
          placeholder="••••••"
          :aria-invalid="Boolean(errors.confirmPassword)"
          :aria-describedby="errors.confirmPassword ? 'reset-confirm-password-error' : undefined"
          class="w-full bg-gray-950 text-white placeholder-gray-600 px-4 py-2 rounded-lg border focus:outline-hidden transition-colors"
          :class="errors.confirmPassword ? 'border-red-500 focus:border-red-500' : 'border-gray-700 focus:border-red-600'"
        >
        <p
          v-if="errors.confirmPassword"
          id="reset-confirm-password-error"
          class="text-red-500 text-xs mt-1.5 font-medium"
        >
          {{ errors.confirmPassword }}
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
        {{ isSubmitting ? 'Se actualizează...' : 'Actualizează parola' }}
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
