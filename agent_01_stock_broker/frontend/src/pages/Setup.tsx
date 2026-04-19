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
  const pct = (step / total) * 100
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Step {step} of {total}</span>
        <span className="text-[11px] font-bold text-brand-600 tabular">{Math.round(pct)}%</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
        <div
          className="h-2 rounded-full bg-brand-gradient transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

// ─── Step 1 ──────────────────────────────────────────────────────────────────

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
    <form onSubmit={handleSubmit} className="space-y-4 animate-fade-in-up">
      <div>
        <h2 className="text-xl font-bold text-gray-900 tracking-tight mb-1">Financial Goals</h2>
        <p className="text-sm text-gray-500">Let's establish your wealth targets</p>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Target Amount (USD)</label>
        <div className="grid grid-cols-3 gap-2">
          {[250000, 500000, 1000000].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setTarget(v)}
              className={`py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 border ${
                target === v
                  ? 'bg-brand-gradient text-white shadow-raise border-transparent'
                  : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-200'
              }`}
            >
              ${(v / 1000).toFixed(0)}k
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Current Portfolio (MYR)</label>
        <input type="number" placeholder="e.g. 50000" value={current} onChange={(e) => setCurrent(e.target.value)} className="input" />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Monthly Investment (MYR)</label>
        <input type="number" placeholder="e.g. 2000" value={monthly} onChange={(e) => setMonthly(e.target.value)} className="input" />
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Target Year (optional)</label>
        <input type="number" placeholder="e.g. 2031" value={targetYear} onChange={(e) => setTargetYear(e.target.value)} className="input" />
      </div>

      <button type="submit" className="btn-primary w-full" disabled={mutation.isPending}>
        {mutation.isPending ? 'Saving…' : 'Continue →'}
      </button>
    </form>
  )
}

// ─── Step 2 ──────────────────────────────────────────────────────────────────

