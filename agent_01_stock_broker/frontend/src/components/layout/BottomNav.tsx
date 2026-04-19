import { NavLink } from 'react-router-dom'
import { useDailyBrief, useIdeas } from '../../hooks'

// ─── Icons ────────────────────────────────────────────────────────────────────

function Icon({ d, active }: { d: string; active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

const ICONS = {
  home: 'M3 11.5L12 4l9 7.5M5 10.5V20a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1v-9.5',
  ideas: 'M9 18h6M10 22h4M12 3a7 7 0 00-4 12.7V17a1 1 0 001 1h6a1 1 0 001-1v-1.3A7 7 0 0012 3z',
  portfolio: 'M3 7h18v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7zM8 7V5a2 2 0 012-2h4a2 2 0 012 2v2',
  watchlist: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10 3a3 3 0 100-6 3 3 0 000 6z',
  planner: 'M3 3v18h18M7 15l4-4 3 3 5-6',
}

// ─── Badge ────────────────────────────────────────────────────────────────────

function Badge({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none shadow-lg ring-2 ring-white">
      {count > 9 ? '9+' : count}
    </span>
  )
}

// ─── Nav items ────────────────────────────────────────────────────────────────

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: ICONS.home },
  { to: '/ideas', label: 'Ideas', icon: ICONS.ideas },
  { to: '/portfolio', label: 'Portfolio', icon: ICONS.portfolio },
  { to: '/watchlist', label: 'Watch', icon: ICONS.watchlist },
  { to: '/planner', label: 'Planner', icon: ICONS.planner },
] as const

export default function BottomNav() {
  const { data: brief } = useDailyBrief()
  const { data: ideas } = useIdeas({ min_probability: 0.6 })

  const alertCount = brief?.alerts?.length ?? 0
  const activeIdeasCount = ideas?.filter((i) => i.status === 'active').length ?? 0

  const badges: Record<string, number> = {
    '/': alertCount,
    '/ideas': activeIdeasCount,
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 safe-bottom pointer-events-none">
      <div className="pointer-events-auto max-w-lg mx-auto px-3 pb-3">
        <div className="relative backdrop-blur-xl bg-white/85 border border-gray-200/70 rounded-2xl shadow-[0_10px_40px_-12px_rgba(15,19,38,0.25)]">
          <div className="flex justify-around items-stretch h-16">
            {NAV_ITEMS.map(({ to, label, icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className="flex flex-col items-center justify-center flex-1 gap-0.5 relative min-h-[48px]"
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute inset-x-3 top-1 h-[3px] rounded-full bg-brand-gradient" />
                    )}
                    <div
                      className={`relative flex flex-col items-center gap-0.5 transition-all duration-200 ${
                        isActive ? 'text-brand-600 scale-105' : 'text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      <div className="relative">
                        <Icon d={icon} active={isActive} />
                        <Badge count={badges[to] ?? 0} />
                      </div>
                      <span className={`text-[10px] font-semibold tracking-wide ${isActive ? 'text-brand-600' : 'text-gray-400'}`}>
                        {label}
                      </span>
                    </div>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      </div>
    </nav>
  )
}
