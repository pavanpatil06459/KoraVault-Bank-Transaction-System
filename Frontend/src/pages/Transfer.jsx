import { useEffect, useState } from 'react'
import { ArrowRight, RefreshCw } from 'lucide-react'
import api from '../services/api.js'
import { useToast } from '../context/toast-context.js'

function Transfer() {
  const { showToast } = useToast()
  const [accounts, setAccounts] = useState([])
  const [form, setForm] = useState({
    fromAccount: accounts[0]?._id || '',
    toAccount: '',
    ammount: '',
    idempotencyKey: crypto.randomUUID(),
  })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  useEffect(() => {
    const loadAccounts = async () => {
      try {
        const { data } = await api.get('/accounts/')
        setAccounts(data.accounts)
        setForm((current) => ({
          ...current,
          fromAccount: current.fromAccount || data.accounts[0]?._id || '',
        }))
      } catch (requestError) {
        setError(requestError.message)
      }
    }

    loadAccounts()
  }, [])

  const submit = async (event) => {
    event.preventDefault()
    setConfirmOpen(true)
  }

  const confirmTransfer = async () => {
    setError('')
    setMessage('')
    setLoading(true)

    try {
      await api.post('/transactions/', {
        ...form,
        ammount: Number(form.ammount),
      })

      setMessage('Transaction completed successfully.')
      showToast('Transfer completed successfully.')
      setForm({
        ...form,
        toAccount: '',
        ammount: '',
        idempotencyKey: crypto.randomUUID(),
      })
    } catch (requestError) {
      setError(requestError.message)
      showToast(requestError.message, 'error')
    } finally {
      setLoading(false)
      setConfirmOpen(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold text-white">Transfer money</h1>
      <p className="mt-2 text-sm text-blue-100/60">Create an atomic KoraVault transaction.</p>

      {accounts.length === 0 && (
        <div className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-200">
          Create an account before making a transfer.
        </div>
      )}

      {message && <p className="mt-6 rounded-xl bg-emerald-400/10 p-4 text-sm text-emerald-300">{message}</p>}
      {error && <p className="mt-6 rounded-xl bg-rose-400/10 p-4 text-sm text-rose-300">{error}</p>}

      <form onSubmit={submit} className="mt-8 space-y-5 rounded-3xl border border-white/10 bg-white/7 p-6 shadow-2xl backdrop-blur-xl">
        <label className="block">
          <span className="mb-2 block text-sm text-blue-100/70">Source account</span>
          <select
            required
            value={form.fromAccount}
            onChange={(event) => setForm({ ...form, fromAccount: event.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/7 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/60 focus:shadow-[0_0_25px_rgba(34,211,238,0.12)]"
          >
            <option value="">Select source account</option>
            {accounts.map((account) => (
              <option key={account._id} value={account._id}>
                {account._id} ({account.currency})
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm text-blue-100/70">Destination account ID</span>
          <input
            required
            value={form.toAccount}
            onChange={(event) => setForm({ ...form, toAccount: event.target.value })}
            placeholder="MongoDB account ObjectId"
            className="w-full rounded-xl border border-white/10 bg-white/7 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/60 focus:shadow-[0_0_25px_rgba(34,211,238,0.12)]"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm text-blue-100/70">Amount (INR)</span>
          <input
            required
            min="0.01"
            step="0.01"
            type="number"
            value={form.ammount}
            onChange={(event) => setForm({ ...form, ammount: event.target.value })}
            className="w-full rounded-xl border border-white/10 bg-white/7 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/60 focus:shadow-[0_0_25px_rgba(34,211,238,0.12)]"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm text-blue-100/70">Idempotency key</span>
          <div className="flex gap-2">
            <input
              required
              value={form.idempotencyKey}
              onChange={(event) => setForm({ ...form, idempotencyKey: event.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/7 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/60"
            />
            <button
              type="button"
              onClick={() => setForm({ ...form, idempotencyKey: crypto.randomUUID() })}
              className="rounded-xl border border-white/10 bg-white/5 px-4 text-blue-100/70 hover:border-cyan-300/40 hover:text-cyan-200"
              aria-label="Generate idempotency key"
            >
              <RefreshCw size={18} />
            </button>
          </div>
        </label>

        <button
          disabled={loading || accounts.length === 0}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-cyan-300 to-blue-500 py-3 font-semibold text-slate-950 shadow-[0_12px_30px_rgba(56,189,248,0.2)] transition hover:-translate-y-0.5 disabled:opacity-60"
        >
          {loading ? 'Processing...' : 'Complete transfer'}
          {!loading && <ArrowRight size={18} />}
        </button>
      </form>

      {confirmOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/80 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-cyan-300/20 bg-slate-950 p-6 shadow-2xl">
            <h2 className="text-xl font-semibold text-white">Confirm transfer</h2>
            <p className="mt-3 text-sm leading-6 text-blue-100/60">
              Transfer <strong className="text-cyan-200">INR {form.ammount}</strong> from{' '}
              <span className="break-all">{form.fromAccount}</span> to{' '}
              <span className="break-all">{form.toAccount}</span>?
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="flex-1 rounded-xl border border-white/10 px-4 py-3 text-sm text-blue-100/70"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmTransfer}
                disabled={loading}
                className="flex-1 rounded-xl bg-linear-to-r from-cyan-300 to-blue-500 px-4 py-3 text-sm font-semibold text-slate-950 disabled:opacity-60"
              >
                {loading ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Transfer
