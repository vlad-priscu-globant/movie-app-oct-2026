import { z } from 'zod'

const emailFieldSchema = z
  .string()
  .trim()
  .min(1, 'Email-ul este obligatoriu')
  .pipe(z.email('Adresa de email este invalidă'))

const passwordFieldSchema = z
  .string()
  .min(6, 'Parola trebuie să conțină minim 6 caractere')
  .max(72, 'Parola poate avea maxim 72 de caractere')

/** Shared auth credential contract for Supabase email + password flows. */
export const loginFormSchema = z.object({
  email: emailFieldSchema,
  password: passwordFieldSchema,
})

export type LoginForm = z.infer<typeof loginFormSchema>
export type Credentials = LoginForm

/** Contract for requesting a Supabase password reset email. */
export const forgotPasswordFormSchema = z.object({
  email: emailFieldSchema,
})

export type ForgotPasswordForm = z.infer<typeof forgotPasswordFormSchema>

/** Contract for setting a new password during Supabase password recovery. */
export const resetPasswordFormSchema = z
  .object({
    password: passwordFieldSchema,
    confirmPassword: z.string().min(1, 'Confirmarea parolei este obligatorie'),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Parolele nu coincid',
    path: ['confirmPassword'],
  })

export type ResetPasswordForm = z.infer<typeof resetPasswordFormSchema>

export const sessionUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string(),
  username: z.string().min(1),
})

export type SessionUser = z.infer<typeof sessionUserSchema>

export interface SignUpResult {
  needsEmailConfirmation: boolean
}
