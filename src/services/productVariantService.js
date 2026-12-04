import apiClient from '../api/client'

const productVariantService = {
  async options(params = {}) {
    const { data } = await apiClient.get('/variants/options', { params })
    return data.data || []
  },
}

export default productVariantService
