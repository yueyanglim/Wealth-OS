import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDailyBrief } from '../hooks'
import type { Alert, HoldingPulse, TopIdea } from '../types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtMYR(value: number): string {
  return `RM ${Math.abs(value).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function fmtPct(value: number): string {
  const sign = value >= 0 ? '+' : ''
  return `${sign}${value.toFixed(2)}%`
}

function fmtTs(ts: string): string {
  try {
    return new Date(ts).toLocaleString('en-MY', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  } catch {
    return ts
  }
}

function strategyLabel(s: string): string {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBar({
  value,
  change,
  changePct,
  verifiedAt,
}: {
  value: number
  change: number
  changePct: number
  verifiedAt: string | null
}) {
  const isUp = change >= 0
  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Portfolio Value</p>
          <p className="text-3xl font-bold text-gray-900 mt-0.5">{fmtMYR(value)}</p>
        </div>
        <div className={`text-right ${isUp ? 'text-green-600' : 'text-red-500'}`}>
          <p className="text-lg font-bold">{isUp ? '+' : ''}{fmtMYR(change)}</p>
          <p className="text-sm font-semibold">{fmtPct(changePct)}</p>
        </div>
      </div>
      {verifiedAt && (
        <p className="text-xs text-gray-400 mt-2">Last verified: {fmtTs(verifiedAt)}</p>
      )}
    </div>
  )
}

function AlertsSection({ alerts }: { alerts: Alert[] }) {
  const [collapsed, setCollapsed] = useState(alerts.length === 0)

  if (alerts.length === 0) {
    return (
      <div className="flex items-center gap-2 px-1">
        <div className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
        <p className="text-sm text-green-700 font-medium">All clear — no urgent alerts</p>
      </div>
    )
  }

  const severityColor: Record<string, string> = {
    warning: 'border-l-yellow-400 bg-yellow-50',
    info: 'border-l-blue-400 bg-blue-50',
    error: 'border-l-red-400 bg-red-50',
  }

  return (
    <div>
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="flex items-center gap-2 mb-2 w-full text-left"
      >
        <span className="w-2 h-2 rounded-full bg-yellow-500 flex-shrink-0" />
        <span className="text-sm font-semibold text-gray-700">
          {alerts.length} Alert{alerts.length > 1 ? 's' : ''}
        </span>
        <span className="ml-auto text-xs text-gray-400">{collapsed ? 'Show' : 'Hide'}</span>
      </button>
      {!collapsed && (
        <div className="space-y-2">
          {alerts.map((alert, i) => (
            <div
              key={i}
              className={`border-l-4 rounded-r-lg px-3 py-2.5 ${severityColor[alert.severity] ?? 'bg-gray-50 border-l-gray-300'}`}
            >
              <p className="text-sm text-gray-800">{alert.message}</p>
              <p className="text-xs text-gray-500 mt-0.5 uppercase tracking-wide">{alert.ticker}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TopIdeaCard({ idea }: { idea: TopIdea }) {
  const navigate = useNavigate()
  const probColor =
    idea.probability >= 0.6
      ? 'text-green-600'
      : idea.probability >= 0.4
      ? 'text-yellow-600'
      : 'text-red-500'

  return (
    <div className="card border-l-4 border-l-brand-500">
      <div className="flex items-start justify-between mb-2">
        <div>
          <p className="text-xs text-brand-600 font-semibold uppercase tracking-wide">Top Idea</p>
          <h3 className="text-xl font-bold text-gray-900">{idea.ticker}</h3>
          <p className="text-xs text-gray-500">{strategyLabel(idea.strategy_type)}</p>
        </div>
        <div className="text-right">
          <p className={`text-2xl font-bold ${probColor}`}>{(idea.probability * 100).toFixed(0)}%</p>
          <p className="text-xs text-gray-500">probability</p>
        </div>
      </div>
      {idea.ai_bullets.length > 0 && (
        <ul className="space-y-1 mb-3">
          {idea.ai_bullets.slice(0, 2).map((b, i) => (
            <li key={i} className="text-xs text-gray-600 flex gap-1.5">
              <span className="text-brand-400 mt-0.5 flex-shrink-0">•</span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-3">
        <div className="bg-green-50 rounded-lg px-3 py-1.5 text-center">
          <p className="text-xs text-gray-500">Expected</p>
          <p className="text-sm font-bold text-green-700">+{idea.expected_return_pct.toFixed(1)}%</p>
        </div>
        <div className="bg-gray-50 rounded-lg px-3 py-1.5 text-center">
          <p className="text-xs text-gray-500">Window</p>
          <p className="text-sm font-bold text-gray-700">{idea.expected_window_days}d</p>
        </div>
        <button
          onClick={() => navigate(`/trade/${idea.ticker}`)}
          className="ml-auto btn-primary py-2 px-4 text-sm"
        >
          Act on this
        </button>
      </div>
    </div>
  )
}

function HoldingPulseRow({ holding }: { holding: HoldingPulse }) {
  const isUp = holding.gain_loss_pct >= 0
  const scoreColor =
    (holding.latest_score ?? 0) >= 7
      ? 'bg-green-100 text-green-700'
      : (holding.latest_score ?? 0) >= 4
      ? 'bg-yellow-100 text-yellow-700'
      : 'bg-red-100 text-red-600'

  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-gray-50 last:border-0">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900">{holding.ticker}</span>
          <span className={holding.exchange === 'US' ? 'badge-us' : 'badge-my'}>
            {holding.exchange}
          </span>
        </div>
        <p className="text-xs text-gray-400 truncate">{fmtMYR(holding.current_value_myr)}</p>
      </div>
      <div className={`text-right ${isUp ? 'text-green-600' : 'text-red-500'}`}>
        <p className="text-sm font-semibold">{fmtPct(holding.gain_loss_pct)}</p>
        <p className="text-xs">{isUp ? '+' : ''}{fmtMYR(holding.gain_loss_myr)}</p>
      </div>
      {holding.latest_score !== null && (
        <div className={`rounded-lg px-2 py-1 text-center min-w-[40px] ${scoreColor}`}>
          <p className="text-sm font-bold leading-tight">{holding.latest_score.toFixed(1)}</p>
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Home() {
  const { data: brief, isLoading, error } = useDailyBrief()

  if (isLoading) {
    return (
      <div className="p-4 space-y-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-4 bg-gray-100 rounded w-1/2" />
          </div>
        ))}
      </div>
    )
  }

  if (error || !brief) {
    return (
      <div className="p-4">
        <div className="card border-l-4 border-l-red-400 bg-red-50">
          <p className="text-red-700 font-semibold">Could not load brief</p>
          <p className="text-red-500 text-sm mt-1">
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 pb-6 space-y-4 max-w-lg mx-auto">
      {/* Page header */}
      <div className="pt-2">
        <h1 className="text-2xl font-bold text-gray-900">Good day</h1>
        <p className="text-sm text-gray-500">
          {new Date().toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>

      {/* Zone 1: Status Bar */}
      <StatusBar
        value={brief.portfolio_value_myr}
        change={brief.portfolio_change_myr}
        changePct={brief.portfolio_change_pct}
        verifiedAt={brief.data_verified_at}
      />

      {/* Brief text */}
      {brief.brief_text && (
        <div className="bg-brand-50 border border-brand-100 rounded-2xl p-4">
          <p className="text-sm text-brand-800 leading-relaxed">{brief.brief_text}</p>
        </div>
      )}

      {/* Zone 2: Alerts */}
      <AlertsSection alerts={brief.alerts} />

      {/* Zone 3: Top Idea */}
      {brief.top_idea ? (
        <TopIdeaCard idea={brief.top_idea} />
      ) : (
        <div className="card text-center py-6">
          <p className="text-gray-400 text-sm">No high-conviction ideas today</p>
          <p className="text-gray-300 text-xs mt-1">Universe scan runs nightly at 10 PM</p>
        </div>
      )}

      {/* Zone 4: Holdings Pulse */}
      {brief.holdings_pulse.length > 0 && (
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-1">Holdings Pulse</h2>
          <div>
            {brief.holdings_pulse.map((h) => (
              <HoldingPulseRow key={h.ticker} holding={h} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
