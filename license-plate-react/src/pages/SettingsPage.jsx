import React, { useEffect, useState } from 'react'
import {
  Settings,
  User,
  Camera,
  Database,
  Palette,
  Download,
  Trash2,
  Check,
  Sun,
  Moon,
  Clock
} from 'lucide-react'
import { useHistoryStore } from '../context/HistoryContext'
import { timezones } from '../utils/timeFormat'

function loadUser() {
  try {
    const raw = localStorage.getItem('lp_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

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

function applyAccent(accent) {
  const root = document.documentElement
  const accents = {
    green: { color: '#22c55e', hover: '#16a34a', soft: 'rgba(34, 197, 94, 0.15)' },
    blue: { color: '#3b82f6', hover: '#2563eb', soft: 'rgba(59, 130, 246, 0.15)' },
    purple: { color: '#8b5cf6', hover: '#7c3aed', soft: 'rgba(139, 92, 246, 0.15)' },
    orange: { color: '#f97316', hover: '#ea580c', soft: 'rgba(249, 115, 22, 0.15)' },
    cyan: { color: '#06b6d4', hover: '#0891b2', soft: 'rgba(6, 182, 212, 0.15)' },
    pink: { color: '#ec4899', hover: '#db2777', soft: 'rgba(236, 72, 153, 0.15)' },
  }
  const selected = accents[accent] || accents.green
  root.style.setProperty('--accent', selected.color)
  root.style.setProperty('--accent-darker', selected.hover)
  root.style.setProperty('--accent-soft', selected.soft)
}

function applyDensity(density) {
  document.body.classList.toggle('density-compact', density === 'compact')
}

function applyTheme(theme) {
  document.body.classList.toggle('theme-light', theme === 'light')
}

const accentColors = [
  { name: 'green', color: '#22c55e' },
  { name: 'blue', color: '#3b82f6' },
  { name: 'purple', color: '#8b5cf6' },
  { name: 'cyan', color: '#06b6d4' },
  { name: 'orange', color: '#f97316' },
  { name: 'pink', color: '#ec4899' },
]

function SettingsPage({ onUserChange }) {
  const { entries, clearHistory } = useHistoryStore()

  // Account
  const [user, setUser] = useState(() => loadUser())
  const [displayName, setDisplayName] = useState(user?.username || '')
  const [accountMsg, setAccountMsg] = useState('')

  // Camera
  const [defaultCameraOn, setDefaultCameraOn] = useState(() => {
    const v = localStorage.getItem('lp_camera_default_on')
    return v === null ? true : v === 'true'
  })
  const [rememberLast, setRememberLast] = useState(() => {
    return localStorage.getItem('lp_camera_remember_last') === 'true'
  })

  // Data
  const [retention, setRetention] = useState(
    () => localStorage.getItem('lp_history_retention_days') || 'forever'
  )

  // UI
  const [accent, setAccent] = useState(() => localStorage.getItem('lp_accent') || 'green')
  const [density, setDensity] = useState(() => localStorage.getItem('lp_density') || 'comfortable')
  const [theme, setTheme] = useState(() => localStorage.getItem('lp_theme') || 'dark')
  const [timeFormat, setTimeFormat] = useState(() => localStorage.getItem('lp_time_format') || '24h')
  const [timezone, setTimezone] = useState(() => localStorage.getItem('lp_timezone') || 'Asia/Kathmandu')

  useEffect(() => { applyAccent(accent) }, [accent])
  useEffect(() => { applyDensity(density) }, [density])
  useEffect(() => { applyTheme(theme) }, [theme])

  const handleNameSave = (e) => {
    e.preventDefault()
    if (!user || !displayName.trim()) return

    const accounts = loadAccounts()
    const updatedAccounts = accounts.map((acc) =>
      acc.email === user.email ? { ...acc, username: displayName.trim() } : acc
    )
    saveAccounts(updatedAccounts)

    const newUser = { ...user, username: displayName.trim() }
    localStorage.setItem('lp_user', JSON.stringify(newUser))
    setUser(newUser)
    setAccountMsg('Name updated successfully!')
    onUserChange?.(newUser)
    setTimeout(() => setAccountMsg(''), 3000)
  }

  const handleExportCsv = () => {
    if (!entries.length) {
      alert('No history to export.')
      return
    }

    const header = ['plate', 'confidence', 'source', 'timestamp']
    const rows = entries.map((e) => [
      e.plate,
      e.confidence ?? '',
      e.source,
      e.timestamp,
    ])

    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'platewatch_history.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleClearHistory = () => {
    if (!window.confirm('Clear all detection history from this browser?')) return
    clearHistory()
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Account Section */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <User size={24} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Account & Security</h2>
            <p className="text-sm text-zinc-500">Manage your PlateWatch operator profile</p>
          </div>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-lg bg-surface-elevated">
              <div>
                <p className="text-xs text-zinc-500 mb-1">Username</p>
                <p className="text-sm font-medium text-zinc-200">{user.username}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 mb-1">Email</p>
                <p className="text-sm font-medium text-zinc-200">{user.email}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 mb-1">Role</p>
                <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                  user.role === 'admin' ? 'bg-purple-500/15 text-purple-400' : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                }`}>
                  {user.role || 'operator'}
                </span>
              </div>
            </div>

            <form onSubmit={handleNameSave} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label className="label">Display Name</label>
                <input
                  className="input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="How your name appears"
                />
              </div>
              <div className="flex items-end">
                <button type="submit" className="btn-primary flex items-center gap-2">
                  <Check size={16} />
                  Save
                </button>
              </div>
            </form>
            {accountMsg && (
              <p className="text-sm text-green-400 flex items-center gap-1">
                <Check size={14} /> {accountMsg}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">No user loaded.</p>
        )}
      </div>

      {/* Camera Section */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-blue-500/15 text-blue-400">
            <Camera size={24} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Camera & Capture</h2>
            <p className="text-sm text-zinc-500">Control how the live camera behaves</p>
          </div>
        </div>

        <div className="space-y-4">
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={defaultCameraOn}
              onChange={(e) => {
                setDefaultCameraOn(e.target.checked)
                localStorage.setItem('lp_camera_default_on', e.target.checked ? 'true' : 'false')
              }}
              className="w-5 h-5 rounded border-zinc-600 bg-zinc-800 text-[var(--accent)] focus:ring-[var(--accent)] focus:ring-offset-0"
            />
            <span className="text-sm text-zinc-300 group-hover:text-zinc-100">
              Start camera automatically when opening the dashboard
            </span>
          </label>

          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={rememberLast}
              onChange={(e) => {
                setRememberLast(e.target.checked)
                localStorage.setItem('lp_camera_remember_last', e.target.checked ? 'true' : 'false')
              }}
              className="w-5 h-5 rounded border-zinc-600 bg-zinc-800 text-[var(--accent)] focus:ring-[var(--accent)] focus:ring-offset-0"
            />
            <span className="text-sm text-zinc-300 group-hover:text-zinc-100">
              Remember last camera state between sessions
            </span>
          </label>

          <p className="text-xs text-zinc-500">Changes apply next time you open the dashboard.</p>
        </div>
      </div>

      {/* Time Section */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-cyan-500/15 text-cyan-400">
            <Clock size={24} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Time & Date</h2>
            <p className="text-sm text-zinc-500">Configure how time is displayed</p>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <label className="label">Timezone</label>
            <select
              className="select w-64"
              value={timezone}
              onChange={(e) => {
                setTimezone(e.target.value)
                localStorage.setItem('lp_timezone', e.target.value)
              }}
            >
              {timezones.map((tz) => (
                <option key={tz.value} value={tz.value}>{tz.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label mb-3">Time Format</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setTimeFormat('12h')
                  localStorage.setItem('lp_time_format', '12h')
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border transition-all ${
                  timeFormat === '12h'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                }`}
              >
                12-Hour
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimeFormat('24h')
                  localStorage.setItem('lp_time_format', '24h')
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border transition-all ${
                  timeFormat === '24h'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                }`}
              >
                24-Hour
              </button>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-surface-elevated">
            <p className="text-xs text-zinc-500 mb-1">Current Time Preview</p>
            <p className="text-sm font-medium text-zinc-200">
              {new Date().toLocaleString('en-US', {
                timeZone: timezone,
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
                second: '2-digit',
                hour12: timeFormat === '12h',
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Data Section */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-orange-500/15 text-orange-400">
            <Database size={24} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Data & History</h2>
            <p className="text-sm text-zinc-500">Control how detection logs are stored</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="w-48">
            <label className="label">Keep History For</label>
            <select
              className="select"
              value={retention}
              onChange={(e) => {
                setRetention(e.target.value)
                localStorage.setItem('lp_history_retention_days', e.target.value)
              }}
            >
              <option value="1">1 day</option>
              <option value="7">7 days</option>
              <option value="30">30 days</option>
              <option value="forever">Forever</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-secondary flex items-center gap-2" onClick={handleExportCsv}>
              <Download size={16} />
              Export CSV ({entries.length} records)
            </button>
            <button type="button" className="btn-danger flex items-center gap-2" onClick={handleClearHistory}>
              <Trash2 size={16} />
              Clear All History
            </button>
          </div>

          <p className="text-xs text-zinc-500">
            History is stored only in this browser. Clearing it won't affect other devices.
          </p>
        </div>
      </div>

      {/* UI Section */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-purple-500/15 text-purple-400">
            <Palette size={24} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">UI & Personalization</h2>
            <p className="text-sm text-zinc-500">Customize how PlateWatch looks</p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Theme */}
          <div>
            <label className="label mb-3">Theme</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setTheme('dark')
                  localStorage.setItem('lp_theme', 'dark')
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border transition-all ${
                  theme === 'dark'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                }`}
              >
                <Moon size={18} />
                Dark
              </button>
              <button
                type="button"
                onClick={() => {
                  setTheme('light')
                  localStorage.setItem('lp_theme', 'light')
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border transition-all ${
                  theme === 'light'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                }`}
              >
                <Sun size={18} />
                Light
              </button>
            </div>
          </div>

          {/* Accent Color */}
          <div>
            <label className="label mb-3">Accent Color</label>
            <div className="flex flex-wrap gap-2">
              {accentColors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => {
                    setAccent(c.name)
                    localStorage.setItem('lp_accent', c.name)
                  }}
                  className={`w-10 h-10 rounded-lg transition-all ${
                    accent === c.name ? 'ring-2 ring-offset-2 ring-offset-surface-card scale-110' : 'hover:scale-105'
                  }`}
                  style={{
                    backgroundColor: c.color,
                    ringColor: c.color
                  }}
                  title={c.name.charAt(0).toUpperCase() + c.name.slice(1)}
                />
              ))}
            </div>
          </div>

          {/* Density */}
          <div className="w-48">
            <label className="label">Table Density</label>
            <select
              className="select"
              value={density}
              onChange={(e) => {
                setDensity(e.target.value)
                localStorage.setItem('lp_density', e.target.value)
              }}
            >
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SettingsPage
