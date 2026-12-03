import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { getClients } from '../../services/clientService'
import { createVehicle, deleteVehicle, getTechnicians, getVehicles, updateVehicle, updateVehicleStatus, vehiclePhotoUrl } from '../../services/vehicleService'
import styles from './VehicleCreatePage.module.css'

const initialForm = { client_id: '', vin: '', model: '', color: '', assigned_technician_user_id: '', plate: '', vehicle_year: '', brand: '', version: '' }

function vehicleToForm(vehicle) {
  return {
    client_id: String(vehicle.client_id ?? ''),
    vin: vehicle.vin ?? '',
    model: vehicle.model ?? '',
    color: vehicle.color ?? '',
    assigned_technician_user_id: String(vehicle.assigned_technician_user_id ?? ''),
    plate: vehicle.plate ?? '',
    vehicle_year: String(vehicle.vehicle_year ?? ''),
    brand: vehicle.brand ?? '',
    version: vehicle.version ?? '',
  }
}

function VehicleCreatePage({ selectedClient = null, onBack = null }) {
  const { session, user } = useAuth()
  const [form, setForm] = useState(initialForm)
  const [clients, setClients] = useState([])
  const [technicians, setTechnicians] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [photos, setPhotos] = useState([])
  const [previews, setPreviews] = useState([])
  const [viewVehicle, setViewVehicle] = useState(null)
  const [editingVehicle, setEditingVehicle] = useState(null)
  const [editForm, setEditForm] = useState(initialForm)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const clientNames = useMemo(() => new Map(clients.map((client) => [client.id, `${client.first_name} ${client.paternal_surname} ${client.maternal_surname}`])), [clients])
  const technicianNames = useMemo(() => new Map(technicians.map((technician) => [technician.id, technician.full_name])), [technicians])
  const canRegister = ['ADMIN', 'RECEPCIONISTA'].includes(user?.role)

  async function loadData() {
    try {
      const [loadedVehicles, loadedClients, loadedTechnicians] = await Promise.all([getVehicles(session.token, selectedClient?.id), getClients(session.token), getTechnicians(session.token)])
      setVehicles(loadedVehicles); setClients(loadedClients.filter((client) => client.is_active)); setTechnicians(loadedTechnicians)
    } catch (requestError) { setError(requestError.message) }
  }
  useEffect(() => { loadData() }, [session.token, selectedClient?.id])
  useEffect(() => {
    if (selectedClient) setForm((current) => ({ ...current, client_id: String(selectedClient.id) }))
  }, [selectedClient])

  function handleChange(event) { const { name, value } = event.target; setForm((current) => ({ ...current, [name]: value })) }
  function handlePhoto(event) {
    const selectedFiles = Array.from(event.target.files || [])
    if (!selectedFiles.length) return
    if (selectedFiles.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024)) { setError('Cada foto debe ser JPG, PNG o WebP y no superar 15 MB.'); event.target.value = ''; return }
    setError(''); setPhotos(selectedFiles); setPreviews(selectedFiles.map((file) => URL.createObjectURL(file)))
  }
  async function handleSubmit(event) {
    event.preventDefault(); setError(''); setMessage('')
    const data = new FormData()
    Object.entries(form).forEach(([key, value]) => { if (value !== '') data.append(key, value) })
    photos.forEach((photo) => data.append('photos', photo))
    try {
      const vehicle = await createVehicle(data, session.token)
      setMessage(`Vehículo ${vehicle.plate} registrado correctamente.`)
      setForm({ ...initialForm, client_id: selectedClient ? String(selectedClient.id) : '' }); setPhotos([]); setPreviews([])
      await loadData()
    } catch (requestError) { setError(requestError.message) }
  }
  async function toggleStatus(vehicle) {
    try { await updateVehicleStatus(vehicle.vin, !vehicle.is_active, session.token); setMessage(`Vehículo ${vehicle.is_active ? 'desactivado' : 'activado'}.`); await loadData() } catch (requestError) { setError(requestError.message) }
  }
  async function removeVehicle(vehicle) { if (!window.confirm(`¿Eliminar el vehículo ${vehicle.plate}?`)) return; try { await deleteVehicle(vehicle.vin, session.token); setMessage('Vehículo eliminado.'); await loadData() } catch (requestError) { setError(requestError.message) } }

  function openUpdate(vehicle) {
    setEditingVehicle(vehicle)
    setEditForm(vehicleToForm(vehicle))
    setError('')
    setMessage('')
  }

  async function handleUpdate(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    const data = new FormData()
    ;['client_id', 'plate', 'brand', 'model', 'vehicle_year', 'version', 'color', 'assigned_technician_user_id'].forEach((key) => data.append(key, editForm[key]))
    try {
      const vehicle = await updateVehicle(editingVehicle.vin, data, session.token)
      setEditingVehicle(null)
      setMessage(`Vehículo ${vehicle.plate} actualizado correctamente.`)
      await loadData()
    } catch (requestError) { setError(requestError.message) }
  }

  return <div className={styles.page}>
    <header className={styles.header}>{onBack && <button type="button" className={styles.backButton} onClick={onBack}>← Volver a clientes</button>}<h1>Registro de vehículos</h1><p>Asocia un vehículo a un cliente existente y, si corresponde, a un técnico.</p></header>
    {error && <p className={styles.error}>{error}</p>}{message && <p className={styles.success}>{message}</p>}
    {!canRegister && <p className={styles.error}>Solo ADMIN y RECEPCIONISTA pueden registrar vehículos.</p>}
    <form className={styles.form} onSubmit={handleSubmit}>
      <section className={styles.card}><h2>Datos del vehículo</h2><div className={styles.gridTwo}><label>Cliente existente<select name="client_id" value={form.client_id} onChange={handleChange} required disabled={!canRegister || Boolean(selectedClient)}><option value="">Selecciona un cliente</option>{clients.map((client) => <option key={client.id} value={client.id}>{clientNames.get(client.id)}</option>)}</select></label><label>Técnico asignado<select name="assigned_technician_user_id" value={form.assigned_technician_user_id} onChange={handleChange} required disabled={!canRegister}><option value="">Selecciona un técnico</option>{technicians.map((technician) => <option key={technician.id} value={technician.id}>{technician.full_name}</option>)}</select></label></div><div className={styles.gridTwo}><label>VIN<input name="vin" value={form.vin} onChange={handleChange} maxLength="17" placeholder="17 caracteres" required disabled={!canRegister} /></label><label>Placa<input name="plate" value={form.plate} onChange={handleChange} placeholder="ABC-123-A" required disabled={!canRegister} /></label></div><div className={styles.gridThree}><label>Marca<input name="brand" value={form.brand} onChange={handleChange} required disabled={!canRegister} /></label><label>Modelo<input name="model" value={form.model} onChange={handleChange} required disabled={!canRegister} /></label><label>Año<input name="vehicle_year" type="number" min="1886" max="2100" value={form.vehicle_year} onChange={handleChange} required disabled={!canRegister} /></label></div><div className={styles.gridTwo}><label>Versión<input name="version" value={form.version} onChange={handleChange} required disabled={!canRegister} /></label><label>Color<input name="color" value={form.color} onChange={handleChange} required disabled={!canRegister} /></label></div></section>
      <aside className={styles.card}><h2>Fotos del vehículo</h2><label className={styles.dropZone}><input type="file" accept=".jpg,.jpeg,.png,.webp" multiple onChange={handlePhoto} disabled={!canRegister} /><strong>Arrastra o selecciona una o varias imágenes</strong><span>o</span><span className={styles.fileButton}>Elegir archivos</span></label>{previews.length > 0 && <div className={styles.previewGrid}>{previews.map((preview, index) => <img key={preview} className={styles.preview} src={preview} alt={`Vista previa ${index + 1} del vehículo`} />)}</div>}<p>JPG, PNG o WebP. Máximo 15 MB cada una.</p></aside>
      <footer className={styles.actions}><button type="submit" disabled={!canRegister}>Registrar vehículo</button></footer>
    </form>
    <section className={styles.listCard}><h2>Vehículos registrados</h2><div className={styles.tableWrap}><table><thead><tr><th>VIN</th><th>PLACA</th><th>VEHÍCULO</th><th>CLIENTE</th><th>TÉCNICO</th><th>FOTOS</th><th>GUARDADO</th><th>ESTADO</th><th>ACCIÓN</th></tr></thead><tbody>{vehicles.map((vehicle) => <tr key={vehicle.vin}><td>{vehicle.vin}</td><td>{vehicle.plate}</td><td>{vehicle.brand} {vehicle.model} {vehicle.vehicle_year}</td><td>{clientNames.get(vehicle.client_id) || 'Sin cliente'}</td><td>{technicianNames.get(vehicle.assigned_technician_user_id) || 'Sin asignar'}</td><td>{vehicle.photo_paths?.length || 0}</td><td>{vehicle.is_saved ? 'Sí' : 'No'}</td><td>{vehicle.is_active ? 'Activo' : 'Inactivo'}</td><td><button type="button" className={styles.detailButton} onClick={() => setViewVehicle(vehicle)}>Ver detalle</button>{canRegister && <button type="button" className={styles.detailButton} onClick={() => openUpdate(vehicle)}>Editar</button>}<button type="button" className={styles.detailButton} onClick={() => removeVehicle(vehicle)}>Eliminar</button><button type="button" className={styles.detailButton} onClick={() => toggleStatus(vehicle)}>{vehicle.is_active ? 'Desactivar' : 'Activar'}</button></td></tr>)}{vehicles.length === 0 && <tr><td colSpan="9" className={styles.empty}>Aún no hay vehículos registrados.</td></tr>}</tbody></table></div></section>
    {viewVehicle && <section className={styles.detailCard}><h2>Detalle del vehículo</h2><p><strong>VIN:</strong> {viewVehicle.vin}</p><p><strong>Placa:</strong> {viewVehicle.plate}</p><p><strong>Vehículo:</strong> {viewVehicle.brand} {viewVehicle.model} {viewVehicle.version}, {viewVehicle.vehicle_year}</p><p><strong>Color:</strong> {viewVehicle.color}</p><p><strong>Técnico:</strong> {technicianNames.get(viewVehicle.assigned_technician_user_id) || 'Sin asignar'}</p>{viewVehicle.photo_paths?.length > 0 && <div className={styles.previewGrid}>{viewVehicle.photo_paths.map((path) => <img key={path} className={styles.preview} src={vehiclePhotoUrl(path)} alt={`Foto del vehículo ${viewVehicle.plate}`} />)}</div>}<button type="button" className={styles.detailButton} onClick={() => setViewVehicle(null)}>Cerrar</button></section>}
    {editingVehicle && <div className={styles.modalOverlay} role="presentation"><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="update-vehicle-title"><header className={styles.modalHeader}><div><h2 id="update-vehicle-title">Actualizar vehículo</h2><p>Completa todos los campos para guardar los cambios.</p></div><button type="button" className={styles.closeButton} aria-label="Cerrar" onClick={() => setEditingVehicle(null)}>×</button></header><form className={styles.modalForm} onSubmit={handleUpdate}><label>VIN<input value={editForm.vin} readOnly aria-readonly="true" /></label><div className={styles.gridTwo}><label>Cliente existente<select name="client_id" value={editForm.client_id} onChange={(event) => setEditForm((current) => ({ ...current, client_id: event.target.value }))} required><option value="">Selecciona un cliente</option>{clients.map((client) => <option key={client.id} value={client.id}>{clientNames.get(client.id)}</option>)}</select></label><label>Técnico asignado<select name="assigned_technician_user_id" value={editForm.assigned_technician_user_id} onChange={(event) => setEditForm((current) => ({ ...current, assigned_technician_user_id: event.target.value }))} required><option value="">Selecciona un técnico</option>{technicians.map((technician) => <option key={technician.id} value={technician.id}>{technician.full_name}</option>)}</select></label></div><div className={styles.gridTwo}><label>Placa<input name="plate" value={editForm.plate} onChange={(event) => setEditForm((current) => ({ ...current, plate: event.target.value }))} required /></label><label>Año<input name="vehicle_year" type="number" min="1886" max="2100" value={editForm.vehicle_year} onChange={(event) => setEditForm((current) => ({ ...current, vehicle_year: event.target.value }))} required /></label></div><div className={styles.gridTwo}><label>Marca<input name="brand" value={editForm.brand} onChange={(event) => setEditForm((current) => ({ ...current, brand: event.target.value }))} required /></label><label>Modelo<input name="model" value={editForm.model} onChange={(event) => setEditForm((current) => ({ ...current, model: event.target.value }))} required /></label></div><div className={styles.gridTwo}><label>Versión<input name="version" value={editForm.version} onChange={(event) => setEditForm((current) => ({ ...current, version: event.target.value }))} required /></label><label>Color<input name="color" value={editForm.color} onChange={(event) => setEditForm((current) => ({ ...current, color: event.target.value }))} required /></label></div><footer className={styles.modalActions}><button type="button" className={styles.cancelButton} onClick={() => setEditingVehicle(null)}>Cancelar</button><button type="submit" className={styles.saveButton}>Guardar cambios</button></footer></form></section></div>}
  </div>
}

export default VehicleCreatePage
