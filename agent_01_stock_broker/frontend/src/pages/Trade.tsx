import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useConfirmTrade, useTradeBrief } from '../hooks'
import type { BrokerType, TradeBrief } from '../types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtMYR(value: number): string {
  return `RM ${value.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function stratLabel(s: string): string {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

// ─── Step indicator ───────────────────────────────────────────────────────────

function StepIndicator({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5 justify-center mb-6">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-1.5 rounded-full transition-all duration-300 ${
            i < step ? 'bg-brand-600 w-8' : 'bg-gray-200 w-4'
          }`}
        />
      ))}
    </div>
  )
}

// ─── Step 1: Pre-brief ────────────────────────────────────────────────────────

function PreBriefStep({ brief, onNext }: { brief: TradeBrief; onNext: () => void }) {
  const probColor =
    (brief.probability ?? 0) >= 0.6
      ? 'text-green-600'
      : (brief.probability ?? 0) >= 0.4
      ? 'text-yellow-600'
      : 'text-red-500'

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{brief.ticker}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className={brief.exchange === 'US' ? 'badge-us' : 'badge-my'}>{brief.exchange}</span>
              {brief.strategy_type && (
                <span className="text-xs text-gray-500">{stratLabel(brief.strategy_type)}</span>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">
              {brief.exchange === 'US' ? '$' : 'RM '}{brief.current_price_local.toFixed(4)}
            </p>
            <p className="text-xs text-gray-400">{fmtMYR(brief.current_price_myr)}</p>
          </div>
        </div>

        {brief.probability !== null && (
          <div className="flex gap-3">
            <div className="bg-gray-50 rounded-xl p-3 text-center flex-1">
              <p className="text-xs text-gray-400">Score</p>
              <p className="text-lg font-bold text-gray-800">{brief.total_score?.toFixed(1)}/10</p>
            </div>
            <div className={`rounded-xl p-3 text-center flex-1 ${
              (brief.probability ?? 0) >= 0.6 ? 'bg-green-50' : 'bg-yellow-50'
            }`}>
              <p className="text-xs text-gray-400">Probability</p>
              <p className={`text-lg font-bold ${probColor}`}>{((brief.probability ?? 0) * 100).toFixed(0)}%</p>
            </div>
            {brief.expected_return_pct !== null && (
              <div className="bg-green-50 rounded-xl p-3 text-center flex-1">
                <p className="text-xs text-gray-400">Expected</p>
                <p className="text-lg font-bold text-green-700">+{brief.expected_return_pct?.toFixed(1)}%</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* AI bullets */}
      {brief.ai_bullets.length > 0 && (
        <div className="card">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Analysis</p>
          <ul className="space-y-2">
            {brief.ai_bullets.map((b, i) => (
              <li key={i} className="text-sm text-gray-700 flex gap-2">
                <span className="text-brand-500 flex-shrink-0">•</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Position sizing */}
      <div className="card">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Suggested Position</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-gray-400">Risk level</p>
            <p className="text-sm font-semibold text-gray-800 capitalize">{brief.risk_level}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Position size</p>
            <p className="text-sm font-semibold text-gray-800">{brief.position_size_pct}% of portfolio</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Suggested qty</p>
            <p className="text-sm font-semibold text-gray-800">{brief.suggested_quantity} shares</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Estimated cost</p>
            <p className="text-sm font-semibold text-gray-800">{fmtMYR(brief.estimated_cost_myr)}</p>
          </div>
        </div>
      </div>

      <button onClick={onNext} className="btn-primary w-full">
        View Broker Instructions →
      </button>
    </div>
  )
}

// ─── Step 2: Broker instructions ─────────────────────────────────────────────

function BrokerInstructionsStep({ brief, onNext }: { brief: TradeBrief; onNext: () => void }) {
  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-brand-100 rounded-xl flex items-center justify-center">
            <span className="text-brand-600 font-bold text-sm capitalize">{brief.broker[0].toUpperCase()}</span>
          </div>
          <div>
            <p className="font-semibold text-gray-900 capitalize">{brief.broker}</p>
            <p className="text-xs text-gray-400">Order instructions</p>
          </div>
        </div>

        <div className="space-y-3">
          {brief.broker_steps.map((step, i) => (
            <div key={i} className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex-shrink-0 flex items-center justify-center">
                {i + 1}
              </div>
              <p className="text-sm text-gray-700 pt-0.5">{step}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
        <p className="text-xs font-semibold text-blue-700 mb-1">Order Summary</p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-gray-500">Type:</span>
            <span className="ml-1 font-medium text-gray-800">{brief.order_type}</span>
          </div>
          <div>
            <span className="text-gray-500">Price:</span>
            <span className="ml-1 font-medium text-gray-800">
              {brief.exchange === 'US' ? '$' : 'RM '}{brief.suggested_price.toFixed(4)}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Qty:</span>
            <span className="ml-1 font-medium text-gray-800">{brief.suggested_quantity} shares</span>
          </div>
          <div>
            <span className="text-gray-500">Total:</span>
            <span className="ml-1 font-medium text-gray-800">{fmtMYR(brief.estimated_cost_myr)}</span>
          </div>
        </div>
      </div>

      <button onClick={onNext} className="btn-primary w-full">
        I've Placed the Order →
      </button>
    </div>
  )
}

// ─── Step 3: Confirm details ──────────────────────────────────────────────────

function ConfirmDetailsStep({
  brief,
  onConfirm,
}: {
  brief: TradeBrief
  onConfirm: (shares: number, price: number, broker: BrokerType) => void
}) {
  const [shares, setShares] = useState(brief.suggested_quantity.toString())
  const [price, setPrice] = useState(brief.suggested_price.toString())
  const [broker, setBroker] = useState<BrokerType>(brief.broker)

  const estimatedCostLocal = Number(shares) * Number(price)
  const estimatedCostMyr =
    brief.exchange === 'US'
      ? estimatedCostLocal * brief.usd_myr_rate
      : estimatedCostLocal

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Confirm Trade Details</h2>
        <p className="text-sm text-gray-500">Enter the exact values from your broker</p>
      </div>

      <div className="card space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Shares purchased</label>
          <input
            type="number"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Execution price ({brief.exchange === 'US' ? 'USD' : 'MYR'})
          </label>
          <input
            type="number"
            step="0.0001"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Broker</label>
          <select
            value={broker}
            onChange={(e) => setBroker(e.target.value as BrokerType)}
            className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
          >
            <option value="webull">Webull</option>
            <option value="moomoo">moomoo</option>
          </select>
        </div>

        <div className="bg-gray-50 rounded-xl p-3">
          <p className="text-xs text-gray-400 mb-1">Estimated total</p>
          <p className="text-xl font-bold text-gray-900">{fmtMYR(estimatedCostMyr)}</p>
        </div>
      </div>

      <button
        onClick={() => onConfirm(Number(shares), Number(price), broker)}
        className="btn-primary w-full"
        disabled={!shares || !price || Number(shares) <= 0 || Number(price) <= 0}
      >
        Lock In Trade →
      </button>
    </div>
  )
}

// ─── Step 4: Success ──────────────────────────────────────────────────────────

function SuccessStep({ ticker, totalMyr }: { ticker: string; totalMyr: number }) {
  const navigate = useNavigate()
  return (
    <div className="text-center space-y-6 py-8">
      <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <svg className="w-10 h-10 text-green-600" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
      </div>
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Trade Logged!</h2>
        <p className="text-gray-500 mt-1">{ticker} added to your portfolio</p>
        <p className="text-lg font-semibold text-green-600 mt-2">{fmtMYR(totalMyr)}</p>
      </div>
      <div className="space-y-2">
        <button onClick={() => navigate('/portfolio')} className="btn-primary w-full">
          View Portfolio
        </button>
        <button onClick={() => navigate('/')} className="btn-secondary w-full">
          Go to Home
        </button>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Trade() {
  const { ticker = '' } = useParams<{ ticker: string }>()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [confirmedTotalMyr, setConfirmedTotalMyr] = useState(0)

  const { data: brief, isLoading, error } = useTradeBrief(ticker.toUpperCase())
  const confirmMutation = useConfirmTrade()

  const handleConfirm = (shares: number, price: number, broker: BrokerType) => {
    if (!brief) return
    confirmMutation.mutate(
      {
        ticker: brief.ticker,
        shares,
        price_local: price,
        broker,
      },
      {
        onSuccess: (data) => {
          setConfirmedTotalMyr(data.total_myr)
          setStep(4)
        },
      }
    )
  }

  if (isLoading) {
    return (
      <div className="p-4 space-y-4 max-w-lg mx-auto">
        <div className="pt-8 flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="h-7 bg-gray-200 rounded w-24 animate-pulse" />
        </div>
        <div className="card animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-3" />
          <div className="h-4 bg-gray-100 rounded w-2/3" />
        </div>
      </div>
    )
  }

  if (error || !brief) {
    return (
      <div className="p-4 max-w-lg mx-auto">
        <div className="pt-8">
          <button onClick={() => navigate(-1)} className="text-brand-600 text-sm font-medium">← Back</button>
        </div>
        <div className="card mt-4 border-l-4 border-l-red-400 bg-red-50">
          <p className="text-red-700 font-semibold">Could not load trade brief</p>
          <p className="text-red-500 text-sm mt-1">{error instanceof Error ? error.message : 'Unknown error'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 pb-8 max-w-lg mx-auto">
      {/* Back nav */}
      <div className="pt-6 pb-2 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-gray-600">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-lg font-bold text-gray-900">Trade {ticker.toUpperCase()}</h1>
      </div>

      {step < 4 && <StepIndicator step={step} total={3} />}

      {step === 1 && <PreBriefStep brief={brief} onNext={() => setStep(2)} />}
      {step === 2 && <BrokerInstructionsStep brief={brief} onNext={() => setStep(3)} />}
      {step === 3 && (
        <ConfirmDetailsStep
          brief={brief}
          onConfirm={handleConfirm}
        />
      )}
      {step === 4 && (
        <SuccessStep ticker={brief.ticker} totalMyr={confirmedTotalMyr} />
      )}

      {confirmMutation.error && step === 3 && (
        <div className="mt-3 p-3 bg-red-50 rounded-xl border border-red-100">
          <p className="text-red-600 text-sm">{(confirmMutation.error as Error).message}</p>
        </div>
      )}
    </div>
  )
}
