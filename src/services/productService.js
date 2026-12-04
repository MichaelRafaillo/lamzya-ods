import apiClient from '../api/client'

function toFormData(payload = {}) {
  const formData = new FormData()

  Object.entries(payload).forEach(([key, value]) => {
    if (key === 'images') {
      if (Array.isArray(value)) {
        value.forEach((file) => {
          if (file instanceof File) {
            formData.append('images[]', file)
          }
        })
      }
      return
    }

    if (value === undefined || value === null) {
      return
    }

    if (typeof value === 'boolean') {
      formData.append(key, value ? '1' : '0')
      return
    }

    if (typeof value === 'object') {
      formData.append(key, JSON.stringify(value))
      return
    }

    formData.append(key, value)
  })

  return formData
}

const productService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/products', { params })
    return data
  },

  async show(id) {
    const { data } = await apiClient.get(`/products/${id}`)
    return data.data
  },

  async stockSummary(id) {
    const { data } = await apiClient.get(`/products/${id}/stock-summary`)
    return data.data
  },

  async create(payload) {
    const hasFiles = Array.isArray(payload.images) && payload.images.some((f) => f instanceof File)
    const body = hasFiles ? toFormData(payload) : payload
    const { data } = await apiClient.post('/products', body)
    return data
  },

  async update(id, payload) {
    const hasFiles = Array.isArray(payload.images) && payload.images.some((f) => f instanceof File)

    if (hasFiles) {
      const { data } = await apiClient.post(`/products/${id}`, toFormData(payload))
      return data
    }

    const { data } = await apiClient.put(`/products/${id}`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/products/${id}`)
    return data
  },
}

export default productService
