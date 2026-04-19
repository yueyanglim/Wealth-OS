import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { usePlanner, useScenario } from '../hooks'
import type { Milestone, ProjectionResult } from '../types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtMYR(value: number): string {
  if (value >= 1_000_000) return `RM ${(value / 1_000_000).toFixed(2)}M`
  if (value >= 1_000) return `RM ${(value / 1_000).toFixed(1)}k`
  return `RM ${value.toLocaleString('en-MY', { minimumFractionDigits: 0 })}`
}

function fmtMYRFull(value: number): string {
  return `RM ${value.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

// ─── Net worth hero ──────────────────────────────────────────────────────────

function NetWorthHero({
  netMyr,
  netUsd,
  targetUsd,
  progress,
}: {
  netMyr: number
  netUsd: number
  targetUsd: number
  progress: number
}) {
  return (
    <section className="hero-card animate-fade-in-up">
      <div className="absolute inset-0 opacity-[0.05]" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }} />
      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.15em] font-bold text-white/60">Net Worth</p>
            <p className="text-[30px] font-extrabold leading-none tracking-tight tabular mt-1">{fmtMYRFull(netMyr)}</p>
            <p className="text-white/60 text-xs mt-1.5 tabular">
              ${netUsd.toLocaleString('en', { maximumFractionDigits: 0 })} USD
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.15em] font-bold text-white/60">Target</p>
            <p className="text-lg font-bold mt-1 tabular">${targetUsd.toLocaleString()}</p>
            <p className="text-white/50 text-[11px]">USD</p>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider">Progress</span>
            <span className="text-sm font-bold text-white tabular">{progress.toFixed(1)}%</span>
          </div>
          <div className="h-2.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-brand-400 rounded-full transition-all duration-700 ease-out"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Projection card ──────────────────────────────────────────────────────────

function ProjectionCard({ data, label, accent = false }: { data: ProjectionResult; label: string; accent?: boolean }) {
  const isPositive = data.projected_return >= 0
  return (
    <div className={`rounded-2xl p-4 border ${accent ? 'bg-gradient-to-br from-brand-50 to-white border-brand-100' : 'bg-white border-gray-100'} shadow-soft`}>
      <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">{label}</p>
      <p className="text-xl font-extrabold text-gray-900 mt-1 tabular">{fmtMYRFull(data.projected_value)}</p>
      <p className={`text-xs font-semibold mt-0.5 tabular ${isPositive ? 'text-emerald-600' : 'text-rose-500'}`}>
        {isPositive ? '+' : ''}{data.projected_return_pct.toFixed(1)}% return
      </p>
      <div className="grid grid-cols-2 gap-2 mt-2.5 pt-2.5 border-t border-gray-100">
        <div>
          <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Est. div</p>
          <p className="text-xs font-semibold text-gray-700 tabular">{fmtMYR(data.projected_dividends)}</p>
        </div>
        <div>
          <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Invested</p>
          <p className="text-xs font-semibold text-gray-700 tabular">{fmtMYR(data.total_invested)}</p>
        </div>
      </div>
    </div>
  )
}

// ─── Projection chart ─────────────────────────────────────────────────────────

function ProjectionChart({
  start,
  monthlyMyr,
  targetMyr,
  annualReturn = 0.08,
}: {
  start: number
  monthlyMyr: number
  targetMyr: number
  annualReturn?: number
}) {
  const data = useMemo(() => {
    const points: { year: number; value: number; invested: number }[] = []
    const monthlyRate = Math.pow(1 + annualReturn, 1 / 12) - 1
    let value = start
    let invested = start
    points.push({ year: 0, value: Math.round(value), invested: Math.round(invested) })
    for (let m = 1; m <= 20 * 12; m += 1) {
      value = value * (1 + monthlyRate) + monthlyMyr
      invested += monthlyMyr
      if (m % 12 === 0) {
        points.push({ year: m / 12, value: Math.round(value), invested: Math.round(invested) })
      }
    }
    return points
  }, [start, monthlyMyr, annualReturn])

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h2 className="text-sm font-bold text-gray-800 tracking-tight">Projected Growth</h2>
          <p className="text-[11px] text-gray-500">20-year outlook at ~{(annualReturn * 100).toFixed(0)}% p.a.</p>
        </div>
        <span className="pill bg-brand-50 text-brand-700 border border-brand-100">compounding</span>
      </div>
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="valueFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity={0.5} />
                <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="investedFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#eef0f5" vertical={false} />
            <XAxis
              dataKey="year"
              tickFormatter={(v) => `${v}y`}
              tick={{ fontSize: 11, fill: '#9ca3af' }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tickFormatter={(v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${(v / 1e3).toFixed(0)}k`)}
              tick={{ fontSize: 11, fill: '#9ca3af' }}
              tickLine={false}
              axisLine={false}
              width={45}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: '1px solid #e5e7eb',
                boxShadow: '0 10px 30px -10px rgba(15,19,38,0.15)',
                fontSize: 12,
                padding: '8px 10px',
              }}
              labelFormatter={(v) => `Year ${v}`}
              formatter={(v: number, name: string) => [fmtMYR(v), name === 'value' ? 'Projected' : 'Invested']}
            />
            <Area
              type="monotone"
              dataKey="invested"
              stroke="#14b8a6"
              strokeWidth={1.5}
              fill="url(#investedFill)"
              name="invested"
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#6366f1"
              strokeWidth={2.5}
              fill="url(#valueFill)"
              name="value"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-center justify-between text-[11px] text-gray-500 mt-2 pt-2 border-t border-gray-100">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brand-500" /> Projected</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-teal-500" /> Invested</span>
        <span className="tabular">Target {fmtMYR(targetMyr)}</span>
      </div>
    </div>
  )
}

