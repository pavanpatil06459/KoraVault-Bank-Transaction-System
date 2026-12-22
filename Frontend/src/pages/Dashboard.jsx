import { useEffect, useState } from 'react'
import { animate, motion, useMotionValue, useMotionValueEvent } from 'framer-motion'
import {
  ArrowRight,
  Landmark,
  ReceiptText,
  ShieldCheck,
  WalletCards,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAuth } from '../context/auth-context.js'
import api from '../services/api.js'

function CountUpBalance({ target }) {
  const value = useMotionValue(0)
  const [display, setDisplay] = useState(0)

  useMotionValueEvent(value, 'change', (latest) => {
    setDisplay(Math.round(latest))
  })

  useEffect(() => {
    const controls = animate(value, target, {
      duration: 1.35,
      ease: [0.22, 1, 0.36, 1],
    })

    return controls.stop
  }, [target, value])

  return (
    <span>
      INR {display.toLocaleString('en-IN')}
    </span>
  )
}

function Dashboard() {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState([])
  const [transactions, setTransactions] = useState([])

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [accountResponse, transactionResponse] = await Promise.all([
          api.get('/accounts/'),
          api.get('/transactions/'),
        ])

        setAccounts(accountResponse.data.accounts)
        setTransactions(transactionResponse.data.transactions)
      } catch {
        setAccounts([])
        setTransactions([])
      }
    }

    loadDashboard()
  }, [])

  const totalBalance = accounts.reduce(
    (sum, account) => sum + (Number(account.balance) || 0),
    0,
  )
  const chartData = transactions
    .slice()
    .reverse()
    .map((transaction, index) => ({
      name: `T${index + 1}`,
      amount: Number(transaction.ammount) || 0,
    }))

  const summaryCards = [
    { label: 'Accounts', value: accounts.length, icon: Landmark, to: '/accounts' },
    { label: 'Transactions', value: transactions.length, icon: ReceiptText, to: '/transactions' },
    { label: 'Security', value: 'JWT', icon: ShieldCheck, to: '/profile' },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-6xl"
    >
      <section className="relative overflow-hidden rounded-3xl border border-blue-400/20 bg-linear-to-br from-blue-500/15 via-slate-900 to-cyan-400/10 p-8">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative">
          <p className="text-sm text-cyan-300">Your financial overview</p>
          <h1 className="mt-2 text-3xl font-bold text-white">Hello, {user?.name}</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
            Manage your accounts and create secure transfers through KoraVault.
          </p>
        </div>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        {summaryCards.map(({ label, value, icon: Icon, to }, index) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.12, duration: 0.45 }}
          >
            <Link
              to={to}
              className="block rounded-2xl border border-slate-800 bg-slate-900/80 p-5 transition hover:-translate-y-1 hover:border-blue-400/30"
            >
              <div className="flex items-center justify-between">
                <Icon className="text-cyan-300" size={22} />
                <ArrowRight size={18} className="text-slate-600" />
              </div>
              <p className="mt-5 text-3xl font-bold text-white">{value}</p>
              <p className="mt-1 text-sm text-slate-400">{label}</p>
            </Link>
          </motion.div>
        ))}
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <motion.article
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="rounded-3xl border border-blue-400/20 bg-linear-to-br from-blue-500/15 to-slate-900 p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">Available balance</p>
              <p className="mt-3 text-3xl font-bold text-white">
                <CountUpBalance target={totalBalance} />
              </p>
            </div>
            <div className="rounded-2xl bg-cyan-300/10 p-3 text-cyan-300">
              <WalletCards size={25} />
            </div>
          </div>
          <p className="mt-5 text-xs leading-5 text-slate-500">
            Live balance requires a backend balance endpoint.
          </p>
        </motion.article>

        <motion.article
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6"
        >
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-white">Transaction activity</h2>
            <p className="mt-1 text-sm text-slate-500">Recent amounts from this browser</p>
          </div>
          {chartData.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748b" tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#0f172a',
                      border: '1px solid rgba(103,232,249,0.25)',
                      borderRadius: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="amount"
                    stroke="#67e8f9"
                    strokeWidth={3}
                    dot={{ fill: '#67e8f9', r: 4 }}
                    activeDot={{ r: 6 }}
                    isAnimationActive
                    animationDuration={1200}
                    animationEasing="ease-out"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="grid h-56 place-items-center rounded-2xl border border-dashed border-slate-700 text-sm text-slate-500">
              No transaction activity yet.
            </div>
          )}
        </motion.article>
      </section>

      <motion.section
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.65 }}
        className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-6"
      >
        <h2 className="text-lg font-semibold text-white">Quick actions</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/accounts"
            className="rounded-xl bg-cyan-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:bg-cyan-200"
          >
            Create account
          </Link>
          <Link
            to="/transfer"
            className="rounded-xl border border-slate-700 px-5 py-3 text-sm text-slate-200 transition hover:border-cyan-300/40"
          >
            Make transfer
          </Link>
        </div>
      </motion.section>
    </motion.div>
  )
}

export default Dashboard
