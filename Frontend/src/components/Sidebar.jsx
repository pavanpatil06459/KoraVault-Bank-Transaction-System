import {
  ArrowLeftRight,
  LayoutDashboard,
  Landmark,
  LogOut,
  ReceiptText,
  UserRound,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/auth-context.js'
import { useTheme } from '../context/theme-context.js'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/accounts', label: 'Accounts', icon: Landmark },
  { to: '/transfer', label: 'Transfer', icon: ArrowLeftRight },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/profile', label: 'Profile', icon: UserRound },
]

function Sidebar() {
  const { logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
        className="fixed left-4 top-4 z-40 rounded-xl border border-white/10 bg-slate-950/80 p-2 text-cyan-200 md:hidden"
      >
        <Menu size={22} />
      </button>

      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm md:hidden"
        />
      )}

      <aside       className={`fixed bottom-0 left-0 top-0 z-50 w-64 border-r border-white/10 bg-slate-950/90 p-5 backdrop-blur-xl transition-all duration-300 ease-out md:flex md:flex-col ${open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Close navigation"
        className="absolute right-4 top-4 text-blue-100/70 md:hidden"
      >
        <X size={22} />
      </button>
      <div className="mb-8 px-3">
        <p className="text-xl font-bold text-white">KoraVault</p>
        <p className="text-xs text-blue-100/50">Banking workspace</p>
      </div>
      <nav aria-label="Primary navigation" className="space-y-2">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                isActive
                  ? 'border border-cyan-300/20 bg-cyan-300/10 text-cyan-200'
                  : 'text-blue-100/60 hover:bg-white/6 hover:text-white'
              }`
            }
          >
            <Icon size={19} />
            {label}
          </NavLink>
        ))}
      </nav>
      <button
        onClick={logout}
        className="mt-auto flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-rose-300 hover:bg-rose-400/10"
      >
        <LogOut size={19} />
        Logout
      </button>
      <button
        type="button"
        onClick={toggleTheme}
        className="mt-3 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-blue-100/70 hover:bg-white/6"
      >
        {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
        {theme === 'dark' ? 'Light theme' : 'Dark theme'}
      </button>
      </aside>
    </>
  )
}

export default Sidebar
