import apiClient from '../api/client'

const inventoryStockService = {
  async list(inventoryId) {
    const { data } = await apiClient.get(`/inventories/${inventoryId}/stock`)
    return data.data
  },

  async update(inventoryId, variantId, payload) {
    const { data } = await apiClient.put(
      `/inventories/${inventoryId}/stock/${variantId}`,
      payload,
    )
    return data
  },

  async adjust(inventoryId, variantId, payload) {
    const { data } = await apiClient.post(
      `/inventories/${inventoryId}/stock/${variantId}/adjust`,
      payload,
    )
    return data
  },

  async updateReserved(inventoryId, variantId, payload) {
    const { data } = await apiClient.post(
      `/inventories/${inventoryId}/stock/${variantId}/reserve`,
      payload,
    )
    return data
  },
}

export default inventoryStockService
