import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { assignRole, getRoleAssignments } from '../../services/roleService'
import { getUsers } from '../../services/userService'
import styles from './CreateRolePage.module.css'

const roleOptions = [{ value: 'ADMIN', label: 'Administrador' }, { value: 'RECEPCIONISTA', label: 'Recepción' }, { value: 'TECNICO', label: 'Técnico' }, { value: 'CLIENTE', label: 'Cliente' }]

function CreateRolePage() {
  const { session } = useAuth()
  const [users, setUsers] = useState([]); const [assignments, setAssignments] = useState([])
  const [form, setForm] = useState({ user_id: '', role_name: '' }); const [message, setMessage] = useState(''); const [error, setError] = useState('')
  async function loadData() { try { const [userData, assignmentData] = await Promise.all([getUsers(session.token), getRoleAssignments(session.token)]); setUsers(userData); setAssignments(assignmentData) } catch (requestError) { setError(requestError.message) } }
  useEffect(() => { loadData() }, [session.token])
  async function handleSubmit(event) { event.preventDefault(); setError(''); setMessage(''); try { await assignRole(Number(form.user_id), form.role_name, session.token); setMessage('Rol asignado correctamente.'); setForm({ user_id: '', role_name: '' }); await loadData() } catch (requestError) { setError(requestError.message) } }
  return <div className={styles.page}><header className={styles.header}><p>CONFIGURACIÓN DE ACCESO</p><h1>Crear rol</h1><span>Asigna los roles permitidos a los usuarios registrados.</span></header><div className={styles.content}><section className={styles.card}><h2>Asignar rol</h2><form onSubmit={handleSubmit} className={styles.form}><label>Usuario<select value={form.user_id} onChange={(event) => setForm((current) => ({ ...current, user_id: event.target.value }))} required><option value="">Selecciona un usuario</option>{users.map((user) => <option key={user.id} value={user.id}>{user.first_name} {user.paternal_surname} {user.maternal_surname}</option>)}</select></label><label>Rol<select value={form.role_name} onChange={(event) => setForm((current) => ({ ...current, role_name: event.target.value }))} required><option value="">Selecciona un rol</option>{roleOptions.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}</select></label>{error && <p className={styles.message}>{error}</p>}{message && <p className={styles.message}>{message}</p>}<button type="submit">Registrar asignación</button></form></section><aside className={styles.card}><h2>Asignaciones registradas</h2>{assignments.map((user) => <p key={user.id}><strong>{user.full_name}:</strong> {user.roles.length ? user.roles.join(', ') : 'Sin roles'}</p>)}</aside></div></div>
}

export default CreateRolePage
