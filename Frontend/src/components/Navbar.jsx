import { Bell, CircleUserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/auth-context.js'

function Navbar() {
  const { user } = useAuth()

  return (
    <header className="fixed left-0 right-0 top-0 z-30 border-b border-white/10 bg-slate-950/70 px-4 py-4 backdrop-blur-xl md:left-64">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">KoraVault</p>
          <p className="text-sm text-slate-400">Welcome back, {user?.name}</p>
        </div>
        <div className="flex items-center gap-3">
          <button aria-label="Notifications" className="rounded-xl border border-white/10 bg-white/5 p-2 text-blue-100/70 hover:border-cyan-300/40 hover:text-cyan-200">
            <Bell size={19} />
          </button>
          <Link to="/profile" aria-label="Profile" className="rounded-xl border border-white/10 bg-white/5 p-2 text-blue-100/70 hover:border-cyan-300/40 hover:text-cyan-200">
            <CircleUserRound size={20} />
          </Link>
        </div>
      </div>
    </header>
  )
}

export default Navbar
