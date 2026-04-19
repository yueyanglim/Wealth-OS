import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useIdeas } from '../hooks'
import type { ScoreSnapshot, StrategyType } from '../types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STRATEGY_LABELS: Record<StrategyType, string> = {
  buy_the_dip: 'Buy the Dip',
  momentum: 'Momentum',
  dividend_capture: 'Dividend Capture',
  value_investing: 'Value Investing',
}

const STRATEGY_COLORS: Record<StrategyType, string> = {
  buy_the_dip: 'bg-blue-50 text-blue-700 border-blue-200',
  momentum: 'bg-purple-50 text-purple-700 border-purple-200',
  dividend_capture: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  value_investing: 'bg-amber-50 text-amber-700 border-amber-200',
}

function probColor(p: number): string {
  if (p >= 0.65) return 'text-emerald-600'
  if (p >= 0.45) return 'text-amber-600'
  return 'text-rose-500'
}

function probBg(p: number): string {
  if (p >= 0.65) return 'bg-emerald-50 border-emerald-200'
  if (p >= 0.45) return 'bg-amber-50 border-amber-200'
  return 'bg-rose-50 border-rose-200'
}

// ─── Filter Bar ───────────────────────────────────────────────────────────────

interface Filters {
  exchange: string
  strategy: string
  min_probability: number
}

function FilterBar({
  filters,
  onChange,
}: {
  filters: Filters
  onChange: (f: Filters) => void
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar -mx-1 px-1">
      <select
        value={filters.exchange}
        onChange={(e) => onChange({ ...filters, exchange: e.target.value })}
        className="select"
      >
        <option value="all">All Markets</option>
        <option value="US">US</option>
        <option value="MY">Bursa</option>
      </select>

      <select
        value={filters.strategy}
        onChange={(e) => onChange({ ...filters, strategy: e.target.value })}
        className="select"
      >
        <option value="">All Strategies</option>
        <option value="buy_the_dip">Buy the Dip</option>
        <option value="momentum">Momentum</option>
        <option value="dividend_capture">Dividend Capture</option>
        <option value="value_investing">Value Investing</option>
      </select>

      <select
        value={filters.min_probability}
        onChange={(e) => onChange({ ...filters, min_probability: Number(e.target.value) })}
        className="select"
      >
        <option value={0}>Any prob.</option>
        <option value={0.4}>40%+</option>
        <option value={0.5}>50%+</option>
        <option value={0.6}>60%+</option>
        <option value={0.7}>70%+</option>
      </select>
    </div>
  )
}

// ─── Idea Card ────────────────────────────────────────────────────────────────

