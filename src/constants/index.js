// ─── API endpoints ────────────────────────────────────────────────────────────
export const API = {
  ISS_POSITION: 'https://api.wheretheiss.at/v1/satellites/25544',
  ISS_TLE: 'https://api.wheretheiss.at/v1/satellites/25544/tles',
  ASTROS: 'https://corsproxy.io/?http://api.open-notify.org/astros.json',
  ASTROS_FALLBACK: 'https://corsproxy.io/?https://corsproxy.io/?http://api.open-notify.org/astros.json',
  // NewsAPI via corsproxy.io (faster than allorigins, handles CORS for browser clients)
  NEWS: (key, q = 'ISS OR "space station" OR NASA OR SpaceX') => {
    const target = `https://newsapi.org/v2/everything?q=${encodeURIComponent(q)}&language=en&pageSize=20&sortBy=publishedAt&apiKey=${key}`;
    return `https://corsproxy.io/?${encodeURIComponent(target)}`;
  },
  // Direct GNews API (CORS-friendly, same key format) — used if NewsAPI CORS fails
  GNEWS: (key, q = 'ISS space station NASA') =>
    `https://gnews.io/api/v4/search?q=${encodeURIComponent(q)}&lang=en&max=20&token=${key}`,
  // Geocoding for nearest place (reverse geocode)
  GEO: (lat, lng) =>
    `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
  // HuggingFace Serverless Inference API (has CORS support unlike the legacy endpoint)
  HF_INFERENCE: 'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2/v1/chat/completions',
};

// ─── Refresh intervals ────────────────────────────────────────────────────────
export const REFRESH_INTERVALS = {
  ISS_POSITION: 25000,        // 25 seconds — rate-limit safe + assignment compliant (≥20s)
  CREW: 10 * 60 * 1000,       // 10 minutes
  NEWS: 15 * 60 * 1000,       // 15 minutes
};

// ─── Map config ───────────────────────────────────────────────────────────────
export const MAP_CONFIG = {
  DEFAULT_ZOOM: 3,
  TILE_DARK: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  TILE_LIGHT: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
  ISS_TRAIL_LENGTH: 15,         // last 15 positions (assignment requirement)
  ISS_SPEED_HISTORY: 30,        // points for speed chart
};

// ─── Chart colours ────────────────────────────────────────────────────────────
export const CHART_COLORS = {
  cyan:    '#22d3ee',
  violet:  '#a78bfa',
  amber:   '#fbbf24',
  emerald: '#34d399',
  pink:    '#f472b6',
  blue:    '#60a5fa',
  orange:  '#fb923c',
  rose:    '#fb7185',
};

// ─── News categories ──────────────────────────────────────────────────────────
export const NEWS_SORT_OPTIONS = [
  { value: 'date', label: 'Newest First' },
  { value: 'date_asc', label: 'Oldest First' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'source', label: 'By Source' },
];

// ─── Chatbot ──────────────────────────────────────────────────────────────────
export const CHATBOT = {
  MAX_HISTORY: 30,
  STORAGE_KEY: 'iss_chat_history',
  SYSTEM_PROMPT: `You are an ISS Mission Intelligence Assistant embedded in a real-time ISS dashboard.
You ONLY answer questions about:
- The International Space Station (ISS): its position, speed, altitude, orbit, crew, visibility
- Space news shown on this dashboard
- Space exploration facts directly related to ISS

If a user asks ANYTHING unrelated to the ISS, space station data, or space news on this dashboard,
you MUST respond with EXACTLY: "I only know dashboard data."

Keep answers concise and factual. Always refer to live data when available.`,
};

// ─── localStorage keys ────────────────────────────────────────────────────────
export const STORAGE_KEYS = {
  NEWS_CACHE: 'iss_news_cache',
  NEWS_CACHE_TS: 'iss_news_cache_ts',
  THEME: 'iss_theme',
  AUTO_REFRESH: 'iss_auto_refresh',
};

// ─── Telemetry thresholds ─────────────────────────────────────────────────────
export const THRESHOLDS = {
  altitude: { min: 390, max: 430 },
  velocity: { min: 7.5, max: 7.9 },
};
