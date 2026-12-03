import './vanilla.css'

const API = 'http://127.0.0.1:8000'
const app = document.querySelector('#app')
let session = JSON.parse(localStorage.getItem('taller-session') || 'null')
let currentVehicleFilter = null

const ICONS = {
  Dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  'Talleres mecánicos': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>',
  Clientes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  Vehículos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>',
  'Crear rol': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>',
  'Administrar roles': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
  Usuarios: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M20 8v6"/><path d="M23 11h-6"/></svg>',
}

const FIELD_LABELS = {
  identifier: 'Usuario o correo',
  first_name: 'Nombre',
  paternal_surname: 'Apellido paterno',
  maternal_surname: 'Apellido materno',
  full_name: 'Nombre completo',
  age: 'Edad',
  username: 'Username',
  email: 'Correo electrónico',
  contact_email: 'Email de contacto',
  phone: 'Teléfono',
  phone_primary: 'Teléfono principal',
  phone_secondary: 'Teléfono secundario',
  worker_phone: 'Teléfono del trabajador',
  password: 'Contraseña',
  new_password: 'Nueva contraseña',
  name: 'Nombre del taller',
  rfc: 'RFC',
  street: 'Calle',
  street_number: 'Número',
  neighborhood: 'Colonia',
  postal_code: 'Código postal',
  state: 'Estado',
  municipality: 'Municipio o alcaldía',
  client_id: 'Cliente',
  assigned_technician_user_id: 'Técnico asociado',
  vin: 'VIN',
  plate: 'Placa',
  brand: 'Marca',
  model: 'Modelo',
  vehicle_year: 'Año',
  version: 'Versión',
  color: 'Color',
  user_id: 'Usuario',
  role_name: 'Rol',
}

const escape = (value = '') =>
  String(value ?? '').replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]))

const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'TM'

const translateValidationMsg = (msg = '', fieldKey = '') => {
  if (!msg) return 'Dato inválido.'
  if (fieldKey === 'postal_code' && msg.includes('pattern')) return 'debe tener exactamente 5 dígitos numéricos.'
  if ((fieldKey === 'phone' || fieldKey?.includes('phone')) && msg.includes('pattern')) return 'solo acepta números, espacios y + ( ) -.'
  if (fieldKey === 'username' && msg.includes('pattern')) return 'solo permite letras, números, puntos, guiones y guion bajo.'
  if (msg.includes('valid email')) return 'ingresa un correo electrónico válido.'
  if (msg.includes('valid integer')) return 'debe ser un número entero válido.'
  const minMatch = msg.match(/at least (\d+) characters/i)
  if (minMatch) return `debe tener al menos ${minMatch[1]} caracteres.`
  const maxMatch = msg.match(/at most (\d+) characters/i)
  if (maxMatch) return `no debe superar ${maxMatch[1]} caracteres.`
  const geMatch = msg.match(/greater than or equal to (\d+)/i)
  if (geMatch) return `debe ser mayor o igual a ${geMatch[1]}.`
  const leMatch = msg.match(/less than or equal to (\d+)/i)
  if (leMatch) return `debe ser menor o igual a ${leMatch[1]}.`
  if (msg.includes('Field required')) return 'es obligatorio.'
  return msg
}

const readableError = (detail) => {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        const rawField = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : ''
        const label = FIELD_LABELS[rawField]
        const text = translateValidationMsg(item.msg || item.message || '', rawField)
        return label ? `${label}: ${text}` : text
      })
      .join(' ')
  }
  if (detail && typeof detail === 'object') return detail.msg || detail.message || 'Hay datos inválidos en el formulario.'
  return 'No fue posible completar la operación.'
}

const cleanFormData = (formElement) => {
  const raw = new FormData(formElement)
  const cleaned = new FormData()
  for (const [key, value] of raw.entries()) {
    if (value instanceof File && value.size === 0 && !value.name) continue
    cleaned.append(key, value)
  }
  return cleaned
}

const setAlert = (selector, text, type = 'info') => {
  const el = document.querySelector(selector)
  if (!el) return
  el.className = text ? `alert alert-${type}` : 'alert'
  el.textContent = text
}

const bindModalClose = (containerSelector, closeButtonSelector) => {
  const container = document.querySelector(containerSelector)
  if (!container) return
  const close = () => {
    container.innerHTML = ''
    document.removeEventListener('keydown', onEsc)
  }
  const onEsc = (e) => {
    if (e.key === 'Escape') close()
  }
  document.querySelector(closeButtonSelector)?.addEventListener('click', close)
  container.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop')) close()
  })
  document.addEventListener('keydown', onEsc)
  return close
}

const bindTableSearch = (inputSelector, tableSelector) => {
  const input = document.querySelector(inputSelector)
  const table = document.querySelector(tableSelector)
  if (!input || !table) return
  input.oninput = () => {
    const query = input.value.trim().toLowerCase()
    table.querySelectorAll('tbody tr[data-row]').forEach((tr) => {
      tr.hidden = query ? !tr.textContent.toLowerCase().includes(query) : false
    })
  }
}

const api = async (path, options = {}) => {
  const headers = { ...(options.headers || {}) }
  if (session?.token) headers.Authorization = `Bearer ${session.token}`

  let response
  try {
    response = await fetch(`${API}${path}`, { ...options, headers })
  } catch {
    throw new Error('No se pudo conectar con el servidor (http://127.0.0.1:8000). Verifica que el backend esté encendido.')
  }

  const body = response.status === 204 ? null : await response.json().catch(() => null)
  if (response.status === 401 && path !== '/api/auth/login') {
    localStorage.removeItem('taller-session')
    session = null
    const error = new Error('Tu sesión expiró. Inicia sesión nuevamente.')
    error.isUnauthorized = true
    loginView(error.message)
    throw error
  }
  if (!response.ok) throw new Error(readableError(body?.detail || body))
  return body
}

window.addEventListener('unhandledrejection', (event) => {
  event.preventDefault()
  if (event.reason?.isUnauthorized) return
  const message = readableError(event.reason?.message || event.reason)
  const main = document.querySelector('.main-content') || app
  const previous = document.querySelector('#system-message')
  if (previous) previous.remove()
  main.insertAdjacentHTML('afterbegin', `<p id="system-message" class="alert alert-error">${escape(message)}</p>`)
})

