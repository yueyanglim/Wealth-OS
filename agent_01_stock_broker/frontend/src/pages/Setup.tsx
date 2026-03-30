import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  useAddSetupHolding,
  useDeleteSetupHolding,
  useSaveStep1,
  useSaveStep2,
  useSaveStep3,
  useSaveStep5,
  useSetupHoldings,
  useSetupStatus,
  useStockSearch,
} from '../hooks'

// ─── Progress Bar ─────────────────────────────────────────────────────────────

function ProgressBar({ step, total }: { step: number; total: number }) {
  return (
    <div className="w-full bg-gray-100 rounded-full h-2 mb-6">
      <div
        className="bg-brand-600 h-2 rounded-full transition-all duration-300"
        style={{ width: `${(step / total) * 100}%` }}
      />
    </div>
  )
}

// ─── Step 1: Financial Goals ──────────────────────────────────────────────────

function Step1({ onNext }: { onNext: () => void }) {
  const [target, setTarget] = useState(500000)
  const [current, setCurrent] = useState('')
  const [monthly, setMonthly] = useState('')
  const [targetYear, setTargetYear] = useState('')
  const mutation = useSaveStep1()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate(
      {
        target_amount_usd: target,
        current_portfolio_estimate: Number(current) || 0,
        monthly_investment_myr: Number(monthly) || 0,
        target_year: targetYear ? Number(targetYear) : null,
      },
      { onSuccess: onNext }
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Financial Goals</h2>
        <p className="text-sm text-gray-500">Let's establish your wealth targets</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Target Amount (USD)</label>
        <div className="flex gap-2 flex-wrap">
          {[250000, 500000, 1000000].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setTarget(v)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                target === v ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              ${v.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Current Portfolio Estimate (MYR)</label>
        <input
          type="number"
          placeholder="e.g. 50000"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Investment (MYR)</label>
        <input
          type="number"
          placeholder="e.g. 2000"
          value={monthly}
          onChange={(e) => setMonthly(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Target Year (optional)</label>
        <input
          type="number"
          placeholder="e.g. 2031"
          value={targetYear}
          onChange={(e) => setTargetYear(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
      </div>

      <button type="submit" className="btn-primary w-full" disabled={mutation.isPending}>
        {mutation.isPending ? 'Saving...' : 'Next →'}
      </button>
    </form>
  )
}

// ─── Step 2: Risk Level ───────────────────────────────────────────────────────

function Step2({ onNext }: { onNext: () => void }) {
  const [risk, setRisk] = useState('balanced')
  const mutation = useSaveStep2()

  const options = [
    { value: 'conservative', label: 'Conservative', desc: '3% per trade, capital preservation focus' },
    { value: 'balanced', label: 'Balanced', desc: '5% per trade, growth with income' },
    { value: 'aggressive', label: 'Aggressive', desc: '8% per trade, high growth focus' },
  ]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate({ risk_level: risk }, { onSuccess: onNext })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Risk Profile</h2>
        <p className="text-sm text-gray-500">This affects position sizing recommendations</p>
      </div>

      <div className="space-y-3">
        {options.map((opt) => (
          <label
            key={opt.value}
            className={`flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-colors ${
              risk === opt.value ? 'border-brand-600 bg-brand-50' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              name="risk"
              value={opt.value}
              checked={risk === opt.value}
              onChange={() => setRisk(opt.value)}
              className="mt-1 accent-brand-600"
            />
            <div>
              <p className="font-semibold text-gray-900">{opt.label}</p>
              <p className="text-xs text-gray-500 mt-0.5">{opt.desc}</p>
            </div>
          </label>
        ))}
      </div>

      <button type="submit" className="btn-primary w-full" disabled={mutation.isPending}>
        {mutation.isPending ? 'Saving...' : 'Next →'}
      </button>
    </form>
  )
}

// ─── Step 3: Broker Setup ─────────────────────────────────────────────────────

function Step3({ onNext }: { onNext: () => void }) {
  const [webull, setWebull] = useState(true)
  const [moomoo, setMoomoo] = useState(true)
  const [w8ben, setW8ben] = useState('not_sure')
  const [currency, setCurrency] = useState('myr')
  const mutation = useSaveStep3()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate(
      { broker_webull: webull, broker_moomoo: moomoo, w8ben_confirmed: w8ben, currency_preference: currency },
      { onSuccess: onNext }
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Broker Setup</h2>
        <p className="text-sm text-gray-500">Which brokers do you use?</p>
      </div>

      <div className="space-y-3">
        {[
          { key: 'webull', label: 'Webull', value: webull, toggle: setWebull },
          { key: 'moomoo', label: 'moomoo (Futu)', value: moomoo, toggle: setMoomoo },
        ].map(({ key, label, value, toggle }) => (
          <label key={key} className={`flex items-center justify-between p-4 rounded-2xl border-2 cursor-pointer ${
            value ? 'border-brand-600 bg-brand-50' : 'border-gray-200'
          }`}>
            <span className="font-medium text-gray-900">{label}</span>
            <input
              type="checkbox"
              checked={value}
              onChange={(e) => toggle(e.target.checked)}
              className="w-5 h-5 accent-brand-600"
            />
          </label>
        ))}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">W-8BEN Form Status</label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { value: 'yes', label: 'Submitted' },
            { value: 'no', label: 'Not yet' },
            { value: 'not_sure', label: "Not sure" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setW8ben(opt.value)}
              className={`py-2 rounded-xl text-sm font-medium ${
                w8ben === opt.value ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Display Currency</label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { value: 'myr', label: 'MYR' },
            { value: 'usd', label: 'USD' },
            { value: 'both', label: 'Both' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setCurrency(opt.value)}
              className={`py-2 rounded-xl text-sm font-medium ${
                currency === opt.value ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <button type="submit" className="btn-primary w-full" disabled={mutation.isPending}>
        {mutation.isPending ? 'Saving...' : 'Next →'}
      </button>
    </form>
  )
}

// ─── Ticker Search (Step 4 component) ────────────────────────────────────────

function TickerSearch({
  onSelect,
}: {
  onSelect: (ticker: string, name: string, price: number) => void
}) {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 400)
    return () => clearTimeout(timer)
  }, [query])

  const { data: results, isLoading } = useStockSearch(debouncedQuery)

  return (
    <div>
      <input
        type="text"
        placeholder="Search ticker or company (e.g. Apple or AAPL)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      {debouncedQuery && isLoading && (
        <p className="text-xs text-gray-400 mt-1 px-1">Searching...</p>
      )}
      {results && results.length > 0 && (
        <div className="mt-1 border border-gray-200 rounded-xl overflow-hidden shadow-sm max-h-48 overflow-y-auto">
          {results.map((r) => (
            <button
              key={r.ticker}
              type="button"
              onClick={() => {
                onSelect(r.ticker, r.name, r.price)
                setQuery('')
                setDebouncedQuery('')
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 text-left border-b border-gray-100 last:border-0"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-gray-900">{r.ticker}</p>
                <p className="text-xs text-gray-500 truncate">{r.name}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <span className={r.exchange === 'US' ? 'badge-us' : 'badge-my'}>{r.exchange}</span>
                <p className="text-xs text-gray-600 mt-0.5">
                  {r.currency === 'MYR' ? 'RM ' : '$'}{r.price.toFixed(2)}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
      {debouncedQuery && !isLoading && results && results.length === 0 && (
        <p className="text-xs text-gray-400 mt-1 px-1">No results found</p>
      )}
    </div>
  )
}

// ─── Step 4: Holdings ─────────────────────────────────────────────────────────

function Step4({ onNext }: { onNext: () => void }) {
  const { data: holdings } = useSetupHoldings()
  const addMutation = useAddSetupHolding()
  const deleteMutation = useDeleteSetupHolding()

  const [selectedTicker, setSelectedTicker] = useState('')
  const [selectedName, setSelectedName] = useState('')
  const [selectedPrice, setSelectedPrice] = useState(0)
  const [shares, setShares] = useState('')
  const [avgPrice, setAvgPrice] = useState('')
  const [broker, setBroker] = useState('webull')

  const handleSelect = (ticker: string, name: string, price: number) => {
    setSelectedTicker(ticker)
    setSelectedName(name)
    setSelectedPrice(price)
    setAvgPrice(price.toFixed(4))
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTicker || !shares || !avgPrice) return
    addMutation.mutate(
      {
        ticker: selectedTicker,
        shares: Number(shares),
        avg_buy_price: Number(avgPrice),
        broker,
      },
      {
        onSuccess: () => {
          setSelectedTicker('')
          setSelectedName('')
          setShares('')
          setAvgPrice('')
        },
      }
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Existing Holdings</h2>
        <p className="text-sm text-gray-500">Add stocks you already own (optional)</p>
      </div>

      {/* Search + add form */}
      <div className="space-y-3">
        <TickerSearch onSelect={handleSelect} />
        {selectedTicker && (
          <form onSubmit={handleAdd} className="bg-gray-50 rounded-2xl p-4 space-y-3">
            <p className="text-sm font-semibold text-gray-800">{selectedTicker} — {selectedName}</p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Shares</label>
                <input
                  type="number"
                  placeholder="0"
                  value={shares}
                  onChange={(e) => setShares(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Avg buy price</label>
                <input
                  type="number"
                  step="0.0001"
                  placeholder={selectedPrice.toFixed(4)}
                  value={avgPrice}
                  onChange={(e) => setAvgPrice(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                />
              </div>
            </div>
            <select
              value={broker}
              onChange={(e) => setBroker(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
            >
              <option value="webull">Webull</option>
              <option value="moomoo">moomoo</option>
            </select>
            <button type="submit" className="btn-primary w-full text-sm py-2.5" disabled={addMutation.isPending}>
              {addMutation.isPending ? 'Adding...' : 'Add Holding'}
            </button>
          </form>
        )}
      </div>

      {/* Holdings list */}
      {holdings && holdings.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Added Holdings</p>
          {holdings.map((h) => (
            <div key={h.id} className="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2.5">
              <div className="flex-1">
                <span className="font-medium text-gray-900 text-sm">{h.ticker}</span>
                <span className="text-xs text-gray-400 ml-2">{h.shares} shares @ {h.avg_buy_price_local}</span>
              </div>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(h.id)}
                className="text-red-400 hover:text-red-600 text-xs font-medium"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <button onClick={onNext} className="btn-primary w-full">
        {holdings && holdings.length > 0 ? 'Next →' : 'Skip — no holdings yet'}
      </button>
    </div>
  )
}

// ─── Step 5: Preferences ──────────────────────────────────────────────────────

function Step5({ onComplete }: { onComplete: () => void }) {
  const mutation = useSaveStep5()
  const [sectorsPreferred, setSectorsPreferred] = useState<string[]>([])
  const [stockTypes, setStockTypes] = useState<string[]>([])
  const [sectorsAvoided, setSectorsAvoided] = useState<string[]>([])
  const [notifications, setNotifications] = useState(true)

  const SECTORS = ['Technology', 'Healthcare', 'Finance', 'Energy', 'Consumer', 'Utilities', 'Real Estate', 'Industrials']
  const STOCK_TYPES = ['Dividend stocks', 'Growth stocks', 'REITs', 'ETFs', 'Small cap', 'Large cap', 'Malaysian stocks', 'US stocks']

  const toggle = (arr: string[], setArr: (v: string[]) => void, val: string) => {
    setArr(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val])
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate(
      {
        sectors_preferred: sectorsPreferred,
        stock_types_preferred: stockTypes,
        sectors_avoided: sectorsAvoided,
        notifications_enabled: notifications,
      },
      { onSuccess: onComplete }
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Investment Preferences</h2>
        <p className="text-sm text-gray-500">Help us personalise your ideas</p>
      </div>

      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">Preferred sectors</p>
        <div className="flex flex-wrap gap-2">
          {SECTORS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => toggle(sectorsPreferred, setSectorsPreferred, s)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                sectorsPreferred.includes(s)
                  ? 'bg-brand-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">Preferred stock types</p>
        <div className="flex flex-wrap gap-2">
          {STOCK_TYPES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => toggle(stockTypes, setStockTypes, s)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                stockTypes.includes(s)
                  ? 'bg-brand-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">Sectors to avoid</p>
        <div className="flex flex-wrap gap-2">
          {SECTORS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => toggle(sectorsAvoided, setSectorsAvoided, s)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                sectorsAvoided.includes(s)
                  ? 'bg-red-500 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center justify-between p-4 rounded-2xl bg-gray-50 cursor-pointer">
        <div>
          <p className="font-medium text-gray-900">Enable notifications</p>
          <p className="text-xs text-gray-500">Daily brief alerts and score updates</p>
        </div>
        <input
          type="checkbox"
          checked={notifications}
          onChange={(e) => setNotifications(e.target.checked)}
          className="w-5 h-5 accent-brand-600"
        />
      </label>

      <button type="submit" className="btn-primary w-full" disabled={mutation.isPending}>
        {mutation.isPending ? 'Setting up...' : 'Complete Setup'}
      </button>
    </form>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const TOTAL_STEPS = 5

export default function Setup() {
  const navigate = useNavigate()
  const { data: setupStatus } = useSetupStatus()
  const [currentStep, setCurrentStep] = useState(setupStatus?.current_step ?? 1)

  useEffect(() => {
    if (setupStatus?.current_step) {
      setCurrentStep(setupStatus.current_step)
    }
  }, [setupStatus?.current_step])

  const handleNext = () => {
    if (currentStep < TOTAL_STEPS) {
      setCurrentStep((s) => s + 1)
    }
  }

  const handleComplete = () => {
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="flex-1 max-w-lg mx-auto w-full p-4 pb-8">
        {/* Header */}
        <div className="pt-8 pb-6">
          <div className="w-10 h-10 bg-brand-600 rounded-2xl flex items-center justify-center mb-4">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Wealth OS Setup</h1>
          <p className="text-sm text-gray-500 mt-1">
            Step {currentStep} of {TOTAL_STEPS}
          </p>
        </div>

        <ProgressBar step={currentStep} total={TOTAL_STEPS} />

        {/* Step content */}
        {currentStep === 1 && <Step1 onNext={handleNext} />}
        {currentStep === 2 && <Step2 onNext={handleNext} />}
        {currentStep === 3 && <Step3 onNext={handleNext} />}
        {currentStep === 4 && <Step4 onNext={handleNext} />}
        {currentStep === 5 && <Step5 onComplete={handleComplete} />}

        {/* Back button */}
        {currentStep > 1 && (
          <button
            onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
            className="mt-4 text-sm text-gray-500 hover:text-gray-700 font-medium"
          >
            ← Back
          </button>
        )}
      </div>
    </div>
  )
}
