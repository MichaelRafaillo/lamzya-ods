import apiClient from '../api/client'

const inventoryTransactionService = {
  async list(inventoryId, params = {}) {
    const { data } = await apiClient.get(`/inventories/${inventoryId}/transactions`, {
      params,
    })
    return { data: data.data, meta: data.meta }
  },
}

export default inventoryTransactionService
