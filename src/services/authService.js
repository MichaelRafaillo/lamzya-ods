import apiClient from '../api/client'

const authService = {
  async login(payload) {
    const { data } = await apiClient.post('/auth/login', payload)
    return data
  },

  async me() {
    const { data } = await apiClient.get('/auth/me')
    return data.data
  },

  async logout() {
    const { data } = await apiClient.post('/auth/logout')
    return data
  },
}

export default authService