// ─── Milestone list ───────────────────────────────────────────────────────────

function MilestoneMarkers({ milestones }: { milestones: Milestone[] }) {
  return (
    <div className="card">
      <h2 className="text-sm font-bold text-gray-800 tracking-tight mb-3">Milestones</h2>
      <div className="space-y-3">
        {milestones.map((m, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className={`w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center ${
              m.reached ? 'bg-emerald-500 shadow-[0_4px_12px_-2px_rgba(16,185,129,0.5)]' : 'bg-gray-100 border border-gray-200'
            }`}>
              {m.reached ? (
                <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className={`text-sm font-semibold ${m.reached ? 'text-emerald-700' : 'text-gray-700'}`}>
                  {m.label}
                </p>
                <p className="text-xs text-gray-500 tabular">
                  {m.currency === 'USD' ? '$' : 'RM '}{m.amount.toLocaleString()}
                </p>
              </div>
              {!m.reached && (
                <div className="h-1.5 bg-gray-100 rounded-full mt-1.5 overflow-hidden">
                  <div
                    className="h-full bg-brand-gradient rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(m.progress_pct, 100)}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Scenario slider ──────────────────────────────────────────────────────────

function ScenarioSlider() {
  const [monthly, setMonthly] = useState(2000)
  const { data: scenario } = useScenario(monthly)

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-sm font-bold text-gray-800 tracking-tight">Scenario Planner</h2>
        <span className="pill bg-brand-50 text-brand-700 border border-brand-100">What-if</span>
      </div>
      <p className="text-[11px] text-gray-500 mb-4">Move the slider to see how monthly savings affect your timeline</p>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] text-gray-500 tabular">RM 500</span>
          <span className="text-lg font-extrabold text-gradient-brand tabular">RM {monthly.toLocaleString()}/mo</span>
          <span className="text-[11px] text-gray-500 tabular">RM 10k</span>
        </div>
        <input
          type="range"
          min={500}
          max={10000}
          step={500}
          value={monthly}
          onChange={(e) => setMonthly(Number(e.target.value))}
          className="w-full"
        />
      </div>

      {scenario ? (
        <div className="rounded-xl p-4 text-center bg-gradient-to-br from-brand-50 to-white border border-brand-100">
          {scenario.already_reached ? (
            <p className="text-emerald-700 font-bold">Goal already reached!</p>
          ) : (
            <>
              <p className="text-[11px] text-gray-500 mb-1 uppercase tracking-wider font-semibold">Projected $500k USD date</p>
              <p className="text-2xl font-extrabold text-gradient-brand tabular">{scenario.formatted}</p>
              <p className="text-xs text-gray-500 mt-1 tabular">({scenario.months} months from now)</p>
            </>
          )}
        </div>
      ) : (
        <div className="bg-gray-50 rounded-xl p-4 text-center">
          <div className="w-5 h-5 border-2 border-brand-400 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Planner() {
  const { data: planner, isLoading, error } = usePlanner()

  if (isLoading) {
    return (
      <div className="p-4 space-y-4 max-w-lg mx-auto">
        <div className="skeleton h-40" />
        <div className="skeleton h-52" />
        <div className="skeleton h-40" />
        <div className="skeleton h-60" />
      </div>
    )
  }

  if (error || !planner) {
    return (
      <div className="p-4 max-w-lg mx-auto">
        <div className="card border-l-4 border-l-rose-400 bg-rose-50">
          <p className="text-rose-700 font-semibold">Could not load planner</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 pb-6 space-y-4 max-w-lg mx-auto">
      <div className="pt-1">
        <h1 className="page-title">Planner</h1>
        <p className="page-subtitle">Your ${planner.target_amount_usd.toLocaleString()} USD journey</p>
      </div>

      <NetWorthHero
        netMyr={planner.net_worth_myr}
        netUsd={planner.net_worth_usd}
        targetUsd={planner.target_amount_usd}
        progress={planner.progress_pct}
      />

      <div className="card text-center py-3">
        <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Projected ${planner.target_amount_usd.toLocaleString()} USD Date</p>
        {planner.projected_500k.already_reached ? (
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">Goal Reached!</p>
        ) : (
          <>
            <p className="text-2xl font-extrabold text-gradient-brand tabular mt-1">{planner.projected_500k.formatted}</p>
            <p className="text-[11px] text-gray-400 mt-1 tabular">
              {planner.projected_500k.months} months · {fmtMYR(planner.monthly_investment_myr)}/mo
            </p>
          </>
        )}
      </div>

      <ProjectionChart
        start={planner.net_worth_myr}
        monthlyMyr={planner.monthly_investment_myr}
        targetMyr={planner.target_myr}
      />

      <ProjectionCard data={planner.one_year_projection} label="1-Year Projection" accent />

      <div className="grid grid-cols-2 gap-3">
        <ProjectionCard data={planner.three_year_projection} label="3-Year" />
        <ProjectionCard data={planner.five_year_projection} label="5-Year" />
      </div>

      <div className="card">
        <h2 className="text-sm font-bold text-gray-800 tracking-tight mb-3">Dividend Income</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl p-3 text-center bg-gradient-to-br from-emerald-50 to-white border border-emerald-100">
            <p className="text-[10px] text-emerald-700/70 uppercase tracking-wider font-semibold">Annual</p>
            <p className="text-xl font-extrabold text-emerald-700 mt-0.5 tabular">{fmtMYRFull(planner.dividend_tracker.annual_income_myr)}</p>
          </div>
          <div className="rounded-xl p-3 text-center bg-gradient-to-br from-emerald-50 to-white border border-emerald-100">
            <p className="text-[10px] text-emerald-700/70 uppercase tracking-wider font-semibold">Monthly avg</p>
            <p className="text-xl font-extrabold text-emerald-700 mt-0.5 tabular">{fmtMYRFull(planner.dividend_tracker.monthly_income_myr)}</p>
          </div>
        </div>
      </div>

      <ScenarioSlider />

      <MilestoneMarkers milestones={planner.milestones} />
    </div>
  )
}
