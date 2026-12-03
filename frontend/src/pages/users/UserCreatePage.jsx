import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { createUser, deleteUser, getUsers, updateUser, updateUserStatus } from '../../services/userService'
import styles from './UserCreatePage.module.css'

const initialForm = { full_name: '', age: '', username: '', email: '', password: '', phone: '' }

function UserCreatePage({ onBack = null }) {
  const [form, setForm] = useState(initialForm)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [users, setUsers] = useState([])
  const [editingId, setEditingId] = useState(null)
  const { session } = useAuth()

  async function loadUsers() {
    try { setUsers(await getUsers(session.token)) } catch (requestError) { setError(requestError.message) }
  }
  useEffect(() => { loadUsers() }, [session.token])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)
    try {
      const user = editingId ? await updateUser(editingId, form, session.token) : await createUser(form, session.token)
      setMessage(editingId ? `Usuario ${user.first_name} actualizado correctamente.` : `Usuario ${user.first_name} creado correctamente.`)
      setForm(initialForm); setEditingId(null)
      await loadUsers()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }
  async function toggleStatus(user) {
    try { await updateUserStatus(user.id, !user.is_active, session.token); setMessage(`Usuario ${user.is_active ? 'desactivado' : 'activado'}.`); await loadUsers() } catch (requestError) { setError(requestError.message) }
  }
  function editUser(user) { setEditingId(user.id); setForm({ full_name: `${user.first_name} ${user.paternal_surname} ${user.maternal_surname}`.trim(), age: user.age ?? '', username: user.username, email: user.email, password: '', phone: user.phone }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  async function removeUser(user) { if (!window.confirm(`¿Eliminar a ${user.first_name}?`)) return; try { await deleteUser(user.id, session.token); setMessage('Usuario eliminado.'); await loadUsers() } catch (requestError) { setError(requestError.message) } }

  return (
    <section className={styles.card}>
      {onBack && <button type="button" className={styles.backButton} onClick={onBack}>← Volver a roles</button>}
      <h1>Crear usuario</h1>
      <p>Alta administrativa de usuarios. El rol se asigna desde Crear rol.</p>
      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.fullWidth}>Nombre completo<input name="full_name" value={form.full_name} onChange={handleChange} required /></label>
        <label>Edad<input name="age" type="number" min="1" max="120" value={form.age} onChange={handleChange} required /></label>
        <label>Username<input name="username" value={form.username} onChange={handleChange} required /></label>
        <label>Correo<input type="email" name="email" value={form.email} onChange={handleChange} required /></label>
        <label>Contraseña<input type="password" name="password" value={form.password} onChange={handleChange} required /></label>
        <label>Teléfono<input name="phone" value={form.phone} onChange={handleChange} required /></label>
        {error && <p className={styles.error}>{error}</p>}
        {message && <p className={styles.success}>{message}</p>}
        <button type="submit" disabled={submitting}>{submitting ? 'Guardando…' : editingId ? 'Actualizar usuario' : 'Crear usuario'}</button>
      </form>
      <section className={styles.listSection}><h2>Usuarios creados</h2><div className={styles.tableWrap}><table><thead><tr><th>NOMBRE</th><th>EDAD</th><th>USERNAME</th><th>CORREO</th><th>TELÉFONO</th><th>ESTADO</th><th>ACCIONES</th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td>{user.first_name} {user.paternal_surname} {user.maternal_surname}</td><td>{user.age ?? '—'}</td><td>{user.username || 'Sin username'}</td><td>{user.email}</td><td>{user.phone}</td><td>{user.is_active ? 'Activo' : 'Inactivo'}</td><td><button type="button" onClick={() => editUser(user)}>Editar</button><button type="button" onClick={() => removeUser(user)}>Eliminar</button><button type="button" onClick={() => toggleStatus(user)}>{user.is_active ? 'Desactivar' : 'Activar'}</button></td></tr>)}{users.length === 0 && <tr><td colSpan="7">Aún no hay usuarios creados.</td></tr>}</tbody></table></div></section>
    </section>
  )
}

export default UserCreatePage
