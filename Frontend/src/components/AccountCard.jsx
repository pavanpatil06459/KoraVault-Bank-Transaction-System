import { Landmark, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

function AccountCard({
  account,
  onDeactivate,
  onReactivate,
  onDelete,
  loading,
  deleting,
}) {
  const isFrozen = account.status === "FROZEN"
  const isClosed = account.status === "CLOSED"

  return (
    <article className="rounded-2xl border border-white/10 bg-white/7 p-5 shadow-xl backdrop-blur-xl transition hover:-translate-y-1 hover:border-cyan-300/30">
      <div className="flex items-start justify-between">
        <div className="rounded-xl border border-cyan-300/15 bg-cyan-300/10 p-3 text-cyan-200">
          <Landmark size={22} />
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${
          isClosed
            ? 'border-rose-300/20 bg-rose-400/10 text-rose-300'
            : isFrozen
              ? 'border-amber-300/20 bg-amber-400/10 text-amber-300'
              : 'border-emerald-300/20 bg-emerald-400/10 text-emerald-300'
        }`}>
          {account.status}
        </span>
      </div>
      <p className="mt-5 text-sm text-blue-100/55">Account ID</p>
      <p className="mt-1 break-all font-mono text-sm text-slate-200">{account._id}</p>
      <p className="mt-5 text-sm text-blue-100/55">Available balance</p>
      <p className="mt-1 text-2xl font-bold text-cyan-200">
        {account.currency} {(account.balance ?? 0).toLocaleString('en-IN')}
      </p>
      <div className="mt-5 flex items-center gap-2 text-sm text-blue-100/75">
        <ShieldCheck size={16} className="text-cyan-200" />
        {account.currency} account
      </div>
      <Link
        to={`/accounts/${account._id}`}
        className="mt-5 block text-center text-sm font-semibold text-cyan-200 hover:text-cyan-100"
      >
        View account details
      </Link>

      {!isClosed && (
        <div className="mt-5 grid gap-2">
          {isFrozen ? (
            <button
              type="button"
              onClick={() => onReactivate(account._id)}
              disabled={loading || deleting}
              className="w-full rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-4 py-3 text-sm font-semibold text-cyan-200 disabled:opacity-60"
            >
              {loading ? 'Reactivating...' : 'Reactivate account'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onDeactivate(account._id)}
              disabled={loading || deleting}
              className="w-full rounded-xl border border-amber-300/25 bg-amber-400/10 px-4 py-3 text-sm font-semibold text-amber-300 transition hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Deactivating...' : 'Deactivate account'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(account._id)}
            disabled={loading || deleting}
            className="w-full rounded-xl border border-rose-300/25 bg-rose-400/10 px-4 py-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-400/15 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Delete account'}
          </button>
        </div>
      )}
    </article>
  )
}

export default AccountCard
