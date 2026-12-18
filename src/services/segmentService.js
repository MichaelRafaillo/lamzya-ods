import apiClient from '../api/client'

const segmentService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/customer-segments', { params })
    return data
  },

  async options() {
    const { data } = await apiClient.get('/customer-segments/options')
    return data.data
  },

  async show(id, params = {}) {
    const { data } = await apiClient.get(`/customer-segments/${id}`, { params })
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/customer-segments', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/customer-segments/${id}`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/customer-segments/${id}`)
    return data
  },

  async preview(payload) {
    const { data } = await apiClient.post('/customer-segments/preview', payload)
    return data.data
  },

  async duplicate(id) {
    const { data } = await apiClient.post(`/customer-segments/${id}/duplicate`)
    return data
  },

  async sync(id) {
    const { data } = await apiClient.post(`/customer-segments/${id}/sync`)
    return data
  },
}

export default segmentService