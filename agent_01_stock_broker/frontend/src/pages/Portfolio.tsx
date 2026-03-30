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

// ─── Summary Row ──────────────────────────────────────────────────────────────

function SummaryRow({
  currentValue,
  totalReturn,
  totalReturnPct,
  annualDiv,
  usdMyrRate,
}: {
  currentValue: number
  totalReturn: number
  totalReturnPct: number
  annualDiv: number
  usdMyrRate: number
}) {
  const isUp = totalReturn >= 0
  return (
    <div className="card">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Total Value</p>
          <p className="text-2xl font-bold text-gray-900">{fmtMYR(currentValue)}</p>
        </div>
        <div className={`text-right ${isUp ? 'text-green-600' : 'text-red-500'}`}>
          <p className="text-lg font-bold">{isUp ? '+' : ''}{fmtMYR(totalReturn)}</p>
          <p className="text-sm">{fmtPct(totalReturnPct)}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-100">
        <div>
          <p className="text-xs text-gray-400">Annual Dividend</p>
          <p className="text-base font-semibold text-gray-800">{fmtMYR(annualDiv)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">USD/MYR Rate</p>
          <p className="text-base font-semibold text-gray-800">{usdMyrRate.toFixed(4)}</p>
        </div>
      </div>
    </div>
  )
}

// ─── Holding Card ─────────────────────────────────────────────────────────────

function HoldingCard({ holding }: { holding: Holding }) {
  const [expanded, setExpanded] = useState(false)
  const isUp = holding.gain_loss_pct >= 0

  const scoreColor =
    (holding.latest_score ?? 0) >= 7
      ? 'bg-green-100 text-green-700'
      : (holding.latest_score ?? 0) >= 4
      ? 'bg-yellow-100 text-yellow-700'
      : 'bg-red-100 text-red-600'

  return (
    <div className="card">
      {/* Main row */}
      <div className="flex items-start gap-3">
        {/* Score badge */}
        <div className={`flex-shrink-0 rounded-xl p-2 text-center min-w-[52px] ${scoreColor}`}>
          {holding.latest_score !== null ? (
            <>
              <p className="text-lg font-bold leading-tight">{holding.latest_score.toFixed(1)}</p>
              <p className="text-[9px] font-medium leading-tight">/ 10</p>
            </>
          ) : (
            <p className="text-xs text-gray-400 leading-tight mt-1">N/A</p>
          )}
        </div>

        {/* Main info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-gray-900">{holding.ticker}</span>
            <span className={holding.exchange === 'US' ? 'badge-us' : 'badge-my'}>
              {holding.exchange}
            </span>
            <span className="text-xs text-gray-400 capitalize">{holding.broker}</span>
          </div>
          <p className="text-xs text-gray-500 truncate">{holding.name}</p>
          <p className="text-sm text-gray-700 font-medium mt-0.5">{fmtMYR(holding.current_value_myr)}</p>
        </div>

        {/* Gain/loss */}
        <div className={`text-right flex-shrink-0 ${isUp ? 'text-green-600' : 'text-red-500'}`}>
          <p className="font-bold">{fmtPct(holding.gain_loss_pct)}</p>
          <p className="text-xs">{isUp ? '+' : ''}{fmtMYR(holding.gain_loss_myr)}</p>
        </div>
      </div>

      {/* Status label */}
      <div className="flex items-center gap-2 mt-2">
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
          holding.status_label === 'Hold with Confidence'
            ? 'bg-green-50 text-green-700'
            : holding.status_label === 'Monitor'
            ? 'bg-yellow-50 text-yellow-700'
            : 'bg-red-50 text-red-600'
        }`}>
          {holding.status_label}
        </span>
        {holding.yield_on_cost !== null && (
          <span className="text-xs text-gray-500">
            YOC: {holding.yield_on_cost?.toFixed(2)}%
          </span>
        )}
        {holding.next_ex_date && (
          <span className="text-xs text-gray-500">
            Ex-div: {holding.next_ex_date}
          </span>
        )}
      </div>

      {/* Expand button */}
      <button
        onClick={() => setExpanded((e) => !e)}
        className="w-full text-xs text-brand-600 font-medium mt-2 text-left"
      >
        {expanded ? '▲ Less detail' : '▼ More detail'}
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="mt-2 pt-2 border-t border-gray-100 grid grid-cols-2 gap-2">
          <div>
            <p className="text-xs text-gray-400">Shares</p>
            <p className="text-sm font-medium text-gray-800">{holding.shares}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Avg buy price</p>
            <p className="text-sm font-medium text-gray-800">
              {holding.exchange === 'US' ? '$' : 'RM '}{holding.avg_buy_price_local.toFixed(4)}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Current price</p>
            <p className="text-sm font-medium text-gray-800">
              {holding.exchange === 'US' ? '$' : 'RM '}{holding.current_price_local.toFixed(4)}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Cost basis (MYR)</p>
            <p className="text-sm font-medium text-gray-800">{fmtMYR(holding.cost_basis_myr)}</p>
          </div>
          {holding.dividend_yield_pct !== null && (
            <div>
              <p className="text-xs text-gray-400">Div yield</p>
              <p className="text-sm font-medium text-gray-800">{holding.dividend_yield_pct.toFixed(2)}%</p>
            </div>
          )}
          {holding.strategy_type && (
            <div>
              <p className="text-xs text-gray-400">Strategy</p>
              <p className="text-sm font-medium text-gray-800 capitalize">
                {holding.strategy_type.replace(/_/g, ' ')}
              </p>
            </div>
          )}
          {holding.ai_bullets.length > 0 && (
            <div className="col-span-2 mt-1">
              <p className="text-xs text-gray-400 mb-1">Analysis</p>
              <ul className="space-y-1">
                {holding.ai_bullets.slice(0, 2).map((b, i) => (
                  <li key={i} className="text-xs text-gray-600 flex gap-1.5">
                    <span className="text-brand-400 flex-shrink-0">•</span>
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
      <div className="pt-2">
        <h1 className="text-2xl font-bold text-gray-900">Portfolio</h1>
        <p className="text-sm text-gray-500">{holdings.length} positions</p>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-2/3 mb-2" />
              <div className="h-4 bg-gray-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="card border-l-4 border-l-red-400 bg-red-50">
          <p className="text-red-700 font-semibold">Failed to load portfolio</p>
          <p className="text-red-500 text-sm">{error instanceof Error ? error.message : 'Error'}</p>
        </div>
      )}

      {!isLoading && portfolioData && (
        <>
          <SummaryRow
            currentValue={portfolioData.current_value_myr}
            totalReturn={portfolioData.total_return_myr}
            totalReturnPct={portfolioData.total_return_pct}
            annualDiv={portfolioData.annual_dividend_income_myr}
            usdMyrRate={portfolioData.usd_myr_rate}
          />

          {/* Market tabs */}
          <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
            {(['all', 'US', 'MY'] as MarketTab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === tab
                    ? 'bg-white text-brand-600 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'all' ? 'All' : tab}
              </button>
            ))}
          </div>

          {/* Holdings list */}
          {filteredHoldings.length === 0 ? (
            <div className="card text-center py-8">
              <p className="text-gray-400">No {activeTab === 'all' ? '' : activeTab + ' '}holdings</p>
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
