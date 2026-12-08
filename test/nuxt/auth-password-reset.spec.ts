import { describe, it, expect, vi, beforeEach } from 'vitest'
import { computed } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import {
  forgotPasswordFormSchema,
  resetPasswordFormSchema,
} from '#shared/types/auth'
import ForgotPasswordPage from '~/pages/forgot-password.vue'
import ResetPasswordPage from '~/pages/reset-password.vue'

const {
  mockRequestPasswordReset,
  mockUpdatePassword,
  mockLogout,
  mockGetSession,
  mockExchangeCodeForSession,
  mockVerifyOtp,
  mockOnAuthStateChange,
  mockNavigateTo,
} = vi.hoisted(() => ({
  mockRequestPasswordReset: vi.fn<(email: string) => Promise<void>>(),
  mockUpdatePassword: vi.fn<(password: string) => Promise<void>>(),
  mockLogout: vi.fn<() => Promise<void>>(),
  mockGetSession: vi.fn<() => Promise<{ data: { session: { access_token: string } | null } }>>(),
  mockExchangeCodeForSession: vi.fn<(code: string) => Promise<{ error: { message: string } | null }>>(),
  mockVerifyOtp: vi.fn<(params: { token_hash: string, type: 'recovery' }) => Promise<{ error: { message: string } | null }>>(),
  mockOnAuthStateChange: vi.fn<() => { data: { subscription: { unsubscribe: () => void } } }>(),
  mockNavigateTo: vi.fn(),
}))

mockNuxtImport('useAuth', () => {
  return () => ({
    isAuthenticated: computed(() => false),
    username: computed(() => null),
    email: computed(() => null),
    avatarUrl: computed(() => null),
    login: vi.fn(),
    register: vi.fn(),
    logout: mockLogout,
    requestPasswordReset: mockRequestPasswordReset,
    updatePassword: mockUpdatePassword,
  })
})

mockNuxtImport('useSupabaseClient', () => {
  return () => ({
    auth: {
      getSession: mockGetSession,
      exchangeCodeForSession: mockExchangeCodeForSession,
      verifyOtp: mockVerifyOtp,
      onAuthStateChange: mockOnAuthStateChange,
    },
  })
})

mockNuxtImport('navigateTo', () => mockNavigateTo)

describe('Auth Password Reset Schemas', () => {
  describe('forgotPasswordFormSchema', () => {
    it('accepts a valid email and trims surrounding whitespace', () => {
      const result = forgotPasswordFormSchema.safeParse({ email: '  user@example.com  ' })
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.email).toBe('user@example.com')
      }
    })

    it('rejects empty email', () => {
      const result = forgotPasswordFormSchema.safeParse({ email: '   ' })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.email?.[0]).toBe('Email-ul este obligatoriu')
      }
    })

    it('rejects malformed email', () => {
      const result = forgotPasswordFormSchema.safeParse({ email: 'not-an-email' })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.email?.[0]).toBe('Adresa de email este invalidă')
      }
    })
  })

  describe('resetPasswordFormSchema', () => {
    it('accepts matching passwords within valid length', () => {
      const result = resetPasswordFormSchema.safeParse({
        password: 'newSecretPassword123',
        confirmPassword: 'newSecretPassword123',
      })
      expect(result.success).toBe(true)
    })

    it('rejects password shorter than 6 characters', () => {
      const result = resetPasswordFormSchema.safeParse({
        password: '12345',
        confirmPassword: '12345',
      })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.password?.[0]).toBe(
          'Parola trebuie să conțină minim 6 caractere',
        )
      }
    })

    it('rejects password longer than 72 characters', () => {
      const longPassword = 'a'.repeat(73)
      const result = resetPasswordFormSchema.safeParse({
        password: longPassword,
        confirmPassword: longPassword,
      })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.password?.[0]).toBe(
          'Parola poate avea maxim 72 de caractere',
        )
      }
    })

    it('rejects mismatched password confirmation', () => {
      const result = resetPasswordFormSchema.safeParse({
        password: 'password123',
        confirmPassword: 'password456',
      })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.flatten().fieldErrors.confirmPassword?.[0]).toBe('Parolele nu coincid')
      }
    })
  })
})

describe('forgot-password.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows validation error and does not call requestPasswordReset for invalid email', async () => {
    const wrapper = await mountSuspended(ForgotPasswordPage)

    await wrapper.find('#forgot-email').setValue('invalid-email')
    await wrapper.find('form').trigger('submit')

    expect(mockRequestPasswordReset).not.toHaveBeenCalled()
    expect(wrapper.find('#forgot-email-error').text()).toBe('Adresa de email este invalidă')
  })

  it('submits valid email and displays neutral confirmation message', async () => {
    mockRequestPasswordReset.mockResolvedValueOnce(undefined)
    const wrapper = await mountSuspended(ForgotPasswordPage)

    await wrapper.find('#forgot-email').setValue('  user@example.com ')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockRequestPasswordReset).toHaveBeenCalledWith('user@example.com')
    expect(wrapper.find('[role="status"]').text()).toContain('Dacă există un cont asociat')
  })

  it('displays error alert when requestPasswordReset rejects', async () => {
    mockRequestPasswordReset.mockRejectedValueOnce(new Error('Rate limit exceeded'))
    const wrapper = await mountSuspended(ForgotPasswordPage)

    await wrapper.find('#forgot-email').setValue('user@example.com')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toBe('Rate limit exceeded')
  })
})

describe('reset-password.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockOnAuthStateChange.mockReturnValue({
      data: {
        subscription: {
          unsubscribe: vi.fn(),
        },
      },
    })
  })

  it('shows invalid link state when there is no recovery session or token', async () => {
    mockGetSession.mockResolvedValueOnce({ data: { session: null } })
    const wrapper = await mountSuspended(ResetPasswordPage)
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('Link-ul de resetare este invalid sau a expirat')
    expect(wrapper.find('form').exists()).toBe(false)
  })

  it('validates password mismatch before calling updatePassword', async () => {
    mockGetSession.mockResolvedValueOnce({
      data: { session: { access_token: 'recovery-token' } },
    })
    const wrapper = await mountSuspended(ResetPasswordPage)
    await flushPromises()

    await wrapper.find('#reset-password').setValue('newPassword123')
    await wrapper.find('#reset-confirm-password').setValue('differentPassword')
    await wrapper.find('form').trigger('submit')

    expect(mockUpdatePassword).not.toHaveBeenCalled()
    expect(wrapper.find('#reset-confirm-password-error').text()).toBe('Parolele nu coincid')
  })

  it('updates password, logs out, and navigates to /login?reset=success', async () => {
    mockGetSession.mockResolvedValueOnce({
      data: { session: { access_token: 'recovery-token' } },
    })
    mockUpdatePassword.mockResolvedValueOnce(undefined)
    mockLogout.mockResolvedValueOnce(undefined)

    const wrapper = await mountSuspended(ResetPasswordPage)
    await flushPromises()

    await wrapper.find('#reset-password').setValue('newPassword123')
    await wrapper.find('#reset-confirm-password').setValue('newPassword123')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockUpdatePassword).toHaveBeenCalledWith('newPassword123')
    expect(mockLogout).toHaveBeenCalledTimes(1)
    expect(mockNavigateTo).toHaveBeenCalledWith({
      path: '/login',
      query: { reset: 'success' },
    })
  })
})
