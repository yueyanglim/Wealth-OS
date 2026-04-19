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
      day: 'numeric', month: 'short',
      hour: '2-digit', minute: '2-digit',
    })
  } catch {
    return ts
  }
}

function strategyLabel(s: string): string {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

function Hero({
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
    <section className="hero-card animate-fade-in-up">
      {/* Decorative grid */}
      <div className="absolute inset-0 opacity-[0.06]" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }} />
      <div className="relative">
        <div className="flex items-center justify-between">
          <p className="text-[11px] uppercase tracking-[0.15em] font-bold text-white/60">Net Portfolio</p>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white/70 bg-white/10 px-2 py-1 rounded-full border border-white/10">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
            Live
          </div>
        </div>

        <div className="mt-3 flex items-end justify-between gap-4">
          <div>
            <p className="text-[34px] font-extrabold leading-none tracking-tight tabular">
              {fmtMYR(value)}
            </p>
            <p className="text-white/50 text-xs mt-1.5">
              {verifiedAt ? `Verified ${fmtTs(verifiedAt)}` : 'Real-time'}
            </p>
          </div>
          <div className={`text-right px-3 py-1.5 rounded-xl border ${
            isUp ? 'bg-emerald-400/15 border-emerald-300/30 text-emerald-300'
                 : 'bg-rose-400/15 border-rose-300/30 text-rose-300'
          }`}>
            <div className="flex items-center gap-1 text-[15px] font-bold leading-none tabular">
              <span>{isUp ? '▲' : '▼'}</span>
              <span>{fmtPct(changePct)}</span>
            </div>
            <p className="text-[11px] opacity-80 mt-1 tabular">
              {isUp ? '+' : ''}{fmtMYR(change)}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Alerts ──────────────────────────────────────────────────────────────────

function AlertsSection({ alerts }: { alerts: Alert[] }) {
  const [collapsed, setCollapsed] = useState(alerts.length === 0)

  if (alerts.length === 0) {
    return (
      <div className="flex items-center gap-2 px-1 text-emerald-700">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <p className="text-sm font-medium">All clear — no urgent alerts</p>
      </div>
    )
  }

  const severityStyle: Record<string, string> = {
    warning: 'border-l-amber-400 bg-amber-50',
    info: 'border-l-blue-400 bg-blue-50',
    error: 'border-l-rose-400 bg-rose-50',
  }

  return (
    <div>
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="flex items-center gap-2 mb-2 w-full text-left"
      >
        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse flex-shrink-0" />
        <span className="text-sm font-semibold text-gray-700">
          {alerts.length} Alert{alerts.length > 1 ? 's' : ''}
        </span>
        <span className="ml-auto text-xs text-gray-400 font-medium">{collapsed ? 'Show' : 'Hide'}</span>
      </button>
      {!collapsed && (
        <div className="space-y-2">
          {alerts.map((alert, i) => (
            <div
              key={i}
              className={`border-l-4 rounded-r-xl px-3 py-2.5 ${severityStyle[alert.severity] ?? 'bg-gray-50 border-l-gray-300'}`}
            >
              <p className="text-sm text-gray-800 leading-snug">{alert.message}</p>
              <p className="text-[10px] text-gray-500 mt-0.5 uppercase tracking-wider font-semibold">{alert.ticker}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Top Idea ────────────────────────────────────────────────────────────────

function TopIdeaCard({ idea }: { idea: TopIdea }) {
  const navigate = useNavigate()
  const prob = idea.probability * 100
  const probBand =
    idea.probability >= 0.6
      ? { fill: 'bg-emerald-500', text: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200' }
      : idea.probability >= 0.4
      ? { fill: 'bg-amber-500', text: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' }
      : { fill: 'bg-rose-500', text: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200' }

  return (
    <div className="card animate-fade-in-up">
      <div className="absolute top-0 left-0 right-0 h-1 bg-brand-gradient" />
      <div className="flex items-start gap-4 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] uppercase tracking-[0.12em] font-bold text-brand-600">Top Idea Today</span>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 tracking-tight">{idea.ticker}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{strategyLabel(idea.strategy_type)}</p>
        </div>

        {/* Probability ring */}
        <div className={`relative w-[72px] h-[72px] rounded-2xl flex items-center justify-center ${probBand.bg} border ${probBand.border}`}>
          <svg className="absolute inset-0" width="72" height="72" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r="30" stroke="currentColor" className="text-gray-100" strokeWidth="5" fill="none" />
            <circle
              cx="36"
              cy="36"
              r="30"
              stroke="currentColor"
              className={probBand.text}
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 30}
              strokeDashoffset={2 * Math.PI * 30 * (1 - idea.probability)}
              transform="rotate(-90 36 36)"
            />
          </svg>
          <div className="text-center relative">
            <p className={`text-xl font-extrabold leading-none ${probBand.text}`}>{prob.toFixed(0)}%</p>
            <p className="text-[9px] text-gray-500 uppercase tracking-wider font-semibold">prob</p>
          </div>
        </div>
      </div>

      {idea.ai_bullets.length > 0 && (
        <ul className="space-y-1.5 mb-3">
          {idea.ai_bullets.slice(0, 2).map((b, i) => (
            <li key={i} className="text-[13px] text-gray-600 flex gap-2 leading-relaxed">
              <span className="text-brand-400 mt-0.5 flex-shrink-0">◆</span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center gap-2">
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2 text-center">
          <p className="text-[10px] text-emerald-700/70 uppercase tracking-wider font-semibold">Expected</p>
          <p className="text-sm font-bold text-emerald-700 tabular">+{idea.expected_return_pct.toFixed(1)}%</p>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-center">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Window</p>
          <p className="text-sm font-bold text-gray-700 tabular">{idea.expected_window_days}d</p>
        </div>
        <button
          onClick={() => navigate(`/trade/${idea.ticker}`)}
          className="ml-auto btn-primary py-2 px-4 text-sm"
        >
          Act <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  )
}

// ─── Holding pulse row ───────────────────────────────────────────────────────

function HoldingPulseRow({ holding }: { holding: HoldingPulse }) {
  const isUp = holding.gain_loss_pct >= 0
  const score = holding.latest_score ?? 0
  const scoreColor =
    score >= 7 ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
    : score >= 4 ? 'bg-amber-100 text-amber-700 border-amber-200'
    : 'bg-rose-100 text-rose-600 border-rose-200'

  return (
    <div className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-0">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900 tracking-tight">{holding.ticker}</span>
          <span className={holding.exchange === 'US' ? 'badge-us' : 'badge-my'}>
            {holding.exchange}
          </span>
        </div>
        <p className="text-xs text-gray-400 mt-0.5 tabular">{fmtMYR(holding.current_value_myr)}</p>
      </div>
      <div className={`text-right ${isUp ? 'text-emerald-600' : 'text-rose-500'}`}>
        <p className="text-sm font-bold tabular">{fmtPct(holding.gain_loss_pct)}</p>
        <p className="text-[11px] tabular">{isUp ? '+' : ''}{fmtMYR(holding.gain_loss_myr)}</p>
      </div>
      {holding.latest_score !== null && (
        <div className={`rounded-lg px-2 py-1 text-center min-w-[44px] border ${scoreColor}`}>
          <p className="text-sm font-bold leading-tight tabular">{holding.latest_score.toFixed(1)}</p>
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
      <div className="p-4 space-y-3 max-w-lg mx-auto">
        <div className="skeleton h-36" />
        <div className="skeleton h-20" />
        <div className="skeleton h-44" />
        <div className="skeleton h-64" />
      </div>
    )
  }

  if (error || !brief) {
    return (
      <div className="p-4 max-w-lg mx-auto">
        <div className="card border-l-4 border-l-rose-400 bg-rose-50">
          <p className="text-rose-700 font-semibold">Could not load brief</p>
          <p className="text-rose-500 text-sm mt-1">
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 pb-6 space-y-4 max-w-lg mx-auto">
      {/* Header */}
      <div className="pt-1">
        <h1 className="page-title">{greeting()}</h1>
        <p className="page-subtitle">
          {new Date().toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>

      <Hero
        value={brief.portfolio_value_myr}
        change={brief.portfolio_change_myr}
        changePct={brief.portfolio_change_pct}
        verifiedAt={brief.data_verified_at}
      />

      {brief.brief_text && (
        <div className="rounded-2xl p-4 border border-brand-100 bg-gradient-to-br from-brand-50 to-white animate-fade-in-up">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-brand-gradient flex-shrink-0 flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-[10px] uppercase tracking-[0.12em] font-bold text-brand-600 mb-1">Daily Brief</p>
              <p className="text-[13px] text-gray-700 leading-relaxed">{brief.brief_text}</p>
            </div>
          </div>
        </div>
      )}

      <AlertsSection alerts={brief.alerts} />

      {brief.top_idea ? (
        <TopIdeaCard idea={brief.top_idea} />
      ) : (
        <div className="card text-center py-8">
          <div className="w-12 h-12 mx-auto rounded-full bg-gray-50 flex items-center justify-center mb-2">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-gray-300">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 3" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-gray-500 text-sm font-medium">No high-conviction ideas today</p>
          <p className="text-gray-400 text-xs mt-1">Universe scan runs nightly at 10 PM MYT</p>
        </div>
      )}

      {brief.holdings_pulse.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-bold text-gray-800 tracking-tight">Holdings Pulse</h2>
            <span className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">
              {brief.holdings_pulse.length} positions
            </span>
          </div>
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
