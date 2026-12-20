import apiClient from '../api/client'

const salesChannelsService = {
  /** GET /sales-channels */
  async list() {
    const { data } = await apiClient.get('/sales-channels')
    return data.data
  },

  /** GET /sales-channels/:providerKey */
  async show(providerKey) {
    const { data } = await apiClient.get(`/sales-channels/${providerKey}`)
    return data.data
  },

  /** PUT /sales-channels/:providerKey/credentials */
  async saveCredentials(providerKey, payload) {
    const response = await apiClient.put(`/sales-channels/${providerKey}/credentials`, payload)
    return response
  },

  /** POST /sales-channels/:providerKey/oauth/start → { data: { oauth_url } } */
  async startOAuth(providerKey) {
    const { data } = await apiClient.post(`/sales-channels/${providerKey}/oauth/start`)
    return data.data
  },

  /** POST /sales-channels/:providerKey/disconnect */
  async disconnect(providerKey) {
    const response = await apiClient.post(`/sales-channels/${providerKey}/disconnect`)
    return response
  },

  /** GET /sales-channels/:providerKey/assets */
  async getAssets(providerKey) {
    const { data } = await apiClient.get(`/sales-channels/${providerKey}/assets`)
    return data.data
  },

  /** POST /sales-channels/:providerKey/assets/select */
  async selectAssets(providerKey, selections) {
    const response = await apiClient.post(`/sales-channels/${providerKey}/assets/select`, {
      selections,
    })
    return response
  },

  /** POST /sales-channels/:providerKey/catalog/sync */
  async syncCatalog(providerKey) {
    const response = await apiClient.post(`/sales-channels/${providerKey}/catalog/sync`)
    return response
  },

  /** GET /sales-channels/:providerKey/catalog/sync-runs */
  async getSyncRuns(providerKey) {
    const { data } = await apiClient.get(`/sales-channels/${providerKey}/catalog/sync-runs`)
    return data.data
  },

  /** GET /sales-channels/:providerKey/products */
  async getProducts(providerKey, params = {}) {
    const { data } = await apiClient.get(`/sales-channels/${providerKey}/products`, { params })
    return data.data
  },

  /** POST /sales-channels/:providerKey/products/bulk-publish */
  async bulkPublish(providerKey, productIds) {
    const response = await apiClient.post(`/sales-channels/${providerKey}/products/bulk-publish`, {
      product_ids: productIds,
    })
    return response
  },

  /** POST /sales-channels/:providerKey/products/bulk-exclude */
  async bulkExclude(providerKey, productIds) {
    const response = await apiClient.post(`/sales-channels/${providerKey}/products/bulk-exclude`, {
      product_ids: productIds,
    })
    return response
  },

  /** POST /sales-channels/:providerKey/products/retry-failed */
  async retryFailed(providerKey) {
    const response = await apiClient.post(`/sales-channels/${providerKey}/products/retry-failed`)
    return response
  },

  /** GET /sales-channels/:providerKey/products/:productId/override */
  async getProductOverride(providerKey, productId) {
    const { data } = await apiClient.get(
      `/sales-channels/${providerKey}/products/${productId}/override`,
    )
    return data.data
  },

  /** PUT /sales-channels/:providerKey/products/:productId/override */
  async saveProductOverride(providerKey, productId, payload) {
    const response = await apiClient.put(
      `/sales-channels/${providerKey}/products/${productId}/override`,
      payload,
    )
    return response
  },

  /** DELETE /sales-channels/:providerKey/products/:productId/override */
  async deleteProductOverride(providerKey, productId) {
    const response = await apiClient.delete(
      `/sales-channels/${providerKey}/products/${productId}/override`,
    )
    return response
  },

  /** GET /sales-channels/:providerKey/tracking */
  async getTracking(providerKey) {
    const { data } = await apiClient.get(`/sales-channels/${providerKey}/tracking`)
    return data.data
  },

  /** PUT /sales-channels/:providerKey/tracking */
  async saveTracking(providerKey, payload) {
    const response = await apiClient.put(`/sales-channels/${providerKey}/tracking`, payload)
    return response
  },

  /** POST /sales-channels/:providerKey/tracking/test-event */
  async testEvent(providerKey, eventName = null) {
    const payload = {}
    if (eventName) payload.event_name = eventName
    const response = await apiClient.post(
      `/sales-channels/${providerKey}/tracking/test-event`,
      payload,
    )
    return response
  },

  /** GET /sales-channels/:providerKey/diagnostics */
  async getDiagnostics(providerKey) {
    const { data } = await apiClient.get(`/sales-channels/${providerKey}/diagnostics`)
    return data.data
  },
}

export default salesChannelsService
