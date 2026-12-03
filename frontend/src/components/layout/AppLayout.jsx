import Sidebar from './Sidebar'
import styles from './AppLayout.module.css'

function AppLayout({ activeItem, onNavigate, children }) {
  return (
    <div className={styles.layout}>
      <Sidebar activeItem={activeItem} onNavigate={onNavigate} />
      <main className={styles.content}>{children}</main>
    </div>
  )
}

export default AppLayout
