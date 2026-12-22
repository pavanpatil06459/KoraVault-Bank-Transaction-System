import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LockKeyhole } from 'lucide-react'
import api from '../services/api.js'

function ResetPassword() {
  const { token } = useParams()
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, {
        password,
      })
      setMessage(data.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-blue-page flex min-h-screen items-center justify-center px-5 text-white">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-3xl border border-white/15 bg-white/9 p-8 backdrop-blur-2xl"
      >
        <h1 className="text-3xl font-semibold">Choose a new password</h1>

        {error && <p className="mt-5 rounded-xl bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
        {message && <p className="mt-5 rounded-xl bg-cyan-300/10 p-3 text-sm text-cyan-100">{message}</p>}

        <label className="mt-7 block">
          <span className="mb-2 block text-sm text-blue-100/70">New password</span>
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/7 px-4">
            <LockKeyhole size={18} className="text-cyan-200" />
            <input
              required
              minLength={8}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full bg-transparent py-4 text-sm text-white outline-none"
            />
          </div>
        </label>

        <button
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-linear-to-r from-cyan-300 to-blue-500 py-4 font-semibold text-slate-950 disabled:opacity-60"
        >
          {loading ? 'Resetting...' : 'Reset password'}
        </button>

        <p className="mt-6 text-center text-sm text-blue-100/65">
          <Link to="/login" className="font-semibold text-cyan-200">Back to login</Link>
        </p>
      </form>
    </div>
  )
}

export default ResetPassword
