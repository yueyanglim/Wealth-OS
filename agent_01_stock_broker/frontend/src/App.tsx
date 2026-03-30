import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useSetupStatus } from './hooks'
import BottomNav from './components/layout/BottomNav'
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

  // Hide bottom nav on setup and trade pages
  const hideNav =
    location.pathname.startsWith('/setup') || location.pathname.startsWith('/trade')

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  // Redirect to setup if not completed (but allow /setup route)
  const needsSetup = setupStatus && !setupStatus.setup_completed
  if (needsSetup && !location.pathname.startsWith('/setup')) {
    return <Navigate to="/setup" replace />
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <main className={`flex-1 ${hideNav ? '' : 'pb-16'}`}>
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
      {!hideNav && <BottomNav />}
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
