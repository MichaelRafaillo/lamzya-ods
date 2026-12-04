import apiClient from '../api/client'

const categoryService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/categories', { params })
    return data
  },

  async options() {
    const { data } = await apiClient.get('/categories/options')
    return data.data
  },

  async show(id) {
    const { data } = await apiClient.get(`/categories/${id}`)
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/categories', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/categories/${id}`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/categories/${id}`)
    return data
  },
}

export default categoryService
