const API_URL = 'http://127.0.0.1:8000'
const errorMessage = (detail, fallback) => Array.isArray(detail) ? detail.map((error) => error.msg).join(' ') : (detail || fallback)

async function request(path, token, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...options.headers },
  })
  const body = response.status === 204 ? null : await response.json()
  if (!response.ok) throw new Error(errorMessage(body.detail, 'No fue posible completar la operación del vehículo.'))
  return body
}

export const getVehicles = (token, clientId = null) => request(`/api/vehicles${clientId ? `?client_id=${clientId}` : ''}`, token)
export const getTechnicians = (token) => request('/api/vehicles/technicians', token)
export const createVehicle = (data, token) => request('/api/vehicles', token, { method: 'POST', body: data })
export const updateVehicle = (vin, data, token) => request(`/api/vehicles/${vin}`, token, { method: 'PUT', body: data })
export const updateVehicleStatus = (vin, is_active, token) => request(`/api/vehicles/${vin}/status`, token, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_active }) })
export const deleteVehicle = (vin, token) => request(`/api/vehicles/${vin}`, token, { method: 'DELETE' })
export const vehiclePhotoUrl = (photoPath) => photoPath ? `${API_URL}${photoPath}` : null
