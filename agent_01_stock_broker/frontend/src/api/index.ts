import client from './client'
import type {
  ConfirmTradeBody,
  DailyBrief,
  Holding,
  PlannerData,
  PortfolioResponse,
  PriceData,
  ScoreSnapshot,
  ScenarioResult,
  SetupStatus,
  StockSearchResult,
  TradeBrief,
  TradeConfirmResponse,
  WatchlistResponse,
  WatchlistStats,
} from '../types'

// ─── Setup ────────────────────────────────────────────────────────────────────

export const fetchSetupStatus = async (): Promise<SetupStatus> => {
  const res = await client.get<SetupStatus>('/setup/status')
  return res.data
}

export const saveStep1 = async (data: {
  target_amount_usd: number
  current_portfolio_estimate: number
  monthly_investment_myr: number
  target_year?: number | null
}) => {
  const res = await client.post('/setup/step1', data)
  return res.data
}

export const saveStep2 = async (data: { risk_level: string }) => {
  const res = await client.post('/setup/step2', data)
  return res.data
}

export const saveStep3 = async (data: {
  broker_webull: boolean
  broker_moomoo: boolean
  w8ben_confirmed: string
  currency_preference: string
}) => {
  const res = await client.post('/setup/step3', data)
  return res.data
}

export const addSetupHolding = async (data: {
  ticker: string
  shares: number
  avg_buy_price: number
  broker: string
}) => {
  const res = await client.post('/setup/step4/holding', data)
  return res.data
}

export const deleteSetupHolding = async (holdingId: number) => {
  const res = await client.delete(`/setup/step4/holding/${holdingId}`)
  return res.data
}

export const fetchSetupHoldings = async (): Promise<Holding[]> => {
  const res = await client.get<Holding[]>('/setup/step4/holdings')
  return res.data
}

export const saveStep5 = async (data: {
  sectors_preferred: string[]
  stock_types_preferred: string[]
  sectors_avoided: string[]
  notifications_enabled: boolean
}) => {
  const res = await client.post('/setup/step5', data)
  return res.data
}

// ─── Stocks ───────────────────────────────────────────────────────────────────

export const searchStocks = async (query: string): Promise<StockSearchResult[]> => {
  const res = await client.get<StockSearchResult[]>('/stocks/search', {
    params: { q: query },
  })
  return res.data
}

export const fetchStockPrice = async (ticker: string): Promise<PriceData> => {
  const res = await client.get<PriceData>(`/stocks/price/${ticker}`)
  return res.data
}

// ─── Home ─────────────────────────────────────────────────────────────────────

export const fetchDailyBrief = async (): Promise<DailyBrief> => {
  const res = await client.get<DailyBrief>('/home/brief')
  return res.data
}

// ─── Ideas ────────────────────────────────────────────────────────────────────

export const fetchIdeas = async (params?: {
  exchange?: string
  strategy?: string
  min_probability?: number
}): Promise<ScoreSnapshot[]> => {
  const res = await client.get<ScoreSnapshot[]>('/ideas', { params })
  return res.data
}

export const fetchIdeaDetail = async (ticker: string): Promise<ScoreSnapshot> => {
  const res = await client.get<ScoreSnapshot>(`/ideas/${ticker}`)
  return res.data
}

// ─── Portfolio ────────────────────────────────────────────────────────────────

export const fetchPortfolio = async (): Promise<PortfolioResponse> => {
  const res = await client.get<PortfolioResponse>('/portfolio')
  return res.data
}

export const fetchHoldings = async (): Promise<Holding[]> => {
  const res = await client.get<Holding[]>('/portfolio/holdings')
  return res.data
}

export const addHolding = async (data: {
  ticker: string
  shares: number
  avg_buy_price: number
  broker: string
}) => {
  const res = await client.post('/portfolio/holdings', data)
  return res.data
}

export const updateHolding = async (
  holdingId: number,
  data: { shares?: number; avg_buy_price?: number }
) => {
  const res = await client.put(`/portfolio/holdings/${holdingId}`, data)
  return res.data
}

export const sellHolding = async (
  holdingId: number,
  data: { shares: number; price_local: number; notes?: string }
) => {
  const res = await client.post(`/portfolio/holdings/${holdingId}/sell`, data)
  return res.data
}

// ─── Watchlist ────────────────────────────────────────────────────────────────

export const fetchWatchlist = async (): Promise<WatchlistResponse> => {
  const res = await client.get<WatchlistResponse>('/watchlist')
  return res.data
}

export const addToWatchlist = async (data: { ticker: string; notes?: string }) => {
  const res = await client.post('/watchlist', data)
  return res.data
}

export const removeFromWatchlist = async (ticker: string, reason?: string) => {
  const res = await client.delete(`/watchlist/${ticker}`, { data: { reason } })
  return res.data
}

export const fetchRemovedWatchlist = async () => {
  const res = await client.get('/watchlist/removed')
  return res.data
}

export const fetchWatchlistStats = async (): Promise<WatchlistStats> => {
  const res = await client.get<WatchlistStats>('/watchlist/stats')
  return res.data
}

// ─── Planner ──────────────────────────────────────────────────────────────────

export const fetchPlannerData = async (): Promise<PlannerData> => {
  const res = await client.get<PlannerData>('/planner')
  return res.data
}

export const fetchScenario = async (monthly: number): Promise<ScenarioResult> => {
  const res = await client.get<ScenarioResult>('/planner/scenario', {
    params: { monthly },
  })
  return res.data
}

// ─── Trade ────────────────────────────────────────────────────────────────────

export const fetchTradeBrief = async (ticker: string): Promise<TradeBrief> => {
  const res = await client.get<TradeBrief>(`/trade/pre-brief/${ticker}`)
  return res.data
}

export const confirmTrade = async (
  data: ConfirmTradeBody
): Promise<TradeConfirmResponse> => {
  const res = await client.post<TradeConfirmResponse>('/trade/confirm', data)
  return res.data
}
