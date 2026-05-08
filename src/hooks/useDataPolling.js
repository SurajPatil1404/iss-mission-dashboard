import { useEffect, useRef, useCallback, useMemo } from 'react';
import useStore from '../store';
import {
  fetchISSPosition, fetchISSCrew, generateTelemetryHistory,
  fetchNearestPlace, simulateISSPosition,
} from '../services/issService';
import { fetchSpaceNews } from '../services/newsService';
import { REFRESH_INTERVALS } from '../constants';

const SIM_TICK_MS = 5000; // simulation advances every 5 s

// ─── Master polling hook ──────────────────────────────────────────────────────
export function useDataPolling() {
  // Only subscribe to primitive values — actions are read via getState() to avoid
  // reference-identity churn that would bust useCallback/useEffect deps.
  const autoRefresh = useStore(s => s.autoRefresh);

  const lastRealPosRef  = useRef(null);
  const lastSimTimeRef  = useRef(null);
  const apiIntervalRef  = useRef(null);
  const simIntervalRef  = useRef(null);
  const crewIntervalRef = useRef(null);
  const newsIntervalRef = useRef(null);
  const geoTimeoutRef   = useRef(null);

  // ─── Poll real API ─────────────────────────────────────────────────────────
  const pollPosition = useCallback(async () => {
    const { updateISSPosition, setISSError, setNearestPlace, addToast } = useStore.getState();
    try {
      const pos = await fetchISSPosition();
      lastRealPosRef.current = pos;
      lastSimTimeRef.current = Date.now();
      updateISSPosition(pos);

      clearTimeout(geoTimeoutRef.current);
      geoTimeoutRef.current = setTimeout(async () => {
        const place = await fetchNearestPlace(pos.lat, pos.lng);
        setNearestPlace(place);
      }, 1500);
    } catch (err) {
      if (err.message === 'RATE_LIMIT') return;

      setISSError(err.message || 'ISS API unavailable');

      const { apiErrorCount } = useStore.getState();
      if (apiErrorCount <= 1) {
        addToast('info', '🛰 Switching to orbital simulation — reconnecting…');
      }

      // Bootstrap a plausible position if we have no seed yet
      if (!lastRealPosRef.current) {
        const fallback = {
          lat: 28.5 + (Math.random() - 0.5) * 20,
          lng: -80 + Math.random() * 360,
          altitude: 408.3,
          velocity: 27580,
          visibility: 'daylight',
          timestamp: Math.floor(Date.now() / 1000),
          footprint: 4500,
          simulated: true,
        };
        lastRealPosRef.current = fallback;
        lastSimTimeRef.current = Date.now();
        updateISSPosition(fallback);
      }
    }
  }, []); // stable — reads store via getState()

  const pollCrew = useCallback(async () => {
    try {
      useStore.getState().updateCrew(await fetchISSCrew());
    } catch { /* fetchISSCrew already has its own fallback */ }
  }, []);

  const pollNews = useCallback(async (force = false) => {
    try {
      useStore.getState().updateNews(await fetchSpaceNews(force));
    } catch (err) {
      const { setNewsError, addToast } = useStore.getState();
      setNewsError(err.message || 'News fetch failed');
      addToast('error', 'News refresh failed');
    }
  }, []);

  // ─── Setup intervals on mount ──────────────────────────────────────────────
  useEffect(() => {
    useStore.getState().initTelemetryHistory(generateTelemetryHistory(20));

    pollPosition();
    pollCrew();
    pollNews();

    if (autoRefresh) {
      // Real API — every 25 s
      apiIntervalRef.current = setInterval(pollPosition, REFRESH_INTERVALS.ISS_POSITION);

      // Simulation tick — every 5 s
      // Inline so we always read the freshest ref values; no stale closure risk.
      simIntervalRef.current = setInterval(() => {
        const seed = lastRealPosRef.current;
        if (!seed) return;
        const { connectionStatus, updateISSPosition } = useStore.getState();
        if (connectionStatus === 'live') return; // real data is flowing — skip
        const elapsedSec = (Date.now() - (lastSimTimeRef.current ?? Date.now())) / 1000;
        updateISSPosition(simulateISSPosition(seed, elapsedSec));
      }, SIM_TICK_MS);

      crewIntervalRef.current = setInterval(pollCrew, REFRESH_INTERVALS.CREW);
      newsIntervalRef.current = setInterval(() => pollNews(false), REFRESH_INTERVALS.NEWS);
    }

    return () => {
      clearInterval(apiIntervalRef.current);
      clearInterval(simIntervalRef.current);
      clearInterval(crewIntervalRef.current);
      clearInterval(newsIntervalRef.current);
      clearTimeout(geoTimeoutRef.current);
    };
  // autoRefresh is the only external dep that should restart the effect
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh]);

  // ─── Manual controls ───────────────────────────────────────────────────────
  const manualRefreshISS = useCallback(async () => {
    useStore.getState().setISSLoading(true);
    await pollPosition();
    const { connectionStatus, addToast } = useStore.getState();
    if (connectionStatus === 'live') {
      addToast('success', '✅ ISS data refreshed from live API');
    } else {
      addToast('info', '🛰 Simulation active — live API still reconnecting');
    }
  }, [pollPosition]);

  const manualRefreshNews = useCallback(async () => {
    useStore.getState().setNewsLoading(true);
    await pollNews(true);
    useStore.getState().addToast('success', 'News refreshed from source');
  }, [pollNews]);

  return { manualRefreshISS, manualRefreshNews };
}