function layout(content, active = 'Dashboard') {
  const navGroups = [
    {
      label: 'Operación',
      items: ['Dashboard', 'Talleres mecánicos', 'Clientes', 'Vehículos'],
    },
    {
      label: 'Administración',
      items: ['Crear rol', 'Administrar roles', 'Usuarios'],
    },
  ]

  const userName = session?.user?.full_name || 'Usuario'
  const userRoles = session?.user?.roles?.length ? session.user.roles.join(', ') : (session?.user?.role || '')

  app.innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        <div>
          <div class="brand-header">
            <div class="brand-logo">TM</div>
            <div>
              <div class="brand-title">Taller Mecánico 3</div>
              <div class="brand-subtitle">Gestión operativa</div>
            </div>
          </div>
          ${navGroups.map((group) => `
            <div class="nav-section-label">${group.label}</div>
            <div class="nav-list">
              ${group.items.map((item) => `
                <button type="button" class="nav-item ${active === item ? 'active' : ''}" data-page="${item}">
                  ${ICONS[item] || ''}
                  <span>${item}</span>
                </button>`).join('')}
            </div>
          `).join('')}
        </div>
        <div class="sidebar-footer">
          <div class="user-card">
            <div class="user-avatar">${escape(initials(userName))}</div>
            <div class="user-meta">
              <div class="user-name">${escape(userName)}</div>
              <div class="user-role">${escape(userRoles)}</div>
            </div>
          </div>
          <button type="button" class="btn-logout" id="logout">Cerrar sesión</button>
        </div>
      </aside>
      <div class="main-wrap">
        <header class="topbar">
          <div class="topbar-breadcrumb">
            <span>Panel</span>
            <span>/</span>
            <strong>${escape(active)}</strong>
          </div>
          <span class="topbar-status"><span class="topbar-dot"></span>Sistema conectado</span>
        </header>
        <main class="main-content">${content}</main>
      </div>
    </div>`

  document.querySelectorAll('[data-page]').forEach((button) => {
    button.onclick = () => navigate(button.dataset.page)
  })
  document.querySelector('#logout').onclick = () => {
    localStorage.removeItem('taller-session')
    session = null
    loginView()
  }
}

function navigate(page) {
  const routes = {
    Dashboard: dashboard,
    'Talleres mecánicos': () => workshops(),
    Clientes: () => clients(),
    Vehículos: () => vehicles(null),
    'Crear rol': () => roles('Crear rol'),
    'Administrar roles': () => roles('Administrar roles'),
    Usuarios: () => users(),
  }
  ;(routes[page] || dashboard)()
}

function authTemplate(title, description, formHtml) {
  return `
    <section class="auth-screen">
      <div class="auth-hero">
        <span class="auth-hero-badge">SISTEMA DE GESTIÓN AUTOMOTRIZ</span>
        <h1>Control integral de talleres, clientes y vehículos</h1>
        <p>Centraliza el registro de sucursales, propietarios, asignaciones de técnicos y control de acceso por roles en una plataforma clara y segura.</p>
        <ul class="auth-features">
          <li>Administración de talleres con ubicación y fotografía</li>
          <li>Registro independiente de clientes y vehículos por VIN</li>
          <li>Control de usuarios con múltiples roles por cuenta</li>
        </ul>
      </div>
      <div class="auth-panel">
        <div class="auth-card">
          <h2>${escape(title)}</h2>
          <p class="auth-desc">${escape(description)}</p>
          ${formHtml}
        </div>
      </div>
    </section>`
}

function loginView(notice = '', isSuccess = false) {
  app.innerHTML = authTemplate(
    'Iniciar sesión',
    'Ingresa tus credenciales para acceder al panel del taller.',
    `<form id="login" class="auth-form">
      <label class="field"><span class="field-label">Correo o username</span><input name="identifier" placeholder="admin o admin@tallermecanico.com" required autocomplete="username"></label>
      <label class="field"><span class="field-label">Contraseña</span><input name="password" type="password" required autocomplete="current-password"></label>
      <p class="${notice ? (isSuccess ? 'alert alert-success' : 'alert alert-error') : 'alert'}" id="auth-error">${escape(notice)}</p>
      <button type="submit" class="btn btn-primary">Ingresar al sistema</button>
      <div class="auth-links">
        <button type="button" class="link-btn" id="go-register">Crear cuenta nueva</button>
        <button type="button" class="link-btn" id="go-recover">¿Olvidaste tu contraseña?</button>
      </div>
    </form>`,
  )
  document.querySelector('#go-register').onclick = registerView
  document.querySelector('#go-recover').onclick = recoverView
  document.querySelector('#login').onsubmit = async (event) => {
    event.preventDefault()
    setAlert('#auth-error', '')
    const data = Object.fromEntries(new FormData(event.target))
    try {
      const result = await api('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      session = { token: result.access_token, user: result }
      localStorage.setItem('taller-session', JSON.stringify(session))
      dashboard()
    } catch (error) {
      setAlert('#auth-error', error.message, 'error')
    }
  }
}

function registerView() {
  app.innerHTML = authTemplate(
    'Crear cuenta',
    'Registra una cuenta de acceso con perfil Cliente.',
    `<form id="register" class="auth-form">
      <div class="field-grid">
        <label class="field"><span class="field-label">Nombre</span><input name="first_name" minlength="2" required></label>
        <label class="field"><span class="field-label">Apellido paterno</span><input name="paternal_surname" minlength="2" required></label>
      </div>
      <div class="field-grid">
        <label class="field"><span class="field-label">Apellido materno</span><input name="maternal_surname" minlength="2" required></label>
        <label class="field"><span class="field-label">Teléfono</span><input name="phone" minlength="7" required></label>
      </div>
      <label class="field"><span class="field-label">Correo electrónico</span><input name="email" type="email" required></label>
      <label class="field"><span class="field-label">Contraseña</span><input name="password" type="password" required><span class="field-hint">Mínimo 8 caracteres, con mayúscula, minúscula y número.</span></label>
      <p class="alert" id="auth-error"></p>
      <button type="submit" class="btn btn-primary">Registrarse</button>
      <div class="auth-links">
        <button type="button" class="link-btn" id="go-login">← Volver a iniciar sesión</button>
      </div>
    </form>`,
  )
  document.querySelector('#go-login').onclick = () => loginView()
  document.querySelector('#register').onsubmit = async (event) => {
    event.preventDefault()
    setAlert('#auth-error', '')
    const data = Object.fromEntries(new FormData(event.target))
    try {
      await api('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      loginView('Cuenta creada correctamente. Ya puedes iniciar sesión.', true)
    } catch (error) {
      setAlert('#auth-error', error.message, 'error')
    }
  }
}

function recoverView() {
  app.innerHTML = authTemplate(
    'Recuperar contraseña',
    'Actualiza tu contraseña usando el correo registrado.',
    `<form id="recover" class="auth-form">
      <label class="field"><span class="field-label">Correo electrónico</span><input name="email" type="email" required></label>
      <label class="field"><span class="field-label">Nueva contraseña</span><input name="new_password" type="password" required><span class="field-hint">Mínimo 8 caracteres, con mayúscula, minúscula y número.</span></label>
      <p class="alert" id="auth-error"></p>
      <button type="submit" class="btn btn-primary">Actualizar contraseña</button>
      <div class="auth-links">
        <button type="button" class="link-btn" id="go-login">← Volver a iniciar sesión</button>
      </div>
    </form>`,
  )
  document.querySelector('#go-login').onclick = () => loginView()
  document.querySelector('#recover').onsubmit = async (event) => {
    event.preventDefault()
    setAlert('#auth-error', '')
    const data = Object.fromEntries(new FormData(event.target))
    try {
      const result = await api('/api/auth/recover-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      loginView(result.message, true)
    } catch (error) {
      setAlert('#auth-error', error.message, 'error')
    }
  }
}

async function dashboard() {
  const userRoles = session?.user?.roles?.length ? session.user.roles.join(', ') : (session?.user?.role || '')
  layout(
    `<div class="page-header">
      <div>
        <h1>Bienvenido, ${escape(session.user.full_name)}</h1>
        <p class="page-subtitle">Resumen operativo general del sistema.</p>
      </div>
      <span class="count-badge">Roles: ${escape(userRoles)}</span>
    </div>
    <section class="kpi-grid" id="dashboard-kpis">
      <article class="kpi-card"><div class="kpi-top"><span class="kpi-label">Talleres</span><div class="kpi-icon">${ICONS['Talleres mecánicos']}</div></div><strong class="kpi-value">—</strong><span class="kpi-foot">Cargando...</span></article>
      <article class="kpi-card"><div class="kpi-top"><span class="kpi-label">Clientes</span><div class="kpi-icon">${ICONS.Clientes}</div></div><strong class="kpi-value">—</strong><span class="kpi-foot">Cargando...</span></article>
      <article class="kpi-card"><div class="kpi-top"><span class="kpi-label">Vehículos</span><div class="kpi-icon">${ICONS.Vehículos}</div></div><strong class="kpi-value">—</strong><span class="kpi-foot">Cargando...</span></article>
      <article class="kpi-card"><div class="kpi-top"><span class="kpi-label">Usuarios</span><div class="kpi-icon">${ICONS.Usuarios}</div></div><strong class="kpi-value">—</strong><span class="kpi-foot">Cargando...</span></article>
    </section>
    <section class="card">
      <div class="card-header">
        <div>
          <h2>Accesos directos</h2>
          <p>Selecciona un módulo para comenzar a capturar o consultar información.</p>
        </div>
      </div>
      <div class="card-body">
        <div class="quick-grid">
          <button type="button" class="quick-card" data-go="Talleres mecánicos"><strong>Talleres mecánicos</strong><span>Registrar sucursales, RFC, dirección y fotografía.</span></button>
          <button type="button" class="quick-card" data-go="Clientes"><strong>Clientes</strong><span>Dar de alta clientes y asociarlos a un taller.</span></button>
          <button type="button" class="quick-card" data-go="Vehículos"><strong>Vehículos</strong><span>Registrar vehículos por VIN, placa y técnico.</span></button>
          <button type="button" class="quick-card" data-go="Usuarios"><strong>Usuarios</strong><span>Administrar cuentas internas del sistema.</span></button>
          <button type="button" class="quick-card" data-go="Crear rol"><strong>Crear rol</strong><span>Asignar roles operativos a los usuarios.</span></button>
          <button type="button" class="quick-card" data-go="Administrar roles"><strong>Administrar roles</strong><span>Consultar catálogo y revocar asignaciones.</span></button>
        </div>
      </div>
    </section>`,
    'Dashboard',
  )

  document.querySelectorAll('[data-go]').forEach((btn) => {
    btn.onclick = () => navigate(btn.dataset.go)
  })

  try {
    const [workshopList, clientList, vehicleList] = await Promise.all([
      api('/api/workshops'),
      api('/api/clients'),
      api('/api/vehicles'),
    ])
    let userList = null
    try {
      userList = await api('/api/users')
    } catch {
      userList = null
    }

    const kpiContainer = document.querySelector('#dashboard-kpis')
    if (!kpiContainer) return
    const activeWorkshops = workshopList.filter((w) => w.is_active).length
    const activeClients = clientList.filter((c) => c.is_active).length
    const activeVehicles = vehicleList.filter((v) => v.is_active).length

    kpiContainer.innerHTML = `
      <article class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Talleres</span><div class="kpi-icon">${ICONS['Talleres mecánicos']}</div></div>
        <strong class="kpi-value">${workshopList.length}</strong>
        <span class="kpi-foot">${activeWorkshops} activos</span>
      </article>
      <article class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Clientes</span><div class="kpi-icon">${ICONS.Clientes}</div></div>
        <strong class="kpi-value">${clientList.length}</strong>
        <span class="kpi-foot">${activeClients} activos</span>
      </article>
      <article class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Vehículos</span><div class="kpi-icon">${ICONS.Vehículos}</div></div>
        <strong class="kpi-value">${vehicleList.length}</strong>
        <span class="kpi-foot">${activeVehicles} activos</span>
      </article>
      <article class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Usuarios</span><div class="kpi-icon">${ICONS.Usuarios}</div></div>
        <strong class="kpi-value">${userList ? userList.length : '—'}</strong>
        <span class="kpi-foot">${userList ? `${userList.filter((u) => u.is_active).length} activos` : 'Solo consulta ADMIN'}</span>
      </article>`
  } catch (error) {
    if (error.isUnauthorized) return
  }
}

async function workshops(feedback = '') {
  let editingId = null
  try {
    const rows = await api('/api/workshops')
    layout(
      `<div class="page-header">
        <div>
          <h1 id="workshop-title">Talleres mecánicos</h1>
          <p class="page-subtitle">Registra y administra los talleres disponibles para asociar clientes.</p>
        </div>
        <span class="count-badge">${rows.length} registrados</span>
      </div>
      <section class="card">
        <div class="card-header">
          <div>
            <h2 id="workshop-form-heading">Registrar nuevo taller</h2>
            <p>Completa los datos fiscales, dirección y fotografía opcional del taller.</p>
          </div>
        </div>
        <div class="card-body">
          <form id="workshop" class="form-stack" enctype="multipart/form-data">
            <div class="form-section">
              <div class="section-title">Información general</div>
              <div class="field-grid cols-3">
                <label class="field"><span class="field-label">Nombre del taller mecánico</span><input name="name" minlength="3" placeholder="Ej. Taller Central" required></label>
                <label class="field"><span class="field-label">RFC</span><input name="rfc" minlength="12" maxlength="13" placeholder="ABC010203XYZ" required></label>
                <label class="field"><span class="field-label">Email de contacto</span><input name="contact_email" type="email" placeholder="contacto@taller.com" required></label>
              </div>
            </div>
            <div class="form-section">
              <div class="section-title">Domicilio</div>
              <div class="field-grid cols-3">
                <label class="field"><span class="field-label">Calle</span><input name="street" minlength="2" required></label>
                <label class="field"><span class="field-label">Número</span><input name="street_number" value="s/n" required></label>
                <label class="field"><span class="field-label">Colonia</span><input name="neighborhood" minlength="2" required></label>
                <label class="field"><span class="field-label">Código postal</span><input name="postal_code" inputmode="numeric" pattern="\\d{5}" maxlength="5" placeholder="5 dígitos" required></label>
                <label class="field"><span class="field-label">Estado</span><input name="state" minlength="2" required></label>
                <label class="field"><span class="field-label">Municipio o alcaldía</span><input name="municipality" minlength="2" required></label>
              </div>
            </div>
            <div class="form-section">
              <div class="section-title">Fotografía del taller</div>
              <div class="upload-box">
                <label class="field">
                  <span class="field-label">Seleccionar foto (opcional)</span>
                  <input id="workshop-photo" name="photo" type="file" accept=".jpg,.jpeg,.png,.webp">
                  <span class="field-hint">Formatos permitidos: JPG, PNG o WebP. Tamaño máximo 15 MB.</span>
                </label>
                <div id="workshop-preview" class="photo-preview"></div>
              </div>
            </div>
            <p id="workshop-message" class="${feedback ? 'alert alert-success' : 'alert'}" aria-live="polite">${escape(feedback)}</p>
            <div class="form-footer">
              <button type="button" class="btn btn-secondary" id="workshop-cancel" hidden>Cancelar edición</button>
              <button type="submit" class="btn btn-primary" id="workshop-submit">Registrar taller</button>
            </div>
          </form>
        </div>
      </section>
      <section class="card">
        <div class="card-header">
          <div>
            <h2>Talleres registrados</h2>
            <p>Listado completo con acciones rápidas de consulta, edición y estado.</p>
          </div>
          <div class="table-toolbar">
            <input type="search" id="workshop-search" class="table-search" placeholder="Buscar por nombre, RFC o ciudad...">
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table" id="workshop-table">
            <thead>
              <tr><th>Taller</th><th>RFC</th><th>Contacto</th><th>Ubicación</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              ${rows.map((row) => `
                <tr data-row>
                  <td><div class="cell-primary">${escape(row.name)}</div><div class="cell-sub">${escape(row.street_address)}</div></td>
                  <td class="mono">${escape(row.rfc)}</td>
                  <td>${escape(row.contact_email)}</td>
                  <td>${escape(row.municipality)}, ${escape(row.state)}</td>
                  <td><span class="status-pill ${row.is_active ? 'is-active' : 'is-inactive'}">${row.is_active ? 'Activo' : 'Inactivo'}</span></td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-sm btn-soft" data-w-detail="${row.id}">Ver</button>
                      <button type="button" class="btn btn-sm btn-secondary" data-w-edit="${row.id}">Editar</button>
                      <button type="button" class="btn btn-sm btn-secondary" data-w-status="${row.id}">${row.is_active ? 'Desactivar' : 'Activar'}</button>
                      <button type="button" class="btn btn-sm btn-danger-soft" data-w-delete="${row.id}">Eliminar</button>
                    </div>
                  </td>
                </tr>`).join('') || '<tr><td colspan="6" class="empty-cell">Aún no hay talleres registrados.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
      <div id="workshop-dialog"></div>`,
      'Talleres mecánicos',
    )

    bindTableSearch('#workshop-search', '#workshop-table')

    const form = document.querySelector('#workshop')
    const preview = document.querySelector('#workshop-preview')
    const cancelBtn = document.querySelector('#workshop-cancel')
    const submitBtn = document.querySelector('#workshop-submit')
    const headingEl = document.querySelector('#workshop-form-heading')

    const resetForm = () => {
      editingId = null
      form.reset()
      form.elements.street_number.value = 's/n'
      preview.innerHTML = ''
      headingEl.textContent = 'Registrar nuevo taller'
      submitBtn.textContent = 'Registrar taller'
      cancelBtn.hidden = true
    }

    cancelBtn.onclick = () => {
      resetForm()
      setAlert('#workshop-message', '')
    }

    document.querySelector('#workshop-photo').onchange = (event) => {
      const file = event.target.files?.[0]
      if (!file) {
        preview.innerHTML = ''
        return
      }
      if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024) {
        setAlert('#workshop-message', 'La foto debe ser JPG, PNG o WebP y no superar 15 MB.', 'error')
        event.target.value = ''
        preview.innerHTML = ''
        return
      }
      setAlert('#workshop-message', '')
      preview.innerHTML = `<img src="${URL.createObjectURL(file)}" alt="Vista previa del taller">`
    }

    form.onsubmit = async (event) => {
      event.preventDefault()
      submitBtn.disabled = true
      setAlert('#workshop-message', 'Guardando taller...', 'info')
      try {
        const data = cleanFormData(form)
        if (editingId) {
          await api(`/api/workshops/${editingId}`, { method: 'PUT', body: data })
          await workshops('Taller actualizado correctamente.')
        } else {
          await api('/api/workshops', { method: 'POST', body: data })
          await workshops('Taller registrado correctamente.')
        }
      } catch (error) {
        if (error.isUnauthorized) return
        setAlert('#workshop-message', error.message, 'error')
        submitBtn.disabled = false
      }
    }

    document.querySelectorAll('[data-w-detail]').forEach((btn) => {
      btn.onclick = () => {
        const w = rows.find((item) => item.id === Number(btn.dataset.wDetail))
        document.querySelector('#workshop-dialog').innerHTML = `
          <div class="modal-backdrop">
            <section class="modal-card">
              <header class="modal-header">
                <h3>${escape(w.name)}</h3>
                <button type="button" class="modal-close" id="close-w-dialog">×</button>
              </header>
              <div class="modal-body">
                <div class="detail-grid">
                  <div class="detail-item"><span>RFC</span><strong class="mono">${escape(w.rfc)}</strong></div>
                  <div class="detail-item"><span>Email de contacto</span><strong>${escape(w.contact_email)}</strong></div>
                  <div class="detail-item"><span>Dirección</span><strong>${escape(w.street_address)}, Col. ${escape(w.neighborhood)}</strong></div>
                  <div class="detail-item"><span>Ubicación</span><strong>CP ${escape(w.postal_code)}, ${escape(w.municipality)}, ${escape(w.state)}</strong></div>
                  <div class="detail-item"><span>Estado</span><strong>${w.is_active ? 'Activo' : 'Inactivo'}</strong></div>
                </div>
                <div class="photo-preview">${w.photo_path ? `<img src="${API}${escape(w.photo_path)}" alt="Foto del taller">` : '<p class="field-hint">Sin fotografía registrada.</p>'}</div>
              </div>
            </section>
          </div>`
        bindModalClose('#workshop-dialog', '#close-w-dialog')
      }
    })

    document.querySelectorAll('[data-w-edit]').forEach((btn) => {
      btn.onclick = () => {
        const w = rows.find((item) => item.id === Number(btn.dataset.wEdit))
        editingId = w.id
        form.elements.name.value = w.name
        form.elements.rfc.value = w.rfc
        form.elements.contact_email.value = w.contact_email
        form.elements.street.value = w.street || w.street_address || ''
        form.elements.street_number.value = w.street_number || 's/n'
        form.elements.neighborhood.value = w.neighborhood
        form.elements.postal_code.value = w.postal_code
        form.elements.state.value = w.state
        form.elements.municipality.value = w.municipality
        preview.innerHTML = w.photo_path ? `<img src="${API}${escape(w.photo_path)}" alt="Foto actual">` : ''
        headingEl.textContent = `Editando taller: ${w.name}`
        submitBtn.textContent = 'Guardar cambios'
        cancelBtn.hidden = false
        setAlert('#workshop-message', '')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    })

    document.querySelectorAll('[data-w-status]').forEach((btn) => {
      btn.onclick = async () => {
        const w = rows.find((item) => item.id === Number(btn.dataset.wStatus))
        try {
          await api(`/api/workshops/${w.id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_active: !w.is_active }),
          })
          await workshops(`Taller ${w.is_active ? 'desactivado' : 'activado'}.`)
        } catch (error) {
          if (error.isUnauthorized) return
          setAlert('#workshop-message', error.message, 'error')
        }
      }
    })

    document.querySelectorAll('[data-w-delete]').forEach((btn) => {
      btn.onclick = async () => {
        const w = rows.find((item) => item.id === Number(btn.dataset.wDelete))
        if (!confirm(`¿Eliminar el taller ${w.name}?`)) return
        try {
          await api(`/api/workshops/${w.id}`, { method: 'DELETE' })
          await workshops('Taller eliminado.')
        } catch (error) {
          if (error.isUnauthorized) return
          setAlert('#workshop-message', error.message, 'error')
        }
      }
    })
  } catch (error) {
    if (error.isUnauthorized) return
    layout(`<p class="alert alert-error">${escape(error.message)}</p>`, 'Talleres mecánicos')
  }
}

