import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Eye,
  EyeOff,
  Landmark,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../context/auth-context.js'

const inputClass =
  'w-full bg-transparent py-4 text-sm text-white outline-none placeholder:text-blue-200/45'

function Login() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [rememberMe, setRememberMe] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [recoveryMessage, setRecoveryMessage] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setRecoveryMessage('')
    setLoading(true)

    try {
      await login(form, rememberMe)
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-blue-page relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-10 text-white">
      <div className="auth-blue-orb auth-blue-orb-one" />
      <div className="auth-blue-orb auth-blue-orb-two" />
      <div className="auth-blue-orb auth-blue-orb-three" />

      <motion.section
        initial={{ opacity: 0, y: 36, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-5xl overflow-hidden rounded-4xl border border-white/15 bg-white/9 shadow-[0_32px_90px_rgba(0,0,0,0.45)] backdrop-blur-2xl lg:grid lg:grid-cols-[0.9fr_1.1fr]"
      >
        <div className="relative hidden overflow-hidden border-r border-white/10 p-12 lg:flex lg:flex-col lg:justify-between xl:p-14">
          <div className="absolute inset-0 bg-linear-to-br from-blue-500/10 via-transparent to-cyan-300/10" />
          <div className="relative flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl border border-white/20 bg-white/10 shadow-lg">
              <Landmark size={26} className="text-cyan-200" />
            </div>
            <div>
              <p className="text-xl font-bold tracking-wide">KoraVault</p>
              <p className="text-xs uppercase tracking-[0.22em] text-blue-100/60">Private banking</p>
            </div>
          </div>

          <div className="relative max-w-md">
            <motion.p
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 }}
              className="mb-5 text-xs font-semibold uppercase tracking-[0.28em] text-cyan-200"
            >
              Secure access
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32, duration: 0.6 }}
              className="text-5xl font-semibold leading-tight"
            >
              Welcome back to your
              <span className="block bg-linear-to-r from-cyan-200 to-blue-400 bg-clip-text text-transparent">
                financial space.
              </span>
            </motion.h1>
            <p className="mt-6 text-base leading-7 text-blue-100/65">
              Sign in securely to manage your accounts and banking activity.
            </p>
          </div>

          <div className="relative flex items-center gap-3 text-sm text-blue-100/65">
            <ShieldCheck size={18} className="text-cyan-200" />
            Protected by JWT authentication
          </div>
        </div>

        <div className="p-6 sm:p-10 lg:p-12">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="grid h-11 w-11 place-items-center rounded-2xl border border-white/20 bg-white/10">
              <Landmark size={24} className="text-cyan-200" />
            </div>
            <p className="text-xl font-bold">KoraVault</p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
          >
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-200">
              Member login
            </p>
            <h2 className="mt-3 text-3xl font-semibold">Sign in</h2>
            <p className="mt-3 text-sm leading-6 text-blue-100/65">
              Enter your details to continue to KoraVault.
            </p>
          </motion.div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                role="alert"
                className="mt-6 rounded-xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
              >
                {error}
              </motion.div>
            )}
            {recoveryMessage && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                role="status"
                className="mt-6 rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm text-cyan-100"
              >
                {recoveryMessage}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={submit} className="mt-8 space-y-5">
            {[
              { delay: 0.28, label: 'Email address', icon: Mail, key: 'email', type: 'email', placeholder: 'you@example.com', autoComplete: 'email' },
            ].map(({ delay, label, icon: Icon, key, type, placeholder, autoComplete }) => (
              <motion.label
                key={key}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay }}
                className="block"
              >
                <span className="mb-2.5 block text-sm text-blue-100/70">{label}</span>
                <div className="auth-glass-input flex items-center gap-3 rounded-xl border border-white/10 bg-white/7 px-4 transition focus-within:border-cyan-300/60 focus-within:bg-white/11">
                  <Icon size={19} className="text-cyan-200/80" />
                  <input
                    required
                    autoComplete={autoComplete}
                    type={type}
                    value={form[key]}
                    onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                    placeholder={placeholder}
                    className={inputClass}
                  />
                </div>
              </motion.label>
            ))}

            <motion.label
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.36 }}
              className="block"
            >
              <span className="mb-2.5 block text-sm text-blue-100/70">Password</span>
              <div className="auth-glass-input flex items-center gap-3 rounded-xl border border-white/10 bg-white/7 px-4 transition focus-within:border-cyan-300/60 focus-within:bg-white/11">
                <LockKeyhole size={19} className="text-cyan-200/80" />
                <input
                  required
                  autoComplete="current-password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  placeholder="Enter your password"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="text-blue-100/60 hover:text-cyan-200"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </motion.label>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.44 }}
              className="flex items-center justify-between gap-4 text-sm"
            >
              <label className="flex cursor-pointer items-center gap-2 text-blue-100/65">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-4 w-4 accent-cyan-300"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() =>
                  setRecoveryMessage(
                    'Password recovery is not available yet. Please contact KoraVault support.',
                  )
                }
                className="font-medium text-cyan-200 hover:text-cyan-100"
              >
                Forgot password?
              </button>
            </motion.div>

            <motion.button
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.52 }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.985 }}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-cyan-300 to-blue-500 py-4 font-semibold text-slate-950 shadow-[0_12px_35px_rgba(56,189,248,0.25)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-900/30 border-t-slate-900" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in securely
                  <ArrowRight size={19} />
                </>
              )}
            </motion.button>
          </form>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.62 }}
            className="mt-8 text-center text-sm text-blue-100/65"
          >
            New to KoraVault?{' '}
            <Link to="/register" className="font-semibold text-cyan-200 hover:text-cyan-100">
              Create an account
            </Link>
          </motion.p>
        </div>
      </motion.section>
    </div>
  )
}

export default Login
