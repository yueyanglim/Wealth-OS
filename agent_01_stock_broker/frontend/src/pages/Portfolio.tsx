import { useState } from 'react'
import { usePortfolio } from '../hooks'
import type { Holding } from '../types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtMYR(value: number): string {
  return `RM ${Math.abs(value).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function fmtPct(value: number): string {
  const sign = value >= 0 ? '+' : ''
  return `${sign}${value.toFixed(2)}%`
}

// ─── Summary Hero ─────────────────────────────────────────────────────────────

function SummaryHero({
  currentValue,
  totalReturn,
  totalReturnPct,
  annualDiv,
  usdMyrRate,
  count,
}: {
  currentValue: number
  totalReturn: number
  totalReturnPct: number
  annualDiv: number
  usdMyrRate: number
  count: number
}) {
  const isUp = totalReturn >= 0
  return (
    <section className="hero-card animate-fade-in-up">
      <div className="absolute inset-0 opacity-[0.05]" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }} />
      <div className="relative space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-[11px] uppercase tracking-[0.15em] font-bold text-white/60">Total Value</p>
          <span className="text-[11px] font-semibold text-white/70 bg-white/10 px-2 py-1 rounded-full border border-white/10">
            {count} position{count !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="flex items-end justify-between gap-4">
          <p className="text-[32px] font-extrabold leading-none tracking-tight tabular">{fmtMYR(currentValue)}</p>
          <div className={`text-right px-3 py-1.5 rounded-xl border ${
            isUp ? 'bg-emerald-400/15 border-emerald-300/30 text-emerald-300'
                 : 'bg-rose-400/15 border-rose-300/30 text-rose-300'
          }`}>
            <div className="flex items-center gap-1 text-sm font-bold leading-none tabular">
              <span>{isUp ? '▲' : '▼'}</span>
              <span>{fmtPct(totalReturnPct)}</span>
            </div>
            <p className="text-[11px] opacity-80 mt-1 tabular">{isUp ? '+' : ''}{fmtMYR(totalReturn)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
          <div>
            <p className="text-[10px] text-white/50 uppercase tracking-wider font-semibold">Annual Dividend</p>
            <p className="text-sm font-bold text-white mt-0.5 tabular">{fmtMYR(annualDiv)}</p>
          </div>
          <div>
            <p className="text-[10px] text-white/50 uppercase tracking-wider font-semibold">USD / MYR</p>
            <p className="text-sm font-bold text-white mt-0.5 tabular">{usdMyrRate.toFixed(4)}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Holding Card ─────────────────────────────────────────────────────────────

function HoldingCard({ holding }: { holding: Holding }) {
  const [expanded, setExpanded] = useState(false)
  const isUp = holding.gain_loss_pct >= 0
  const score = holding.latest_score ?? 0

  const scoreColor =
    score >= 7 ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : score >= 4 ? 'bg-amber-50 text-amber-700 border-amber-200'
    : 'bg-rose-50 text-rose-600 border-rose-200'

  const statusColor =
    holding.status_label === 'Hold with Confidence' ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
    : holding.status_label === 'Monitor' ? 'bg-amber-50 text-amber-700 border-amber-100'
    : 'bg-rose-50 text-rose-600 border-rose-100'

  return (
    <div className="card animate-fade-in-up">
      <div className="flex items-start gap-3">
        <div className={`flex-shrink-0 rounded-xl p-2 text-center min-w-[52px] border ${scoreColor}`}>
          {holding.latest_score !== null ? (
            <>
              <p className="text-lg font-extrabold leading-tight tabular">{holding.latest_score.toFixed(1)}</p>
              <p className="text-[9px] font-semibold leading-tight opacity-70">/ 10</p>
            </>
          ) : (
            <p className="text-xs text-gray-400 leading-tight mt-1">N/A</p>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-gray-900 tracking-tight">{holding.ticker}</span>
            <span className={holding.exchange === 'US' ? 'badge-us' : 'badge-my'}>
              {holding.exchange}
            </span>
            <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">{holding.broker}</span>
          </div>
          <p className="text-xs text-gray-500 truncate mt-0.5">{holding.name}</p>
          <p className="text-sm text-gray-800 font-semibold mt-0.5 tabular">{fmtMYR(holding.current_value_myr)}</p>
        </div>

        <div className={`text-right flex-shrink-0 ${isUp ? 'text-emerald-600' : 'text-rose-500'}`}>
          <p className="font-bold tabular">{fmtPct(holding.gain_loss_pct)}</p>
          <p className="text-xs tabular">{isUp ? '+' : ''}{fmtMYR(holding.gain_loss_myr)}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-2 flex-wrap">
        <span className={`pill border ${statusColor}`}>
          {holding.status_label}
        </span>
        {holding.yield_on_cost !== null && (
          <span className="text-[11px] text-gray-500 tabular">YOC {holding.yield_on_cost?.toFixed(2)}%</span>
        )}
        {holding.next_ex_date && (
          <span className="text-[11px] text-gray-500">Ex-div {holding.next_ex_date}</span>
        )}
      </div>

      <button
        onClick={() => setExpanded((e) => !e)}
        className="w-full text-xs text-brand-600 hover:text-brand-700 font-semibold mt-2 text-left"
      >
        {expanded ? '▲ Less detail' : '▼ More detail'}
      </button>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-gray-100 grid grid-cols-2 gap-3 animate-fade-in-up">
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Shares</p>
            <p className="text-sm font-semibold text-gray-800 tabular">{holding.shares}</p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Avg buy</p>
            <p className="text-sm font-semibold text-gray-800 tabular">
              {holding.exchange === 'US' ? '$' : 'RM '}{holding.avg_buy_price_local.toFixed(4)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Current</p>
            <p className="text-sm font-semibold text-gray-800 tabular">
              {holding.exchange === 'US' ? '$' : 'RM '}{holding.current_price_local.toFixed(4)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Cost basis</p>
            <p className="text-sm font-semibold text-gray-800 tabular">{fmtMYR(holding.cost_basis_myr)}</p>
          </div>
          {holding.dividend_yield_pct !== null && (
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Div yield</p>
              <p className="text-sm font-semibold text-gray-800 tabular">{holding.dividend_yield_pct.toFixed(2)}%</p>
            </div>
          )}
          {holding.strategy_type && (
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Strategy</p>
              <p className="text-sm font-semibold text-gray-800 capitalize">
                {holding.strategy_type.replace(/_/g, ' ')}
              </p>
            </div>
          )}
          {holding.ai_bullets.length > 0 && (
            <div className="col-span-2 mt-1">
              <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mb-1">Analysis</p>
              <ul className="space-y-1">
                {holding.ai_bullets.slice(0, 3).map((b, i) => (
                  <li key={i} className="text-[12px] text-gray-600 flex gap-2 leading-relaxed">
                    <span className="text-brand-400 flex-shrink-0">◆</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type MarketTab = 'all' | 'US' | 'MY'

export default function Portfolio() {
  const [activeTab, setActiveTab] = useState<MarketTab>('all')
  const { data: portfolioData, isLoading, error } = usePortfolio()

  const holdings = portfolioData?.holdings ?? []
  const filteredHoldings =
    activeTab === 'all' ? holdings : holdings.filter((h) => h.exchange === activeTab)

  return (
    <div className="p-4 pb-6 space-y-4 max-w-lg mx-auto">
      <div className="pt-1">
        <h1 className="page-title">Portfolio</h1>
        <p className="page-subtitle">{holdings.length} active position{holdings.length !== 1 ? 's' : ''}</p>
      </div>

      {isLoading && (
        <div className="space-y-3">
          <div className="skeleton h-40" />
          <div className="skeleton h-10" />
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton h-24" />
          ))}
        </div>
      )}

      {error && (
        <div className="card border-l-4 border-l-rose-400 bg-rose-50">
          <p className="text-rose-700 font-semibold">Failed to load portfolio</p>
          <p className="text-rose-500 text-sm">{error instanceof Error ? error.message : 'Error'}</p>
        </div>
      )}

      {!isLoading && portfolioData && (
        <>
          <SummaryHero
            currentValue={portfolioData.current_value_myr}
            totalReturn={portfolioData.total_return_myr}
            totalReturnPct={portfolioData.total_return_pct}
            annualDiv={portfolioData.annual_dividend_income_myr}
            usdMyrRate={portfolioData.usd_myr_rate}
            count={holdings.length}
          />

          <div className="flex gap-1 bg-gray-100 rounded-xl p-1 border border-gray-200">
            {(['all', 'US', 'MY'] as MarketTab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-150 ${
                  activeTab === tab
                    ? 'bg-white text-brand-600 shadow-soft'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'all' ? 'All' : tab}
              </button>
            ))}
          </div>

          {filteredHoldings.length === 0 ? (
            <div className="card text-center py-10">
              <p className="text-gray-500 font-medium">No {activeTab === 'all' ? '' : activeTab + ' '}holdings</p>
              <p className="text-gray-400 text-sm mt-1">Add one from Ideas or via the Trade flow</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHoldings.map((h) => (
                <HoldingCard key={h.id} holding={h} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
