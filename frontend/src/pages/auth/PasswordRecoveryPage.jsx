import { useState } from 'react'
import { recoverPassword } from '../../services/authService'
import styles from './PasswordRecoveryPage.module.css'

function PasswordRecoveryPage() {
  const [email, setEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault(); setError(''); setMessage('')
    if (newPassword !== confirmation) { setError('Las contraseñas no coinciden.'); return }
    try { const result = await recoverPassword({ email, new_password: newPassword }); setMessage(result.message) } catch (requestError) { setError(requestError.message) }
  }

  return <main className={styles.page}><section className={styles.card}><p className={styles.eyebrow}>RECUPERACIÓN DE ACCESO</p><h1>Recuperar contraseña</h1><p>Ingresa el correo registrado y define una nueva contraseña segura.</p><form onSubmit={handleSubmit}><label>Correo electrónico<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Nueva contraseña<input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength="8" required /></label><label>Confirmar contraseña<input type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} minLength="8" required /></label>{error && <p className={styles.error}>{error}</p>}{message && <p className={styles.success}>{message}</p>}<button type="submit">Cambiar contraseña</button></form><p className={styles.links}><a href="#">Volver al inicio de sesión</a> · <a href="#crear-cuenta">Crear una cuenta</a></p></section></main>
}

export default PasswordRecoveryPage
