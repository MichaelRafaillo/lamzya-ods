import apiClient from '../api/client'

const customerService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/customers', { params })
    return data
  },

  async options() {
    const { data } = await apiClient.get('/customers/options')
    return data.data
  },

  async show(id) {
    const { data } = await apiClient.get(`/customers/${id}`)
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/customers', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/customers/${id}`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/customers/${id}`)
    return data
  },

  async addComment(id, description) {
    const { data } = await apiClient.post(`/customers/${id}/comments`, {
      description,
    })
    return data
  },
}

export default customerService
