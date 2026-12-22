import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api.js'

function VerifyEmail() {
  const { token } = useParams()
  const [message, setMessage] = useState('Verifying...')
  const [error, setError] = useState('')
  const [email, setEmail] = useState('')
  const [resendMessage, setResendMessage] = useState('')
  const attemptedVerification = useRef(false)

  useEffect(() => {
    if (attemptedVerification.current) {
      return
    }

    attemptedVerification.current = true

    const verify = async () => {
      try {
        const { data } = await api.get(`/auth/verify-email/${token}`)
        setMessage(data.message)
      } catch (requestError) {
        setError(requestError.message)
      }
    }

    verify()
  }, [token])

  const resendVerification = async () => {
    setResendMessage('')

    try {
      const { data } = await api.post('/auth/resend-verification', { email })
      setResendMessage(data.message)
    } catch (requestError) {
      setResendMessage(requestError.message)
    }
  }

  return (
    <div className="auth-blue-page flex min-h-screen items-center justify-center px-5 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/9 p-8 text-center backdrop-blur-2xl">
        <h1 className="text-3xl font-semibold">Email verification</h1>
        {error ? (
          <>
            <p className="mt-5 rounded-xl bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>
            <p className="mt-5 text-sm text-blue-100/65">
              Enter your email to receive a new verification link.
            </p>
            <input
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="mt-4 w-full rounded-xl border border-white/10 bg-white/7 px-4 py-3 text-sm text-white outline-none focus:border-cyan-300/60"
            />
            <button
              type="button"
              disabled={!email}
              onClick={resendVerification}
              className="mt-3 w-full rounded-xl bg-linear-to-r from-cyan-300 to-blue-500 py-3 text-sm font-semibold text-slate-950 disabled:opacity-60"
            >
              Resend verification email
            </button>
            {resendMessage && (
              <p className="mt-4 rounded-xl bg-cyan-300/10 p-3 text-sm text-cyan-100">
                {resendMessage}
              </p>
            )}
          </>
        ) : (
          <p className="mt-5 text-sm text-cyan-100">{message}</p>
        )}
        <Link to="/login" className="mt-8 inline-block font-semibold text-cyan-200">
          Continue to login
        </Link>
      </div>
    </div>
  )
}

export default VerifyEmail