async function clients(feedback = '') {
  let editingId = null
  try {
    const [list, shops] = await Promise.all([api('/api/clients'), api('/api/workshops')])
    const activeShops = shops.filter((shop) => shop.is_active)
    const shopNames = new Map(shops.map((shop) => [shop.id, shop.name]))

    layout(
      `<div class="page-header">
        <div>
          <h1>Clientes</h1>
          <p class="page-subtitle">Administra la cartera de clientes, su domicilio y su taller asociado.</p>
        </div>
        <span class="count-badge">${list.length} registrados</span>
      </div>
      <section class="card">
        <div class="card-header">
          <div>
            <h2 id="client-form-heading">Registrar nuevo cliente</h2>
            <p>Un cliente puede registrarse sin taller y asociarse posteriormente.</p>
          </div>
        </div>
        <div class="card-body">
          <form id="client" class="form-stack">
            <div class="form-section">
              <div class="section-title">Datos personales</div>
              <div class="field-grid cols-3">
                <label class="field" id="client-workshop-label">
                  <span class="field-label">Taller asociado</span>
                  <select name="workshop_id">
                    <option value="">Pendiente / sin asociar</option>
                    ${activeShops.map((shop) => `<option value="${shop.id}">${escape(shop.name)}</option>`).join('')}
                  </select>
                </label>
                <label class="field"><span class="field-label">Nombre</span><input name="first_name" minlength="2" required></label>
                <label class="field"><span class="field-label">Apellido paterno</span><input name="paternal_surname" minlength="2" required></label>
                <label class="field"><span class="field-label">Apellido materno</span><input name="maternal_surname" minlength="2" required></label>
                <label class="field"><span class="field-label">Correo electrónico</span><input name="email" type="email" required></label>
              </div>
            </div>
            <div class="form-section">
              <div class="section-title">Teléfonos de contacto</div>
              <div class="field-grid cols-3">
                <label class="field"><span class="field-label">Teléfono principal</span><input name="phone_primary" minlength="7" required></label>
                <label class="field"><span class="field-label">Teléfono secundario</span><input name="phone_secondary" minlength="7" required></label>
                <label class="field"><span class="field-label">Teléfono del trabajador</span><input name="worker_phone" minlength="7" required></label>
              </div>
            </div>
            <div class="form-section">
              <div class="section-title">Domicilio</div>
              <div class="field-grid cols-3">
                <label class="field"><span class="field-label">Calle</span><input name="street" minlength="2" required></label>
                <label class="field"><span class="field-label">Número</span><input name="street_number" required></label>
                <label class="field"><span class="field-label">Colonia</span><input name="neighborhood" list="neighborhood-options" minlength="2" required></label>
                <label class="field"><span class="field-label">Código postal</span><input name="postal_code" inputmode="numeric" pattern="\\d{5}" maxlength="5" placeholder="5 dígitos" required></label>
                <label class="field"><span class="field-label">Municipio o alcaldía</span><input name="municipality" list="municipality-options" minlength="2" required></label>
                <label class="field"><span class="field-label">Estado</span><input name="state" list="state-options" minlength="2" required></label>
              </div>
            </div>
            <datalist id="state-options">
              <option value="Aguascalientes"><option value="Baja California"><option value="Ciudad de México"><option value="Estado de México"><option value="Guanajuato"><option value="Jalisco"><option value="Nuevo León"><option value="Puebla"><option value="Querétaro"><option value="Veracruz">
            </datalist>
            <datalist id="municipality-options">
              <option value="Benito Juárez"><option value="Centro"><option value="Cuauhtémoc"><option value="Guadalajara"><option value="Monterrey"><option value="Puebla"><option value="Querétaro">
            </datalist>
            <datalist id="neighborhood-options">
              <option value="Centro"><option value="Del Valle"><option value="Norte"><option value="Roma Norte"><option value="Sur">
            </datalist>
            <p id="client-message" class="${feedback ? 'alert alert-success' : 'alert'}" aria-live="polite">${escape(feedback)}</p>
            <div class="form-footer">
              <button type="button" class="btn btn-secondary" id="client-cancel" hidden>Cancelar edición</button>
              <button type="submit" class="btn btn-primary" id="client-submit">Registrar cliente</button>
            </div>
          </form>
        </div>
      </section>
      <section class="card">
        <div class="card-header">
          <div>
            <h2>Clientes registrados</h2>
            <p>Consulta vehículos por cliente, actualiza datos o asocia un taller.</p>
          </div>
          <div class="table-toolbar">
            <input type="search" id="client-search" class="table-search" placeholder="Buscar cliente, correo o taller...">
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table" id="client-table">
            <thead>
              <tr><th>Cliente</th><th>Correo y teléfono</th><th>Taller</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              ${list.map((row) => `
                <tr data-row>
                  <td>
                    <div class="cell-primary">${escape(row.first_name)} ${escape(row.paternal_surname)} ${escape(row.maternal_surname)}</div>
                    <div class="cell-sub">${escape(row.municipality)}, ${escape(row.state)}</div>
                  </td>
                  <td><div>${escape(row.email)}</div><div class="cell-sub">${escape(row.phone_primary)}</div></td>
                  <td>${escape(row.workshop_id ? (shopNames.get(row.workshop_id) || `Taller #${row.workshop_id}`) : 'Pendiente')}</td>
                  <td><span class="status-pill ${row.is_active ? 'is-active' : 'is-inactive'}">${row.is_active ? 'Activo' : 'Suspendido'}</span></td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-sm btn-soft" data-c-vehicle="${row.id}">Vehículos</button>
                      <button type="button" class="btn btn-sm btn-secondary" data-c-edit="${row.id}">Editar</button>
                      <button type="button" class="btn btn-sm btn-secondary" data-c-workshop="${row.id}">Taller</button>
                      <button type="button" class="btn btn-sm btn-secondary" data-c-status="${row.id}">${row.is_active ? 'Suspender' : 'Activar'}</button>
                      <button type="button" class="btn btn-sm btn-danger-soft" data-c-delete="${row.id}">Eliminar</button>
                    </div>
                  </td>
                </tr>`).join('') || '<tr><td colspan="5" class="empty-cell">Aún no hay clientes registrados.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
      <div id="client-dialog"></div>`,
      'Clientes',
    )

    bindTableSearch('#client-search', '#client-table')

    const form = document.querySelector('#client')
    const submitBtn = document.querySelector('#client-submit')
    const cancelBtn = document.querySelector('#client-cancel')
    const headingEl = document.querySelector('#client-form-heading')
    const workshopFieldLabel = document.querySelector('#client-workshop-label')

    const resetForm = () => {
      editingId = null
      form.reset()
      workshopFieldLabel.hidden = false
      headingEl.textContent = 'Registrar nuevo cliente'
      submitBtn.textContent = 'Registrar cliente'
      cancelBtn.hidden = true
    }

    cancelBtn.onclick = () => {
      resetForm()
      setAlert('#client-message', '')
    }

    form.onsubmit = async (event) => {
      event.preventDefault()
      submitBtn.disabled = true
      setAlert('#client-message', 'Guardando cliente...', 'info')
      const data = Object.fromEntries(new FormData(form))
      try {
        if (editingId) {
          delete data.workshop_id
          await api(`/api/clients/${editingId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          await clients('Cliente actualizado correctamente.')
        } else {
          data.workshop_id = data.workshop_id ? Number(data.workshop_id) : null
          await api('/api/clients', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          await clients('Cliente registrado correctamente.')
        }
      } catch (error) {
        if (error.isUnauthorized) return
        setAlert('#client-message', error.message, 'error')
        submitBtn.disabled = false
      }
    }

    document.querySelectorAll('[data-c-vehicle]').forEach((btn) => {
      btn.onclick = () => vehicles(Number(btn.dataset.cVehicle))
    })

    document.querySelectorAll('[data-c-edit]').forEach((btn) => {
      btn.onclick = () => {
        const c = list.find((item) => item.id === Number(btn.dataset.cEdit))
        editingId = c.id
        workshopFieldLabel.hidden = true
        for (const field of ['first_name', 'paternal_surname', 'maternal_surname', 'email', 'phone_primary', 'phone_secondary', 'worker_phone', 'street', 'street_number', 'state', 'municipality', 'postal_code', 'neighborhood']) {
          if (form.elements[field]) form.elements[field].value = c[field] ?? ''
        }
        headingEl.textContent = `Editando cliente: ${c.first_name} ${c.paternal_surname}`
        submitBtn.textContent = 'Guardar cambios'
        cancelBtn.hidden = false
        setAlert('#client-message', '')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    })

    document.querySelectorAll('[data-c-workshop]').forEach((btn) => {
      btn.onclick = () => {
        const c = list.find((item) => item.id === Number(btn.dataset.cWorkshop))
        document.querySelector('#client-dialog').innerHTML = `
          <div class="modal-backdrop">
            <section class="modal-card">
              <header class="modal-header">
                <h3>Asociar taller a ${escape(c.first_name)} ${escape(c.paternal_surname)}</h3>
                <button type="button" class="modal-close" id="close-c-dialog">×</button>
              </header>
              <div class="modal-body">
                <form id="associate-workshop" class="form-stack">
                  <label class="field">
                    <span class="field-label">Taller asignado</span>
                    <select name="workshop_id">
                      <option value="">Pendiente / sin asociar</option>
                      ${activeShops.map((shop) => `<option value="${shop.id}" ${shop.id === c.workshop_id ? 'selected' : ''}>${escape(shop.name)}</option>`).join('')}
                    </select>
                  </label>
                  <p id="c-dialog-msg" class="alert"></p>
                  <div class="form-footer">
                    <button type="submit" class="btn btn-primary">Guardar asociación</button>
                  </div>
                </form>
              </div>
            </section>
          </div>`
        bindModalClose('#client-dialog', '#close-c-dialog')
        document.querySelector('#associate-workshop').onsubmit = async (event) => {
          event.preventDefault()
          const workshopVal = new FormData(event.target).get('workshop_id')
          try {
            await api(`/api/clients/${c.id}/workshop`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ workshop_id: workshopVal ? Number(workshopVal) : null }),
            })
            await clients('Asociación de taller actualizada.')
          } catch (error) {
            if (error.isUnauthorized) return
            setAlert('#c-dialog-msg', error.message, 'error')
          }
        }
      }
    })

    document.querySelectorAll('[data-c-status]').forEach((btn) => {
      btn.onclick = async () => {
        const c = list.find((item) => item.id === Number(btn.dataset.cStatus))
        if (!confirm(`¿${c.is_active ? 'Suspender' : 'Activar'} a ${c.first_name} ${c.paternal_surname}?`)) return
        try {
          await api(`/api/clients/${c.id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_active: !c.is_active }),
          })
          await clients(`Cliente ${c.is_active ? 'suspendido' : 'activado'}.`)
        } catch (error) {
          if (error.isUnauthorized) return
          setAlert('#client-message', error.message, 'error')
        }
      }
    })

    document.querySelectorAll('[data-c-delete]').forEach((btn) => {
      btn.onclick = async () => {
        const c = list.find((item) => item.id === Number(btn.dataset.cDelete))
        if (!confirm(`¿Eliminar al cliente ${c.first_name} ${c.paternal_surname}?`)) return
        try {
          await api(`/api/clients/${c.id}`, { method: 'DELETE' })
          await clients('Cliente eliminado.')
        } catch (error) {
          if (error.isUnauthorized) return
          setAlert('#client-message', error.message, 'error')
        }
      }
    })
  } catch (error) {
    if (error.isUnauthorized) return
    layout(`<p class="alert alert-error">${escape(error.message)}</p>`, 'Clientes')
  }
}

