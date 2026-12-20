import apiClient from '../api/client'

function toFormData(payload = {}) {
  const formData = new FormData()

  Object.entries(payload).forEach(([key, value]) => {
    if (key === 'avatar') {
      if (value instanceof File) {
        formData.append('avatar', value)
      }
      return
    }

    if (value === undefined || value === null) {
      return
    }

    if (key === 'password' || key === 'password_confirmation') {
      if (value === '') {
        return
      }
    }

    if (key === 'roles' && Array.isArray(value)) {
      value.forEach((role) => formData.append('roles[]', role))
      return
    }

    if (typeof value === 'boolean') {
      formData.append(key, value ? '1' : '0')
      return
    }

    formData.append(key, value)
  })

  return formData
}

const userService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/users', { params })
    return data
  },

  async show(id) {
    const { data } = await apiClient.get(`/users/${id}`)
    return data.data
  },

  async create(payload) {
    const hasFile = payload.avatar instanceof File
    const body = hasFile ? toFormData(payload) : payload
    const { data } = await apiClient.post('/users', body)
    return data
  },

  async update(id, payload) {
    const hasFile = payload.avatar instanceof File

    if (hasFile) {
      const { data } = await apiClient.post(`/users/${id}`, toFormData(payload))
      return data
    }

    const { data } = await apiClient.put(`/users/${id}`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/users/${id}`)
    return data
  },

  async roles() {
    const { data } = await apiClient.get('/role-options')
    return data.data
  },

  async effectivePermissions(id) {
    const { data } = await apiClient.get(`/users/${id}/permissions`)
    return data.data
  },
}

export default userService
