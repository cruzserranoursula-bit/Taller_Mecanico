import { useAuth } from '../context/AuthContext'

/** Decorator que concentra la restricción de acceso para las vistas de Roles. */
function withAdminProtection(Component) {
  function AdminProtectedComponent(props) {
    const { user } = useAuth()
    if (user?.role !== 'ADMIN') {
      return <section style={{ padding: '48px' }}><h1>Acceso restringido</h1><p>Solo el rol ADMIN puede utilizar este módulo.</p></section>
    }
    return <Component {...props} />
  }
  return AdminProtectedComponent
}

export default withAdminProtection
