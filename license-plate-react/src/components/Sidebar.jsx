import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Search,
  Database,
  Upload,
  Clock,
  Settings,
  Users
} from 'lucide-react'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/search', icon: Search, label: 'Search' },
  { to: '/crud', icon: Database, label: 'Database' },
  { to: '/upload', icon: Upload, label: 'Upload' },
  { to: '/history', icon: Clock, label: 'History' },
  { to: '/owners', icon: Users, label: 'Owners' },
]

function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-screen w-[72px] bg-surface-card border-r border-zinc-800 flex flex-col items-center py-4 z-50">
      {/* Logo */}
      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-darker)] flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-[var(--accent)]/20 mb-6">
        PW
      </div>

      {/* Navigation */}
      <nav className="flex-1 flex flex-col items-center gap-1 w-full px-3">
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={label}
            className={({ isActive }) =>
              `group relative w-full flex items-center justify-center p-3 rounded-xl transition-all duration-200
               ${isActive
                 ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                 : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
               }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={22}
                  strokeWidth={isActive ? 2.5 : 2}
                  className="transition-transform duration-200 group-hover:scale-110"
                />
                {/* Tooltip */}
                <span className="absolute left-full ml-3 px-2.5 py-1.5 bg-zinc-900 text-white text-xs font-medium rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 whitespace-nowrap z-50 border border-zinc-800">
                  {label}
                </span>
                {/* Active indicator */}
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[var(--accent)] rounded-r-full" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="flex flex-col items-center gap-1 w-full px-3 pt-4 border-t border-zinc-800">
        <NavLink
          to="/settings"
          title="Settings"
          className={({ isActive }) =>
            `group relative w-full flex items-center justify-center p-3 rounded-xl transition-all duration-200
             ${isActive
               ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
               : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
             }`
          }
        >
          {({ isActive }) => (
            <>
              <Settings
                size={22}
                strokeWidth={isActive ? 2.5 : 2}
                className="transition-transform duration-200 group-hover:scale-110 group-hover:rotate-45"
              />
              <span className="absolute left-full ml-3 px-2.5 py-1.5 bg-zinc-900 text-white text-xs font-medium rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 whitespace-nowrap z-50 border border-zinc-800">
                Settings
              </span>
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[var(--accent)] rounded-r-full" />
              )}
            </>
          )}
        </NavLink>
        <span className="text-[10px] text-zinc-600 font-medium mt-2">v1.0</span>
      </div>
    </aside>
  )
}

export default Sidebar
