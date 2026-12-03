const API_URL = 'http://127.0.0.1:8000'

async function request(path, token, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  const body = response.status === 204 ? null : await response.json()
  if (!response.ok) throw new Error(body?.detail || 'No fue posible completar la operación de roles.')
  return body
}

export const getRoles = (token) => request('/api/roles', token)
export const getRoleAssignments = (token) => request('/api/roles/assignments', token)
export const assignRole = (userId, roleName, token) => request('/api/roles/assignments', token, {
  method: 'POST', body: JSON.stringify({ user_id: userId, role_name: roleName }),
})
export const removeRole = (userId, roleId, token) => request(`/api/roles/assignments/${userId}/${roleId}`, token, {
  method: 'DELETE',
})
