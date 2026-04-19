import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useSetupStatus } from './hooks'
import BottomNav from './components/layout/BottomNav'
import TopBar from './components/layout/TopBar'
import Home from './pages/Home'
import Ideas from './pages/Ideas'
import Planner from './pages/Planner'
import Portfolio from './pages/Portfolio'
import Setup from './pages/Setup'
import Trade from './pages/Trade'
import Watchlist from './pages/Watchlist'

function AppRoutes() {
  const location = useLocation()
  const { data: setupStatus, isLoading } = useSetupStatus()

  const hideShell =
    location.pathname.startsWith('/setup') || location.pathname.startsWith('/trade')

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <div className="relative w-12 h-12">
            <div className="absolute inset-0 rounded-full border-4 border-brand-200" />
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-brand-600 animate-spin" />
          </div>
          <p className="text-gray-500 text-sm font-medium">Loading Wealth OS…</p>
        </div>
      </div>
    )
  }

  const needsSetup = setupStatus && !setupStatus.setup_completed
  if (needsSetup && !location.pathname.startsWith('/setup')) {
    return <Navigate to="/setup" replace />
  }

  return (
    <div className="flex flex-col min-h-screen">
      {!hideShell && <TopBar />}
      <main className={`flex-1 ${hideShell ? '' : 'pb-24 pt-2'}`}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/ideas" element={<Ideas />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/watchlist" element={<Watchlist />} />
          <Route path="/planner" element={<Planner />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/trade/:ticker" element={<Trade />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!hideShell && <BottomNav />}
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
