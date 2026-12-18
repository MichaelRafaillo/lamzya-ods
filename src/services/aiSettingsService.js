import apiClient from '../api/client'

const aiSettingsService = {
  async status() {
    const { data } = await apiClient.get('/ai/status')
    return data.data
  },

  async show() {
    const { data } = await apiClient.get('/ai/settings')
    return data.data
  },

  async update(payload) {
    const { data } = await apiClient.put('/ai/settings', payload)
    return data
  },

  async test() {
    const { data } = await apiClient.post('/ai/settings/test')
    return data
  },
}

export default aiSettingsService
