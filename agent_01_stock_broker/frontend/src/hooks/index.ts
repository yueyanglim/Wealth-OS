import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addHolding,
  addToWatchlist,
  addSetupHolding,
  confirmTrade,
  deleteSetupHolding,
  fetchDailyBrief,
  fetchHoldings,
  fetchIdeas,
  fetchIdeaDetail,
  fetchPlannerData,
  fetchPortfolio,
  fetchScenario,
  fetchSetupHoldings,
  fetchSetupStatus,
  fetchStockPrice,
  fetchTradeBrief,
  fetchWatchlist,
  fetchWatchlistStats,
  fetchRemovedWatchlist,
  removeFromWatchlist,
  saveStep1,
  saveStep2,
  saveStep3,
  saveStep5,
  searchStocks,
  sellHolding,
  updateHolding,
} from '../api'
import type { ConfirmTradeBody } from '../types'

// ─── Query Keys ───────────────────────────────────────────────────────────────

export const QUERY_KEYS = {
  setupStatus: ['setup', 'status'] as const,
  setupHoldings: ['setup', 'holdings'] as const,
  dailyBrief: ['home', 'brief'] as const,
  ideas: (params?: object) => ['ideas', params] as const,
  ideaDetail: (ticker: string) => ['ideas', ticker] as const,
  portfolio: ['portfolio'] as const,
  holdings: ['portfolio', 'holdings'] as const,
  watchlist: ['watchlist'] as const,
  watchlistStats: ['watchlist', 'stats'] as const,
  watchlistRemoved: ['watchlist', 'removed'] as const,
  planner: ['planner'] as const,
  scenario: (monthly: number) => ['planner', 'scenario', monthly] as const,
  stockPrice: (ticker: string) => ['stocks', 'price', ticker] as const,
  stockSearch: (query: string) => ['stocks', 'search', query] as const,
  tradeBrief: (ticker: string) => ['trade', 'brief', ticker] as const,
}

// ─── Setup hooks ──────────────────────────────────────────────────────────────

export function useSetupStatus() {
  return useQuery({
    queryKey: QUERY_KEYS.setupStatus,
    queryFn: fetchSetupStatus,
  })
}

export function useSetupHoldings() {
  return useQuery({
    queryKey: QUERY_KEYS.setupHoldings,
    queryFn: fetchSetupHoldings,
  })
}

export function useSaveStep1() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: saveStep1,
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEYS.setupStatus }),
  })
}

export function useSaveStep2() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: saveStep2,
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEYS.setupStatus }),
  })
}

export function useSaveStep3() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: saveStep3,
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEYS.setupStatus }),
  })
}

export function useAddSetupHolding() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: addSetupHolding,
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEYS.setupHoldings }),
  })
}

export function useDeleteSetupHolding() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: deleteSetupHolding,
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEYS.setupHoldings }),
  })
}

export function useSaveStep5() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: saveStep5,
    onSuccess: () => qc.invalidateQueries({ queryKey: QUERY_KEYS.setupStatus }),
  })
}

// ─── Home / Brief hooks ───────────────────────────────────────────────────────

export function useDailyBrief() {
  return useQuery({
    queryKey: QUERY_KEYS.dailyBrief,
    queryFn: fetchDailyBrief,
    staleTime: 1000 * 60 * 5, // 5 minutes
  })
}

// ─── Ideas hooks ──────────────────────────────────────────────────────────────

export function useIdeas(params?: {
  exchange?: string
  strategy?: string
  min_probability?: number
}) {
  return useQuery({
    queryKey: QUERY_KEYS.ideas(params),
    queryFn: () => fetchIdeas(params),
    staleTime: 1000 * 60 * 5,
  })
}

export function useIdeaDetail(ticker: string) {
  return useQuery({
    queryKey: QUERY_KEYS.ideaDetail(ticker),
    queryFn: () => fetchIdeaDetail(ticker),
    enabled: !!ticker,
  })
}

// ─── Portfolio hooks ──────────────────────────────────────────────────────────

