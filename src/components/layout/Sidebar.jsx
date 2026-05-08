import { motion, AnimatePresence } from 'framer-motion';
import {
  Satellite, Activity, Newspaper, Radio, ChevronLeft, ChevronRight,
  Menu, Sun, Moon, Wifi, WifiOff, Loader2, RefreshCw, ToggleLeft, ToggleRight,
  BarChart2,
} from 'lucide-react';
import { useAppState } from '../../hooks/useDataPolling';
import { PulseRing, Toggle } from '../ui';
import { cn } from '../../utils';
import useStore from '../../store';

const NAV = [
  { id: 'map',    label: 'Live Tracker',  icon: Satellite,  color: 'cyan'    },
  { id: 'charts', label: 'Telemetry',     icon: Activity,   color: 'violet'  },
  { id: 'crew',   label: 'Crew',          icon: Radio,      color: 'amber'   },
  { id: 'news',   label: 'News Intel',    icon: Newspaper,  color: 'emerald' },
];

const COLOR_ACTIVE = {
  cyan:    'text-cyan-400 bg-cyan-400/10 border-cyan-400/25',
  violet:  'text-violet-400 bg-violet-400/10 border-violet-400/25',
  amber:   'text-amber-400 bg-amber-400/10 border-amber-400/25',
  emerald: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25',
};
const COLOR_HOVER = {
  cyan:    'hover:text-cyan-400 hover:bg-cyan-400/5',
  violet:  'hover:text-violet-400 hover:bg-violet-400/5',
  amber:   'hover:text-amber-400 hover:bg-amber-400/5',
  emerald: 'hover:text-emerald-400 hover:bg-emerald-400/5',
};

