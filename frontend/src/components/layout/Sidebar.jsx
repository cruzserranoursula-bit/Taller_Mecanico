import { useAuth } from '../../context/AuthContext'
import styles from './Sidebar.module.css'

const menuItems = ['Dashboard', 'Talleres mecánicos', 'Clientes', 'Crear rol', 'Administrar roles']

function Sidebar({ activeItem, onNavigate }) {
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}><span className={styles.logoMark}>TM</span><span>Taller Mecánico</span></div>
      <p className={styles.sectionTitle}>OPERACIÓN</p>
      <nav aria-label="Menú principal"><ul className={styles.menu}>
        {menuItems.filter((item) => isAdmin || !['Crear rol', 'Administrar roles'].includes(item)).map((item) => (
          <li key={item}><button type="button" className={item === activeItem ? styles.active : styles.item} onClick={() => onNavigate(item)}>{item}</button></li>
        ))}
      </ul></nav>
    </aside>
  )
}

export default Sidebar