export function usePortfolio() {
  return useQuery({
    queryKey: QUERY_KEYS.portfolio,
    queryFn: fetchPortfolio,
    staleTime: 1000 * 60 * 2,
  })
}

export function useHoldings() {
  return useQuery({
    queryKey: QUERY_KEYS.holdings,
    queryFn: fetchHoldings,
    staleTime: 1000 * 60 * 2,
  })
}

export function useAddHolding() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: addHolding,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.portfolio })
      qc.invalidateQueries({ queryKey: QUERY_KEYS.holdings })
    },
  })
}

export function useUpdateHolding() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: { shares?: number; avg_buy_price?: number } }) =>
      updateHolding(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.portfolio })
      qc.invalidateQueries({ queryKey: QUERY_KEYS.holdings })
    },
  })
}

export function useSellHolding() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number
      data: { shares: number; price_local: number; notes?: string }
    }) => sellHolding(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.portfolio })
      qc.invalidateQueries({ queryKey: QUERY_KEYS.holdings })
    },
  })
}

// ─── Watchlist hooks ──────────────────────────────────────────────────────────

export function useWatchlist() {
  return useQuery({
    queryKey: QUERY_KEYS.watchlist,
    queryFn: fetchWatchlist,
    staleTime: 1000 * 60 * 5,
  })
}

export function useWatchlistStats() {
  return useQuery({
    queryKey: QUERY_KEYS.watchlistStats,
    queryFn: fetchWatchlistStats,
  })
}

export function useRemovedWatchlist() {
  return useQuery({
    queryKey: QUERY_KEYS.watchlistRemoved,
    queryFn: fetchRemovedWatchlist,
  })
}

export function useAddToWatchlist() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: addToWatchlist,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.watchlist })
      qc.invalidateQueries({ queryKey: QUERY_KEYS.watchlistStats })
    },
  })
}

export function useRemoveFromWatchlist() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ ticker, reason }: { ticker: string; reason?: string }) =>
      removeFromWatchlist(ticker, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.watchlist })
      qc.invalidateQueries({ queryKey: QUERY_KEYS.watchlistStats })
      qc.invalidateQueries({ queryKey: QUERY_KEYS.watchlistRemoved })
    },
  })
}

// ─── Planner hooks ────────────────────────────────────────────────────────────

export function usePlanner() {
  return useQuery({
    queryKey: QUERY_KEYS.planner,
    queryFn: fetchPlannerData,
    staleTime: 1000 * 60 * 10,
  })
}

export function useScenario(monthly: number) {
  return useQuery({
    queryKey: QUERY_KEYS.scenario(monthly),
    queryFn: () => fetchScenario(monthly),
    enabled: monthly > 0,
    staleTime: 1000 * 60 * 10,
  })
}

// ─── Stock / Price hooks ──────────────────────────────────────────────────────

export function useStockPrice(ticker: string) {
  return useQuery({
    queryKey: QUERY_KEYS.stockPrice(ticker),
    queryFn: () => fetchStockPrice(ticker),
    enabled: !!ticker,
    staleTime: 1000 * 30, // 30 seconds
  })
}

export function useStockSearch(query: string) {
  return useQuery({
    queryKey: QUERY_KEYS.stockSearch(query),
    queryFn: () => searchStocks(query),
    enabled: query.trim().length >= 1,
    staleTime: 1000 * 60,
  })
}

// ─── Trade hooks ──────────────────────────────────────────────────────────────

export function useTradeBrief(ticker: string) {
  return useQuery({
    queryKey: QUERY_KEYS.tradeBrief(ticker),
    queryFn: () => fetchTradeBrief(ticker),
    enabled: !!ticker,
    staleTime: 1000 * 30,
  })
}

export function useConfirmTrade() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: ConfirmTradeBody) => confirmTrade(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEYS.portfolio })
      qc.invalidateQueries({ queryKey: QUERY_KEYS.holdings })
      qc.invalidateQueries({ queryKey: QUERY_KEYS.dailyBrief })
    },
  })
}
