import { describe, it, expect } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UserProfileModal from '~/components/UserProfileModal.vue'
import UserAvatar from '~/components/UserAvatar.vue'

// Render the teleported content in place so the wrapper can find it.
const mountOptions = { global: { stubs: { teleport: true } } }

describe('UserProfileModal.vue', () => {
  const baseProps = {
    username: 'daniel',
    email: 'daniel@example.com',
    avatarUrl: 'https://example.com/avatar.png',
  }

  describe('1. Props Rendering', () => {
    it('renders the username, email and avatar image', async () => {
      const wrapper = await mountSuspended(UserProfileModal, { props: baseProps, ...mountOptions })

      expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('daniel')
      expect(wrapper.find('[data-testid="profile-email"]').text()).toBe('daniel@example.com')

      const img = wrapper.find('img')
      expect(img.exists()).toBe(true)
      expect(img.attributes('src')).toBe(baseProps.avatarUrl)
      expect(img.attributes('alt')).toBe('Avatar daniel')
    })

    it('shows the initial fallback when there is no avatar', async () => {
      const wrapper = await mountSuspended(UserProfileModal, {
        props: { ...baseProps, avatarUrl: null },
        ...mountOptions,
      })

      expect(wrapper.find('img').exists()).toBe(false)
      expect(wrapper.find('[data-testid="avatar-fallback"]').text()).toBe('D')
    })

    it('shows a placeholder when the email is unknown', async () => {
      const wrapper = await mountSuspended(UserProfileModal, {
        props: { ...baseProps, email: null },
        ...mountOptions,
      })

      expect(wrapper.find('[data-testid="profile-email"]').text()).toBe('Email indisponibil')
    })
  })

  describe('2. Emits', () => {
    it('emits close from the close button, the X icon, the backdrop and Esc', async () => {
      const wrapper = await mountSuspended(UserProfileModal, { props: baseProps, ...mountOptions })

      await wrapper.find('[data-testid="profile-close"]').trigger('click')
      await wrapper.find('[data-testid="profile-close-icon"]').trigger('click')
      await wrapper.find('[data-testid="profile-backdrop"]').trigger('click')
      await wrapper.find('[role="dialog"]').trigger('keydown', { key: 'Escape' })

      expect(wrapper.emitted('close')).toHaveLength(4)
    })

    it('does not close when clicking inside the dialog', async () => {
      const wrapper = await mountSuspended(UserProfileModal, { props: baseProps, ...mountOptions })

      await wrapper.find('[role="dialog"]').trigger('click')

      expect(wrapper.emitted('close')).toBeUndefined()
    })

    it('emits logout from the logout button', async () => {
      const wrapper = await mountSuspended(UserProfileModal, { props: baseProps, ...mountOptions })

      await wrapper.find('[data-testid="profile-logout"]').trigger('click')

      expect(wrapper.emitted('logout')).toHaveLength(1)
    })
  })
})

describe('UserAvatar.vue', () => {
  it('falls back to the initial when the image fails to load', async () => {
    const wrapper = await mountSuspended(UserAvatar, {
      props: { name: 'ana', avatarUrl: 'https://example.com/broken.png' },
    })

    await wrapper.find('img').trigger('error')

    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('[data-testid="avatar-fallback"]').text()).toBe('A')
  })
})
