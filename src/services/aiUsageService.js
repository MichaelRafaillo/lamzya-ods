import apiClient from '../api/client'

const aiUsageService = {
  async overview({ startDate, endDate } = {}) {
    const { data } = await apiClient.get('/ai/usage', {
      params: {
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      },
    })
    return data
  },
}

export default aiUsageService
