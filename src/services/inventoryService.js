import apiClient from '../api/client'

const inventoryService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/inventories', { params })
    return data
  },

  async options() {
    const { data } = await apiClient.get('/inventories/options')
    return data.data
  },

  async show(id) {
    const { data } = await apiClient.get(`/inventories/${id}`)
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/inventories', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/inventories/${id}`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/inventories/${id}`)
    return data
  },
}

export default inventoryService
