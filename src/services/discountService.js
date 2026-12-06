import apiClient from '../api/client'

const discountService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/discounts', { params })
    return data
  },

  async show(id) {
    const { data } = await apiClient.get(`/discounts/${id}`)
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/discounts', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/discounts/${id}`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/discounts/${id}`)
    return data
  },
}

export default discountService
