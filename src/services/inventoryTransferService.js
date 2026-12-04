import apiClient from '../api/client'

const inventoryTransferService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/inventory-transfers', { params })
    return { data: data.data, meta: data.meta }
  },

  async show(id) {
    const { data } = await apiClient.get(`/inventory-transfers/${id}`)
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/inventory-transfers', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/inventory-transfers/${id}`, payload)
    return data
  },

  async approve(id) {
    const { data } = await apiClient.post(`/inventory-transfers/${id}/approve`)
    return data
  },

  async cancel(id) {
    const { data } = await apiClient.post(`/inventory-transfers/${id}/cancel`)
    return data
  },
}

export default inventoryTransferService
