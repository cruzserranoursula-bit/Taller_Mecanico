const API_URL = 'http://127.0.0.1:8000'

export async function createUser(payload, token) {
  const response = await fetch(`${API_URL}/api/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  })

  const body = await response.json()
  if (!response.ok) {
    const detail = Array.isArray(body.detail)
      ? body.detail.map((error) => error.msg).join(' ')
      : body.detail
    throw new Error(detail || 'No fue posible crear el usuario.')
  }
  return body
}

export async function getUsers(token) {
  const response = await fetch(`${API_URL}/api/users`, { headers: { Authorization: `Bearer ${token}` } })
  const body = await response.json()
  if (!response.ok) throw new Error(body.detail || 'No fue posible cargar los usuarios.')
  return body
}

export async function updateUserStatus(id, is_active, token) {
  const response = await fetch(`${API_URL}/api/users/${id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ is_active }) })
  const body = await response.json()
  if (!response.ok) throw new Error(body.detail || 'No fue posible actualizar el estado del usuario.')
  return body
}

export async function updateUser(id, payload, token) {
  const response = await fetch(`${API_URL}/api/users/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) })
  const body = await response.json()
  if (!response.ok) throw new Error(body.detail || 'No fue posible actualizar el usuario.')
  return body
}

export async function deleteUser(id, token) {
  const response = await fetch(`${API_URL}/api/users/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
  if (!response.ok) { const body = await response.json(); throw new Error(body.detail || 'No fue posible eliminar el usuario.') }
}
