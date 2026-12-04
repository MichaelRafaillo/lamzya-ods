export function getApiMessage(error, fallback = 'Something went wrong.') {
  const data = error?.response?.data

  if (typeof data?.message === 'string' && data.message.trim() !== '') {
    return data.message
  }

  return fallback
}

export function getApiSuccessMessage(response, fallback = 'Action completed successfully.') {
  if (typeof response?.message === 'string' && response.message.trim() !== '') {
    return response.message
  }

  return fallback
}

export function toastVariantForHttpStatus(status) {
  if (!status) {
    return 'danger'
  }

  if (status >= 500) {
    return 'danger'
  }

  if (status === 422) {
    return 'warning'
  }

  if (status === 401 || status === 403) {
    return 'danger'
  }

  if (status === 404) {
    return 'warning'
  }

  if (status >= 400) {
    return 'danger'
  }

  return 'info'
}