function Step2({ onNext }: { onNext: () => void }) {
  const [risk, setRisk] = useState('balanced')
  const mutation = useSaveStep2()

  const options = [
    { value: 'conservative', label: 'Conservative', desc: '3% per trade · Capital preservation', emoji: '🛡️' },
    { value: 'balanced', label: 'Balanced', desc: '5% per trade · Growth with income', emoji: '⚖️' },
    { value: 'aggressive', label: 'Aggressive', desc: '8% per trade · High-growth focus', emoji: '🚀' },
  ]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate({ risk_level: risk }, { onSuccess: onNext })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-fade-in-up">
      <div>
        <h2 className="text-xl font-bold text-gray-900 tracking-tight mb-1">Risk Profile</h2>
        <p className="text-sm text-gray-500">This affects position sizing recommendations</p>
      </div>

      <div className="space-y-3">
        {options.map((opt) => (
          <label
            key={opt.value}
            className={`flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all duration-150 ${
              risk === opt.value
                ? 'border-brand-500 bg-brand-50 shadow-raise'
                : 'border-gray-200 bg-white hover:border-gray-300'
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
            <div className="flex-1">
              <p className="font-bold text-gray-900">{opt.emoji} {opt.label}</p>
              <p className="text-xs text-gray-500 mt-0.5">{opt.desc}</p>
            </div>
          </label>
        ))}
      </div>

      <button type="submit" className="btn-primary w-full" disabled={mutation.isPending}>
        {mutation.isPending ? 'Saving…' : 'Continue →'}
      </button>
    </form>
  )
}

// ─── Step 3 ──────────────────────────────────────────────────────────────────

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
    <form onSubmit={handleSubmit} className="space-y-5 animate-fade-in-up">
      <div>
        <h2 className="text-xl font-bold text-gray-900 tracking-tight mb-1">Broker Setup</h2>
        <p className="text-sm text-gray-500">Tell us which brokers you use</p>
      </div>

      <div className="space-y-3">
        {[
          { key: 'webull', label: 'Webull', value: webull, toggle: setWebull },
          { key: 'moomoo', label: 'moomoo (Futu)', value: moomoo, toggle: setMoomoo },
        ].map(({ key, label, value, toggle }) => (
          <label
            key={key}
            className={`flex items-center justify-between p-4 rounded-2xl border-2 cursor-pointer transition-all duration-150 ${
              value ? 'border-brand-500 bg-brand-50' : 'border-gray-200 bg-white'
            }`}
          >
            <span className="font-semibold text-gray-900">{label}</span>
            <input type="checkbox" checked={value} onChange={(e) => toggle(e.target.checked)} className="w-5 h-5 accent-brand-600" />
          </label>
        ))}
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">W-8BEN Form Status</label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { value: 'yes', label: 'Submitted' },
            { value: 'no', label: 'Not yet' },
            { value: 'not_sure', label: 'Not sure' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setW8ben(opt.value)}
              className={`py-2 rounded-xl text-sm font-semibold transition-all duration-150 border ${
                w8ben === opt.value
                  ? 'bg-brand-gradient text-white shadow-raise border-transparent'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Display Currency</label>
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
              className={`py-2 rounded-xl text-sm font-semibold transition-all duration-150 border ${
                currency === opt.value
                  ? 'bg-brand-gradient text-white shadow-raise border-transparent'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <button type="submit" className="btn-primary w-full" disabled={mutation.isPending}>
        {mutation.isPending ? 'Saving…' : 'Continue →'}
      </button>
    </form>
  )
}

// ─── Ticker search ───────────────────────────────────────────────────────────

function TickerSearch({ onSelect }: { onSelect: (ticker: string, name: string, price: number) => void }) {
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
        className="input"
      />
      {debouncedQuery && isLoading && <p className="text-xs text-gray-400 mt-1 px-1">Searching…</p>}
      {results && results.length > 0 && (
        <div className="mt-2 border border-gray-200 rounded-xl overflow-hidden shadow-soft max-h-56 overflow-y-auto">
          {results.map((r) => (
            <button
              key={r.ticker}
              type="button"
              onClick={() => {
                onSelect(r.ticker, r.name, r.price)
                setQuery('')
                setDebouncedQuery('')
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-brand-50 text-left border-b border-gray-100 last:border-0 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-gray-900">{r.ticker}</p>
                <p className="text-xs text-gray-500 truncate">{r.name}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <span className={r.exchange === 'US' ? 'badge-us' : 'badge-my'}>{r.exchange}</span>
                <p className="text-xs text-gray-600 mt-0.5 tabular">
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

// ─── Step 4 ──────────────────────────────────────────────────────────────────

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
      { ticker: selectedTicker, shares: Number(shares), avg_buy_price: Number(avgPrice), broker },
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
    <div className="space-y-5 animate-fade-in-up">
      <div>
        <h2 className="text-xl font-bold text-gray-900 tracking-tight mb-1">Existing Holdings</h2>
        <p className="text-sm text-gray-500">Add stocks you already own (optional)</p>
      </div>

      <div className="space-y-3">
        <TickerSearch onSelect={handleSelect} />
        {selectedTicker && (
          <form onSubmit={handleAdd} className="bg-brand-50/60 border border-brand-100 rounded-2xl p-4 space-y-3 animate-fade-in-up">
            <p className="text-sm font-bold text-gray-900">{selectedTicker} — <span className="font-medium text-gray-600">{selectedName}</span></p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-gray-500 font-semibold uppercase tracking-wider mb-1">Shares</label>
                <input type="number" placeholder="0" value={shares} onChange={(e) => setShares(e.target.value)} required className="input" />
              </div>
              <div>
                <label className="block text-[11px] text-gray-500 font-semibold uppercase tracking-wider mb-1">Avg price</label>
                <input type="number" step="0.0001" placeholder={selectedPrice.toFixed(4)} value={avgPrice} onChange={(e) => setAvgPrice(e.target.value)} required className="input" />
              </div>
            </div>
            <select value={broker} onChange={(e) => setBroker(e.target.value)} className="input">
              <option value="webull">Webull</option>
              <option value="moomoo">moomoo</option>
            </select>
            <button type="submit" className="btn-primary w-full text-sm py-2.5" disabled={addMutation.isPending}>
              {addMutation.isPending ? 'Adding…' : 'Add Holding'}
            </button>
          </form>
        )}
      </div>

      {holdings && holdings.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Added Holdings ({holdings.length})</p>
          {holdings.map((h) => (
            <div key={h.id} className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl px-3 py-2.5 shadow-soft">
              <div className="flex-1">
                <span className="font-semibold text-gray-900 text-sm">{h.ticker}</span>
                <span className="text-[11px] text-gray-400 ml-2 tabular">{h.shares} @ {h.avg_buy_price_local}</span>
              </div>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(h.id)}
                className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <button onClick={onNext} className="btn-primary w-full">
        {holdings && holdings.length > 0 ? 'Continue →' : 'Skip — no holdings yet'}
      </button>
    </div>
  )
}

// ─── Step 5 ──────────────────────────────────────────────────────────────────

function Step5({ onComplete }: { onComplete: () => void }) {
  const mutation = useSaveStep5()
  const [sectorsPreferred, setSectorsPreferred] = useState<string[]>([])
  const [stockTypes, setStockTypes] = useState<string[]>([])
  const [sectorsAvoided, setSectorsAvoided] = useState<string[]>([])
  const [notifications, setNotifications] = useState(true)

  const SECTORS = ['Technology', 'Healthcare', 'Finance', 'Energy', 'Consumer', 'Utilities', 'Real Estate', 'Industrials']
  const STOCK_TYPES = ['Dividend', 'Growth', 'REITs', 'ETFs', 'Small cap', 'Large cap', 'Malaysian', 'US stocks']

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

  const Chip = ({ label, active, onClick, negative = false }: { label: string; active: boolean; onClick: () => void; negative?: boolean }) => (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-all duration-150 border ${
        active
          ? negative
            ? 'bg-rose-500 text-white border-rose-500 shadow-raise'
            : 'bg-brand-gradient text-white border-transparent shadow-raise'
          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
      }`}
    >
      {label}
    </button>
  )

  return (
    <form onSubmit={handleSubmit} className="space-y-5 animate-fade-in-up">
      <div>
        <h2 className="text-xl font-bold text-gray-900 tracking-tight mb-1">Preferences</h2>
        <p className="text-sm text-gray-500">Help us personalise your ideas</p>
      </div>

      <div>
        <p className="text-sm font-semibold text-gray-700 mb-2">Preferred sectors</p>
        <div className="flex flex-wrap gap-2">
          {SECTORS.map((s) => (
            <Chip key={s} label={s} active={sectorsPreferred.includes(s)} onClick={() => toggle(sectorsPreferred, setSectorsPreferred, s)} />
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-gray-700 mb-2">Preferred stock types</p>
        <div className="flex flex-wrap gap-2">
          {STOCK_TYPES.map((s) => (
            <Chip key={s} label={s} active={stockTypes.includes(s)} onClick={() => toggle(stockTypes, setStockTypes, s)} />
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-gray-700 mb-2">Sectors to avoid</p>
        <div className="flex flex-wrap gap-2">
          {SECTORS.map((s) => (
            <Chip key={s} label={s} active={sectorsAvoided.includes(s)} onClick={() => toggle(sectorsAvoided, setSectorsAvoided, s)} negative />
          ))}
        </div>
      </div>

      <label className="flex items-center justify-between p-4 rounded-2xl bg-white border-2 border-gray-200 cursor-pointer">
        <div>
          <p className="font-bold text-gray-900">Enable notifications</p>
          <p className="text-xs text-gray-500">Daily brief alerts & score updates</p>
        </div>
        <input type="checkbox" checked={notifications} onChange={(e) => setNotifications(e.target.checked)} className="w-5 h-5 accent-brand-600" />
      </label>

      <button type="submit" className="btn-primary w-full" disabled={mutation.isPending}>
        {mutation.isPending ? 'Setting up…' : 'Complete Setup'}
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
    if (setupStatus?.current_step) setCurrentStep(setupStatus.current_step)
  }, [setupStatus?.current_step])

  const handleNext = () => {
    if (currentStep < TOTAL_STEPS) setCurrentStep((s) => s + 1)
  }
  const handleComplete = () => navigate('/', { replace: true })

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 max-w-lg mx-auto w-full p-4 pb-8">
        <div className="pt-8 pb-6 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand-gradient shadow-glow-brand flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 18L10 11L14 15L20 8" />
              <circle cx="20" cy="8" r="1.6" fill="currentColor" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Wealth OS</h1>
            <p className="text-xs text-gray-500">Setup your personal wealth engine</p>
          </div>
        </div>

        <ProgressBar step={currentStep} total={TOTAL_STEPS} />

        {currentStep === 1 && <Step1 onNext={handleNext} />}
        {currentStep === 2 && <Step2 onNext={handleNext} />}
        {currentStep === 3 && <Step3 onNext={handleNext} />}
        {currentStep === 4 && <Step4 onNext={handleNext} />}
        {currentStep === 5 && <Step5 onComplete={handleComplete} />}

        {currentStep > 1 && (
          <button
            onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
            className="mt-4 text-sm text-gray-500 hover:text-gray-700 font-semibold"
          >
            ← Back
          </button>
        )}
      </div>
    </div>
  )
}
