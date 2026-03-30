// ─── Core domain types ────────────────────────────────────────────────────────

export type Exchange = 'US' | 'MY'
export type RiskLevel = 'conservative' | 'balanced' | 'aggressive'
export type StrategyType =
  | 'buy_the_dip'
  | 'momentum'
  | 'dividend_capture'
  | 'value_investing'
export type ScoreStatus = 'active' | 'monitoring' | 'inactive'
export type BrokerType = 'webull' | 'moomoo'
export type W8BENStatus = 'yes' | 'no' | 'not_sure'
export type CurrencyPreference = 'myr' | 'usd' | 'both'

// ─── User / Setup ─────────────────────────────────────────────────────────────

export interface SetupStatus {
  setup_completed: boolean
  current_step: number
}

export interface UserProfile {
  id: number
  target_amount_usd: number
  current_portfolio_estimate: number
  monthly_investment_myr: number
  target_year: number | null
  risk_level: RiskLevel
  broker_webull: boolean
  broker_moomoo: boolean
  w8ben_confirmed: W8BENStatus
  currency_preference: CurrencyPreference
  sectors_preferred: string[]
  stock_types_preferred: string[]
  sectors_avoided: string[]
  notifications_enabled: boolean
  setup_completed: boolean
  setup_step: number
}

// ─── Stock ────────────────────────────────────────────────────────────────────

export interface Stock {
  id: number
  ticker: string
  name: string
  exchange: Exchange
  sector: string
  industry: string
  is_active: boolean
  last_price: number
  market_cap: number | null
}

export interface StockSearchResult {
  ticker: string
  name: string
  exchange: Exchange
  exchange_code: string
  price: number
  currency: string
  sector: string
}

export interface PriceData {
  ticker: string
  price: number
  currency: string
  timestamp: string
}

// ─── Portfolio / Holdings ─────────────────────────────────────────────────────

