
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest } from '../services/api'
import './login.css'

function Login() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    email: '',
    password: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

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
    setLoading(true)

    try {
      const response = await apiRequest('/login', {
        method: 'POST',
        body: JSON.stringify(form),
      })

      // Supports either { token, user } or { data: { token, user } }
      const result = response.data ?? response
      const token = result.token
      const user = result.user

      if (!token || !user) {
        throw new Error(
          'Login response is missing the token or user information.'
        )
      }

      // Save login information
      localStorage.setItem('wasteroute_token', token)
      localStorage.setItem('wasteroute_user', JSON.stringify(user))

      // Redirect based on user role
      if (user.role === 'household') {
        navigate('/household-dashboard')
      } else if (user.role === 'menro') {
        navigate('/menro-dashboard')
      } else if (user.role === 'collector') {
        navigate('/collector-dashboard')
      } else {
        setError('Your account role is not recognized.')
      }
    } catch (error) {
      setError(error.message || 'Unable to login. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-layout">
        <aside className="login-story">
          <Link to="/" className="login-story-brand"><span>♻</span>WasteRoute</Link>
          <div className="login-story-content">
            <span className="login-story-kicker">ROXAS, ORIENTAL MINDORO</span>
            <h2>Small actions.<br /><em>Cleaner communities.</em></h2>
            <p>One place to learn better waste habits, follow collection days, and keep your barangay moving forward.</p>
            <div className="login-story-points">
              <span><i className="fa-solid fa-calendar-check" /> Local collection updates</span>
              <span><i className="fa-solid fa-recycle" /> Practical segregation learning</span>
              <span><i className="fa-solid fa-people-group" /> A community effort</span>
            </div>
          </div>
          <small className="login-story-foot">ONE COMMUNITY. A GREENER FUTURE.</small>
        </aside>
      <div className="login-card">
        <Link to="/" className="login-brand">
          <span className="login-brand-icon">♻</span>
          Waste<span>Route</span>
        </Link>

        <div className="login-heading">
          <div className="login-leaf">🌿</div>

          <h1>Welcome Back!</h1>

          <p>Log in to your WasteRoute account</p>
        </div>

        <div className="eco-login-trail" aria-label="Your eco journey">
          <span><i className="fa-solid fa-gamepad" aria-hidden="true" />Play</span>
          <span><i className="fa-solid fa-recycle" aria-hidden="true" />Sort</span>
          <span><i className="fa-solid fa-leaf" aria-hidden="true" />Grow</span>
          <span><i className="fa-solid fa-trophy" aria-hidden="true" />Level up</span>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>

            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>

            <div className="password-wrapper">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="show-password"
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

          {error && (
            <div className="login-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
            {!loading && <span>→</span>}
          </button>
        </form>

        <div className="register-prompt">
          Don't have an account?{' '}
          <Link to="/register">Register here</Link>
        </div>

        <div className="login-footer">
          <span>♻</span>
          Small actions create a cleaner future.
        </div>
      </div>
      </div>
    </div>
  )
}

export default Login
