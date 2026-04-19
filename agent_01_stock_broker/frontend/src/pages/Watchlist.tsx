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
    return new Date(ts).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })
  } catch {
    return ts
  }
}

function probColor(p: number): string {
  if (p >= 0.65) return 'text-emerald-600'
  if (p >= 0.45) return 'text-amber-600'
  return 'text-rose-500'
}

// ─── Row ──────────────────────────────────────────────────────────────────────

function WatchlistRow({ entry, onRemove }: { entry: WatchlistEntry; onRemove: (ticker: string) => void }) {
  const strategyLabel = entry.strategy_type
    ? entry.strategy_type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : entry.trigger_strategy

  return (
    <div className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-0">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-gray-900 tracking-tight">{entry.ticker}</span>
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
        <p className="text-[11px] text-gray-400 mt-0.5">{strategyLabel} · {fmtDate(entry.added_at)}</p>
      </div>

      {entry.latest_probability !== null && (
        <div className="text-right flex-shrink-0">
          <p className={`text-lg font-extrabold tabular ${probColor(entry.latest_probability)}`}>
            {(entry.latest_probability * 100).toFixed(0)}%
          </p>
          {entry.latest_score !== null && (
            <p className="text-[11px] text-gray-400 tabular">{entry.latest_score.toFixed(1)}/10</p>
          )}
        </div>
      )}

      <button
        onClick={() => onRemove(entry.ticker)}
        className="flex-shrink-0 text-[11px] font-semibold text-rose-500 hover:text-rose-700 px-2 py-1 rounded-lg hover:bg-rose-50 transition-colors"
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

  const items = [
    { label: 'Active', value: stats.active_count, tint: 'text-brand-600' },
    { label: 'Added / wk', value: stats.added_this_week, tint: 'text-emerald-600' },
    { label: 'Removed / wk', value: stats.removed_this_week, tint: 'text-rose-500' },
    { label: 'Top score', value: stats.highest_score !== null ? stats.highest_score.toFixed(1) : '—', sub: stats.highest_score_ticker ?? '', tint: 'text-gray-900' },
  ]

  return (
    <div className="card">
      <div className="grid grid-cols-4 gap-2">
        {items.map((item) => (
          <div key={item.label} className="text-center">
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">{item.label}</p>
            <p className={`text-xl font-extrabold mt-0.5 tabular ${item.tint}`}>{item.value}</p>
            {item.sub && <p className="text-[10px] text-gray-400 truncate">{item.sub}</p>}
          </div>
        ))}
      </div>
      {stats.universe_last_scanned && (
        <p className="text-[11px] text-gray-400 mt-3 pt-3 border-t border-gray-100 text-center">
          Last scan: {fmtDate(stats.universe_last_scanned)}
        </p>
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
      <button onClick={() => setShow(true)} className="btn-primary w-full text-sm py-3">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
        Add to Watchlist
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-3 animate-fade-in-up">
      <h3 className="font-bold text-gray-900 tracking-tight">Add Ticker</h3>
      <input
        type="text"
        placeholder="e.g. AAPL or 1155.KL"
        value={ticker}
        onChange={(e) => setTicker(e.target.value.toUpperCase())}
        className="input"
        required
      />
      <input
        type="text"
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className="input"
      />
      <div className="flex gap-2">
        <button type="submit" className="btn-primary flex-1 text-sm py-2" disabled={addMutation.isPending}>
          {addMutation.isPending ? 'Adding…' : 'Add'}
        </button>
        <button type="button" onClick={() => setShow(false)} className="btn-secondary flex-1 text-sm py-2">
          Cancel
        </button>
      </div>
      {addMutation.error && (
        <p className="text-rose-500 text-xs">{(addMutation.error as Error).message}</p>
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
        className="flex items-center justify-between w-full text-sm font-bold text-gray-800 tracking-tight"
      >
        <span>Recently Removed ({removed.length})</span>
        <span className="text-gray-400">{visible ? '▲' : '▼'}</span>
      </button>
      {visible && (
        <div className="mt-3 space-y-2 animate-fade-in-up">
          {removed.map((entry: WatchlistEntry) => (
            <div key={entry.id} className="flex items-start gap-2 py-2 border-b border-gray-50 last:border-0">
              <div className="flex-1">
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-sm text-gray-700">{entry.ticker}</span>
                  <span className={entry.exchange === 'US' ? 'badge-us' : 'badge-my'}>
                    {entry.exchange}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5">{entry.removed_reason}</p>
                {entry.removed_at && (
                  <p className="text-[10px] text-gray-300">{fmtDate(entry.removed_at)}</p>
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
      <div className="pt-1">
        <h1 className="page-title">Watchlist</h1>
        <p className="page-subtitle">{watchlist.length} active {watchlist.length === 1 ? 'entry' : 'entries'}</p>
      </div>

      <StatsPanel />

      {myHoldings.length > 0 && (
        <div className="card">
          <h2 className="text-sm font-bold text-gray-800 tracking-tight mb-3">My Holdings</h2>
          <div>
            {myHoldings.map((h) => (
              <div key={h.ticker} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                <span className="font-semibold text-gray-900">{h.ticker}</span>
                <span className={h.exchange === 'US' ? 'badge-us' : 'badge-my'}>{h.exchange}</span>
                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">{h.broker}</span>
                <span className="ml-auto text-xs text-gray-500 tabular">{h.shares} sh</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <AddForm />

      {isLoading && (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-16" />
          ))}
        </div>
      )}

      {error && (
        <div className="card border-l-4 border-l-rose-400 bg-rose-50">
          <p className="text-rose-600 text-sm">{error instanceof Error ? error.message : 'Error loading watchlist'}</p>
        </div>
      )}

      {!isLoading && watchlist.length > 0 && (
        <div className="card">
          <h2 className="text-sm font-bold text-gray-800 tracking-tight mb-1">Active Watchlist</h2>
          {watchlist.map((entry) => (
            <WatchlistRow key={entry.id} entry={entry} onRemove={handleRemove} />
          ))}
        </div>
      )}

      {!isLoading && watchlist.length === 0 && !error && (
        <div className="card text-center py-10">
          <p className="text-gray-500 font-medium">No active watchlist entries</p>
          <p className="text-gray-400 text-sm mt-1">Add tickers above or wait for the nightly scan</p>
        </div>
      )}

      <RemovedSection />
    </div>
  )
}
