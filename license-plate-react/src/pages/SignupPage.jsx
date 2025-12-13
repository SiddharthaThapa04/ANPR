import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { User, Mail, Lock, UserPlus, AlertCircle } from 'lucide-react'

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

function SignupPage({ onSignup }) {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!username || !email || !password || !confirm) {
      setError('Please fill in all fields.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    const accounts = loadAccounts()
    const existing = accounts.find((acc) => acc.email.toLowerCase() === email.toLowerCase())

    if (existing) {
      setError('An account with this email already exists.')
      return
    }

    const role = accounts.length === 0 ? 'admin' : 'operator'

    const newAccount = { username, email, password, role }
    saveAccounts([...accounts, newAccount])

    onSignup?.({ username, email, role })
  }

  return (
    <div className="min-h-screen bg-surface-base flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-darker)] flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4 shadow-lg shadow-[var(--accent)]/20">
            PW
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">Create account</h1>
          <p className="text-zinc-500 mt-1">Set up access to PlateWatch Console</p>
        </div>

        {/* Card */}
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Username</label>
              <div className="relative">
                <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  className="input pl-10"
                  placeholder="Your name"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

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
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="label">Confirm Password</label>
              <div className="relative">
                <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="password"
                  className="input pl-10"
                  placeholder="Confirm your password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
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
              <UserPlus size={18} />
              Create account
            </button>
          </form>
        </div>

        {/* Sign in link */}
        <p className="text-center mt-6 text-sm text-zinc-500">
          Already have an account?{' '}
          <Link
            to="/login"
            className="text-[var(--accent)] hover:underline font-medium"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}

export default SignupPage
