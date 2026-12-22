import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Phone, ShieldCheck } from 'lucide-react'
import api from '../services/api.js'

function ForgotPassword() {
  const navigate = useNavigate()
  const [method, setMethod] = useState('email')
  const [email, setEmail] = useState('')
  const [mobileEmail, setMobileEmail] = useState('')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [step, setStep] = useState('request')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const requestOtp = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const payload =
        method === 'email'
          ? { email }
          : { email: mobileEmail }
      const endpoint =
        method === 'email'
          ? '/auth/forgot-password'
          : '/auth/forgot-password/mobile'
      const { data } = await api.post(endpoint, payload)

      setMessage(data.message)

      if (method === 'mobile') {
        setStep('verify')
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { data } = await api.post('/auth/forgot-password/mobile/verify', {
        email: mobileEmail,
        otp: otp.join(''),
      })
      navigate(`/reset-password/${data.resetToken}`, { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const updateOtp = (index, value) => {
    if (!/^\d*$/.test(value)) return

    const next = [...otp]
    next[index] = value.slice(-1)
    setOtp(next)

    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus()
    }
  }

  return (
    <div className="auth-blue-page relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-10 text-white">
      <div className="auth-blue-orb auth-blue-orb-one" />
      <div className="auth-blue-orb auth-blue-orb-two" />

      <motion.section
        initial={{ opacity: 0, y: 32, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md rounded-4xl border border-white/15 bg-white/9 p-8 shadow-2xl backdrop-blur-2xl"
      >
        <div className="mb-7 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10">
            <ShieldCheck size={24} className="text-cyan-200" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-cyan-200">Secure recovery</p>
            <h1 className="text-2xl font-semibold">Reset password</h1>
          </div>
        </div>

        {error && <p className="mb-5 rounded-xl bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
        {message && <p className="mb-5 rounded-xl bg-cyan-300/10 p-3 text-sm text-cyan-100">{message}</p>}

        {step === 'request' ? (
          <form onSubmit={requestOtp} className="space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-2 gap-3"
            >
              <button
                type="button"
                onClick={() => setMethod('email')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm ${
                  method === 'email'
                    ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-200'
                    : 'border-white/10 text-blue-100/60'
                }`}
              >
                <Mail size={18} /> Email
              </button>
              <button
                type="button"
                onClick={() => setMethod('mobile')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm ${
                  method === 'mobile'
                    ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-200'
                    : 'border-white/10 text-blue-100/60'
                }`}
              >
                <Phone size={18} /> Mobile OTP
              </button>
            </motion.div>

            {method === 'email' ? (
              <label className="block">
                <span className="mb-2 block text-sm text-blue-100/70">Email address</span>
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/7 px-4">
                  <Mail size={18} className="text-cyan-200" />
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full bg-transparent py-4 text-sm text-white outline-none"
                  />
                </div>
              </label>
            ) : (
              <label className="block">
                <span className="mb-2 block text-sm text-blue-100/70">Registered email</span>
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/7 px-4">
                  <Phone size={18} className="text-cyan-200" />
                  <input
                    required
                    type="email"
                    value={mobileEmail}
                    onChange={(event) => setMobileEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-transparent py-4 text-sm text-white outline-none"
                  />
                </div>
              </label>
            )}

            <button
              disabled={loading}
              className="w-full rounded-xl bg-linear-to-r from-cyan-300 to-blue-500 py-4 font-semibold text-slate-950 disabled:opacity-60"
            >
              {loading ? 'Sending...' : method === 'email' ? 'Send reset link' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <motion.form
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            onSubmit={verifyOtp}
            className="space-y-6"
          >
            <p className="text-sm leading-6 text-blue-100/65">
              Enter the 6-digit OTP sent to the mobile number registered for{' '}
              <strong className="text-cyan-200">{mobileEmail}</strong>.
            </p>

            <div className="flex justify-between gap-2">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-${index}`}
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(event) => updateOtp(index, event.target.value)}
                  className="h-14 w-12 rounded-xl border border-white/15 bg-white/7 text-center text-xl font-semibold text-white outline-none focus:border-cyan-300/60"
                />
              ))}
            </div>

            <button
              disabled={loading || otp.join('').length !== 6}
              className="w-full rounded-xl bg-linear-to-r from-cyan-300 to-blue-500 py-4 font-semibold text-slate-950 disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>

            <button
              type="button"
              onClick={() => setStep('request')}
              className="w-full text-sm text-cyan-200"
            >
              Change email
            </button>
          </motion.form>
        )}

        <p className="mt-7 text-center text-sm text-blue-100/65">
          <Link to="/login" className="font-semibold text-cyan-200">Back to login</Link>
        </p>
      </motion.section>
    </div>
  )
}

export default ForgotPassword
