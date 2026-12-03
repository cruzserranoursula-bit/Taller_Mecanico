import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { assignRole, getRoleAssignments, getRoles, removeRole } from '../../services/roleService'
import styles from './RolesManagementPage.module.css'
import UserCreatePage from '../users/UserCreatePage'

function RolesManagementPage() {
  const { session } = useAuth()
  const [roles, setRoles] = useState([])
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [selectedRole, setSelectedRole] = useState(null)
  const [error, setError] = useState('')
  const [showUsers, setShowUsers] = useState(false)

  async function loadData() {
    try {
      const [roleData, assignmentData] = await Promise.all([getRoles(session.token), getRoleAssignments(session.token)])
      setRoles(roleData)
      setUsers(assignmentData)
      setSelectedRole((current) => current || roleData[0] || null)
    } catch (requestError) { setError(requestError.message) }
  }

  useEffect(() => { loadData() }, [session.token])

  const filtered = useMemo(() => roles.filter((role) => role.name.toLowerCase().includes(search.toLowerCase())), [roles, search])
  const assigned = users.filter((user) => selectedRole && user.roles.includes(selectedRole.name))
  const available = users.filter((user) => selectedRole && !user.roles.includes(selectedRole.name))
  const activeRoles = roles.filter((role) => role.users_count > 0).length
  const totalAssignments = roles.reduce((total, role) => total + role.users_count, 0)

  async function assign(user) {
    try { await assignRole(user.id, selectedRole.name, session.token); await loadData() } catch (requestError) { setError(requestError.message) }
  }
  async function remove(user) {
    try { await removeRole(user.id, selectedRole.id, session.token); await loadData() } catch (requestError) { setError(requestError.message) }
  }

  if (showUsers) return <UserCreatePage onBack={() => setShowUsers(false)} />

  return (
    <div className={styles.page}>
      <header className={styles.header}><h1>Administración de roles</h1><p>Mantén el catálogo fijo y asócialo con usuarios desde una operación controlada.</p><button type="button" className={styles.usersButton} onClick={() => setShowUsers(true)}>Gestionar usuarios</button></header>
      <section className={styles.stats}><article><span>Roles registrados</span><strong>{roles.length}</strong></article><article><span>Roles activos</span><strong>{activeRoles}</strong></article><article><span>Usuarios asociados</span><strong>{totalAssignments}</strong></article></section>
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.content}>
        <section className={styles.card}>
          <div className={styles.catalogHeader}><h2>Catálogo de roles</h2><div><input placeholder="Buscar rol" value={search} onChange={(event) => setSearch(event.target.value)} /></div></div>
          <div className={styles.tableWrap}><table><thead><tr><th>ROL</th><th>USUARIOS</th><th>ESTADO</th><th>ACTUALIZACIÓN</th><th>ACCIONES</th></tr></thead><tbody>{filtered.map((role) => <tr key={role.id}><td><strong>{role.name}</strong></td><td>{role.users_count}</td><td><span className={role.users_count ? styles.active : styles.inactive}>{role.users_count ? 'Activo' : 'Sin asignaciones'}</span></td><td>Catálogo fijo</td><td><button type="button" onClick={() => setSelectedRole(role)}>Gestionar</button></td></tr>)}</tbody></table></div>
        </section>
        <aside className={styles.card}><h2>Usuarios de {selectedRole?.name || 'rol'}</h2><p>Gestiona las asignaciones del rol seleccionado.</p><h3>Asignados</h3><ul>{assigned.map((user) => <li key={user.id}>{user.full_name}<button type="button" onClick={() => remove(user)}>×</button></li>)}</ul><h3>Disponibles</h3><ul>{available.map((user) => <li key={user.id}>{user.full_name}<button type="button" onClick={() => assign(user)}>+</button></li>)}</ul></aside>
      </div>
    </div>
  )
}

export default RolesManagementPage
