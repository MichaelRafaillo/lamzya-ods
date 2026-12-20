export function getFieldErrors(err) {
  const bag = err?.response?.data?.errors
  if (!bag || typeof bag !== 'object') {
    return {}
  }

  return Object.fromEntries(
    Object.entries(bag).map(([key, messages]) => [
      key,
      Array.isArray(messages) ? messages[0] : String(messages),
    ]),
  )
}

export function getFormErrorMessage(err, fallback) {
  if (err?.response?.data?.errors) {
    return ''
  }

  return err?.response?.data?.message || fallback
}

export function validateUserForm(form, { requirePassword = true } = {}) {
  const errors = {}

  if (!String(form.name || '').trim()) {
    errors.name = 'The name field is required.'
  }

  const username = String(form.username || '').trim()
  if (!username) {
    errors.username = 'The username field is required.'
  } else if (!/^[A-Za-z0-9_-]+$/.test(username)) {
    errors.username = 'The username field must only contain letters, numbers, dashes, and underscores.'
  }

  const email = String(form.email || '').trim()
  if (!email) {
    errors.email = 'The email field is required.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'The email must be a valid email address.'
  }

  const roles = Array.isArray(form.roles) ? form.roles : form.role ? [form.role] : []
  if (roles.length === 0) {
    errors.roles = 'At least one role is required.'
  }

  const password = String(form.password || '')
  const confirmation = String(form.password_confirmation || '')

  if (requirePassword || password) {
    if (!password) {
      errors.password = 'The password field is required.'
    } else if (password.length < 8) {
      errors.password = 'The password must be at least 8 characters.'
    }

    if (!confirmation) {
      errors.password_confirmation = 'The password confirmation field is required.'
    } else if (password !== confirmation) {
      errors.password_confirmation = 'The password confirmation does not match.'
    }
  }

  if (form.avatar instanceof File) {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
    if (!allowed.includes(form.avatar.type)) {
      errors.avatar = 'The avatar must be an image (jpg, jpeg, png, webp, gif).'
    } else if (form.avatar.size > 2 * 1024 * 1024) {
      errors.avatar = 'The avatar must not be greater than 2MB.'
    }
  }

  return errors
}
