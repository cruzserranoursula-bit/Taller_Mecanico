import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import AppLayout from '../components/layout/AppLayout'
import withAdminProtection from '../decorators/withAdminProtection'
import LoginPage from '../pages/auth/LoginPage'
import PasswordRecoveryPage from '../pages/auth/PasswordRecoveryPage'
import RegisterPage from '../pages/RegisterPage'
import DashboardPage from '../pages/dashboard/DashboardPage'
import WorkshopCreatePage from '../pages/workshops/WorkshopCreatePage'
import ClientManagementPage from '../pages/clients/ClientManagementPage'
import CreateRolePage from '../pages/roles/CreateRolePage'
import RolesManagementPage from '../pages/roles/RolesManagementPage'

const pages = {
  Dashboard: DashboardPage,
  'Talleres mecánicos': WorkshopCreatePage,
  Clientes: ClientManagementPage,
  'Crear rol': withAdminProtection(CreateRolePage),
  'Administrar roles': withAdminProtection(RolesManagementPage),
}

function AppRouter() {
  const { user } = useAuth()
  const [activeItem, setActiveItem] = useState('Dashboard')
  const [publicRoute, setPublicRoute] = useState(() => window.location.hash)
  useEffect(() => {
    const syncRoute = () => setPublicRoute(window.location.hash)
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  if (!user && publicRoute === '#crear-cuenta') return <RegisterPage />
  if (!user && publicRoute === '#recuperar-contrasena') return <PasswordRecoveryPage />
  if (!user) return <LoginPage />
  const ActivePage = pages[activeItem]
  const page = ActivePage ? <ActivePage /> : <section className="pageContent"><h1>Vista no encontrada</h1></section>
  return <AppLayout activeItem={activeItem} onNavigate={setActiveItem}>{page}</AppLayout>
}

export default AppRouter
