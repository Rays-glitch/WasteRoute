
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api'
import useRoxasBarangays from './useRoxasBarangays'
import './register.css'

function Register() {
  const { barangays, loading: barangaysLoading, error: barangaysError } = useRoxasBarangays()
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    barangay: '',
    password: '',
    password_confirmation: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function handleChange(event) {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (form.password !== form.password_confirmation) {
      setError('Passwords do not match.')
      return
    }
    if (barangaysError || !barangays.includes(form.barangay)) {
      setError(barangaysError || 'Choose a barangay in Roxas, Oriental Mindoro.')
      return
    }

    setLoading(true)

    try {
      await apiRequest('/register', {
        method: 'POST',
        body: JSON.stringify(form),
      })

      setSuccess('Registered Successfully! You can now login.')

      setForm({
        name: '',
        email: '',
        address: '',
        barangay: '',
        password: '',
        password_confirmation: '',
      })
    } catch (error) {
      setError(
        error.message || 'Unable to register. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="register-page">
      <div className="register-layout">
        <aside className="register-story">
          <Link to="/" className="register-story-brand"><span>♻</span>WasteRoute</Link>
          <div>
            <span className="register-story-kicker">YOUR HOUSEHOLD ECO-PORTAL</span>
            <h2>Better habits<br /><em>start at home.</em></h2>
            <p>Join neighbors across Roxas in building cleaner streets and a healthier community.</p>
            <div className="register-story-badge"><i className="fa-solid fa-location-dot" /><span><b>Made for Roxas</b><small>All 20 barangays, one shared goal.</small></span></div>
          </div>
        </aside>
      <div className="register-card">
        <Link to="/" className="register-brand">
          <span className="register-brand-icon">♻</span>
          Waste<span>Route</span>
        </Link>

        <div className="register-heading">
          <div className="register-leaf">🌿</div>

          <h1>Create Account</h1>

          <p>
            Join WasteRoute and help build
            <br />
            a cleaner and greener Roxas.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="register-form-grid">
            {/* Full Name */}
            <div className="register-form-group">
              <label htmlFor="name">Full Name</label>

              <input
                id="name"
                name="name"
                type="text"
                placeholder="Enter your full name"
                value={form.name}
                onChange={handleChange}
                autoComplete="name"
                required
              />
            </div>

            {/* Email */}
            <div className="register-form-group">
              <label htmlFor="email">Gmail / Email Address</label>

              <input
                id="email"
                name="email"
                type="email"
                placeholder="example@gmail.com"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />
            </div>

            {/* Complete Address */}
            <div className="register-form-group">
              <label htmlFor="address">Complete Address</label>

              <input
                id="address"
                name="address"
                type="text"
                placeholder="House No., Street, or Purok"
                value={form.address}
                onChange={handleChange}
                autoComplete="street-address"
                required
              />
            </div>

            <div className="register-form-group">
              <label htmlFor="barangay">Barangay</label>
              <select
                id="barangay"
                name="barangay"
                value={form.barangay}
                onChange={handleChange}
                disabled={barangaysLoading || Boolean(barangaysError)}
                required
              >
                <option value="">{barangaysLoading ? 'Loading barangays…' : 'Select your barangay'}</option>
                {barangays.map((barangay) => <option key={barangay} value={barangay}>{barangay}</option>)}
              </select>
              {barangaysError && <small className="register-field-error">{barangaysError}</small>}
            </div>

            {/* Password */}
            <div className="register-form-group">
              <label htmlFor="password">Password</label>

              <div className="register-password-wrapper">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="register-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M3 3l18 18" />
                      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                      <path d="M9.9 5.1A10.9 10.9 0 0 1 12 4.9c5 0 9 7.1 9 7.1a9.6 9.6 0 0 1-2.1 3.1" />
                      <path d="M6.6 6.6C4.5 8 3 10.3 3 12c0 2 4 7.1 9 7.1a9.9 9.9 0 0 0 4.1-.9" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="register-form-group">
              <label htmlFor="password_confirmation">
                Confirm Password
              </label>

              <div className="register-password-wrapper">
                <input
                  id="password_confirmation"
                  name="password_confirmation"
                  type={
                    showConfirmPassword ? 'text' : 'password'
                  }
                  placeholder="Confirm your password"
                  value={form.password_confirmation}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="register-password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                >
                  {showConfirmPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M3 3l18 18" />
                      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                      <path d="M9.9 5.1A10.9 10.9 0 0 1 12 4.9c5 0 9 7.1 9 7.1a9.6 9.6 0 0 1-2.1 3.1" />
                      <path d="M6.6 6.6C4.5 8 3 10.3 3 12c0 2 4 7.1 9 7.1a9.9 9.9 0 0 0 4.1-.9" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="register-error">
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="register-submit"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Create Account'}

            {!loading && <span>→</span>}
          </button>

          {/* Success Message */}
          {success && (
            <div className="register-success">
              <span className="register-success-icon">✓</span>
              <span>{success}</span>
            </div>
          )}
        </form>

        <div className="register-login-prompt">
          Already have an account?{' '}
          <Link to="/login">Login here</Link>
        </div>

        <div className="register-footer">
          <span>♻</span>
          Small actions create a cleaner future.
        </div>
      </div>
      </div>
    </div>
  )
}

export default Register
