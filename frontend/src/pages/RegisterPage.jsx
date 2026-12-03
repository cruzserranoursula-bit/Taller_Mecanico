import { useState } from 'react'
import { registerAccount } from '../services/authService'
import styles from './auth/RegisterPage.module.css'

const initialForm = {
  first_name: '',
  paternal_surname: '',
  maternal_surname: '',
  phone: '',
  email: '',
  password: '',
}

function RegisterPage() {
  const [form, setForm] = useState(initialForm)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')
    setSubmitting(true)

    try {
      const user = await registerAccount(form)
      setMessage(`Cuenta creada para ${user.first_name}. Rol asignado: ${user.role}.`)
      setForm(initialForm)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="register-title">
        <div>
          <p className={styles.eyebrow}>Taller Mecánico 3</p>
          <h1 id="register-title">Crear una cuenta</h1>
          <p className={styles.description}>Registra tus datos para acceder al sistema del taller.</p>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <label>
            Nombre
            <input name="first_name" value={form.first_name} onChange={handleChange} minLength="2" required />
          </label>
          <label>
            Apellido paterno
            <input name="paternal_surname" value={form.paternal_surname} onChange={handleChange} minLength="2" required />
          </label>
          <label>
            Apellido materno
            <input name="maternal_surname" value={form.maternal_surname} onChange={handleChange} minLength="2" required />
          </label>
          <label>
            Correo
            <input name="email" type="email" value={form.email} onChange={handleChange} required />
          </label>
          <label>
            Teléfono
            <input name="phone" value={form.phone} onChange={handleChange} minLength="7" required />
          </label>
          <label>
            Contraseña segura
            <input name="password" type="password" value={form.password} onChange={handleChange} minLength="8" required />
          </label>

          <p className={styles.hint}>El rol Cliente se asigna automáticamente. La contraseña requiere mínimo 8 caracteres, mayúscula, minúscula, número y carácter especial.</p>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {message && <p className={styles.success} role="status">{message}</p>}
          <button type="submit" disabled={submitting}>
            {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
          <a className={styles.backLink} href="#">Volver a iniciar sesión</a>
        </form>
      </section>
    </main>
  )
}

export default RegisterPage
