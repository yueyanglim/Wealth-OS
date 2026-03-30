import { useState } from 'react'
import {
  useAddToWatchlist,
  useRemoveFromWatchlist,
  useRemovedWatchlist,
  useWatchlist,
  useWatchlistStats,
} from '../hooks'
import type { WatchlistEntry } from '../types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(ts: string): string {
  try {
    return new Date(ts).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return ts
  }
}

function probColor(p: number): string {
  if (p >= 0.65) return 'text-green-600'
  if (p >= 0.45) return 'text-yellow-600'
  return 'text-red-500'
}

// ─── Watchlist entry row ──────────────────────────────────────────────────────

function WatchlistRow({ entry, onRemove }: { entry: WatchlistEntry; onRemove: (ticker: string) => void }) {
  const strategyLabel = entry.strategy_type
    ? entry.strategy_type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : entry.trigger_strategy

  return (
    <div className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-0">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-gray-900">{entry.ticker}</span>
          <span className={entry.exchange === 'US' ? 'badge-us' : 'badge-my'}>
            {entry.exchange}
          </span>
          {entry.status && (
            <span className={
              entry.status === 'active' ? 'badge-active' :
              entry.status === 'monitoring' ? 'badge-monitoring' : 'badge-inactive'
            }>
              {entry.status}
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 truncate mt-0.5">{entry.name}</p>
        <p className="text-xs text-gray-400">{strategyLabel} · Added {fmtDate(entry.added_at)}</p>
      </div>

      {entry.latest_probability !== null && (
        <div className="text-right flex-shrink-0">
          <p className={`text-lg font-bold ${probColor(entry.latest_probability)}`}>
            {(entry.latest_probability * 100).toFixed(0)}%
          </p>
          {entry.latest_score !== null && (
            <p className="text-xs text-gray-400">{entry.latest_score.toFixed(1)}/10</p>
          )}
        </div>
      )}

      <button
        onClick={() => onRemove(entry.ticker)}
        className="flex-shrink-0 text-xs text-red-500 hover:text-red-700 font-medium px-2 py-1 rounded-lg hover:bg-red-50 transition-colors"
      >
        Remove
      </button>
    </div>
  )
}

// ─── Stats Panel ──────────────────────────────────────────────────────────────

function StatsPanel() {
  const { data: stats } = useWatchlistStats()
  if (!stats) return null

  return (
    <div className="card grid grid-cols-2 gap-3">
      <div>
        <p className="text-xs text-gray-400">Active</p>
        <p className="text-2xl font-bold text-gray-900">{stats.active_count}</p>
      </div>
      <div>
        <p className="text-xs text-gray-400">Added this week</p>
        <p className="text-2xl font-bold text-gray-900">{stats.added_this_week}</p>
      </div>
      <div>
        <p className="text-xs text-gray-400">Removed this week</p>
        <p className="text-2xl font-bold text-gray-900">{stats.removed_this_week}</p>
      </div>
      <div>
        <p className="text-xs text-gray-400">Top score</p>
        <p className="text-2xl font-bold text-gray-900">
          {stats.highest_score !== null ? stats.highest_score.toFixed(1) : '—'}
        </p>
        {stats.highest_score_ticker && (
          <p className="text-xs text-gray-500">{stats.highest_score_ticker}</p>
        )}
      </div>
      {stats.universe_last_scanned && (
        <div className="col-span-2 pt-2 border-t border-gray-100">
          <p className="text-xs text-gray-400">Last scan: {fmtDate(stats.universe_last_scanned)}</p>
        </div>
      )}
    </div>
  )
}

// ─── Add form ─────────────────────────────────────────────────────────────────

function AddForm() {
  const [ticker, setTicker] = useState('')
  const [notes, setNotes] = useState('')
  const [show, setShow] = useState(false)
  const addMutation = useAddToWatchlist()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticker.trim()) return
    addMutation.mutate(
      { ticker: ticker.trim(), notes: notes.trim() || undefined },
      {
        onSuccess: () => {
          setTicker('')
          setNotes('')
          setShow(false)
        },
      }
    )
  }

  if (!show) {
    return (
      <button onClick={() => setShow(true)} className="btn-primary w-full text-sm py-2.5">
        + Add to Watchlist
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-3">
      <h3 className="font-semibold text-gray-800">Add Ticker</h3>
      <input
        type="text"
        placeholder="e.g. AAPL or 1155.KL"
        value={ticker}
        onChange={(e) => setTicker(e.target.value.toUpperCase())}
        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
        required
      />
      <input
        type="text"
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      <div className="flex gap-2">
        <button type="submit" className="btn-primary flex-1 text-sm py-2" disabled={addMutation.isPending}>
          {addMutation.isPending ? 'Adding...' : 'Add'}
        </button>
        <button type="button" onClick={() => setShow(false)} className="btn-secondary flex-1 text-sm py-2">
          Cancel
        </button>
      </div>
      {addMutation.error && (
        <p className="text-red-500 text-xs">{(addMutation.error as Error).message}</p>
      )}
    </form>
  )
}

// ─── Recently Removed ─────────────────────────────────────────────────────────

function RemovedSection() {
  const [visible, setVisible] = useState(false)
  const { data: removed } = useRemovedWatchlist()

  if (!removed || removed.length === 0) return null

  return (
    <div className="card">
      <button
        onClick={() => setVisible((v) => !v)}
        className="flex items-center justify-between w-full text-sm font-semibold text-gray-700"
      >
        <span>Recently Removed ({removed.length})</span>
        <span className="text-gray-400">{visible ? '▲' : '▼'}</span>
      </button>
      {visible && (
        <div className="mt-3 space-y-2">
          {removed.map((entry: WatchlistEntry) => (
            <div key={entry.id} className="flex items-start gap-2 py-2 border-b border-gray-50 last:border-0">
              <div className="flex-1">
                <div className="flex items-center gap-1">
                  <span className="font-medium text-sm text-gray-700">{entry.ticker}</span>
                  <span className={entry.exchange === 'US' ? 'badge-us' : 'badge-my'}>
                    {entry.exchange}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{entry.removed_reason}</p>
                {entry.removed_at && (
                  <p className="text-xs text-gray-300">{fmtDate(entry.removed_at)}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Watchlist() {
  const { data: watchlistData, isLoading, error } = useWatchlist()
  const removeMutation = useRemoveFromWatchlist()

  const handleRemove = (ticker: string) => {
    removeMutation.mutate({ ticker, reason: 'Manually removed by user' })
  }

  const watchlist = watchlistData?.watchlist ?? []
  const myHoldings = watchlistData?.my_holdings ?? []

  return (
    <div className="p-4 pb-6 space-y-4 max-w-lg mx-auto">
      <div className="pt-2">
        <h1 className="text-2xl font-bold text-gray-900">Watchlist</h1>
        <p className="text-sm text-gray-500">{watchlist.length} active entries</p>
      </div>

      {/* Stats */}
      <StatsPanel />

      {/* My Holdings section */}
      {myHoldings.length > 0 && (
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">My Holdings</h2>
          <div>
            {myHoldings.map((h) => (
              <div key={h.ticker} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                <span className="font-medium text-gray-900">{h.ticker}</span>
                <span className={h.exchange === 'US' ? 'badge-us' : 'badge-my'}>{h.exchange}</span>
                <span className="text-xs text-gray-400 capitalize">{h.broker}</span>
                <span className="ml-auto text-xs text-gray-500">{h.shares} shares</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add form */}
      <AddForm />

      {/* Active watchlist */}
      {isLoading && (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-5 bg-gray-200 rounded w-1/3 mb-1" />
              <div className="h-3 bg-gray-100 rounded w-2/3" />
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="card border-l-4 border-l-red-400 bg-red-50">
          <p className="text-red-600 text-sm">{error instanceof Error ? error.message : 'Error loading watchlist'}</p>
        </div>
      )}

      {!isLoading && watchlist.length > 0 && (
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-1">Active Watchlist</h2>
          {watchlist.map((entry) => (
            <WatchlistRow key={entry.id} entry={entry} onRemove={handleRemove} />
          ))}
        </div>
      )}

      {!isLoading && watchlist.length === 0 && !error && (
        <div className="card text-center py-8">
          <p className="text-gray-400">No active watchlist entries</p>
          <p className="text-gray-300 text-sm mt-1">Add tickers above or run the nightly scan</p>
        </div>
      )}

      {/* Recently removed */}
      <RemovedSection />
    </div>
  )
}
