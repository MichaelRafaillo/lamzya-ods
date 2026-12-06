import apiClient from '../api/client'

const shippingRateService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/shipping-rates', { params })
    return data
  },

  async show(id) {
    const { data } = await apiClient.get(`/shipping-rates/${id}`)
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/shipping-rates', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/shipping-rates/${id}`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/shipping-rates/${id}`)
    return data
  },
}

export default shippingRateService
