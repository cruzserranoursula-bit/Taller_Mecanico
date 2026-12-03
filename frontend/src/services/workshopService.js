const API_URL = 'http://127.0.0.1:8000'
const errorMessage = (detail, fallback) => Array.isArray(detail) ? detail.map((error) => error.msg).join(' ') : (detail || fallback)

async function request(path, token, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...options.headers },
  })
  const body = response.status === 204 ? null : await response.json()
  if (!response.ok) throw new Error(errorMessage(body.detail, 'No fue posible completar la operación del taller.'))
  return body
}

export const getWorkshops = (token) => request('/api/workshops', token)
export const createWorkshop = (data, token) => request('/api/workshops', token, { method: 'POST', body: data })
export const updateWorkshop = (id, data, token) => request(`/api/workshops/${id}`, token, { method: 'PUT', body: data })
export const updateWorkshopStatus = (id, is_active, token) => request(`/api/workshops/${id}/status`, token, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_active }) })
export const deleteWorkshop = (id, token) => request(`/api/workshops/${id}`, token, { method: 'DELETE' })
export const workshopPhotoUrl = (photoPath) => photoPath ? `${API_URL}${photoPath}` : null
