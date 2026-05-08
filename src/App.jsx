import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sidebar, TopBar } from './components/layout/Sidebar';
import { ISSMap } from './components/iss/ISSMap';
import { ISSCrew } from './components/iss/ISSCrew';
import { ISSStatsBar, ISSVisibilityBadge } from './components/iss/ISSStatsBar';
import { TelemetryCharts } from './components/charts/TelemetryCharts';
import { NewsFeed } from './components/news/NewsFeed';
import { Chatbot } from './components/chat/Chatbot';
import { ToastContainer } from './components/ui';
import { useDataPolling, useAppState } from './hooks/useDataPolling';
import useStore from './store';

const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: -6 },
};

function MainContent({ onRefreshISS, onRefreshNews }) {
  const { activePanel } = useAppState();

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <TopBar onRefreshISS={onRefreshISS} />

      <main className="flex-1 overflow-y-auto p-4 space-y-4 grid-bg relative">
        {/* Radial ambient glow */}
        <div className="pointer-events-none fixed inset-0 z-0"
          style={{ background: 'radial-gradient(ellipse 80% 55% at 50% -10%, rgba(34,211,238,0.055) 0%, transparent 60%)' }} />

        <AnimatePresence mode="wait">
          {/* ─ Live Tracker ──────────────────────────────────────────────── */}
          {activePanel === 'map' && (
            <motion.div key="map" variants={pageVariants} initial="initial" animate="animate" exit="exit"
              transition={{ duration: 0.28 }} className="space-y-4 relative z-10">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h1 className="text-lg font-extrabold text-primary-var">Live ISS Tracker</h1>
                  <p className="text-xs text-muted-var mt-0.5">Real-time orbital position · auto-refreshes every 15 s</p>
                </div>
                <ISSVisibilityBadge />
              </div>
              <ISSStatsBar />
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4" style={{ minHeight: 520 }}>
                <div className="xl:col-span-2 flex flex-col" style={{ minHeight: 480 }}>
                  <ISSMap />
                </div>
                <div className="xl:col-span-1 flex flex-col" style={{ minHeight: 480 }}>
                  <ISSCrew />
                </div>
              </div>
            </motion.div>
          )}

          {/* ─ Telemetry ─────────────────────────────────────────────────── */}
          {activePanel === 'charts' && (
            <motion.div key="charts" variants={pageVariants} initial="initial" animate="animate" exit="exit"
              transition={{ duration: 0.28 }} className="relative z-10">
              <div className="mb-4">
                <h1 className="text-lg font-extrabold text-primary-var">Telemetry Dashboard</h1>
                <p className="text-xs text-muted-var mt-0.5">Live speed (Haversine), altitude charts & news distribution</p>
              </div>
              <TelemetryCharts />
            </motion.div>
          )}

          {/* ─ Crew ──────────────────────────────────────────────────────── */}
          {activePanel === 'crew' && (
            <motion.div key="crew" variants={pageVariants} initial="initial" animate="animate" exit="exit"
              transition={{ duration: 0.28 }} className="relative z-10">
              <div className="mb-4">
                <h1 className="text-lg font-extrabold text-primary-var">Crew Manifest</h1>
                <p className="text-xs text-muted-var mt-0.5">Active ISS crew members, roles, and mission duration</p>
              </div>
              <div className="max-w-2xl">
                <ISSCrew />
              </div>
            </motion.div>
          )}

          {/* ─ News ──────────────────────────────────────────────────────── */}
          {activePanel === 'news' && (
            <motion.div key="news" variants={pageVariants} initial="initial" animate="animate" exit="exit"
              transition={{ duration: 0.28 }} className="relative z-10"
              style={{ minHeight: 'calc(100vh - 180px)' }}>
              <div className="mb-4">
                <h1 className="text-lg font-extrabold text-primary-var">Space Intelligence</h1>
                <p className="text-xs text-muted-var mt-0.5">Latest ISS &amp; space news · 15-min localStorage cache</p>
              </div>
              <div style={{ height: 'calc(100vh - 200px)' }}>
                <NewsFeed onRefresh={onRefreshNews} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default function App() {
  const theme = useStore(s => s.theme);

  // Apply theme to <html> on mount
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  // Start polling + get manual refresh callbacks
  const { manualRefreshISS, manualRefreshNews } = useDataPolling();

  return (
    <div className="flex h-screen w-screen overflow-hidden" style={{ background: 'var(--bg-base)' }}>
      <Sidebar />
      <MainContent onRefreshISS={manualRefreshISS} onRefreshNews={manualRefreshNews} />
      <Chatbot />
      <ToastContainer />
    </div>
  );
}
