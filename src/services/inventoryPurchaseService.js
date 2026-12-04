import apiClient from '../api/client'

const inventoryPurchaseService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/inventory-purchases', { params })
    return { data: data.data, meta: data.meta }
  },

  async show(id) {
    const { data } = await apiClient.get(`/inventory-purchases/${id}`)
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/inventory-purchases', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/inventory-purchases/${id}`, payload)
    return data
  },

  async receive(id) {
    const { data } = await apiClient.post(`/inventory-purchases/${id}/receive`)
    return data
  },

  async cancel(id) {
    const { data } = await apiClient.post(`/inventory-purchases/${id}/cancel`)
    return data
  },
}

export default inventoryPurchaseService
