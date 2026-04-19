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

function probColor(p: number): string {
  if (p >= 0.65) return 'text-emerald-600'
  if (p >= 0.45) return 'text-amber-600'
  return 'text-rose-500'
}

// ─── Step indicator ───────────────────────────────────────────────────────────

const STEP_LABELS = ['Pre-Brief', 'Broker', 'Confirm']

function StepIndicator({ step, total }: { step: number; total: number }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-2">
        {Array.from({ length: total }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full flex-1 transition-all duration-300 ${
              i < step ? 'bg-brand-gradient' : 'bg-gray-200'
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider">
        {STEP_LABELS.slice(0, total).map((label, i) => (
          <span key={label} className={i < step ? 'text-brand-600' : 'text-gray-400'}>
            {label}
          </span>
        ))}
      </div>
    </div>
  )
}

// ─── Probability Ring ─────────────────────────────────────────────────────────

function ProbRing({ prob }: { prob: number }) {
  const size = 72
  const stroke = 7
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - prob * circumference
  const color = prob >= 0.65 ? '#059669' : prob >= 0.45 ? '#d97706' : '#f43f5e'

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="#e5e7eb" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-lg font-extrabold leading-none tabular ${probColor(prob)}`}>
          {(prob * 100).toFixed(0)}%
        </span>
        <span className="text-[9px] text-gray-400 font-semibold uppercase tracking-wider mt-0.5">prob</span>
      </div>
    </div>
  )
}

// ─── Step 1: Pre-brief ────────────────────────────────────────────────────────

function PreBriefStep({ brief, onNext }: { brief: TradeBrief; onNext: () => void }) {
  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="card">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">{brief.ticker}</h2>
              <span className={brief.exchange === 'US' ? 'badge-us' : 'badge-my'}>{brief.exchange}</span>
            </div>
            {brief.strategy_type && (
              <p className="text-xs text-gray-500 mt-1">{stratLabel(brief.strategy_type)}</p>
            )}
            <div className="mt-3">
              <p className="text-2xl font-extrabold text-gray-900 tabular leading-none">
                {brief.exchange === 'US' ? '$' : 'RM '}{brief.current_price_local.toFixed(4)}
              </p>
              <p className="text-[11px] text-gray-400 mt-1 tabular">{fmtMYR(brief.current_price_myr)}</p>
            </div>
          </div>
          {brief.probability !== null && (
            <ProbRing prob={brief.probability} />
          )}
        </div>

        {brief.probability !== null && (
          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-100">
            <div className="bg-gray-50 rounded-xl p-2.5 text-center border border-gray-100">
              <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Score</p>
              <p className="text-base font-extrabold text-gray-800 tabular mt-0.5">
                {brief.total_score?.toFixed(1)}<span className="text-gray-400 text-xs">/10</span>
              </p>
            </div>
            {brief.expected_return_pct !== null && (
              <div className="bg-emerald-50 rounded-xl p-2.5 text-center border border-emerald-100">
                <p className="text-[10px] text-emerald-700/70 uppercase tracking-wider font-semibold">Expected</p>
                <p className="text-base font-extrabold text-emerald-700 tabular mt-0.5">
                  +{brief.expected_return_pct?.toFixed(1)}%
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {brief.ai_bullets.length > 0 && (
        <div className="card">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Why this trade</p>
          <ul className="space-y-2">
            {brief.ai_bullets.map((b, i) => (
              <li key={i} className="text-[13px] text-gray-700 flex gap-2 leading-relaxed">
                <span className="text-brand-400 flex-shrink-0 mt-0.5">◆</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3">Suggested Position</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Risk level</p>
            <p className="text-sm font-bold text-gray-800 capitalize mt-0.5">{brief.risk_level}</p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Position size</p>
            <p className="text-sm font-bold text-gray-800 tabular mt-0.5">{brief.position_size_pct}%</p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Suggested qty</p>
            <p className="text-sm font-bold text-gray-800 tabular mt-0.5">{brief.suggested_quantity} shares</p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Estimated cost</p>
            <p className="text-sm font-bold text-gray-800 tabular mt-0.5">{fmtMYR(brief.estimated_cost_myr)}</p>
          </div>
        </div>
      </div>

      <button onClick={onNext} className="btn-primary w-full text-sm py-3">
        View Broker Instructions
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  )
}

// ─── Step 2: Broker instructions ─────────────────────────────────────────────

function BrokerInstructionsStep({ brief, onNext }: { brief: TradeBrief; onNext: () => void }) {
  return (
    <div className="space-y-4 animate-fade-in-up">
      <div className="card">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 bg-brand-gradient rounded-2xl flex items-center justify-center shadow-glow-brand">
            <span className="text-white font-extrabold text-base">{brief.broker[0].toUpperCase()}</span>
          </div>
          <div>
            <p className="font-bold text-gray-900 capitalize tracking-tight">{brief.broker}</p>
            <p className="text-[11px] text-gray-400">Step-by-step order placement</p>
          </div>
        </div>

        <div className="space-y-3">
          {brief.broker_steps.map((step, i) => (
            <div key={i} className="flex gap-3 items-start">
              <div className="w-7 h-7 rounded-full bg-brand-50 text-brand-600 text-xs font-extrabold flex-shrink-0 flex items-center justify-center border border-brand-100">
                {i + 1}
              </div>
              <p className="text-[13px] text-gray-700 leading-relaxed pt-1">{step}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="card bg-brand-50/60 border-brand-100">
        <p className="text-[10px] font-bold text-brand-700 uppercase tracking-wider mb-2">Order Summary</p>
        <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Type</span>
            <span className="font-bold text-gray-900 uppercase text-xs">{brief.order_type}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Price</span>
            <span className="font-bold text-gray-900 tabular">
              {brief.exchange === 'US' ? '$' : 'RM '}{brief.suggested_price.toFixed(4)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Qty</span>
            <span className="font-bold text-gray-900 tabular">{brief.suggested_quantity}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Total</span>
            <span className="font-bold text-gray-900 tabular">{fmtMYR(brief.estimated_cost_myr)}</span>
          </div>
        </div>
      </div>

      <button onClick={onNext} className="btn-primary w-full text-sm py-3">
        I've Placed the Order
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  )
}

// ─── Step 3: Confirm details ──────────────────────────────────────────────────

function ConfirmDetailsStep({
  brief,
  onConfirm,
  isPending,
}: {
  brief: TradeBrief
  onConfirm: (shares: number, price: number, broker: BrokerType) => void
  isPending: boolean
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
    <div className="space-y-4 animate-fade-in-up">
      <div>
        <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">Confirm Trade Details</h2>
        <p className="text-sm text-gray-500 mt-0.5">Enter the exact values from your broker</p>
      </div>

      <div className="card space-y-4">
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
            Shares purchased
          </label>
          <input
            type="number"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
            Execution price ({brief.exchange === 'US' ? 'USD' : 'MYR'})
          </label>
          <input
            type="number"
            step="0.0001"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
            Broker
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['webull', 'moomoo'] as BrokerType[]).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBroker(b)}
                className={`py-2.5 rounded-xl text-sm font-bold capitalize border transition-all ${
                  broker === b
                    ? 'bg-brand-gradient text-white border-transparent shadow-raise'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-ink-900 rounded-2xl p-4 text-white">
          <p className="text-[10px] text-white/50 uppercase tracking-wider font-semibold">Estimated total</p>
          <p className="text-2xl font-extrabold mt-1 tabular">{fmtMYR(estimatedCostMyr)}</p>
        </div>
      </div>

      <button
        onClick={() => onConfirm(Number(shares), Number(price), broker)}
        className="btn-primary w-full text-sm py-3"
        disabled={!shares || !price || Number(shares) <= 0 || Number(price) <= 0 || isPending}
      >
        {isPending ? 'Logging…' : 'Lock In Trade'}
        {!isPending && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>
    </div>
  )
}

// ─── Step 4: Success ──────────────────────────────────────────────────────────

function SuccessStep({ ticker, totalMyr }: { ticker: string; totalMyr: number }) {
  const navigate = useNavigate()
  return (
    <div className="text-center space-y-6 py-8 animate-fade-in-up">
      <div className="relative mx-auto" style={{ width: 96, height: 96 }}>
        <div className="absolute inset-0 bg-emerald-400/30 rounded-full animate-ping" />
        <div className="relative w-24 h-24 bg-emerald-500 rounded-full flex items-center justify-center shadow-raise">
          <svg className="w-12 h-12 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 13l4 4L19 7" />
          </svg>
        </div>
      </div>
      <div>
        <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">Trade Logged!</h2>
        <p className="text-gray-500 mt-1">{ticker} added to your portfolio</p>
        <p className="text-xl font-extrabold text-emerald-600 mt-3 tabular">{fmtMYR(totalMyr)}</p>
      </div>
      <div className="space-y-2">
        <button onClick={() => navigate('/portfolio')} className="btn-primary w-full text-sm py-3">
          View Portfolio
        </button>
        <button onClick={() => navigate('/')} className="btn-secondary w-full text-sm py-3">
          Back to Home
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
      { ticker: brief.ticker, shares, price_local: price, broker },
      {
        onSuccess: (data) => {
          setConfirmedTotalMyr(data.total_myr)
          setStep(4)
        },
      }
    )
  }

  const BackHeader = (
    <div className="pt-1 pb-2 flex items-center gap-2">
      <button
        onClick={() => navigate(-1)}
        className="w-9 h-9 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
        aria-label="Back"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <h1 className="text-lg font-extrabold text-gray-900 tracking-tight">Trade {ticker.toUpperCase()}</h1>
    </div>
  )

  if (isLoading) {
    return (
      <div className="p-4 pb-6 space-y-4 max-w-lg mx-auto">
        {BackHeader}
        <div className="skeleton h-2 w-full" />
        <div className="skeleton h-48" />
        <div className="skeleton h-32" />
        <div className="skeleton h-12" />
      </div>
    )
  }

  if (error || !brief) {
    return (
      <div className="p-4 pb-6 max-w-lg mx-auto space-y-4">
        {BackHeader}
        <div className="card border-l-4 border-l-rose-400 bg-rose-50">
          <p className="text-rose-700 font-bold">Could not load trade brief</p>
          <p className="text-rose-500 text-sm mt-1">
            {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 pb-8 max-w-lg mx-auto">
      {BackHeader}
      {step < 4 && <StepIndicator step={step} total={3} />}

      {step === 1 && <PreBriefStep brief={brief} onNext={() => setStep(2)} />}
      {step === 2 && <BrokerInstructionsStep brief={brief} onNext={() => setStep(3)} />}
      {step === 3 && (
        <ConfirmDetailsStep
          brief={brief}
          onConfirm={handleConfirm}
          isPending={confirmMutation.isPending}
        />
      )}
      {step === 4 && <SuccessStep ticker={brief.ticker} totalMyr={confirmedTotalMyr} />}

      {confirmMutation.error && step === 3 && (
        <div className="mt-3 card border-l-4 border-l-rose-400 bg-rose-50">
          <p className="text-rose-600 text-sm">{(confirmMutation.error as Error).message}</p>
        </div>
      )}
    </div>
  )
}