export function Sidebar() {
  const { sidebarOpen, toggleSidebar, activePanel, setActivePanel, connectionStatus, lastUpdated, autoRefresh, setAutoRefresh } = useAppState();

  const statusCfg = {
    live:         { ring: 'emerald', label: 'LIVE'         },
    simulation:   { ring: 'amber',   label: 'SIMULATION'  },
    reconnecting: { ring: 'cyan',    label: 'RECONNECTING'},
  };
  const st = statusCfg[connectionStatus] || statusCfg.reconnecting;

  return (
    <>
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div className="fixed inset-0 bg-black/40 z-20 lg:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={toggleSidebar} />
        )}
      </AnimatePresence>

      <motion.aside
        className="fixed lg:relative left-0 top-0 h-full z-30 flex flex-col glass-card border-r"
        style={{ borderColor: 'var(--border-subtle)' }}
        animate={{ width: sidebarOpen ? 224 : 62 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 p-3.5 border-b overflow-hidden" style={{ borderColor: 'var(--border-subtle)' }}>
          <motion.div
            className="flex-shrink-0 w-8 h-8 rounded-lg bg-cyan-400/10 border border-cyan-400/25 flex items-center justify-center"
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
          >
            <Satellite className="w-4 h-4 text-cyan-400" />
          </motion.div>
          <AnimatePresence>
            {sidebarOpen && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.18 }}>
                <p className="text-xs font-extrabold text-cyan-400 tracking-widest leading-tight">ISS MISSION</p>
                <p className="text-xs font-mono tracking-widest" style={{ color: 'var(--text-muted)' }}>DASHBOARD</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-2 space-y-0.5 overflow-hidden">
          {sidebarOpen && <p className="px-2 py-2 text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>Navigation</p>}
          {NAV.map(item => {
            const isActive = activePanel === item.id;
            return (
              <motion.button
                key={item.id}
                id={`nav-${item.id}`}
                onClick={() => setActivePanel(item.id)}
                className={cn(
                  'w-full flex items-center gap-3 px-2.5 py-2 rounded-lg border text-sm font-medium transition-all duration-200',
                  isActive
                    ? COLOR_ACTIVE[item.color]
                    : cn('border-transparent', 'text-secondary-var', COLOR_HOVER[item.color]),
                )}
                whileTap={{ scale: 0.95 }}
                title={!sidebarOpen ? item.label : undefined}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                <AnimatePresence>
                  {sidebarOpen && (
                    <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="whitespace-nowrap">
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {isActive && <motion.div layoutId="navDot" className="ml-auto w-1 h-1 rounded-full bg-current flex-shrink-0" />}
              </motion.button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-2.5 space-y-2.5 border-t overflow-hidden" style={{ borderColor: 'var(--border-subtle)' }}>
          {/* Auto-refresh toggle */}
          <AnimatePresence>
            {sidebarOpen && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="flex items-center justify-between px-1">
                <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Auto-Refresh</span>
                <Toggle checked={autoRefresh} onChange={setAutoRefresh} size="sm" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Status */}
          <div className="flex items-center gap-2 px-1">
            <PulseRing color={st.ring} size="sm" />
            <AnimatePresence>
              {sidebarOpen && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 min-w-0">
                  <p className={cn('font-mono font-bold text-xs tracking-wider',
                    connectionStatus === 'live'         ? 'text-emerald-400' :
                    connectionStatus === 'simulation'   ? 'text-amber-400'   :
                                                          'text-cyan-400'
                  )}>{st.label}</p>
                  {lastUpdated && <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{lastUpdated.toLocaleTimeString('en-US', { hour12: false })}</p>}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Collapse */}
          <button
            id="sidebar-collapse"
            onClick={toggleSidebar}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs transition-all duration-200"
            style={{ color: 'var(--text-muted)' }}
          >
            {sidebarOpen ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            <AnimatePresence>
              {sidebarOpen && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>Collapse</motion.span>}
            </AnimatePresence>
          </button>
        </div>
      </motion.aside>
    </>
  );
}

export function TopBar({ onRefreshISS }) {
  const { theme, toggleTheme, connectionStatus, lastUpdated, toggleSidebar } = useAppState();
  const issPosition = useStore(s => s.issPosition);
  const nearestPlace = useStore(s => s.nearestPlace);

  return (
    <header className="flex-shrink-0 h-13 glass-card border-b flex items-center px-4 gap-3 z-10"
      style={{ borderColor: 'var(--border-subtle)', minHeight: '52px' }}>
      <button id="mobile-menu" onClick={toggleSidebar} className="lg:hidden text-muted-var hover:text-primary-var transition-colors">
        <Menu className="w-5 h-5" />
      </button>

      <div className="flex items-center gap-2">
        <Satellite className="w-4 h-4 text-cyan-400" />
        <span className="font-mono text-sm font-extrabold tracking-wide text-primary-var hidden sm:block">ISS INTELLIGENCE HUB</span>
      </div>

      {/* Nearest place */}
      {nearestPlace && (
        <div className="hidden md:flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-white/5 border" style={{ borderColor: 'var(--border-subtle)' }}>
          <span className="text-muted-var">OVER</span>
          <span className="font-mono font-semibold text-amber-400 truncate max-w-[180px]">{nearestPlace}</span>
        </div>
      )}

      <div className="flex-1" />

      {/* Live coords */}
      {issPosition && (
        <div className="hidden lg:flex items-center gap-3 font-mono text-xs">
          <div className="flex items-center gap-1">
            <span className="text-muted-var">LAT</span>
            <span className="text-cyan-400">{issPosition.lat.toFixed(3)}°</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-muted-var">LON</span>
            <span className="text-cyan-400">{issPosition.lng.toFixed(3)}°</span>
          </div>
        </div>
      )}

      {/* Manual refresh */}
      <motion.button
        id="refresh-iss"
        onClick={onRefreshISS}
        className="p-1.5 rounded-lg text-muted-var hover:text-cyan-400 hover:bg-cyan-400/10 transition-all border border-transparent hover:border-cyan-400/20"
        whileTap={{ rotate: 180 }}
        transition={{ duration: 0.3 }}
        title="Refresh ISS data"
      >
        <RefreshCw className="w-3.5 h-3.5" />
      </motion.button>

      {/* Theme toggle */}
      <motion.button
        id="theme-toggle"
        onClick={toggleTheme}
        className="p-1.5 rounded-lg text-muted-var hover:text-amber-400 hover:bg-amber-400/10 transition-all border border-transparent hover:border-amber-400/20"
        whileTap={{ scale: 0.88 }}
        title="Toggle theme"
      >
        {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
      </motion.button>

      {/* Connection pill — LIVE / SIMULATION / RECONNECTING */}
      <motion.div
        key={connectionStatus}
        initial={{ opacity: 0, scale: 0.88 }}
        animate={{ opacity: 1, scale: 1 }}
        className={cn('flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-semibold border',
          connectionStatus === 'live'
            ? 'bg-emerald-400/10 border-emerald-400/25 text-emerald-400'
            : connectionStatus === 'simulation'
              ? 'bg-amber-400/10 border-amber-400/25 text-amber-400'
              : 'bg-cyan-400/10 border-cyan-400/25 text-cyan-400',
        )}
      >
        <span className={cn('w-1.5 h-1.5 rounded-full animate-pulse',
          connectionStatus === 'live'       ? 'bg-emerald-400' :
          connectionStatus === 'simulation' ? 'bg-amber-400'   : 'bg-cyan-400'
        )} />
        <span className="hidden sm:block">
          {connectionStatus === 'live' ? 'LIVE' : connectionStatus === 'simulation' ? 'SIMULATION' : 'RECONNECTING'}
        </span>
      </motion.div>
    </header>
  );
}
