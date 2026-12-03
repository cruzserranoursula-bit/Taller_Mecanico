const API_URL = 'http://127.0.0.1:8000'
const errorMessage = (detail, fallback) => Array.isArray(detail) ? detail.map((error) => error.msg).join(' ') : (detail || fallback)

async function request(path, token, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  const body = response.status === 204 ? null : await response.json()
  if (!response.ok) throw new Error(errorMessage(body.detail, 'No fue posible completar la operación de clientes.'))
  return body
}

export const getClients = (token) => request('/api/clients', token)
export const getDuplicateClients = (token) => request('/api/clients/duplicates', token)
export const createClient = (data, token) => request('/api/clients', token, { method: 'POST', body: JSON.stringify(data) })
export const updateClient = (id, data, token) => request(`/api/clients/${id}`, token, { method: 'PUT', body: JSON.stringify(data) })
export const deactivateClient = (id, token) => request(`/api/clients/${id}/deactivate`, token, { method: 'PATCH' })
export const updateClientStatus = (id, is_active, token) => request(`/api/clients/${id}/status`, token, { method: 'PATCH', body: JSON.stringify({ is_active }) })
export const deleteClient = (id, token) => request(`/api/clients/${id}`, token, { method: 'DELETE' })
