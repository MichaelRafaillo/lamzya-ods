import apiClient from '../api/client'

const analyticsService = {
  async overview({ startDate, endDate } = {}) {
    const params = {}
    if (startDate && endDate) {
      params.start_date = startDate
      params.end_date = endDate
    }

    const { data } = await apiClient.get('/analytics/overview', { params })
    return data.data
  },

  async reports() {
    const { data } = await apiClient.get('/analytics/reports')
    return data.data
  },

  async report(key, { startDate, endDate, metrics, dimension } = {}) {
    const params = {
      dimension: dimension || (key === 'sessions-by-device-type' ? 'device_type' : 'day'),
    }
    if (startDate && endDate) {
      params.start_date = startDate
      params.end_date = endDate
    }
    if (Array.isArray(metrics) && metrics.length > 0) {
      params.metrics = metrics.join(',')
    }

    const { data } = await apiClient.get(`/analytics/reports/${key}`, { params })
    return data.data
  },
}

export default analyticsService
