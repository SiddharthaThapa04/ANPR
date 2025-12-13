import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { Mail, Lock, LogIn, AlertCircle } from 'lucide-react'

function loadAccounts() {
  try {
    const raw = localStorage.getItem('lp_accounts')
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveAccounts(list) {
  try {
    localStorage.setItem('lp_accounts', JSON.stringify(list))
  } catch {}
}

function decodeJwt(token) {
  try {
    const payload = token.split('.')[1]
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(decoded)
  } catch {
    return null
  }
}

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!email || !password) {
      setError('Please enter email and password.')
      return
    }

    const accounts = loadAccounts()
    const found = accounts.find((acc) => acc.email.toLowerCase() === email.toLowerCase())

    if (!found || found.password !== password) {
      setError('Invalid email or password.')
      return
    }

    onLogin?.({
      username: found.username,
      email: found.email,
      role: found.role || 'operator',
    })
  }

  const handleGoogleSuccess = (credentialResponse) => {
    setError('')

    if (!credentialResponse.credential) {
      setError('Google login failed: no credential.')
      return
    }

    const data = decodeJwt(credentialResponse.credential)
    if (!data) {
      setError('Could not read Google token.')
      return
    }

    const email = data.email
    const name = data.name || data.given_name || 'Google User'

    if (!email) {
      setError('Google did not provide an email.')
      return
    }

    const accounts = loadAccounts()
    let existing = accounts.find((acc) => acc.email.toLowerCase() === email.toLowerCase())

    if (!existing) {
      const role = accounts.length === 0 ? 'admin' : 'operator'
      existing = {
        username: name,
        email,
        password: null,
        role,
        provider: 'google',
      }
      saveAccounts([...accounts, existing])
    }

    onLogin?.({
      username: existing.username,
      email: existing.email,
      role: existing.role || 'operator',
    })
  }

  const handleGoogleError = () => {
    setError('Google login failed. Please try again.')
  }

  return (
    <div className="min-h-screen bg-surface-base flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-darker)] flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4 shadow-lg shadow-[var(--accent)]/20">
            PW
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">Welcome back</h1>
          <p className="text-zinc-500 mt-1">Sign in to access PlateWatch Console</p>
        </div>

        {/* Card */}
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <div className="relative">
                <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="email"
                  className="input pl-10"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="password"
                  className="input pl-10"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 text-red-400 text-sm">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2">
              <LogIn size={18} />
              Sign in
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-800"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="bg-surface-card px-3 text-sm text-zinc-500">or continue with</span>
            </div>
          </div>

          {/* Google Login */}
          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              theme="filled_black"
              shape="pill"
            />
          </div>

          {/* Forgot password */}
          <div className="text-center mt-4">
            <Link
              to="/forgot-password"
              className="text-sm text-zinc-500 hover:text-[var(--accent)] transition-colors"
            >
              Forgot your password?
            </Link>
          </div>
        </div>

        {/* Sign up link */}
        <p className="text-center mt-6 text-sm text-zinc-500">
          Don't have an account?{' '}
          <Link
            to="/signup"
            className="text-[var(--accent)] hover:underline font-medium"
          >
            Sign up
          </Link>
        </p>
      </div>
    </div>
  )
}

export default LoginPage