// ─── Granular read-only selectors ─────────────────────────────────────────────
export function useISSPosition() {
  const issPosition   = useStore(s => s.issPosition);
  const issTrail      = useStore(s => s.issTrail);
  const issLoading    = useStore(s => s.issLoading);
  const issError      = useStore(s => s.issError);
  const nearestPlace  = useStore(s => s.nearestPlace);
  const isSimulating  = useStore(s => s.isSimulating);
  return { issPosition, issTrail, issLoading, issError, nearestPlace, isSimulating };
}

export function useISSCrew() {
  const issCrew = useStore(s => s.issCrew);
  return { issCrew };
}

export function useTelemetry() {
  const telemetryHistory = useStore(s => s.telemetryHistory);
  return { telemetryHistory };
}

export function useNews() {
  const news        = useStore(s => s.news);
  const newsLoading = useStore(s => s.newsLoading);
  const newsError   = useStore(s => s.newsError);
  const newsFilter  = useStore(s => s.newsFilter);
  const newsSearch  = useStore(s => s.newsSearch);
  const newsSort    = useStore(s => s.newsSort);
  const setNewsFilter = useStore(s => s.setNewsFilter);
  const setNewsSearch = useStore(s => s.setNewsSearch);
  const setNewsSort   = useStore(s => s.setNewsSort);

  const filteredNews = useMemo(() => {
    let filtered = news.filter(item => {
      const matchFilter = newsFilter === 'All' || item.category === newsFilter;
      const matchSearch = !newsSearch ||
        item.title.toLowerCase().includes(newsSearch.toLowerCase()) ||
        (item.description || '').toLowerCase().includes(newsSearch.toLowerCase()) ||
        (item.source || '').toLowerCase().includes(newsSearch.toLowerCase());
      return matchFilter && matchSearch;
    });
    return [...filtered].sort((a, b) => {
      if (newsSort === 'date')     return new Date(b.publishedAt) - new Date(a.publishedAt);
      if (newsSort === 'date_asc') return new Date(a.publishedAt) - new Date(b.publishedAt);
      if (newsSort === 'title')    return a.title.localeCompare(b.title);
      if (newsSort === 'source')   return (a.source || '').localeCompare(b.source || '');
      return 0;
    });
  }, [news, newsFilter, newsSearch, newsSort]);

  return { news, filteredNews, newsLoading, newsError, newsFilter, newsSearch, newsSort, setNewsFilter, setNewsSearch, setNewsSort };
}

export function useAppState() {
  const theme            = useStore(s => s.theme);
  const toggleTheme      = useStore(s => s.toggleTheme);
  const sidebarOpen      = useStore(s => s.sidebarOpen);
  const toggleSidebar    = useStore(s => s.toggleSidebar);
  const activePanel      = useStore(s => s.activePanel);
  const setActivePanel   = useStore(s => s.setActivePanel);
  const lastUpdated      = useStore(s => s.lastUpdated);
  const connectionStatus = useStore(s => s.connectionStatus);
  const autoRefresh      = useStore(s => s.autoRefresh);
  const setAutoRefresh   = useStore(s => s.setAutoRefresh);
  const isSimulating     = useStore(s => s.isSimulating);
  return { theme, toggleTheme, sidebarOpen, toggleSidebar, activePanel, setActivePanel, lastUpdated, connectionStatus, autoRefresh, setAutoRefresh, isSimulating };
}

export function useToasts() {
  const toasts      = useStore(s => s.toasts);
  const addToast    = useStore(s => s.addToast);
  const removeToast = useStore(s => s.removeToast);
  return { toasts, addToast, removeToast };
}

export function useChat() {
  const chatOpen       = useStore(s => s.chatOpen);
  const chatMessages   = useStore(s => s.chatMessages);
  const chatLoading    = useStore(s => s.chatLoading);
  const toggleChat     = useStore(s => s.toggleChat);
  const addChatMessage = useStore(s => s.addChatMessage);
  const clearChat      = useStore(s => s.clearChat);
  const setChatLoading = useStore(s => s.setChatLoading);
  return { chatOpen, chatMessages, chatLoading, toggleChat, addChatMessage, clearChat, setChatLoading };
}