async function vehicles(clientId = null, feedback = '') {
  const filterClientId = clientId === null || clientId === undefined ? null : Number(clientId)
  currentVehicleFilter = filterClientId
  try {
    const query = filterClientId ? `?client_id=${filterClientId}` : ''
    const [list, technicians, clientList] = await Promise.all([
      api(`/api/vehicles${query}`),
      api('/api/vehicles/technicians'),
      api('/api/clients'),
    ])
    const client = clientList.find((row) => row.id === filterClientId)
    const clientName = client ? `${client.first_name} ${client.paternal_surname} ${client.maternal_surname}` : 'Todos los clientes'
    const activeClients = clientList.filter((row) => row.is_active)
    const technicianOptions = technicians.map((tech) => `<option value="${tech.id}">${escape(tech.full_name)}</option>`).join('')
    const clientOptions = activeClients
      .map((row) => `<option value="${row.id}" ${row.id === filterClientId ? 'selected' : ''}>${escape(`${row.first_name} ${row.paternal_surname} ${row.maternal_surname}`)}</option>`)
      .join('')

    layout(
      `<div class="page-header">
        <div>
          <h1>Vehículos</h1>
          <p class="page-subtitle">${filterClientId ? `Mostrando vehículos de: <strong>${escape(clientName)}</strong>` : 'Registra vehículos por VIN, asígnalos a un cliente y selecciona al técnico responsable.'}</p>
        </div>
        <div class="header-actions">
          ${filterClientId ? '<button type="button" class="btn btn-secondary" id="back-clients">← Volver a clientes</button><button type="button" class="btn btn-secondary" id="all-vehicles">Ver todos</button>' : ''}
          <span class="count-badge">${list.length} registrados</span>
        </div>
      </div>
      ${activeClients.length === 0 ? '<p class="alert alert-warning">Primero debes registrar al menos un cliente activo en el módulo de Clientes.</p>' : ''}
      ${technicians.length === 0 ? '<p class="alert alert-warning">No hay técnicos activos. Asigna el rol TECNICO a un usuario en Crear rol o Administrar roles.</p>' : ''}
      <section class="card">
        <div class="card-header">
          <div>
            <h2>Registrar nuevo vehículo</h2>
            <p>El VIN actúa como identificador único del vehículo.</p>
          </div>
        </div>
        <div class="card-body">
          <form id="vehicle" class="form-stack" enctype="multipart/form-data">
            <div class="form-section">
              <div class="section-title">Asociación e identificación</div>
              <div class="field-grid cols-3">
                <label class="field">
                  <span class="field-label">Cliente asociado</span>
                  <select name="client_id" required>
                    <option value="">Selecciona un cliente</option>
                    ${clientOptions}
                  </select>
                </label>
                <label class="field">
                  <span class="field-label">Técnico asociado</span>
                  <select name="assigned_technician_user_id" required>
                    <option value="">Selecciona un técnico</option>
                    ${technicianOptions}
                  </select>
                </label>
                <label class="field"><span class="field-label">VIN (17 caracteres)</span><input name="vin" minlength="17" maxlength="17" placeholder="Sin letras I, O ni Q" required></label>
              </div>
            </div>
            <div class="form-section">
              <div class="section-title">Especificaciones del vehículo</div>
              <div class="field-grid cols-3">
                <label class="field"><span class="field-label">Placa</span><input name="plate" minlength="5" maxlength="10" placeholder="ABC-123-A" required></label>
                <label class="field"><span class="field-label">Marca</span><input name="brand" minlength="2" required></label>
                <label class="field"><span class="field-label">Modelo</span><input name="model" required></label>
                <label class="field"><span class="field-label">Año</span><input name="vehicle_year" type="number" min="1886" max="2100" required></label>
                <label class="field"><span class="field-label">Versión</span><input name="version" required></label>
                <label class="field"><span class="field-label">Color</span><input name="color" minlength="2" required></label>
              </div>
            </div>
            <div class="form-section">
              <div class="section-title">Fotografías</div>
              <div class="upload-box">
                <label class="field">
                  <span class="field-label">Foto(s) del vehículo (opcional)</span>
                  <input id="vehicle-photos" type="file" name="photos" accept=".jpg,.jpeg,.png,.webp" multiple>
                  <span class="field-hint">Puedes seleccionar varias imágenes JPG, PNG o WebP (máximo 15 MB c/u).</span>
                </label>
                <div id="photo-preview" class="photo-preview"></div>
              </div>
            </div>
            <p id="vehicle-message" class="${feedback ? 'alert alert-success' : 'alert'}" aria-live="polite">${escape(feedback)}</p>
            <div class="form-footer">
              <button type="submit" class="btn btn-primary" id="vehicle-submit">Registrar vehículo</button>
            </div>
          </form>
        </div>
      </section>
      <section class="card">
        <div class="card-header">
          <div>
            <h2>Vehículos registrados</h2>
            <p>Consulta el detalle, actualiza datos o cambia el estado de operación.</p>
          </div>
          <div class="table-toolbar">
            <input type="search" id="vehicle-search" class="table-search" placeholder="Buscar VIN, placa, marca...">
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table" id="vehicle-table">
            <thead>
              <tr><th>VIN / Placa</th><th>Vehículo</th><th>Cliente</th><th>Técnico</th><th>Fotos</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              ${list.map((row) => {
                const owner = clientList.find((item) => item.id === row.client_id)
                const tech = technicians.find((item) => item.id === row.assigned_technician_user_id)
                return `
                  <tr data-row>
                    <td><div class="mono cell-primary">${escape(row.plate)}</div><div class="mono cell-sub">${escape(row.vin)}</div></td>
                    <td><div class="cell-primary">${escape(row.brand)} ${escape(row.model)}</div><div class="cell-sub">${escape(row.version)} · ${escape(row.vehicle_year)} · ${escape(row.color)}</div></td>
                    <td>${escape(owner ? `${owner.first_name} ${owner.paternal_surname}` : 'Sin cliente')}</td>
                    <td>${escape(tech ? tech.full_name : 'Sin asignar')}</td>
                    <td><span class="count-badge">${row.photo_paths?.length || 0}</span></td>
                    <td><span class="status-pill ${row.is_active ? 'is-active' : 'is-inactive'}">${row.is_active ? 'Activo' : 'Inactivo'}</span></td>
                    <td>
                      <div class="table-actions">
                        <button type="button" class="btn btn-sm btn-soft" data-detail="${escape(row.vin)}">Detalle</button>
                        <button type="button" class="btn btn-sm btn-secondary" data-edit="${escape(row.vin)}">Editar</button>
                        <button type="button" class="btn btn-sm btn-secondary" data-status="${escape(row.vin)}">${row.is_active ? 'Desactivar' : 'Activar'}</button>
                        <button type="button" class="btn btn-sm btn-danger-soft" data-delete="${escape(row.vin)}">Eliminar</button>
                      </div>
                    </td>
                  </tr>`
              }).join('') || '<tr><td colspan="7" class="empty-cell">Aún no hay vehículos registrados.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
      <div id="vehicle-dialog"></div>`,
      'Vehículos',
    )

    bindTableSearch('#vehicle-search', '#vehicle-table')

    document.querySelector('#back-clients')?.addEventListener('click', () => clients())
    document.querySelector('#all-vehicles')?.addEventListener('click', () => vehicles(null))

    document.querySelector('#vehicle-photos').onchange = (event) => {
      const files = [...(event.target.files || [])]
      if (files.some((f) => !['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(f.type) || f.size > 15 * 1024 * 1024)) {
        setAlert('#vehicle-message', 'Cada foto debe ser JPG, PNG o WebP y no superar 15 MB.', 'error')
        event.target.value = ''
        document.querySelector('#photo-preview').innerHTML = ''
        return
      }
      setAlert('#vehicle-message', '')
      document.querySelector('#photo-preview').innerHTML = files
        .map((file) => `<img src="${URL.createObjectURL(file)}" alt="Vista previa de ${escape(file.name)}">`)
        .join('')
    }

    document.querySelector('#vehicle').onsubmit = async (event) => {
      event.preventDefault()
      const submitBtn = document.querySelector('#vehicle-submit')
      submitBtn.disabled = true
      setAlert('#vehicle-message', 'Guardando vehículo...', 'info')
      const form = cleanFormData(event.target)
      try {
        await api('/api/vehicles', { method: 'POST', body: form })
        await vehicles(currentVehicleFilter, 'Vehículo registrado correctamente.')
      } catch (error) {
        if (error.isUnauthorized) return
        setAlert('#vehicle-message', error.message, 'error')
        submitBtn.disabled = false
      }
    }

    document.querySelectorAll('[data-detail]').forEach((button) => {
      button.onclick = () => showVehicleDetail(list.find((row) => row.vin === button.dataset.detail), technicians, clientList)
    })
    document.querySelectorAll('[data-edit]').forEach((button) => {
      button.onclick = () => showVehicleEdit(list.find((row) => row.vin === button.dataset.edit), technicians, activeClients)
    })
    document.querySelectorAll('[data-status]').forEach((button) => {
      button.onclick = async () => {
        const vehicle = list.find((row) => row.vin === button.dataset.status)
        try {
          await api(`/api/vehicles/${vehicle.vin}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_active: !vehicle.is_active }),
          })
          await vehicles(currentVehicleFilter, `Vehículo ${vehicle.is_active ? 'desactivado' : 'activado'}.`)
        } catch (error) {
          if (error.isUnauthorized) return
          setAlert('#vehicle-message', error.message, 'error')
        }
      }
    })
    document.querySelectorAll('[data-delete]').forEach((button) => {
      button.onclick = async () => {
        const vehicle = list.find((row) => row.vin === button.dataset.delete)
        if (!confirm(`¿Eliminar el vehículo con placa ${vehicle.plate}?`)) return
        try {
          await api(`/api/vehicles/${vehicle.vin}`, { method: 'DELETE' })
          await vehicles(currentVehicleFilter, 'Vehículo eliminado.')
        } catch (error) {
          if (error.isUnauthorized) return
          setAlert('#vehicle-message', error.message, 'error')
        }
      }
    })
  } catch (error) {
    if (error.isUnauthorized) return
    layout(`<p class="alert alert-error">${escape(error.message)}</p>`, 'Vehículos')
  }
}

function showVehicleDetail(vehicle, technicians, clientList) {
  const technician = technicians.find((row) => row.id === vehicle.assigned_technician_user_id)
  const owner = clientList.find((row) => row.id === vehicle.client_id)
  const photosHtml = vehicle.photo_paths?.length
    ? vehicle.photo_paths.map((path) => `<img src="${API}${escape(path)}" alt="Foto del vehículo">`).join('')
    : '<p class="field-hint">Sin fotografías registradas.</p>'
  document.querySelector('#vehicle-dialog').innerHTML = `
    <div class="modal-backdrop">
      <section class="modal-card">
        <header class="modal-header">
          <h3>Detalle del vehículo</h3>
          <button type="button" class="modal-close" id="close-dialog">×</button>
        </header>
        <div class="modal-body">
          <div class="detail-grid">
            <div class="detail-item"><span>VIN</span><strong class="mono">${escape(vehicle.vin)}</strong></div>
            <div class="detail-item"><span>Placa</span><strong class="mono">${escape(vehicle.plate)}</strong></div>
            <div class="detail-item"><span>Vehículo</span><strong>${escape(vehicle.brand)} ${escape(vehicle.model)} ${escape(vehicle.version)} (${escape(vehicle.vehicle_year)})</strong></div>
            <div class="detail-item"><span>Color</span><strong>${escape(vehicle.color)}</strong></div>
            <div class="detail-item"><span>Cliente</span><strong>${escape(owner ? `${owner.first_name} ${owner.paternal_surname}` : 'Sin cliente')}</strong></div>
            <div class="detail-item"><span>Técnico</span><strong>${escape(technician?.full_name || 'Sin asignar')}</strong></div>
          </div>
          <div class="photo-preview">${photosHtml}</div>
        </div>
      </section>
    </div>`
  bindModalClose('#vehicle-dialog', '#close-dialog')
}

function showVehicleEdit(vehicle, technicians, activeClients) {
  const techOptions = technicians
    .map((tech) => `<option value="${tech.id}" ${tech.id === vehicle.assigned_technician_user_id ? 'selected' : ''}>${escape(tech.full_name)}</option>`)
    .join('')
  const clientOptions = activeClients
    .map((c) => `<option value="${c.id}" ${c.id === vehicle.client_id ? 'selected' : ''}>${escape(`${c.first_name} ${c.paternal_surname} ${c.maternal_surname}`)}</option>`)
    .join('')
  document.querySelector('#vehicle-dialog').innerHTML = `
    <div class="modal-backdrop">
      <section class="modal-card">
        <header class="modal-header">
          <h3>Actualizar vehículo</h3>
          <button type="button" class="modal-close" id="close-dialog">×</button>
        </header>
        <div class="modal-body">
          <form id="edit-vehicle" class="form-stack" enctype="multipart/form-data">
            <div class="field-grid">
              <label class="field"><span class="field-label">VIN</span><input class="mono" value="${escape(vehicle.vin)}" readonly></label>
              <label class="field">
                <span class="field-label">Cliente asociado</span>
                <select name="client_id" required>
                  <option value="">Selecciona un cliente</option>
                  ${clientOptions}
                </select>
              </label>
              <label class="field"><span class="field-label">Placa</span><input name="plate" minlength="5" maxlength="10" value="${escape(vehicle.plate)}" required></label>
              <label class="field">
                <span class="field-label">Técnico asociado</span>
                <select name="assigned_technician_user_id" required>
                  <option value="">Selecciona un técnico</option>
                  ${techOptions}
                </select>
              </label>
              <label class="field"><span class="field-label">Marca</span><input name="brand" minlength="2" value="${escape(vehicle.brand)}" required></label>
              <label class="field"><span class="field-label">Modelo</span><input name="model" value="${escape(vehicle.model)}" required></label>
              <label class="field"><span class="field-label">Año</span><input name="vehicle_year" type="number" min="1886" max="2100" value="${escape(vehicle.vehicle_year)}" required></label>
              <label class="field"><span class="field-label">Versión</span><input name="version" value="${escape(vehicle.version)}" required></label>
              <label class="field span-full"><span class="field-label">Color</span><input name="color" minlength="2" value="${escape(vehicle.color)}" required></label>
              <label class="field span-full"><span class="field-label">Agregar foto(s) (opcional)</span><input type="file" name="photos" accept=".jpg,.jpeg,.png,.webp" multiple></label>
            </div>
            <p id="edit-vehicle-message" class="alert" aria-live="polite"></p>
            <div class="form-footer">
              <button type="submit" class="btn btn-primary">Guardar cambios</button>
            </div>
          </form>
        </div>
      </section>
    </div>`
  bindModalClose('#vehicle-dialog', '#close-dialog')
  document.querySelector('#edit-vehicle').onsubmit = async (event) => {
    event.preventDefault()
    const data = cleanFormData(event.target)
    try {
      await api(`/api/vehicles/${vehicle.vin}`, { method: 'PUT', body: data })
      await vehicles(currentVehicleFilter, 'Vehículo actualizado correctamente.')
    } catch (error) {
      if (error.isUnauthorized) return
      setAlert('#edit-vehicle-message', error.message, 'error')
    }
  }
}

async function users(feedback = '') {
  let editingId = null
  try {
    const list = await api('/api/users')
    layout(
      `<div class="page-header">
        <div>
          <h1>Usuarios</h1>
          <p class="page-subtitle">Crea y administra las cuentas internas del taller.</p>
        </div>
        <span class="count-badge">${list.length} registrados</span>
      </div>
      <section class="card">
        <div class="card-header">
          <div>
            <h2 id="user-form-heading">Registrar nuevo usuario</h2>
            <p>Los roles adicionales se asignan desde Crear rol o Administrar roles.</p>
          </div>
        </div>
        <div class="card-body">
          <form id="user" class="form-stack" autocomplete="off">
            <div class="field-grid cols-3">
              <label class="field"><span class="field-label">Nombre completo</span><input name="full_name" minlength="2" autocomplete="off" required></label>
              <label class="field"><span class="field-label">Teléfono</span><input name="phone" minlength="7" autocomplete="off" required></label>
              <label class="field"><span class="field-label">Edad</span><input name="age" type="number" min="1" max="120" autocomplete="off" required></label>
              <label class="field"><span class="field-label">Username</span><input name="username" minlength="3" autocomplete="off" data-lpignore="true" required></label>
              <label class="field"><span class="field-label">Correo electrónico</span><input name="email" type="email" autocomplete="off" data-lpignore="true" required></label>
              <label class="field">
                <span class="field-label">Contraseña</span>
                <input id="user-password" name="password" type="password" autocomplete="new-password" data-lpignore="true" required>
                <span class="field-hint" id="user-password-hint">Mín. 8 caracteres, mayúscula, minúscula y número.</span>
              </label>
            </div>
            <p id="user-message" class="${feedback ? 'alert alert-success' : 'alert'}" aria-live="polite">${escape(feedback)}</p>
            <div class="form-footer">
              <button type="button" class="btn btn-secondary" id="user-cancel" hidden>Cancelar edición</button>
              <button type="submit" class="btn btn-primary" id="user-submit">Crear usuario</button>
            </div>
          </form>
        </div>
      </section>
      <section class="card">
        <div class="card-header">
          <div>
            <h2>Usuarios creados</h2>
            <p>Edita información de contacto, cambia estado o elimina cuentas.</p>
          </div>
          <div class="table-toolbar">
            <input type="search" id="user-search" class="table-search" placeholder="Buscar por nombre, username o correo...">
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table" id="user-table">
            <thead>
              <tr><th>Nombre</th><th>Edad</th><th>Username</th><th>Correo</th><th>Teléfono</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              ${list.map((row) => `
                <tr data-row>
                  <td><div class="cell-primary">${escape(row.first_name)} ${escape(row.paternal_surname)} ${escape(row.maternal_surname)}</div></td>
                  <td>${row.age ?? '—'}</td>
                  <td class="mono">${escape(row.username || 'Sin username')}</td>
                  <td>${escape(row.email)}</td>
                  <td>${escape(row.phone)}</td>
                  <td><span class="status-pill ${row.is_active ? 'is-active' : 'is-inactive'}">${row.is_active ? 'Activo' : 'Inactivo'}</span></td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-sm btn-secondary" data-u-edit="${row.id}">Editar</button>
                      <button type="button" class="btn btn-sm btn-secondary" data-u-status="${row.id}">${row.is_active ? 'Desactivar' : 'Activar'}</button>
                      <button type="button" class="btn btn-sm btn-danger-soft" data-u-delete="${row.id}">Eliminar</button>
                    </div>
                  </td>
                </tr>`).join('') || '<tr><td colspan="7" class="empty-cell">Aún no hay usuarios creados.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>`,
      'Usuarios',
    )

    bindTableSearch('#user-search', '#user-table')

    const userForm = document.querySelector('#user')
    const submitBtn = document.querySelector('#user-submit')
    const cancelBtn = document.querySelector('#user-cancel')
    const headingEl = document.querySelector('#user-form-heading')
    const passwordInput = document.querySelector('#user-password')
    const passwordHint = document.querySelector('#user-password-hint')

    userForm.reset()
    setTimeout(() => {
      if (!editingId) userForm.reset()
    }, 100)

    const resetForm = () => {
      editingId = null
      userForm.reset()
      passwordInput.required = true
      passwordInput.placeholder = ''
      passwordHint.textContent = 'Mín. 8 caracteres, mayúscula, minúscula y número.'
      headingEl.textContent = 'Registrar nuevo usuario'
      submitBtn.textContent = 'Crear usuario'
      cancelBtn.hidden = true
    }

    cancelBtn.onclick = () => {
      resetForm()
      setAlert('#user-message', '')
    }

    userForm.onsubmit = async (event) => {
      event.preventDefault()
      submitBtn.disabled = true
      setAlert('#user-message', 'Guardando usuario...', 'info')
      const data = Object.fromEntries(new FormData(userForm))
      data.age = Number(data.age)
      if (editingId && !data.password) delete data.password
      try {
        if (editingId) {
          await api(`/api/users/${editingId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          await users('Usuario actualizado correctamente.')
        } else {
          await api('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          await users('Usuario creado correctamente. Ahora puedes asignarle un rol.')
        }
      } catch (error) {
        if (error.isUnauthorized) return
        setAlert('#user-message', error.message, 'error')
        submitBtn.disabled = false
      }
    }

    document.querySelectorAll('[data-u-edit]').forEach((btn) => {
      btn.onclick = () => {
        const u = list.find((item) => item.id === Number(btn.dataset.uEdit))
        editingId = u.id
        userForm.elements.full_name.value = `${u.first_name} ${u.paternal_surname} ${u.maternal_surname}`.trim()
        userForm.elements.phone.value = u.phone
        userForm.elements.age.value = u.age ?? 18
        userForm.elements.username.value = u.username || ''
        userForm.elements.email.value = u.email
        passwordInput.value = ''
        passwordInput.required = false
        passwordInput.placeholder = 'Dejar vacío para conservar la actual'
        passwordHint.textContent = 'Opcional al editar. Si la cambias: mín. 8 caracteres, mayúscula, minúscula y número.'
        headingEl.textContent = `Editando usuario: ${u.first_name}`
        submitBtn.textContent = 'Guardar cambios'
        cancelBtn.hidden = false
        setAlert('#user-message', '')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    })

    document.querySelectorAll('[data-u-status]').forEach((btn) => {
      btn.onclick = async () => {
        const u = list.find((item) => item.id === Number(btn.dataset.uStatus))
        try {
          await api(`/api/users/${u.id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_active: !u.is_active }),
          })
          await users(`Usuario ${u.is_active ? 'desactivado' : 'activado'}.`)
        } catch (error) {
          if (error.isUnauthorized) return
          setAlert('#user-message', error.message, 'error')
        }
      }
    })

    document.querySelectorAll('[data-u-delete]').forEach((btn) => {
      btn.onclick = async () => {
        const u = list.find((item) => item.id === Number(btn.dataset.uDelete))
        if (!confirm(`¿Eliminar al usuario ${u.first_name} ${u.paternal_surname}?`)) return
        try {
          await api(`/api/users/${u.id}`, { method: 'DELETE' })
          await users('Usuario eliminado.')
        } catch (error) {
          if (error.isUnauthorized) return
          setAlert('#user-message', error.message, 'error')
        }
      }
    })
  } catch (error) {
    if (error.isUnauthorized) return
    layout(`<p class="alert alert-error">${escape(error.message)}</p>`, 'Usuarios')
  }
}

async function roles(activeTab = 'Crear rol', feedback = '') {
  try {
    const [userList, assignments, roleCatalog] = await Promise.all([
      api('/api/users'),
      api('/api/roles/assignments'),
      api('/api/roles'),
    ])
    const roleIdsByName = new Map(roleCatalog.map((r) => [r.name, r.id]))
    const isAdminTab = activeTab === 'Administrar roles'

    const roleSelectOptions = isAdminTab
      ? roleCatalog.map((r) => `<option value="${escape(r.name)}">${escape(r.name)}</option>`).join('')
      : `<option value="ADMIN">Administrador</option>
         <option value="RECEPCIONISTA">Recepción</option>
         <option value="TECNICO">Técnico</option>
         <option value="CLIENTE">Cliente</option>`

    const catalogSection = isAdminTab
      ? `<section class="card">
           <div class="card-header">
             <div>
               <h2>Catálogo de roles del sistema</h2>
               <p>Resumen de asignaciones activas por cada rol fijo.</p>
             </div>
           </div>
           <div class="table-wrap">
             <table class="data-table">
               <thead><tr><th>Rol</th><th>Usuarios asignados</th></tr></thead>
               <tbody>
                 ${roleCatalog.map((r) => `<tr><td><span class="role-badge">${escape(r.name)}</span></td><td><strong>${r.users_count}</strong></td></tr>`).join('')}
               </tbody>
             </table>
           </div>
         </section>`
      : ''

    layout(
      `<div class="page-header">
        <div>
          <h1>${escape(activeTab)}</h1>
          <p class="page-subtitle">${isAdminTab ? 'Consulta el catálogo completo y gestiona las asignaciones por usuario.' : 'Asigna uno o varios roles operativos a usuarios existentes.'}</p>
        </div>
        <span class="count-badge">${assignments.length} usuarios</span>
      </div>
      <section class="card">
        <div class="card-header">
          <div>
            <h2>Asignar rol a usuario</h2>
            <p>Un usuario puede conservar múltiples asignaciones sin sobrescribir las anteriores.</p>
          </div>
        </div>
        <div class="card-body">
          <form id="role" class="form-stack">
            <div class="field-grid">
              <label class="field">
                <span class="field-label">Usuario</span>
                <select name="user_id" required>
                  ${userList.map((u) => `<option value="${u.id}">${escape(`${u.first_name} ${u.paternal_surname} ${u.maternal_surname}`.trim())} (${escape(u.username || u.email)})</option>`).join('')}
                </select>
              </label>
              <label class="field">
                <span class="field-label">Rol</span>
                <select name="role_name">${roleSelectOptions}</select>
              </label>
            </div>
            <p id="role-message" class="${feedback ? 'alert alert-success' : 'alert'}" aria-live="polite">${escape(feedback)}</p>
            <div class="form-footer">
              <button type="submit" class="btn btn-primary" id="role-submit">Registrar asignación</button>
            </div>
          </form>
        </div>
      </section>
      ${catalogSection}
      <section class="card">
        <div class="card-header">
          <div>
            <h2>Asignaciones actuales</h2>
            <p>${isAdminTab ? 'Usa el botón × sobre cada insignia para revocar un rol.' : 'Listado de usuarios y sus roles asignados.'}</p>
          </div>
          <div class="table-toolbar">
            <input type="search" id="role-search" class="table-search" placeholder="Buscar usuario o rol...">
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table" id="role-table">
            <thead>
              <tr><th>Usuario</th><th>Correo</th><th>Roles asignados</th></tr>
            </thead>
            <tbody>
              ${assignments.map((row) => `
                <tr data-row>
                  <td><div class="cell-primary">${escape(row.full_name)}</div><div class="cell-sub mono">${escape(row.username || '')}</div></td>
                  <td>${escape(row.email)}</td>
                  <td>${row.roles.length
                    ? row.roles.map((rName) => `<span class="role-badge">${escape(rName)}${isAdminTab && roleIdsByName.get(rName) ? `<button type="button" class="badge-remove" data-remove-user="${row.id}" data-remove-role="${roleIdsByName.get(rName)}" title="Quitar rol">×</button>` : ''}</span>`).join('')
                    : '<span class="cell-sub">Sin roles adicionales</span>'}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>`,
      activeTab,
    )

    bindTableSearch('#role-search', '#role-table')

    document.querySelector('#role').onsubmit = async (event) => {
      event.preventDefault()
      const submitBtn = document.querySelector('#role-submit')
      submitBtn.disabled = true
      setAlert('#role-message', 'Asignando rol...', 'info')
      const data = Object.fromEntries(new FormData(event.target))
      data.user_id = Number(data.user_id)
      try {
        await api('/api/roles/assignments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        })
        await roles(activeTab, 'Rol asignado correctamente.')
      } catch (error) {
        if (error.isUnauthorized) return
        setAlert('#role-message', error.message, 'error')
        submitBtn.disabled = false
      }
    }

    document.querySelectorAll('[data-remove-role]').forEach((btn) => {
      btn.onclick = async () => {
        const userId = Number(btn.dataset.removeUser)
        const roleId = Number(btn.dataset.removeRole)
        try {
          await api(`/api/roles/assignments/${userId}/${roleId}`, { method: 'DELETE' })
          await roles(activeTab, 'Asignación de rol eliminada.')
        } catch (error) {
          if (error.isUnauthorized) return
          setAlert('#role-message', error.message, 'error')
        }
      }
    })
  } catch (error) {
    if (error.isUnauthorized) return
    layout(`<p class="alert alert-error">${escape(error.message)}</p>`, activeTab)
  }
}

session ? dashboard() : loginView()
