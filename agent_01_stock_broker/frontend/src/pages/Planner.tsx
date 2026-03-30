import { useState } from 'react'
import { usePlanner, useScenario } from '../hooks'
import type { Milestone, ProjectionResult, ScenarioResult } from '../types'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtMYR(value: number): string {
  if (value >= 1_000_000) return `RM ${(value / 1_000_000).toFixed(2)}M`
  if (value >= 1_000) return `RM ${(value / 1_000).toFixed(1)}k`
  return `RM ${value.toLocaleString('en-MY', { minimumFractionDigits: 0 })}`
}

function fmtMYRFull(value: number): string {
  return `RM ${value.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

// ─── Progress bar ─────────────────────────────────────────────────────────────

function ProgressBar({ pct, label }: { pct: number; label: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="font-medium text-gray-700">{label}</span>
        <span className="font-bold text-brand-600">{pct.toFixed(1)}%</span>
      </div>
      <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-brand-500 to-brand-400 rounded-full transition-all duration-500"
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  )
}

// ─── Projection card ──────────────────────────────────────────────────────────

function ProjectionCard({ data, label }: { data: ProjectionResult; label: string }) {
  const isPositive = data.projected_return >= 0
  return (
    <div className="bg-gray-50 rounded-2xl p-4">
      <p className="text-xs text-gray-500 font-medium mb-2 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{fmtMYRFull(data.projected_value)}</p>
      <p className={`text-sm font-semibold mt-0.5 ${isPositive ? 'text-green-600' : 'text-red-500'}`}>
        {isPositive ? '+' : ''}{data.projected_return_pct.toFixed(1)}% return
      </p>
      <div className="grid grid-cols-2 gap-2 mt-3 pt-2 border-t border-gray-200">
        <div>
          <p className="text-xs text-gray-400">Est. dividends</p>
          <p className="text-sm font-medium text-gray-700">{fmtMYR(data.projected_dividends)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">Total invested</p>
          <p className="text-sm font-medium text-gray-700">{fmtMYR(data.total_invested)}</p>
        </div>
      </div>
    </div>
  )
}

// ─── Milestone list ───────────────────────────────────────────────────────────

function MilestoneMarkers({ milestones }: { milestones: Milestone[] }) {
  return (
    <div className="card">
      <h2 className="text-sm font-semibold text-gray-700 mb-3">Milestones</h2>
      <div className="space-y-2.5">
        {milestones.map((m, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center ${
              m.reached ? 'bg-green-500' : 'bg-gray-200'
            }`}>
              {m.reached && (
                <svg className="w-3 h-3 text-white" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className={`text-sm font-medium ${m.reached ? 'text-green-700' : 'text-gray-700'}`}>
                  {m.label}
                </p>
                <p className="text-xs text-gray-500">
                  {m.currency === 'USD' ? '$' : 'RM '}{m.amount.toLocaleString()}
                </p>
              </div>
              {!m.reached && (
                <div className="h-1.5 bg-gray-100 rounded-full mt-1.5 overflow-hidden">
                  <div
                    className="h-full bg-brand-400 rounded-full"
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

function ScenarioSlider({ currentValue }: { currentValue: number }) {
  const [monthly, setMonthly] = useState(2000)
  const { data: scenario } = useScenario(monthly)

  return (
    <div className="card">
      <h2 className="text-sm font-semibold text-gray-700 mb-1">Scenario Planner</h2>
      <p className="text-xs text-gray-400 mb-4">How much will you invest monthly?</p>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-gray-500">RM 500/mo</span>
          <span className="text-base font-bold text-brand-600">RM {monthly.toLocaleString()}/mo</span>
          <span className="text-xs text-gray-500">RM 10,000/mo</span>
        </div>
        <input
          type="range"
          min={500}
          max={10000}
          step={500}
          value={monthly}
          onChange={(e) => setMonthly(Number(e.target.value))}
          className="w-full accent-brand-600 h-2"
        />
      </div>

      {scenario && (
        <div className="bg-brand-50 rounded-xl p-4 text-center">
          {scenario.already_reached ? (
            <p className="text-green-700 font-bold">Goal already reached!</p>
          ) : (
            <>
              <p className="text-xs text-gray-500 mb-1">Projected $500k USD date</p>
              <p className="text-2xl font-bold text-brand-700">{scenario.formatted}</p>
              <p className="text-xs text-gray-500 mt-1">({scenario.months} months from now)</p>
            </>
          )}
        </div>
      )}

      {!scenario && (
        <div className="bg-gray-50 rounded-xl p-4 text-center">
          <div className="w-6 h-6 border-2 border-brand-400 border-t-transparent rounded-full animate-spin mx-auto" />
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
      <div className="p-4 space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-2/3 mb-2" />
            <div className="h-4 bg-gray-100 rounded w-1/2" />
          </div>
        ))}
      </div>
    )
  }

  if (error || !planner) {
    return (
      <div className="p-4">
        <div className="card border-l-4 border-l-red-400 bg-red-50">
          <p className="text-red-700 font-semibold">Could not load planner</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 pb-6 space-y-4 max-w-lg mx-auto">
      <div className="pt-2">
        <h1 className="text-2xl font-bold text-gray-900">Planner</h1>
        <p className="text-sm text-gray-500">Your $500k USD journey</p>
      </div>

      {/* Net worth summary */}
      <div className="card">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Net Worth</p>
            <p className="text-3xl font-bold text-gray-900">{fmtMYRFull(planner.net_worth_myr)}</p>
            <p className="text-sm text-gray-500 mt-0.5">${planner.net_worth_usd.toLocaleString('en', { maximumFractionDigits: 0 })} USD</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Target</p>
            <p className="text-lg font-bold text-brand-600">${planner.target_amount_usd.toLocaleString()}</p>
            <p className="text-xs text-gray-400">USD</p>
          </div>
        </div>

        <ProgressBar pct={planner.progress_pct} label="Progress to $500k USD" />
      </div>

      {/* $500k date */}
      <div className="card text-center py-2">
        <p className="text-xs text-gray-500 mb-1">Projected $500k USD date</p>
        {planner.projected_500k.already_reached ? (
          <p className="text-2xl font-bold text-green-600">Goal Reached!</p>
        ) : (
          <>
            <p className="text-2xl font-bold text-brand-700">{planner.projected_500k.formatted}</p>
            <p className="text-xs text-gray-400 mt-1">{planner.projected_500k.months} months · investing {fmtMYR(planner.monthly_investment_myr)}/mo</p>
          </>
        )}
      </div>

      {/* 1-year projection */}
      <ProjectionCard data={planner.one_year_projection} label="1-Year Projection" />

      {/* Projections grid */}
      <div className="grid grid-cols-2 gap-3">
        <ProjectionCard data={planner.three_year_projection} label="3-Year" />
        <ProjectionCard data={planner.five_year_projection} label="5-Year" />
      </div>

      {/* Dividend tracker */}
      <div className="card">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">Dividend Income</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <p className="text-xs text-gray-500">Annual</p>
            <p className="text-xl font-bold text-green-700">{fmtMYRFull(planner.dividend_tracker.annual_income_myr)}</p>
          </div>
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <p className="text-xs text-gray-500">Monthly avg</p>
            <p className="text-xl font-bold text-green-700">{fmtMYRFull(planner.dividend_tracker.monthly_income_myr)}</p>
          </div>
        </div>
      </div>

      {/* Scenario slider */}
      <ScenarioSlider currentValue={planner.net_worth_myr} />

      {/* Milestone markers */}
      <MilestoneMarkers milestones={planner.milestones} />
    </div>
  )
}
