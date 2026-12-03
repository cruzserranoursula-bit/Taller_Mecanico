import { useAuth } from '../../context/AuthContext'

function DashboardPage() {
  const { user, logout } = useAuth()

  return (
    <div className="pageContent">
      <header className="pageHeader"><div><p className="eyebrow">OPERACIÓN</p><h1>Administración del taller</h1></div><div className="profileAvatar" title={user.fullName}>{user.fullName?.charAt(0).toUpperCase() || 'U'}</div></header>
      <section className="dashboardCard"><p className="cardLabel">Dashboard</p><h2>Ruta protegida</h2><p>Sesión activa para <strong>{user.fullName}</strong></p><button type="button" onClick={logout}>Cerrar sesión</button></section>
    </div>
  )
}

export default DashboardPage
