const API_URL = 'http://127.0.0.1:8000'

export async function login(credentials) {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  })

  const body = await response.json()
  if (!response.ok) {
    throw new Error(body.detail || 'No fue posible iniciar sesión.')
  }

  return body
}

export async function recoverPassword(payload) {
  const response = await fetch(`${API_URL}/api/auth/recover-password`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
  const body = await response.json()
  if (!response.ok) {
    const detail = Array.isArray(body.detail) ? body.detail.map((error) => error.msg).join(' ') : body.detail
    throw new Error(detail || 'No fue posible actualizar la contraseña.')
  }
  return body
}

/** Contrato de comunicación con el endpoint de registro de FastAPI. */
export async function registerAccount(formData) {
  const response = await fetch(`${API_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData),
  })

  const body = await response.json()
  if (!response.ok) {
    const detail = Array.isArray(body.detail)
      ? body.detail.map((error) => error.msg).join(' ')
      : body.detail
    throw new Error(detail || 'No fue posible crear la cuenta.')
  }

  return body
}
