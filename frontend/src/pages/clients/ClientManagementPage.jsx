import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { createClient, deleteClient, getClients, getDuplicateClients, updateClient, updateClientStatus } from '../../services/clientService'
import { getWorkshops } from '../../services/workshopService'
import VehicleCreatePage from '../vehicles/VehicleCreatePage'
import styles from './ClientManagementPage.module.css'

const initialForm = {
  workshop_id: '', first_name: '', paternal_surname: '', maternal_surname: '', email: '',
  phone_primary: '', phone_secondary: '', worker_phone: '', street: '', street_number: '',
  state: '', municipality: '', postal_code: '', neighborhood: '',
}
const states = ['Aguascalientes', 'Baja California', 'Ciudad de México', 'Estado de México', 'Jalisco', 'Nuevo León', 'Puebla', 'Querétaro', 'Veracruz']
const municipalities = ['Centro', 'Benito Juárez', 'Cuauhtémoc', 'Guadalajara', 'Monterrey', 'Querétaro', 'Puebla']
const neighborhoods = ['Centro', 'Norte', 'Sur', 'Oriente', 'Poniente']

function clientToForm(client) {
  return Object.fromEntries(Object.keys(initialForm).map((key) => [key, client[key] ?? '']))
}

function ClientManagementPage() {
  const { session } = useAuth()
  const [form, setForm] = useState(initialForm)
  const [clients, setClients] = useState([])
  const [workshops, setWorkshops] = useState([])
  const [duplicates, setDuplicates] = useState([])
  const [editingClient, setEditingClient] = useState(null)
  const [editForm, setEditForm] = useState(initialForm)
  const [viewClient, setViewClient] = useState(null)
  const [vehicleClient, setVehicleClient] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const workshopNames = useMemo(() => new Map(workshops.map((workshop) => [workshop.id, workshop.name])), [workshops])

  async function loadData() {
    try {
      const [loadedClients, loadedWorkshops, loadedDuplicates] = await Promise.all([
        getClients(session.token), getWorkshops(session.token), getDuplicateClients(session.token),
      ])
      setClients(loadedClients)
      setWorkshops(loadedWorkshops.filter((workshop) => workshop.is_active))
      setDuplicates(loadedDuplicates)
    } catch (requestError) { setError(requestError.message) }
  }

  useEffect(() => { loadData() }, [session.token])

  function changeForm(setter) {
    return (event) => {
      const { name, value } = event.target
      setter((current) => ({ ...current, [name]: value }))
    }
  }

  function payloadFrom(data, includeWorkshop) {
    const payload = { ...data }
    if (includeWorkshop) payload.workshop_id = data.workshop_id ? Number(data.workshop_id) : null
    else delete payload.workshop_id
    return payload
  }

  async function handleCreate(event) {
    event.preventDefault()
    setError(''); setMessage('')
    try {
      const client = await createClient(payloadFrom(form, true), session.token)
      setMessage(`Cliente ${client.first_name} registrado correctamente.`)
      setForm(initialForm)
      await loadData()
    } catch (requestError) { setError(requestError.message) }
  }

  function openEdit(client) {
    setEditingClient(client)
    setEditForm(clientToForm(client))
    setError(''); setMessage('')
  }

  async function handleUpdate(event) {
    event.preventDefault()
    setError(''); setMessage('')
    try {
      await updateClient(editingClient.id, payloadFrom(editForm, false), session.token)
      setEditingClient(null)
      setMessage('Datos del cliente actualizados correctamente.')
      await loadData()
    } catch (requestError) { setError(requestError.message) }
  }

  async function handleDeactivate(client) {
    if (!window.confirm(`¿${client.is_active ? 'Suspender' : 'Activar'} a ${client.first_name} ${client.paternal_surname}?`)) return
    setError(''); setMessage('')
    try {
      await updateClientStatus(client.id, !client.is_active, session.token)
      setMessage(`Cliente ${client.is_active ? 'suspendido' : 'activado'} correctamente.`)
      await loadData()
    } catch (requestError) { setError(requestError.message) }
  }
  async function removeClient(client) { if (!window.confirm(`¿Eliminar a ${client.first_name}?`)) return; try { await deleteClient(client.id, session.token); setMessage('Cliente eliminado.'); await loadData() } catch (requestError) { setError(requestError.message) } }

  const clientFields = (data, onChange, prefix = '') => <>
    <div className={styles.gridTwo}>
      <label>Nombre<input name="first_name" value={data.first_name} onChange={onChange} required /></label>
      <label>Apellido paterno<input name="paternal_surname" value={data.paternal_surname} onChange={onChange} required /></label>
    </div>
    <div className={styles.gridTwo}>
      <label>Apellido materno<input name="maternal_surname" value={data.maternal_surname} onChange={onChange} required /></label>
      <label>Correo<input name="email" type="email" value={data.email} onChange={onChange} required /></label>
    </div>
    <div className={styles.gridThree}>
      <label>Teléfono principal<input name="phone_primary" value={data.phone_primary} onChange={onChange} required /></label>
      <label>Teléfono secundario<input name="phone_secondary" value={data.phone_secondary} onChange={onChange} required /></label>
      <label>Teléfono del trabajador<input name="worker_phone" value={data.worker_phone} onChange={onChange} required /></label>
    </div>
    <div className={styles.gridTwo}>
      <label>Calle<input name="street" value={data.street} onChange={onChange} required /></label>
      <label>Número<input name="street_number" value={data.street_number} onChange={onChange} required /></label>
    </div>
    <div className={styles.gridThree}>
      <label>Estado<select name="state" value={data.state} onChange={onChange} required><option value="">Selecciona un estado</option>{states.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Municipio<select name="municipality" value={data.municipality} onChange={onChange} required><option value="">Selecciona un municipio</option>{municipalities.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Código postal<input name="postal_code" inputMode="numeric" value={data.postal_code} onChange={onChange} required /></label>
    </div>
    <label>Colonia<select name="neighborhood" value={data.neighborhood} onChange={onChange} required><option value="">Selecciona una colonia</option>{neighborhoods.map((value) => <option key={value}>{value}</option>)}</select></label>
  </>

  if (vehicleClient) return <VehicleCreatePage selectedClient={vehicleClient} onBack={() => setVehicleClient(null)} />

  return <div className={styles.page}>
    <header className={styles.header}><h1>Administración de clientes</h1><p>Registra clientes, relaciónalos con un taller y mantén su información actualizada.</p></header>
    {error && <p className={styles.error}>{error}</p>}
    {message && <p className={styles.success}>{message}</p>}
    {duplicates.length > 0 && <section className={styles.duplicateWarning}><strong>Clientes duplicados detectados</strong><span>{duplicates.map((client) => `${client.first_name} ${client.paternal_surname} (${client.matches.join(', ')})`).join(' · ')}</span></section>}
    <form className={styles.card} onSubmit={handleCreate}>
      <h2>Registrar cliente</h2>
      <label>Taller asociado<select name="workshop_id" value={form.workshop_id} onChange={changeForm(setForm)}><option value="">Pendiente / sin asociar</option>{workshops.map((workshop) => <option key={workshop.id} value={workshop.id}>{workshop.name}</option>)}</select></label>
      {clientFields(form, changeForm(setForm))}
      <footer className={styles.actions}><button type="submit">Registrar cliente</button></footer>
    </form>
    <section className={styles.card}><h2>Clientes registrados</h2><div className={styles.tableWrap}><table><thead><tr><th>CLIENTE</th><th>CORREO</th><th>TELÉFONO</th><th>TALLER</th><th>ESTADO</th><th>ACCIONES</th></tr></thead><tbody>{clients.map((client) => <tr key={client.id}><td>{client.first_name} {client.paternal_surname} {client.maternal_surname}</td><td>{client.email}</td><td>{client.phone_primary}</td><td>{workshopNames.get(client.workshop_id) || 'Pendiente / sin asociar'}</td><td><span className={client.is_active ? styles.active : styles.inactive}>{client.is_active ? 'Activo' : 'Suspendido'}</span></td><td><button type="button" onClick={() => setViewClient(client)}>Ver</button><button type="button" onClick={() => openEdit(client)}>Editar</button><button type="button" onClick={() => removeClient(client)}>Eliminar</button><button type="button" className={client.is_active ? styles.dangerButton : ''} onClick={() => handleDeactivate(client)}>{client.is_active ? 'Suspender' : 'Activar'}</button></td></tr>)}{clients.length === 0 && <tr><td colSpan="6" className={styles.empty}>Aún no hay clientes registrados.</td></tr>}</tbody></table></div></section>
    {viewClient && <section className={styles.detailCard}><h2>Datos del cliente</h2><p><strong>Nombre:</strong> {viewClient.first_name} {viewClient.paternal_surname} {viewClient.maternal_surname}</p><p><strong>Correo:</strong> {viewClient.email}</p><p><strong>Teléfono:</strong> {viewClient.phone_primary}</p><p><strong>Domicilio:</strong> {viewClient.street} {viewClient.street_number}, {viewClient.neighborhood}, {viewClient.municipality}, {viewClient.state}</p><button type="button" onClick={() => setVehicleClient(viewClient)}>Administrar vehículos</button><button type="button" onClick={() => setViewClient(null)}>Cerrar</button></section>}
    {editingClient && <div className={styles.modalOverlay} role="presentation"><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="edit-client-title"><header><h2 id="edit-client-title">Actualizar clientes</h2><button type="button" aria-label="Cerrar" onClick={() => setEditingClient(null)}>×</button></header><p>Modifica únicamente los datos propios del cliente.</p><form onSubmit={handleUpdate}>{clientFields(editForm, changeForm(setEditForm))}<footer className={styles.actions}><button type="button" className={styles.cancelButton} onClick={() => setEditingClient(null)}>Cancelar</button><button type="submit">Guardar cambios</button></footer></form></section></div>}
  </div>
}

export default ClientManagementPage
