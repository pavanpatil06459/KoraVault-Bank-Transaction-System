import {
  ArrowLeftRight,
  LayoutDashboard,
  Landmark,
  LogOut,
  ReceiptText,
  UserRound,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/auth-context.js'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/accounts', label: 'Accounts', icon: Landmark },
  { to: '/transfer', label: 'Transfer', icon: ArrowLeftRight },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/profile', label: 'Profile', icon: UserRound },
]

function Sidebar() {
  const { logout } = useAuth()

  return (
    <aside className="fixed bottom-0 left-0 top-0 hidden w-64 border-r border-white/10 bg-slate-950/75 p-5 backdrop-blur-xl md:flex md:flex-col">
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
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                isActive
                  ? 'border border-cyan-300/20 bg-cyan-300/10 text-cyan-200'
                  : 'text-blue-100/60 hover:bg-white/[0.06] hover:text-white'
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
    </aside>
  )
}

export default Sidebar
