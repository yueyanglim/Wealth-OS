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
  buy_the_dip: 'bg-blue-100 text-blue-700',
  momentum: 'bg-purple-100 text-purple-700',
  dividend_capture: 'bg-green-100 text-green-700',
  value_investing: 'bg-amber-100 text-amber-700',
}

function probColor(p: number): string {
  if (p >= 0.65) return 'text-green-600'
  if (p >= 0.45) return 'text-yellow-600'
  return 'text-red-500'
}

function probBg(p: number): string {
  if (p >= 0.65) return 'bg-green-50 border border-green-100'
  if (p >= 0.45) return 'bg-yellow-50 border border-yellow-100'
  return 'bg-red-50 border border-red-100'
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
    <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
      {/* Exchange filter */}
      <select
        value={filters.exchange}
        onChange={(e) => onChange({ ...filters, exchange: e.target.value })}
        className="flex-shrink-0 text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-brand-400"
      >
        <option value="all">All Markets</option>
        <option value="US">US Only</option>
        <option value="MY">Bursa Only</option>
      </select>

      {/* Strategy filter */}
      <select
        value={filters.strategy}
        onChange={(e) => onChange({ ...filters, strategy: e.target.value })}
        className="flex-shrink-0 text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-brand-400"
      >
        <option value="">All Strategies</option>
        <option value="buy_the_dip">Buy the Dip</option>
        <option value="momentum">Momentum</option>
        <option value="dividend_capture">Dividend Capture</option>
        <option value="value_investing">Value Investing</option>
      </select>

      {/* Min probability filter */}
      <select
        value={filters.min_probability}
        onChange={(e) => onChange({ ...filters, min_probability: Number(e.target.value) })}
        className="flex-shrink-0 text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-brand-400"
      >
        <option value={0}>Any probability</option>
        <option value={0.4}>40%+</option>
        <option value={0.5}>50%+</option>
        <option value={0.6}>60%+</option>
        <option value={0.7}>70%+</option>
      </select>
    </div>
  )
}

// ─── Idea Card ────────────────────────────────────────────────────────────────

function IdeaCard({ idea }: { idea: ScoreSnapshot }) {
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState(false)
  const stratType = idea.strategy_type as StrategyType
  const stratLabel = STRATEGY_LABELS[stratType] ?? stratType
  const stratColor = STRATEGY_COLORS[stratType] ?? 'bg-gray-100 text-gray-700'

  return (
    <div className="card">
      {/* Header row */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-lg font-bold text-gray-900">{idea.ticker}</h3>
            <span className={idea.exchange === 'US' ? 'badge-us' : 'badge-my'}>
              {idea.exchange}
            </span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${stratColor}`}>
              {stratLabel}
            </span>
          </div>
          {idea.name && idea.name !== idea.ticker && (
            <p className="text-xs text-gray-500 mt-0.5 truncate">{idea.name}</p>
          )}
          {idea.sector && (
            <p className="text-xs text-gray-400">{idea.sector}</p>
          )}
        </div>

        {/* Probability circle */}
        <div className={`rounded-2xl px-3 py-2 text-center ml-3 ${probBg(idea.probability)}`}>
          <p className={`text-2xl font-bold leading-tight ${probColor(idea.probability)}`}>
            {(idea.probability * 100).toFixed(0)}%
          </p>
          <p className="text-xs text-gray-400">prob</p>
        </div>
      </div>

      {/* Score bars */}
      <div className="grid grid-cols-4 gap-1.5 mb-3">
        {[
          { label: 'Fund', value: idea.fundamental_score },
          { label: 'Tech', value: idea.technical_score },
          { label: 'Strat', value: idea.strategy_score },
          { label: 'AI', value: idea.ai_score },
        ].map(({ label, value }) => (
          <div key={label} className="bg-gray-50 rounded-lg p-1.5 text-center">
            <p className="text-xs text-gray-400">{label}</p>
            <p className="text-sm font-bold text-gray-800">{value.toFixed(1)}</p>
          </div>
        ))}
      </div>

      {/* Expected return + window */}
      <div className="flex gap-3 mb-3">
        <div className="bg-green-50 rounded-lg px-3 py-1.5 text-center">
          <p className="text-xs text-gray-500">Expected return</p>
          <p className="text-sm font-bold text-green-700">+{idea.expected_return_pct.toFixed(1)}%</p>
        </div>
        <div className="bg-gray-50 rounded-lg px-3 py-1.5 text-center">
          <p className="text-xs text-gray-500">Window</p>
          <p className="text-sm font-bold text-gray-700">{idea.expected_window_days} days</p>
        </div>
        <div className="ml-auto self-center">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
            idea.status === 'active' ? 'badge-active' : idea.status === 'monitoring' ? 'badge-monitoring' : 'badge-inactive'
          }`}>
            {idea.status}
          </span>
        </div>
      </div>

      {/* AI Bullets (collapsed by default) */}
      {idea.ai_bullets.length > 0 && (
        <div>
          <button
            onClick={() => setExpanded((e) => !e)}
            className="text-xs text-brand-600 font-medium mb-1.5"
          >
            {expanded ? 'Hide analysis' : 'Show analysis'}
          </button>
          {expanded && (
            <ul className="space-y-1 mb-3">
              {idea.ai_bullets.map((b, i) => (
                <li key={i} className="text-xs text-gray-600 flex gap-1.5">
                  <span className="text-brand-400 mt-0.5 flex-shrink-0">•</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* CTA */}
      <button
        onClick={() => navigate(`/trade/${idea.ticker}`)}
        className="w-full btn-primary py-2.5 text-sm mt-1"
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
      <div className="pt-2">
        <h1 className="text-2xl font-bold text-gray-900">Stock Ideas</h1>
        <p className="text-sm text-gray-500">
          {ideas ? `${ideas.length} idea${ideas.length !== 1 ? 's' : ''} found` : 'Scanning universe...'}
        </p>
      </div>

      <FilterBar filters={filters} onChange={setFilters} />

      {isLoading && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-1/3 mb-3" />
              <div className="h-4 bg-gray-100 rounded w-2/3 mb-2" />
              <div className="h-4 bg-gray-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="card border-l-4 border-l-red-400 bg-red-50">
          <p className="text-red-700 font-semibold">Failed to load ideas</p>
          <p className="text-red-500 text-sm mt-1">
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      )}

      {!isLoading && !error && ideas && ideas.length === 0 && (
        <div className="card text-center py-10">
          <p className="text-gray-400 font-medium">No ideas match your filters</p>
          <p className="text-gray-300 text-sm mt-1">Try lowering the probability threshold</p>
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
