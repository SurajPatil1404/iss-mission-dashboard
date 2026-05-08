import { create } from 'zustand';
import { MAP_CONFIG, STORAGE_KEYS, CHATBOT } from '../constants';
import { calcSpeedKms } from '../services/issService';

// ─── localStorage helpers ─────────────────────────────────────────────────────
function loadTheme() {
  try { return localStorage.getItem(STORAGE_KEYS.THEME) || 'dark'; } catch { return 'dark'; }
}
function loadChatHistory() {
  try {
    const raw = localStorage.getItem(CHATBOT.STORAGE_KEY);
    return raw ? JSON.parse(raw).slice(-CHATBOT.MAX_HISTORY) : [];
  } catch { return []; }
}
function loadAutoRefresh() {
  try { return localStorage.getItem(STORAGE_KEYS.AUTO_REFRESH) !== 'false'; } catch { return true; }
}

const useStore = create((set, get) => ({

  // ── ISS ──────────────────────────────────────────────────────────────────────
  issPosition:    null,
  issTrail:       [],     // last 15 [{lat,lng,timestamp,speed,simulated}]
  issCrew:        { total: 0, crew: [] },
  telemetryHistory: [],
  issError:       null,
  issLoading:     true,
  nearestPlace:   null,
  autoRefresh:    loadAutoRefresh(),
  lastUpdated:    null,

  // 'live' | 'simulation' | 'reconnecting' — replaces old 'online'/'offline'
  connectionStatus: 'reconnecting',

  // ── Simulation ───────────────────────────────────────────────────────────────
  isSimulating:       false,   // true when using simulated orbit data
  simulationSeedPos:  null,    // last real API position used as sim seed
  apiErrorCount:      0,       // consecutive API failures (suppresses repeat toasts)

  // ── News ─────────────────────────────────────────────────────────────────────
  news:       [],
  newsLoading: true,
  newsError:  null,
  newsFilter: 'All',
  newsSearch: '',
  newsSort:   'date',

  // ── UI ───────────────────────────────────────────────────────────────────────
  theme:       loadTheme(),
  sidebarOpen: true,
  activePanel: 'map',
  toasts:      [],

  // ── Chatbot ──────────────────────────────────────────────────────────────────
  chatOpen:      false,
  chatMessages:  loadChatHistory(),
  chatLoading:   false,

  // ─── ISS Actions ─────────────────────────────────────────────────────────────

  /** Called on every successful real-API OR simulated tick */
  updateISSPosition: (position) => {
    const trail = get().issTrail;
    const prev  = trail.length > 0 ? trail[trail.length - 1] : null;

    // Speed: Haversine if we have a prev point, else fall back to API velocity
    const speedKms =
      calcSpeedKms(prev, position) ??
      (position.speedKms ?? (position.velocity / 3600));

    const newEntry = {
      lat: position.lat,
      lng: position.lng,
      timestamp: position.timestamp,
      speed: speedKms,
      simulated: !!position.simulated,
    };
    const newTrail = [...trail, newEntry].slice(-MAP_CONFIG.ISS_TRAIL_LENGTH);

    const timeLabel = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    });

    set((state) => ({
      issPosition:  { ...position, speedKms },
      issTrail:     newTrail,
      issError:     null,
      issLoading:   false,
      lastUpdated:  new Date(),
      connectionStatus: position.simulated ? 'simulation' : 'live',
      isSimulating: !!position.simulated,
      apiErrorCount: position.simulated ? state.apiErrorCount : 0,
      // Update sim seed when we get a real position
      simulationSeedPos: position.simulated ? state.simulationSeedPos : position,
      telemetryHistory: [
        ...state.telemetryHistory.slice(-MAP_CONFIG.ISS_SPEED_HISTORY - 1),
        {
          time:     timeLabel,
          speed:    Number(speedKms.toFixed(4)),
          altitude: Number(position.altitude.toFixed(1)),
        },
      ],
    }));
  },

  /** Called when the real API fails — transitions to RECONNECTING (not blank) */
  setISSError: (err) => {
    const { issPosition, simulationSeedPos, apiErrorCount } = get();
    set({
      issError:     err,
      issLoading:   false,
      connectionStatus: issPosition ? 'reconnecting' : 'reconnecting',
      apiErrorCount: apiErrorCount + 1,
      // Keep simulationSeedPos from last real fetch so simulator can use it
    });
  },

  setISSLoading:        (v)     => set({ issLoading: v }),
  updateCrew:           (data)  => set({ issCrew: data }),
  setNearestPlace:      (place) => set({ nearestPlace: place }),
  initTelemetryHistory: (h)     => set({ telemetryHistory: h }),

  setAutoRefresh: (v) => {
    try { localStorage.setItem(STORAGE_KEYS.AUTO_REFRESH, String(v)); } catch {}
    set({ autoRefresh: v });
  },

  // ─── News ─────────────────────────────────────────────────────────────────────
  updateNews:     (articles) => set({ news: articles, newsLoading: false, newsError: null }),
  setNewsError:   (err)      => set({ newsError: err, newsLoading: false }),
  setNewsFilter:  (f)        => set({ newsFilter: f }),
  setNewsSearch:  (s)        => set({ newsSearch: s }),
  setNewsSort:    (s)        => set({ newsSort: s }),
  setNewsLoading: (v)        => set({ newsLoading: v }),

  // ─── Theme ────────────────────────────────────────────────────────────────────
  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(STORAGE_KEYS.THEME, next); } catch {}
    set({ theme: next });
    document.documentElement.classList.toggle('dark',  next === 'dark');
    document.documentElement.classList.toggle('light', next === 'light');
  },

  // ─── UI ───────────────────────────────────────────────────────────────────────
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setActivePanel: (p) => set({ activePanel: p }),

  // ─── Toasts (deduplicated) ────────────────────────────────────────────────────
  addToast: (type, message) => {
    const existing = get().toasts;
    // Suppress duplicate toasts that are already visible
    if (existing.some(t => t.message === message)) return;
    const id = Date.now() + Math.random();
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, type, message }] }));
    setTimeout(() => get().removeToast(id), 5000);
  },
  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter(t => t.id !== id) })),

  // ─── Chatbot ──────────────────────────────────────────────────────────────────
  toggleChat:      () => set((s) => ({ chatOpen: !s.chatOpen })),
  setChatLoading:  (v) => set({ chatLoading: v }),

  addChatMessage: (role, content) => {
    set((s) => {
      const updated = [...s.chatMessages, { role, content, id: Date.now() }]
        .slice(-CHATBOT.MAX_HISTORY);
      try { localStorage.setItem(CHATBOT.STORAGE_KEY, JSON.stringify(updated)); } catch {}
      return { chatMessages: updated };
    });
  },

  clearChat: () => {
    try { localStorage.removeItem(CHATBOT.STORAGE_KEY); } catch {}
    set({ chatMessages: [] });
  },
}));

export default useStore;
