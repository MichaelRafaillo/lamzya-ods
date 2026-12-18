import apiClient from '../api/client'

const abandonedCheckoutService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/abandoned-checkouts', { params })
    return data
  },

  async show(id) {
    const { data } = await apiClient.get(`/abandoned-checkouts/${id}`)
    return data.data
  },

  async updateNote(id, adminNote) {
    const { data } = await apiClient.put(`/abandoned-checkouts/${id}/note`, {
      admin_note: adminNote,
    })
    return data
  },

  async sendRecovery(id) {
    const { data } = await apiClient.post(`/abandoned-checkouts/${id}/send-recovery`)
    return data
  },
}

export default abandonedCheckoutService
