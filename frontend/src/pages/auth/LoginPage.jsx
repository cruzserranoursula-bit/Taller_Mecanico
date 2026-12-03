import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import styles from './LoginPage.module.css'

function LoginPage() {
  const { login } = useAuth()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login({ identifier, password })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.branding}>
        <div className={styles.brandingContent}>
          <p className={styles.eyebrow}>Sistema de gestión</p>
          <h1>Taller Mecánico</h1>
          <p>Administra la operación de tu taller desde un solo lugar.</p>
        </div>
      </section>

      <section className={styles.formSection} aria-labelledby="login-title">
        <form className={styles.form} onSubmit={handleSubmit}>
          <p className={styles.welcome}>Bienvenido</p>
          <h2 id="login-title">Iniciar sesión</h2>
          <p className={styles.formDescription}>Ingresa tus datos para continuar.</p>

          <label>
            Usuario o correo electrónico
            <input type="text" name="identifier" value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="username" required />
          </label>
          <label>
            Contraseña
            <input type="password" name="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
          </label>

          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="submit" disabled={submitting}>{submitting ? 'Validando…' : 'Iniciar sesión'}</button>
          <p className={styles.registerLink}><a href="#recuperar-contrasena">¿Olvidaste tu contraseña?</a></p>
          <p className={styles.registerLink}>¿No tienes cuenta? <a href="#crear-cuenta">Crear una cuenta</a></p>
        </form>
      </section>
    </main>
  )
}

export default LoginPage
