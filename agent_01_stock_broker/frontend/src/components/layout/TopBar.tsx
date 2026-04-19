import { Link, useLocation } from 'react-router-dom'

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/ideas': 'Ideas',
  '/portfolio': 'Portfolio',
  '/watchlist': 'Watchlist',
  '/planner': 'Planner',
}

export default function TopBar() {
  const { pathname } = useLocation()
  const title = ROUTE_TITLES[pathname] ?? 'Wealth OS'

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-white/70 border-b border-gray-100">
      <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="relative">
            <div className="w-8 h-8 rounded-xl bg-brand-gradient shadow-glow-brand flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white">
                <path d="M4 18L10 11L14 15L20 8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="20" cy="8" r="1.6" fill="currentColor" />
              </svg>
            </div>
          </div>
          <div className="leading-tight">
            <p className="text-[13px] font-bold text-gray-900 tracking-tight">Wealth OS</p>
            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-[0.12em]">{title}</p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            LIVE
          </span>
        </div>
      </div>
    </header>
  )
}
