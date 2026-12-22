import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import api from '../services/api.js'
import AccountCard from '../components/AccountCard.jsx'
import Loader from '../components/Loader.jsx'
import Skeleton from '../components/Skeleton.jsx'
import { useToast } from '../context/toast-context.js'

function Accounts() {
  const { showToast } = useToast()
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [deactivatingAccountId, setDeactivatingAccountId] = useState('')
  const [deletingAccountId, setDeletingAccountId] = useState('')
  const [error, setError] = useState('')
  const [deposit, setDeposit] = useState({
    accountId: '',
    ammount: '',
    idempotencyKey: crypto.randomUUID(),
  })
  const [withdrawal, setWithdrawal] = useState({
    accountId: '',
    ammount: '',
    idempotencyKey: crypto.randomUUID(),
  })

  useEffect(() => {
    const loadAccounts = async () => {
      try {
        const { data } = await api.get('/accounts/')
        setAccounts(data.accounts)
        setDeposit((current) => ({
          ...current,
          accountId: current.accountId || data.accounts[0]?._id || '',
        }))
        setWithdrawal((current) => ({
          ...current,
          accountId: current.accountId || data.accounts[0]?._id || '',
        }))
      } catch (requestError) {
        setError(requestError.message)
      } finally {
        setInitialLoading(false)
      }
    }

    loadAccounts()
  }, [])

  const createAccount = async () => {
    setError('')
    setLoading(true)

    try {
      const { data } = await api.post('/accounts/')
      const nextAccounts = [{ ...data.account, balance: 0 }, ...accounts]
      setAccounts(nextAccounts)
      showToast('Account created successfully.')
      setDeposit((current) => ({
        ...current,
        accountId: current.accountId || data.account._id,
      }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const addMoney = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await api.post(`/accounts/${deposit.accountId}/deposit`, {
        ammount: Number(deposit.ammount),
        idempotencyKey: deposit.idempotencyKey,
      })

      const { data } = await api.get('/accounts/')
      setAccounts(data.accounts)
      showToast('Deposit completed successfully.')
      setDeposit({
        accountId: deposit.accountId,
        ammount: '',
        idempotencyKey: crypto.randomUUID(),
      })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const withdrawMoney = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await api.post(`/accounts/${withdrawal.accountId}/withdraw`, {
        ammount: Number(withdrawal.ammount),
        idempotencyKey: withdrawal.idempotencyKey,
      })

      const { data } = await api.get('/accounts/')
      setAccounts(data.accounts)
      setWithdrawal({
        accountId: withdrawal.accountId,
        ammount: '',
        idempotencyKey: crypto.randomUUID(),
      })
      showToast('Withdrawal completed successfully.')
    } catch (requestError) {
      setError(requestError.message)
      showToast(requestError.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const deactivateAccount = async (accountId) => {
    setError('')
    setDeactivatingAccountId(accountId)

    try {
      await api.post(`/accounts/${accountId}/deactivate`)
      setAccounts((currentAccounts) =>
        currentAccounts.map((account) =>
          account._id === accountId
            ? { ...account, status: 'FROZEN' }
            : account,
        ),
      )
      showToast('Account deactivated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setDeactivatingAccountId('')
    }
  }

  const reactivateAccount = async (accountId) => {
    setError('')
    setDeactivatingAccountId(accountId)

    try {
      await api.post(`/accounts/${accountId}/reactivate`)
      setAccounts((currentAccounts) =>
        currentAccounts.map((account) =>
          account._id === accountId
            ? { ...account, status: 'ACTIVE' }
            : account,
        ),
      )
      showToast('Account reactivated.')
    } catch (requestError) {
      setError(requestError.message)
      showToast(requestError.message, 'error')
    } finally {
      setDeactivatingAccountId('')
    }
  }

  const deleteAccount = async (accountId) => {
    const confirmed = window.confirm(
      'Delete this account? It can only be deleted when its balance is zero.',
    )

    if (!confirmed) {
      return
    }

    setError('')
    setDeletingAccountId(accountId)

    try {
      await api.delete(`/accounts/${accountId}`)
      setAccounts((currentAccounts) =>
        currentAccounts.map((account) =>
          account._id === accountId
            ? { ...account, status: 'CLOSED' }
            : account,
        ),
      )
      showToast('Account closed.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setDeletingAccountId('')
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Accounts</h1>
          <p className="mt-2 text-sm text-blue-100/60">Create, fund, and manage your KoraVault accounts.</p>
        </div>
        <button
          onClick={createAccount}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl bg-linear-to-r from-cyan-300 to-blue-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-[0_10px_30px_rgba(56,189,248,0.2)] transition hover:-translate-y-0.5 disabled:opacity-60"
        >
          <Plus size={18} />
          {loading ? 'Working...' : 'Create account'}
        </button>
      </div>

      {error && <p className="mt-6 rounded-xl bg-rose-400/10 p-4 text-sm text-rose-300">{error}</p>}
      {loading && <Loader label="Updating account..." />}
      {initialLoading && (
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      )}

      {accounts.length > 0 && (
        <form
          onSubmit={addMoney}
          className="mt-8 grid gap-4 rounded-3xl border border-white/10 bg-white/7 p-6 backdrop-blur-xl md:grid-cols-[1fr_0.7fr_1fr_auto]"
        >
          <label>
            <span className="mb-2 block text-sm text-blue-100/70">Account</span>
            <select
              required
              value={deposit.accountId}
              onChange={(event) =>
                setDeposit({ ...deposit, accountId: event.target.value })
              }
              className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none focus:border-cyan-300/60"
            >
              {accounts.map((account) => (
                <option key={account._id} value={account._id}>
                  {account._id} ({account.currency})
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="mb-2 block text-sm text-blue-100/70">Amount</span>
            <input
              required
              min="0.01"
              step="0.01"
              type="number"
              value={deposit.ammount}
              onChange={(event) =>
                setDeposit({ ...deposit, ammount: event.target.value })
              }
              placeholder="100"
              className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none focus:border-cyan-300/60"
            />
          </label>

          <label>
            <span className="mb-2 block text-sm text-blue-100/70">Idempotency key</span>
            <input
              required
              value={deposit.idempotencyKey}
              onChange={(event) =>
                setDeposit({ ...deposit, idempotencyKey: event.target.value })
              }
              className="w-full rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none focus:border-cyan-300/60"
            />
          </label>

          <button
            disabled={loading}
            className="mt-auto rounded-xl bg-linear-to-r from-cyan-300 to-blue-500 px-5 py-3 text-sm font-semibold text-slate-950 disabled:opacity-60"
          >
            Add money
          </button>
        </form>
      )}

      {accounts.length > 0 && (
        <form
          onSubmit={withdrawMoney}
          className="mt-6 grid gap-4 rounded-3xl border border-white/10 bg-white/7 p-6 backdrop-blur-xl md:grid-cols-[1fr_0.7fr_1fr_auto]"
        >
          <select
            required
            value={withdrawal.accountId}
            onChange={(event) =>
              setWithdrawal({ ...withdrawal, accountId: event.target.value })
            }
            className="rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white"
          >
            {accounts.filter((account) => account.status === 'ACTIVE').map((account) => (
              <option key={account._id} value={account._id}>
                {account._id} ({account.currency})
              </option>
            ))}
          </select>
          <input
            required
            min="0.01"
            step="0.01"
            type="number"
            value={withdrawal.ammount}
            onChange={(event) =>
              setWithdrawal({ ...withdrawal, ammount: event.target.value })
            }
            placeholder="Withdrawal amount"
            className="rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white"
          />
          <input
            required
            value={withdrawal.idempotencyKey}
            onChange={(event) =>
              setWithdrawal({ ...withdrawal, idempotencyKey: event.target.value })
            }
            className="rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white"
          />
          <button
            disabled={loading}
            className="rounded-xl border border-rose-300/25 bg-rose-400/10 px-5 py-3 text-sm font-semibold text-rose-200 disabled:opacity-60"
          >
            Withdraw
          </button>
        </form>
      )}

      {!initialLoading && !loading && accounts.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-cyan-300/20 bg-white/4 p-10 text-center backdrop-blur-xl">
          <p className="text-blue-100/80">No accounts found for your user.</p>
          <p className="mt-2 text-sm text-blue-100/45">Create an account to begin.</p>
        </div>
      )}

      {!initialLoading && <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {accounts.map((account) => (
          <AccountCard
            key={account._id}
            account={account}
            onDeactivate={deactivateAccount}
            onReactivate={reactivateAccount}
            onDelete={deleteAccount}
            loading={deactivatingAccountId === account._id}
            deleting={deletingAccountId === account._id}
          />
        ))}
      </div>}
    </div>
  )
}

export default Accounts
