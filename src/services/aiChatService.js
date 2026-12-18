import apiClient from '../api/client'

const aiChatService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/ai/conversations', { params })
    return data
  },

  async create(payload = {}) {
    const { data } = await apiClient.post('/ai/conversations', payload)
    return data.data
  },

  async show(id, params = {}) {
    const { data } = await apiClient.get(`/ai/conversations/${id}`, { params })
    return data
  },

  async listMessages(conversationId, params = {}) {
    const { data } = await apiClient.get(`/ai/conversations/${conversationId}/messages`, {
      params,
    })
    return data
  },

  async sendMessage(conversationId, content) {
    const { data } = await apiClient.post(`/ai/conversations/${conversationId}/messages`, {
      content,
    })
    return data.data
  },

  async remove(conversationId) {
    const { data } = await apiClient.delete(`/ai/conversations/${conversationId}`)
    return data
  },
}

export default aiChatService
