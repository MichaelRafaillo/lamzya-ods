import apiClient from '../api/client'

function toFormData(payload = {}) {
  const formData = new FormData()

  Object.entries(payload).forEach(([key, value]) => {
    if (key === 'image') {
      if (value instanceof File) {
        formData.append('image', value)
      }
      return
    }

    if (value === undefined || value === null || value === '') {
      if (key === 'remove_image' && value) {
        formData.append(key, '1')
      }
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

const collectionService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/collections', { params })
    return data
  },

  async options() {
    const { data } = await apiClient.get('/collections/options')
    return data.data
  },

  async show(id) {
    const { data } = await apiClient.get(`/collections/${id}`)
    return data.data
  },

  async previewCount(payload) {
    const { data } = await apiClient.post('/collections/preview-count', payload)
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/collections', toFormData(payload))
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.post(`/collections/${id}`, toFormData(payload))
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/collections/${id}`)
    return data
  },
}

export default collectionService
