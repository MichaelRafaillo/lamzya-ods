import apiClient from '../api/client'

const roleService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/roles', { params })
    return data
  },

  async show(id) {
    const { data } = await apiClient.get(`/roles/${id}`)
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/roles', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/roles/${id}`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/roles/${id}`)
    return data
  },

  async duplicate(id) {
    const { data } = await apiClient.post(`/roles/${id}/duplicate`)
    return data
  },

  async permissions() {
    const { data } = await apiClient.get('/permissions')
    return data.data
  },

  async auditLogs(params = {}) {
    const { data } = await apiClient.get('/rbac-audit-logs', { params })
    return data
  },
}

export default roleService
