import React, { useState, useRef, useEffect } from 'react'
import { LogOut, Bell, ChevronDown, Shield, User } from 'lucide-react'

function TopBar({ user, role, onLogout }) {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  const now = new Date()
  const greeting =
    now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening'

  const initials = user
    ? user
        .split(' ')
        .map((p) => p[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U'

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header className="h-16 bg-surface-card border-b border-zinc-800 flex items-center justify-between px-6">
      {/* Left - Greeting */}
      <div>
        <h1 className="text-lg font-semibold text-zinc-100">
          {greeting}, <span className="text-[var(--accent)]">{user || 'Operator'}</span>
        </h1>
        <p className="text-sm text-zinc-500">
          Monitor licence plates and review detections in real time
        </p>
      </div>

      {/* Right - Actions */}
      <div className="flex items-center gap-3">
        {/* Notification Bell */}
        <button className="relative p-2 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors">
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-[var(--accent)] rounded-full" />
        </button>

        {/* Role Badge */}
        <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
          role === 'admin'
            ? 'bg-purple-500/15 text-purple-400'
            : 'bg-[var(--accent-soft)] text-[var(--accent)]'
        }`}>
          <Shield size={12} />
          {role === 'admin' ? 'Admin' : 'Operator'}
        </span>

        {/* User Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-3 pl-3 pr-2 py-1.5 rounded-xl bg-zinc-800/50 hover:bg-zinc-800 border border-zinc-700/50 transition-all duration-200"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-zinc-200">{user || 'Unknown user'}</p>
              <p className="text-xs text-zinc-500">PlateWatch Console</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[var(--accent)] to-[var(--accent-darker)] flex items-center justify-center text-white text-sm font-bold">
              {initials}
            </div>
            <ChevronDown
              size={16}
              className={`text-zinc-500 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-surface-card border border-zinc-800 rounded-xl shadow-xl shadow-black/30 py-1 z-50 animate-fade-in">
              <div className="px-4 py-2 border-b border-zinc-800">
                <p className="text-sm font-medium text-zinc-200">{user}</p>
                <p className="text-xs text-zinc-500">{role === 'admin' ? 'Administrator' : 'Operator'}</p>
              </div>
              <button
                onClick={onLogout}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <LogOut size={16} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default TopBar
