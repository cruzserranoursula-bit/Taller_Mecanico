import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { createWorkshop, deleteWorkshop, getWorkshops, updateWorkshop, updateWorkshopStatus, workshopPhotoUrl } from '../../services/workshopService'
import styles from './WorkshopCreatePage.module.css'

const initialForm = { name: '', contact_email: '', postal_code: '', neighborhood: '', street: '', street_number: 's/n', state: '', municipality: '', rfc: '' }

function WorkshopCreatePage() {
  const { session } = useAuth()
  const [form, setForm] = useState(initialForm)
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [workshops, setWorkshops] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [viewWorkshop, setViewWorkshop] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function loadWorkshops() {
    try { setWorkshops(await getWorkshops(session.token)) } catch (requestError) { setError(requestError.message) }
  }
  useEffect(() => { loadWorkshops() }, [session.token])

  function handleChange(event) { const { name, value } = event.target; setForm((current) => ({ ...current, [name]: value })) }
  function handlePhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024) { setError('La foto debe ser JPG, PNG o WebP y no superar 15 MB.'); event.target.value = ''; return }
    setError(''); setPhoto(file); setPreview(URL.createObjectURL(file))
  }
  function resetForm() { setForm(initialForm); setPhoto(null); setPreview(null); setSelectedId(null) }
  function editWorkshop(workshop) {
    setSelectedId(workshop.id)
    setForm({ name: workshop.name, contact_email: workshop.contact_email, postal_code: workshop.postal_code, neighborhood: workshop.neighborhood, street: workshop.street || '', street_number: workshop.street_number || '', state: workshop.state, municipality: workshop.municipality, rfc: workshop.rfc })
    setPreview(workshopPhotoUrl(workshop.photo_path)); setPhoto(null); setViewWorkshop(null); window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  async function toggleStatus(workshop) {
    try { await updateWorkshopStatus(workshop.id, !workshop.is_active, session.token); setMessage(`Taller ${workshop.is_active ? 'desactivado' : 'activado'}.`); await loadWorkshops() } catch (requestError) { setError(requestError.message) }
  }
  async function removeWorkshop(workshop) { if (!window.confirm(`¿Eliminar ${workshop.name}?`)) return; try { await deleteWorkshop(workshop.id, session.token); setMessage('Taller eliminado.'); await loadWorkshops() } catch (requestError) { setError(requestError.message) } }
  async function handleSubmit(event) {
    event.preventDefault(); setError(''); setMessage('')
    const data = new FormData(); Object.entries(form).forEach(([key, value]) => data.append(key, value)); if (photo) data.append('photo', photo)
    try { const workshop = selectedId ? await updateWorkshop(selectedId, data, session.token) : await createWorkshop(data, session.token); setMessage(selectedId ? `Taller ${workshop.name} actualizado.` : `Taller ${workshop.name} registrado.`); resetForm(); await loadWorkshops() } catch (requestError) { setError(requestError.message) }
  }

  return <div className={styles.page}>
    <header className={styles.header}><h1>Alta de taller mecánico</h1><p>Registra los datos del taller que podrás asociar a tus clientes.</p></header>
    <form className={styles.content} onSubmit={handleSubmit}>
      <div className={styles.leftColumn}>
        <section className={styles.card}><h2>Datos del taller</h2><label>Nombre del taller mecánico<input name="name" value={form.name} onChange={handleChange} required /></label><div className={styles.twoColumns}><label>RFC<input name="rfc" value={form.rfc} onChange={handleChange} required /></label><label>Email de contacto<input name="contact_email" type="email" value={form.contact_email} onChange={handleChange} required /></label></div></section>
        <section className={styles.card}><h2>Domicilio del taller</h2><label>Calle y número<input name="street" value={form.street} onChange={handleChange} required /></label><input name="street_number" value={form.street_number} onChange={handleChange} required hidden /><div className={styles.twoColumns}><label>Colonia<input name="neighborhood" value={form.neighborhood} onChange={handleChange} required /></label><label>Código postal<input name="postal_code" inputMode="numeric" value={form.postal_code} onChange={handleChange} required /></label></div><div className={styles.twoColumns}><label>Estado<input name="state" value={form.state} onChange={handleChange} required /></label><label>Municipio o alcaldía<input name="municipality" value={form.municipality} onChange={handleChange} required /></label></div></section>
      </div>
      <aside className={styles.rightColumn}><section className={styles.card}><h2>Seleccionar foto para subir del mecánico</h2><label className={styles.dropZone}><input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handlePhoto} /><strong>Arrastra y suelta tu imagen aquí</strong><span>o</span><span className={styles.fileButton}>Elegir archivo</span></label>{preview && <img className={styles.preview} src={preview} alt="Vista previa del taller" />}<p className={styles.fileHint}>JPG, PNG o WebP. Máximo 15 MB.</p></section></aside>
      {error && <p className={styles.error}>{error}</p>}{message && <p className={styles.success}>{message}</p>}
      <footer className={styles.actions}><button type="submit">{selectedId ? 'Actualizar taller' : 'Validar y continuar'}</button>{selectedId && <button type="button" className={styles.secondary} onClick={resetForm}>Cancelar edición</button>}</footer>
    </form>
    <section className={styles.listCard}><h2>Talleres registrados</h2><div className={styles.tableWrap}><table><thead><tr><th>TALLER</th><th>RFC</th><th>CONTACTO</th><th>UBICACIÓN</th><th>ESTADO</th><th>ACCIONES</th></tr></thead><tbody>{workshops.map((workshop) => <tr key={workshop.id}><td>{workshop.name}</td><td>{workshop.rfc}</td><td>{workshop.contact_email}</td><td>{workshop.municipality}, {workshop.state}</td><td>{workshop.is_active ? 'Activo' : 'Inactivo'}</td><td><button type="button" onClick={() => setViewWorkshop(workshop)}>Ver</button><button type="button" onClick={() => editWorkshop(workshop)}>Editar</button><button type="button" onClick={() => removeWorkshop(workshop)}>Eliminar</button><button type="button" onClick={() => toggleStatus(workshop)}>{workshop.is_active ? 'Desactivar' : 'Activar'}</button></td></tr>)}</tbody></table></div></section>
    {viewWorkshop && <section className={styles.detailCard}><h2>{viewWorkshop.name}</h2><p><strong>Local:</strong> {viewWorkshop.local_name}</p><p><strong>Dirección:</strong> {viewWorkshop.street} {viewWorkshop.street_number}, {viewWorkshop.neighborhood}, {viewWorkshop.postal_code}</p><button type="button" onClick={() => setViewWorkshop(null)}>Cerrar</button></section>}
  </div>
}

export default WorkshopCreatePage
