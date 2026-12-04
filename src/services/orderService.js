import apiClient from '../api/client'

const orderService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/orders', { params })
    return data
  },

  async assignmentStats(deliveryDate) {
    const { data } = await apiClient.get('/orders/assignment-stats', {
      params: { delivery_date: deliveryDate },
    })
    return data.data
  },

  async show(id) {
    const { data } = await apiClient.get(`/orders/${id}`)
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/orders', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/orders/${id}`, payload)
    return data
  },

  async transitionStatus(id, payload) {
    const { data } = await apiClient.post(`/orders/${id}/status`, payload)
    return data
  },

  async bulkTransitionStatus(payload) {
    const { data } = await apiClient.post('/orders/bulk-status', payload)
    return data
  },

  async updateFeedback(id, payload) {
    const { data } = await apiClient.put(`/orders/${id}/feedback`, payload)
    return data
  },

  async addComment(id, description) {
    const { data } = await apiClient.post(`/orders/${id}/comments`, { description })
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/orders/${id}`)
    return data
  },
}

export default orderService
