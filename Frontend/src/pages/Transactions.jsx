import { useEffect, useState } from 'react'
import { ReceiptText } from 'lucide-react'
import api from '../services/api.js'
import Loader from '../components/Loader.jsx'

function Transactions() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        const { data } = await api.get('/transactions/')
        setTransactions(data.transactions)
      } catch (requestError) {
        setError(requestError.message)
      } finally {
        setLoading(false)
      }
    }

    loadTransactions()
  }, [])

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-bold text-white">Transactions</h1>
      <p className="mt-2 text-sm text-blue-100/60">Your account activity from the database.</p>

      {error && <p className="mt-6 rounded-xl bg-rose-400/10 p-4 text-sm text-rose-300">{error}</p>}
      {loading && <Loader label="Loading transactions..." />}

      {!loading && transactions.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-cyan-300/20 bg-white/4 p-10 text-center text-blue-100/45">
          No transactions found.
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {transactions.map((transaction) => (
            <article key={transaction._id} className="rounded-2xl border border-white/10 bg-white/7 p-5 shadow-xl backdrop-blur-xl transition hover:border-cyan-300/25">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-cyan-300/15 bg-cyan-300/10 p-3 text-cyan-200">
                    <ReceiptText size={20} />
                  </div>
                  <div>
                    <p className="font-semibold text-white">{transaction.status}</p>
                    <p className="mt-1 font-mono text-xs text-slate-500">{transaction._id}</p>
                  </div>
                </div>
                <p className="text-xl font-bold text-cyan-200">INR {transaction.ammount}</p>
              </div>
              <div className="mt-4 grid gap-2 text-xs text-slate-400 md:grid-cols-2">
                {transaction.fromAccount && (
                  <p>From: <span className="break-all text-blue-100/80">{transaction.fromAccount}</span></p>
                )}
                {transaction.toAccount && (
                  <p>To: <span className="break-all text-blue-100/80">{transaction.toAccount}</span></p>
                )}
                <p>Type: <span className="text-blue-100/80">{transaction.type}</span></p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export default Transactions
