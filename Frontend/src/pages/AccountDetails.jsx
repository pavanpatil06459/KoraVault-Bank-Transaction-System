import { useEffect, useState } from 'react'
import { ArrowLeft, Landmark, ReceiptText } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api.js'
import Loader from '../components/Loader.jsx'

function AccountDetails() {
  const { accountId } = useParams()
  const [account, setAccount] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/accounts/${accountId}`)
        setAccount(data.account)
        setTransactions(data.recentTransactions)
      } catch (requestError) {
        setError(requestError.message)
      }
    }

    load()
  }, [accountId])

  if (error) {
    return <p className="rounded-xl bg-rose-400/10 p-4 text-rose-300">{error}</p>
  }

  if (!account) {
    return <Loader label="Loading account..." />
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/accounts" className="mb-6 flex items-center gap-2 text-sm text-cyan-200">
        <ArrowLeft size={18} /> Back to accounts
      </Link>

      <section className="rounded-3xl border border-white/10 bg-white/7 p-7 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <div className="rounded-2xl bg-cyan-300/10 p-4 text-cyan-200">
            <Landmark size={28} />
          </div>
          <div>
            <p className="text-sm text-blue-100/55">Account details</p>
            <h1 className="mt-1 break-all text-xl font-semibold text-white">{account._id}</h1>
          </div>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-slate-950/60 p-5">
            <p className="text-sm text-blue-100/55">Balance</p>
            <p className="mt-2 text-2xl font-bold text-cyan-200">
              {account.currency} {account.balance.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-950/60 p-5">
            <p className="text-sm text-blue-100/55">Status</p>
            <p className="mt-2 text-xl font-semibold text-white">{account.status}</p>
          </div>
          <div className="rounded-2xl bg-slate-950/60 p-5">
            <p className="text-sm text-blue-100/55">Currency</p>
            <p className="mt-2 text-xl font-semibold text-white">{account.currency}</p>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-white/10 bg-white/7 p-6 backdrop-blur-xl">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
          <ReceiptText size={20} className="text-cyan-200" /> Recent activity
        </h2>
        <div className="mt-5 space-y-3">
          {transactions.map((transaction) => (
            <div key={transaction._id} className="rounded-xl bg-slate-950/60 p-4">
              <div className="flex justify-between gap-4">
                <p className="text-sm text-white">{transaction.type}</p>
                <p className="font-semibold text-cyan-200">INR {transaction.ammount}</p>
              </div>
              <p className="mt-2 text-xs text-blue-100/50">{transaction.status}</p>
            </div>
          ))}
          {transactions.length === 0 && (
            <p className="text-sm text-blue-100/50">No recent transactions.</p>
          )}
        </div>
      </section>
    </div>
  )
}

export default AccountDetails
