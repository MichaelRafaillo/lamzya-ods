import apiClient from '../api/client'

const dashboardService = {
  async daily({ startDate, endDate, date } = {}) {
    const params = {}
    if (startDate && endDate) {
      params.start_date = startDate
      params.end_date = endDate
    } else if (date) {
      params.date = date
    }

    const { data } = await apiClient.get('/dashboard/daily', { params })
    return data.data
  },
}

export default dashboardService