function ScoreBar({ label, value }: { label: string; value: number }) {
  const pct = Math.max(0, Math.min(100, (value / 10) * 100))
  return (
    <div className="bg-gray-50 rounded-lg p-1.5 text-center border border-gray-100">
      <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">{label}</p>
      <p className="text-sm font-bold text-gray-800 tabular mt-0.5">{value.toFixed(1)}</p>
      <div className="h-1 bg-gray-200 rounded-full mt-1 overflow-hidden">
        <div className="h-full bg-brand-gradient rounded-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function IdeaCard({ idea }: { idea: ScoreSnapshot }) {
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState(false)
  const stratType = idea.strategy_type as StrategyType
  const stratLabel = STRATEGY_LABELS[stratType] ?? stratType
  const stratColor = STRATEGY_COLORS[stratType] ?? 'bg-gray-50 text-gray-700 border-gray-200'

  return (
    <div className="card animate-fade-in-up">
      <div className="flex items-start justify-between mb-3 gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-lg font-bold text-gray-900 tracking-tight">{idea.ticker}</h3>
            <span className={idea.exchange === 'US' ? 'badge-us' : 'badge-my'}>
              {idea.exchange}
            </span>
            <span className={`pill border ${stratColor}`}>
              {stratLabel}
            </span>
          </div>
          {idea.name && idea.name !== idea.ticker && (
            <p className="text-xs text-gray-500 mt-0.5 truncate">{idea.name}</p>
          )}
          {idea.sector && (
            <p className="text-[11px] text-gray-400 mt-0.5">{idea.sector}</p>
          )}
        </div>

        <div className={`flex-shrink-0 rounded-2xl px-3 py-2 text-center border ${probBg(idea.probability)}`}>
          <p className={`text-2xl font-extrabold leading-tight tabular ${probColor(idea.probability)}`}>
            {(idea.probability * 100).toFixed(0)}%
          </p>
          <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">prob.</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5 mb-3">
        <ScoreBar label="Fund" value={idea.fundamental_score} />
        <ScoreBar label="Tech" value={idea.technical_score} />
        <ScoreBar label="Strat" value={idea.strategy_score} />
        <ScoreBar label="AI" value={idea.ai_score} />
      </div>

      <div className="flex gap-2 mb-3">
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-1.5 text-center">
          <p className="text-[10px] text-emerald-700/70 uppercase tracking-wider font-semibold">Expected</p>
          <p className="text-sm font-bold text-emerald-700 tabular">+{idea.expected_return_pct.toFixed(1)}%</p>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-center">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Window</p>
          <p className="text-sm font-bold text-gray-700 tabular">{idea.expected_window_days}d</p>
        </div>
        <div className="ml-auto self-center">
          <span className={
            idea.status === 'active' ? 'badge-active' :
            idea.status === 'monitoring' ? 'badge-monitoring' : 'badge-inactive'
          }>
            {idea.status}
          </span>
        </div>
      </div>

      {idea.ai_bullets.length > 0 && (
        <div>
          <button
            onClick={() => setExpanded((e) => !e)}
            className="text-xs text-brand-600 font-semibold mb-1.5 hover:text-brand-700"
          >
            {expanded ? '▲ Hide analysis' : '▼ Show analysis'}
          </button>
          {expanded && (
            <ul className="space-y-1.5 mb-3 animate-fade-in-up">
              {idea.ai_bullets.map((b, i) => (
                <li key={i} className="text-[13px] text-gray-600 flex gap-2 leading-relaxed">
                  <span className="text-brand-400 mt-0.5 flex-shrink-0">◆</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <button
        onClick={() => navigate(`/trade/${idea.ticker}`)}
        className="btn-primary w-full text-sm py-2.5 mt-1"
      >
        I want to act on this
      </button>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Ideas() {
  const [filters, setFilters] = useState<Filters>({
    exchange: 'all',
    strategy: '',
    min_probability: 0,
  })

  const queryParams = {
    exchange: filters.exchange !== 'all' ? filters.exchange : undefined,
    strategy: filters.strategy || undefined,
    min_probability: filters.min_probability || undefined,
  }

  const { data: ideas, isLoading, error } = useIdeas(queryParams)

  return (
    <div className="p-4 pb-6 space-y-4 max-w-lg mx-auto">
      <div className="pt-1">
        <h1 className="page-title">Stock Ideas</h1>
        <p className="page-subtitle">
          {ideas ? `${ideas.length} idea${ideas.length !== 1 ? 's' : ''} ranked by conviction` : 'Scanning universe…'}
        </p>
      </div>

      <FilterBar filters={filters} onChange={setFilters} />

      {isLoading && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton h-56" />
          ))}
        </div>
      )}

      {error && (
        <div className="card border-l-4 border-l-rose-400 bg-rose-50">
          <p className="text-rose-700 font-semibold">Failed to load ideas</p>
          <p className="text-rose-500 text-sm mt-1">
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      )}

      {!isLoading && !error && ideas && ideas.length === 0 && (
        <div className="card text-center py-10">
          <p className="text-gray-500 font-medium">No ideas match your filters</p>
          <p className="text-gray-400 text-sm mt-1">Try lowering the probability threshold</p>
        </div>
      )}

      {!isLoading && ideas && ideas.length > 0 && (
        <div className="space-y-3">
          {ideas.map((idea) => (
            <IdeaCard key={`${idea.ticker}-${idea.id}`} idea={idea} />
          ))}
        </div>
      )}
    </div>
  )
}
