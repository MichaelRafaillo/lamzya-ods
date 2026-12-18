import apiClient from '../api/client'

const aiAuditLogService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/ai/audit-logs', { params })
    return data
  },
}

export default aiAuditLogService
