import React, { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import TopBar from './components/TopBar'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import DashboardPage from './pages/DashboardPage'
import SearchPage from './pages/SearchPage'
import CrudPage from './pages/CrudPage'
import UploadPage from './pages/UploadPage'
import HistoryPage from './pages/HistoryPage'
import SettingsPage from './pages/SettingsPage'
import OwnersPage from './pages/OwnersPage'
import { HistoryProvider } from './context/HistoryContext'

function applyTheme(theme) {
  if (theme === 'light') {
    document.body.classList.add('theme-light')
  } else {
    document.body.classList.remove('theme-light')
  }
}

function applyDensity(density) {
  if (density === 'compact') {
    document.body.classList.add('density-compact')
  } else {
    document.body.classList.remove('density-compact')
  }
}

function applyAccent(accent) {
  const root = document.documentElement
  const accents = {
    green: {
      color: '#22c55e',
      hover: '#16a34a',
      soft: 'rgba(34, 197, 94, 0.15)',
      gradient: 'linear-gradient(135deg, #22c55e, #16a34a)',
    },
    blue: {
      color: '#3b82f6',
      hover: '#2563eb',
      soft: 'rgba(59, 130, 246, 0.15)',
      gradient: 'linear-gradient(135deg, #3b82f6, #2563eb)',
    },
    purple: {
      color: '#8b5cf6',
      hover: '#7c3aed',
      soft: 'rgba(139, 92, 246, 0.15)',
      gradient: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
    },
    orange: {
      color: '#f97316',
      hover: '#ea580c',
      soft: 'rgba(249, 115, 22, 0.15)',
      gradient: 'linear-gradient(135deg, #f97316, #ea580c)',
    },
    cyan: {
      color: '#06b6d4',
      hover: '#0891b2',
      soft: 'rgba(6, 182, 212, 0.15)',
      gradient: 'linear-gradient(135deg, #06b6d4, #0891b2)',
    },
    pink: {
      color: '#ec4899',
      hover: '#db2777',
      soft: 'rgba(236, 72, 153, 0.15)',
      gradient: 'linear-gradient(135deg, #ec4899, #db2777)',
    },
  }
  const selected = accents[accent] || accents.green
  root.style.setProperty('--accent', selected.color)
  root.style.setProperty('--accent-darker', selected.hover)
  root.style.setProperty('--accent-soft', selected.soft)
  root.style.setProperty('--accent-gradient', selected.gradient)
}

function Protected({ user, children }) {
  const location = useLocation()
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return children
}

function Shell({ user, onLogout, children }) {
  return (
    <div className="flex h-screen bg-surface-base">
      <Sidebar />
      <div className="flex-1 flex flex-col ml-[72px] overflow-hidden">
        <TopBar user={user?.username} role={user?.role || 'operator'} onLogout={onLogout} />
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}

// Helper to load user from localStorage
function loadStoredUser() {
  try {
    const raw = localStorage.getItem('lp_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function App() {
  // Initialize user directly from localStorage to prevent redirect flash
  const [user, setUser] = useState(loadStoredUser)
  const navigate = useNavigate()

  // Apply theme, accent, and density on first mount
  useEffect(() => {
    const storedTheme = localStorage.getItem('lp_theme') || 'dark'
    const storedAccent = localStorage.getItem('lp_accent') || 'green'
    const storedDensity = localStorage.getItem('lp_density') || 'comfortable'
    applyTheme(storedTheme)
    applyAccent(storedAccent)
    applyDensity(storedDensity)
  }, [])

  const setUserAndPersist = (u) => {
    setUser(u)
    if (u) {
      localStorage.setItem('lp_user', JSON.stringify(u))
    } else {
      localStorage.removeItem('lp_user')
    }
  }

  const handleLogin = (u) => {
    setUserAndPersist(u)
    navigate('/')
  }

  const handleSignup = (u) => {
    setUserAndPersist(u)
    navigate('/')
  }

  const handleLogout = () => {
    setUserAndPersist(null)
    navigate('/login')
  }

  return (
    <HistoryProvider>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
        <Route path="/signup" element={<SignupPage onSignup={handleSignup} />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        {/* Protected routes */}
        <Route
          path="/"
          element={
            <Protected user={user}>
              <Shell user={user} onLogout={handleLogout}>
                <DashboardPage />
              </Shell>
            </Protected>
          }
        />
        <Route
          path="/search"
          element={
            <Protected user={user}>
              <Shell user={user} onLogout={handleLogout}>
                <SearchPage />
              </Shell>
            </Protected>
          }
        />
        <Route
          path="/crud"
          element={
            <Protected user={user}>
              <Shell user={user} onLogout={handleLogout}>
                <CrudPage />
              </Shell>
            </Protected>
          }
        />
        <Route
          path="/upload"
          element={
            <Protected user={user}>
              <Shell user={user} onLogout={handleLogout}>
                <UploadPage />
              </Shell>
            </Protected>
          }
        />
        <Route
          path="/history"
          element={
            <Protected user={user}>
              <Shell user={user} onLogout={handleLogout}>
                <HistoryPage />
              </Shell>
            </Protected>
          }
        />
        <Route
          path="/owners"
          element={
            <Protected user={user}>
              <Shell user={user} onLogout={handleLogout}>
                <OwnersPage />
              </Shell>
            </Protected>
          }
        />
        <Route
          path="/settings"
          element={
            <Protected user={user}>
              <Shell user={user} onLogout={handleLogout}>
                <SettingsPage onUserChange={setUserAndPersist} />
              </Shell>
            </Protected>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to={user ? '/' : '/login'} />} />
      </Routes>
    </HistoryProvider>
  )
}

export default App