export interface Holding {
  id: number
  ticker: string
  name: string
  exchange: Exchange
  broker: BrokerType
  shares: number
  avg_buy_price_local: number
  avg_buy_price_myr: number
  current_price_local: number
  current_price_myr: number
  current_value_local: number
  current_value_myr: number
  cost_basis_myr: number
  gain_loss_myr: number
  gain_loss_pct: number
  dividend_yield_pct: number | null
  yield_on_cost: number | null
  next_ex_date: string | null
  next_div_amount_myr: number | null
  latest_score: number | null
  latest_probability: number | null
  strategy_type: StrategyType | null
  status_label: string
  ai_bullets: string[]
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface PortfolioSummary {
  total_invested_myr: number
  current_value_myr: number
  total_return_myr: number
  total_return_pct: number
  annual_dividend_income_myr: number
  usd_myr_rate: number
  holdings_count: number
}

export interface PortfolioResponse extends PortfolioSummary {
  holdings: Holding[]
}

export interface Transaction {
  id: number
  holding_id: number
  type: 'buy' | 'sell'
  shares: number
  price_local: number
  price_myr: number
  total_myr: number
  executed_at: string
  notes: string | null
}

// ─── Scoring ──────────────────────────────────────────────────────────────────

export interface ScoreSnapshot {
  id: number
  ticker: string
  name: string
  exchange: Exchange
  sector: string
  strategy_type: StrategyType
  fundamental_score: number
  technical_score: number
  strategy_score: number
  ai_score: number
  total_score: number
  probability: number
  expected_return_pct: number
  expected_window_days: number
  ai_bullets: string[]
  status: ScoreStatus
  scored_at: string
  score_history?: { scored_at: string; total_score: number; probability: number }[]
}

// ─── Watchlist ────────────────────────────────────────────────────────────────

export interface WatchlistEntry {
  id: number
  ticker: string
  name: string
  exchange: Exchange
  added_at: string
  trigger_strategy: string
  notes: string | null
  is_active: boolean
  removed_at: string | null
  removed_reason: string | null
  latest_score: number | null
  latest_probability: number | null
  strategy_type: StrategyType | null
  status: ScoreStatus | null
  scored_at: string | null
}

export interface WatchlistStats {
  active_count: number
  added_this_week: number
  removed_this_week: number
  highest_score: number | null
  highest_score_ticker: string | null
  universe_last_scanned: string | null
}

export interface WatchlistResponse {
  watchlist: WatchlistEntry[]
  my_holdings: { ticker: string; name: string; exchange: Exchange; broker: BrokerType; shares: number }[]
  watchlist_count: number
}

// ─── Daily Brief / Home ───────────────────────────────────────────────────────

export interface Alert {
  type: 'review' | 'opportunity' | 'info'
  ticker: string
  message: string
  severity: 'warning' | 'info' | 'error'
}

export interface TopIdea {
  ticker: string
  strategy_type: StrategyType
  probability: number
  total_score: number
  expected_return_pct: number
  expected_window_days: number
  ai_bullets: string[]
  status: ScoreStatus
}

export interface HoldingPulse {
  ticker: string
  name: string
  exchange: Exchange
  gain_loss_pct: number
  gain_loss_myr: number
  latest_score: number | null
  status_label: string
  current_value_myr: number
}

export interface DailyBrief {
  portfolio_value_myr: number
  portfolio_change_myr: number
  portfolio_change_pct: number
  brief_text: string | null
  alerts: Alert[]
  top_idea: TopIdea | null
  holdings_pulse: HoldingPulse[]
  data_verified_at: string | null
  generated_at: string
}

// ─── Planner ──────────────────────────────────────────────────────────────────

export interface ProjectionResult {
  projected_value: number
  projected_dividends: number
  projected_return: number
  projected_return_pct: number
  total_invested: number
  years: number
}

export interface Projected500k {
  months: number
  projected_date: string
  formatted: string
  already_reached: boolean
  target_myr?: number
}

export interface Milestone {
  amount: number
  currency: string
  myr_equivalent: number
  label: string
  reached: boolean
  progress_pct: number
}

export interface ScenarioResult {
  monthly_investment_myr: number
  months: number
  projected_date: string
  formatted: string
  already_reached: boolean
}

export interface PlannerData {
  net_worth_myr: number
  net_worth_usd: number
  target_amount_usd: number
  target_myr: number
  progress_pct: number
  projected_500k: Projected500k
  one_year_projection: ProjectionResult
  three_year_projection: ProjectionResult
  five_year_projection: ProjectionResult
  milestones: Milestone[]
  dividend_tracker: { annual_income_myr: number; monthly_income_myr: number }
  scenarios: ScenarioResult[]
  monthly_investment_myr: number
  usd_myr_rate: number
  risk_level: RiskLevel
}

// ─── Trade ────────────────────────────────────────────────────────────────────

export interface TradeBrief {
  ticker: string
  exchange: Exchange
  currency: string
  current_price_local: number
  current_price_myr: number
  probability: number | null
  total_score: number | null
  strategy_type: StrategyType | null
  expected_return_pct: number | null
  ai_bullets: string[]
  risk_level: RiskLevel
  position_size_pct: number
  position_size_myr: number
  suggested_quantity: number
  suggested_price: number
  order_type: string
  estimated_cost_local: number
  estimated_cost_myr: number
  broker: BrokerType
  broker_steps: string[]
  usd_myr_rate: number
}

export interface ConfirmTradeBody {
  ticker: string
  shares: number
  price_local: number
  broker: BrokerType
  executed_at?: string
}

export interface TradeConfirmResponse {
  ok: boolean
  ticker: string
  name: string
  exchange: Exchange
  broker: BrokerType
  shares: number
  price_local: number
  price_myr: number
  total_myr: number
  holding_id: number
  action: 'created' | 'updated'
  executed_at: string
}

// ─── Dividend ─────────────────────────────────────────────────────────────────

export interface DividendEvent {
  id: number
  ticker: string
  ex_date: string
  pay_date: string | null
  amount_local: number
  currency: string
  amount_myr: number
  confirmed: boolean
}
