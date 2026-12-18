import apiClient from '../api/client'

const cmsPageService = {
  async list(params = {}) {
    const { data } = await apiClient.get('/cms-pages', { params })
    return data
  },

  async show(id) {
    const { data } = await apiClient.get(`/cms-pages/${id}`)
    return data.data
  },

  async create(payload) {
    const { data } = await apiClient.post('/cms-pages', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/cms-pages/${id}`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/cms-pages/${id}`)
    return data
  },

  async sectionTypes() {
    const { data } = await apiClient.get('/cms-section-types')
    return data.data || []
  },

  async uploadImage(file) {
    const formData = new FormData()
    formData.append('image', file)
    const { data } = await apiClient.post('/cms-media', formData)
    return data.data
  },
}

export default cmsPageService
