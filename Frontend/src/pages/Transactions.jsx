import { useCallback, useEffect, useState } from 'react'
import { ReceiptText, RotateCcw, Search } from 'lucide-react'
import api from '../services/api.js'
import Loader from '../components/Loader.jsx'
import { useToast } from '../context/toast-context.js'

function StatusBadge({ status }) {
  const styles = {
    COMPLETED: 'border-emerald-300/20 bg-emerald-400/10 text-emerald-300',
    PENDING: 'border-amber-300/20 bg-amber-400/10 text-amber-300',
    FAILED: 'border-rose-300/20 bg-rose-400/10 text-rose-300',
    REVERSED: 'border-blue-300/20 bg-blue-400/10 text-blue-300',
  }

  return (
    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${styles[status] || styles.PENDING}`}>
      {status}
    </span>
  )
}

function Transactions() {
  const { showToast } = useToast()
  const [transactions, setTransactions] = useState([])
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 })
  const [filters, setFilters] = useState({
    type: '',
    status: '',
    search: '',
    from: '',
    to: '',
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadTransactions = useCallback(async (page = 1) => {
    setLoading(true)
    setError('')

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      })

      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.set(key, value)
      })

      const { data } = await api.get(`/transactions/?${params.toString()}`)
      setTransactions(data.transactions)
      setPagination(data.pagination)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    const timer = window.setTimeout(() => loadTransactions(1), 0)
    return () => window.clearTimeout(timer)
  }, [loadTransactions])

  const reverse = async (transactionId) => {
    if (!window.confirm('Reverse this completed transfer?')) {
      return
    }

    try {
      await api.post(`/transactions/${transactionId}/reverse`)
      showToast('Transaction reversed successfully.')
      loadTransactions(pagination.page)
    } catch (requestError) {
      showToast(requestError.message, 'error')
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-bold text-white">Transactions</h1>
      <p className="mt-2 text-sm text-blue-100/60">Search, filter, and review account activity.</p>

      <div className="mt-6 grid gap-3 rounded-2xl border border-white/10 bg-white/7 p-4 backdrop-blur-xl md:grid-cols-6">
        <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/70 px-3">
          <Search size={17} className="text-cyan-200" />
          <input
            value={filters.search}
            onChange={(event) => setFilters({ ...filters, search: event.target.value })}
            placeholder="Search idempotency key"
            className="w-full bg-transparent py-3 text-sm text-white outline-none"
          />
        </label>
        <select
          value={filters.type}
          onChange={(event) => setFilters({ ...filters, type: event.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-3 text-sm text-white"
        >
          <option value="">All types</option>
          <option value="TRANSFER">Transfer</option>
          <option value="DEPOSIT">Deposit</option>
          <option value="WITHDRAWAL">Withdrawal</option>
          <option value="REVERSAL">Reversal</option>
        </select>
        <select
          value={filters.status}
          onChange={(event) => setFilters({ ...filters, status: event.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-3 text-sm text-white"
        >
          <option value="">All statuses</option>
          <option value="COMPLETED">Completed</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
          <option value="REVERSED">Reversed</option>
        </select>
        <input
          type="date"
          value={filters.from}
          onChange={(event) => setFilters({ ...filters, from: event.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-3 text-sm text-white"
        />
        <input
          type="date"
          value={filters.to}
          onChange={(event) => setFilters({ ...filters, to: event.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-3 text-sm text-white"
        />
        <button
          onClick={() => loadTransactions(1)}
          className="rounded-xl bg-linear-to-r from-cyan-300 to-blue-500 px-4 py-3 text-sm font-semibold text-slate-950"
        >
          Apply filters
        </button>
      </div>

      {error && <p className="mt-6 rounded-xl bg-rose-400/10 p-4 text-sm text-rose-300">{error}</p>}
      {loading && <Loader label="Loading transactions..." />}

      {!loading && transactions.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-cyan-300/20 bg-white/4 p-10 text-center text-blue-100/45">
          No transactions found.
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {transactions.map((transaction) => (
            <article key={transaction._id} className="rounded-2xl border border-white/10 bg-white/7 p-5 shadow-xl backdrop-blur-xl">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-cyan-300/15 bg-cyan-300/10 p-3 text-cyan-200">
                    <ReceiptText size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-white">{transaction.type}</p>
                      <StatusBadge status={transaction.status} />
                    </div>
                    <p className="mt-1 font-mono text-xs text-slate-500">{transaction._id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-xl font-bold text-cyan-200">INR {transaction.ammount}</p>
                  {transaction.type === 'TRANSFER' && transaction.status === 'COMPLETED' && (
                    <button
                      onClick={() => reverse(transaction._id)}
                      className="flex items-center gap-2 rounded-xl border border-amber-300/25 px-3 py-2 text-sm text-amber-200"
                    >
                      <RotateCcw size={16} /> Reverse
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            disabled={pagination.page <= 1}
            onClick={() => loadTransactions(pagination.page - 1)}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-blue-100/70 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-blue-100/60">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => loadTransactions(pagination.page + 1)}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-blue-100/70 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

export default Transactions
