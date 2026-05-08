import axios from 'axios';
import { API, STORAGE_KEYS, REFRESH_INTERVALS } from '../constants';

// ─── localStorage caching helpers ────────────────────────────────────────────
function readCache() {
  try {
    const ts = Number(localStorage.getItem(STORAGE_KEYS.NEWS_CACHE_TS) || 0);
    if (Date.now() - ts > REFRESH_INTERVALS.NEWS) return null; // expired
    const raw = localStorage.getItem(STORAGE_KEYS.NEWS_CACHE);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function writeCache(articles) {
  try {
    localStorage.setItem(STORAGE_KEYS.NEWS_CACHE, JSON.stringify(articles));
    localStorage.setItem(STORAGE_KEYS.NEWS_CACHE_TS, String(Date.now()));
  } catch { /* quota exceeded — ignore */ }
}

// ─── Curated fallback – rich articles with images ─────────────────────────────
const CURATED_ARTICLES = [
  {
    id: 'c1', title: 'NASA Selects Axiom Space for Ax-4 Commercial Crew Mission to ISS',
    source: 'NASA.gov', author: 'NASA Public Affairs', category: 'Mission',
    publishedAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400&q=80',
    description: 'NASA has officially selected Axiom Space to conduct the Ax-4 commercial crew mission to the International Space Station, scheduled for late 2026, carrying four astronauts.',
    url: 'https://www.nasa.gov',
  },
  {
    id: 'c2', title: 'SpaceX Dragon CRS-30 Docks with ISS Carrying 6,500 lbs of Supplies',
    source: 'SpaceX', author: 'SpaceX Media', category: 'Logistics',
    publishedAt: new Date(Date.now() - 5 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1517976487492-5750f3195933?w=400&q=80',
    description: 'SpaceX\'s Dragon spacecraft successfully docked with the ISS, delivering science experiments, food, and critical hardware including next-generation CO2 scrubbers.',
    url: 'https://www.spacex.com',
  },
  {
    id: 'c3', title: 'ISS Crew Completes 8-Hour EVA to Upgrade Solar Array Panels',
    source: 'Space.com', author: 'Tariq Malik', category: 'EVA',
    publishedAt: new Date(Date.now() - 24 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?w=400&q=80',
    description: 'Two ISS astronauts conducted an eight-hour spacewalk to complete installation of iROSA solar array panels, boosting power capacity by 30% to support future science modules.',
    url: 'https://www.space.com',
  },
  {
    id: 'c4', title: 'Microgravity Wheat Harvest Marks Milestone for Deep Space Food Systems',
    source: 'ESA', author: 'ESA Communications', category: 'Science',
    publishedAt: new Date(Date.now() - 2 * 24 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1543722530-d2c3201371e7?w=400&q=80',
    description: 'ESA researchers successfully harvested dwarf wheat grown entirely in microgravity aboard the ISS, a significant milestone toward sustainable food production on future Mars missions.',
    url: 'https://www.esa.int',
  },
  {
    id: 'c5', title: 'Russia Confirms ROSS Orbital Station Timeline Following ISS Deorbit Plan',
    source: 'Roscosmos', author: 'Roscosmos Press Office', category: 'Future',
    publishedAt: new Date(Date.now() - 3 * 24 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1502134249126-9f3755a50d78?w=400&q=80',
    description: 'Roscosmos has confirmed its ROSS station will begin deployment in 2028, two years before the planned controlled deorbit of the ISS, ensuring Russia maintains continuous orbital presence.',
    url: 'https://www.roscosmos.ru',
  },
  {
    id: 'c6', title: 'Crew Dragon Endurance Splashes Down After 186-Day ISS Mission',
    source: 'NASA', author: 'Mark Garcia', category: 'Return',
    publishedAt: new Date(Date.now() - 4 * 24 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1454789548928-9efd52dc4031?w=400&q=80',
    description: 'Four astronauts safely returned to Earth aboard SpaceX Crew Dragon Endurance, splashing down off the Florida coast after a 186-day science mission aboard the ISS.',
    url: 'https://www.nasa.gov',
  },
  {
    id: 'c7', title: 'ISS Antibacterial Study Reveals Novel Drug-Resistance Mutation Pathways',
    source: 'Nature Journal', author: 'Dr. Sarah Chen', category: 'Science',
    publishedAt: new Date(Date.now() - 5 * 24 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=400&q=80',
    description: 'Scientists studying bacterial cultures aboard the ISS have identified unique mutation pathways not seen on Earth, with potential implications for developing new antibiotics.',
    url: 'https://www.nature.com',
  },
  {
    id: 'c8', title: 'Axiom Module Successfully Integrated into ISS Node 2 Forward Port',
    source: 'Axiom Space', author: 'Axiom PR', category: 'Infrastructure',
    publishedAt: new Date(Date.now() - 6 * 24 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1614728263952-84ea256f9679?w=400&q=80',
    description: 'Axiom Space\'s Hab1 module was robotically attached to Node 2 Forward port on the ISS, marking the first time a commercial module has been permanently added to the station.',
    url: 'https://www.axiomspace.com',
  },
  {
    id: 'c9', title: 'New ISS Water Recovery System Achieves 98% Recycling Efficiency',
    source: 'NASA Technical', author: 'ISS Program Office', category: 'Technology',
    publishedAt: new Date(Date.now() - 7 * 24 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80',
    description: 'The upgraded Environmental Control and Life Support System water recovery module has achieved 98% water recycling efficiency, a record for closed-loop life support in space.',
    url: 'https://www.nasa.gov',
  },
  {
    id: 'c10', title: 'ISS Cameras Capture Rare Auroral Display Spanning Southern Hemisphere',
    source: 'NASA Earth Observatory', author: 'Adam Voiland', category: 'Earth',
    publishedAt: new Date(Date.now() - 8 * 24 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=400&q=80',
    description: 'Stunning aurora australis footage captured by ISS cameras shows the rare geomagnetic storm extending auroral displays deep into temperate latitudes across Australia and South America.',
    url: 'https://earthobservatory.nasa.gov',
  },
  {
    id: 'c11', title: 'Starship Human Landing System Cleared for ISS Crew Rescue Role',
    source: 'SpaceX / NASA', author: 'Eric Berger', category: 'Launch',
    publishedAt: new Date(Date.now() - 9 * 24 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=400&q=80',
    description: 'Following successful Starship flight tests, NASA has cleared the vehicle as a potential crew rescue vehicle for ISS emergencies, supplementing the existing Soyuz emergency seats.',
    url: 'https://www.spacex.com',
  },
  {
    id: 'c12', title: 'ISS Robot Arm CANADARM2 Celebrates 25 Years of Flawless Service',
    source: 'CSA', author: 'Canadian Space Agency', category: 'Technology',
    publishedAt: new Date(Date.now() - 10 * 24 * 3600000).toISOString(),
    urlToImage: 'https://images.unsplash.com/photo-1614728423169-3f65fd722b7e?w=400&q=80',
    description: 'The Canadian Space Agency celebrates CANADARM2\'s 25th anniversary aboard the ISS. The robotic arm has performed over 1,800 operations including spacewalk support and module berthing.',
    url: 'https://www.asc-csa.gc.ca',
  },
];

export const ALL_NEWS_CATEGORIES = [
  'All', 'Mission', 'Science', 'EVA', 'Launch', 'Crew',
  'Infrastructure', 'Future', 'Logistics', 'Return', 'Technology', 'Earth',
];

export const CATEGORY_COLORS = {
  Mission:        'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
  Science:        'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
  EVA:            'text-violet-400 bg-violet-400/10 border-violet-400/20',
  Launch:         'text-amber-400 bg-amber-400/10 border-amber-400/20',
  Crew:           'text-pink-400 bg-pink-400/10 border-pink-400/20',
  Infrastructure: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  Future:         'text-slate-400 bg-slate-400/10 border-slate-400/20',
  Logistics:      'text-orange-400 bg-orange-400/10 border-orange-400/20',
  Return:         'text-teal-400 bg-teal-400/10 border-teal-400/20',
  Technology:     'text-indigo-400 bg-indigo-400/10 border-indigo-400/20',
  Earth:          'text-green-400 bg-green-400/10 border-green-400/20',
  All:            'text-slate-400 bg-slate-400/10 border-slate-400/20',
};

function categorize(title = '', description = '') {
  const t = (title + ' ' + description).toLowerCase();
  if (t.includes('launch') || t.includes('rocket') || t.includes('liftoff')) return 'Launch';
  if (t.includes('spacewalk') || t.includes('eva') || t.includes('extravehicular')) return 'EVA';
  if (t.includes('science') || t.includes('research') || t.includes('experiment') || t.includes('study')) return 'Science';
  if (t.includes('crew') || t.includes('astronaut') || t.includes('cosmonaut')) return 'Crew';
  if (t.includes('station') || t.includes('module') || t.includes('segment')) return 'Infrastructure';
  if (t.includes('future') || t.includes('plan') || t.includes('2030') || t.includes('deorbit')) return 'Future';
  if (t.includes('supply') || t.includes('cargo') || t.includes('crs') || t.includes('dragon')) return 'Logistics';
  if (t.includes('return') || t.includes('splashdown') || t.includes('landing')) return 'Return';
  if (t.includes('technology') || t.includes('system') || t.includes('upgrade') || t.includes('robot')) return 'Technology';
  if (t.includes('earth') || t.includes('aurora') || t.includes('photo') || t.includes('climate')) return 'Earth';
  return 'Mission';
}

function formatRelTime(isoString) {
  const diff = Date.now() - new Date(isoString).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return 'Just now';
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ─── Main fetch (NewsAPI via proxy → fallback curated) ────────────────────────
export async function fetchSpaceNews(forceRefresh = false) {
  // Try cache first (unless forced)
  if (!forceRefresh) {
    const cached = readCache();
    if (cached) return cached;
  }

  const apiKey = import.meta.env.VITE_NEWS_API_KEY;

  if (apiKey) {
    try {
      // corsproxy.io passes the NewsAPI JSON through directly
      const { data } = await axios.get(API.NEWS(apiKey), { timeout: 12000 });
      const parsed = data;

      if (parsed.status === 'error') {
        throw new Error(parsed.message || 'NewsAPI error');
      }

      const articles = (parsed.articles || [])
        .filter(a => a.title && a.title !== '[Removed]' && a.url)
        .map((a, i) => ({
          id: `live-${i}-${Date.now()}`,
          title: a.title,
          source: a.source?.name || 'Unknown',
          author: a.author || a.source?.name || 'Staff Reporter',
          category: categorize(a.title, a.description),
          publishedAt: a.publishedAt,
          urlToImage: a.urlToImage,
          description: a.description || 'No description available.',
          url: a.url,
          relTime: formatRelTime(a.publishedAt),
        }));

      if (articles.length >= 5) {
        console.info(`[NewsService] Loaded ${articles.length} live articles from NewsAPI`);
        writeCache(articles);
        return articles;
      }
      throw new Error(`Too few articles returned: ${articles.length}`);
    } catch (err) {
      console.warn('[NewsService] NewsAPI failed, using curated fallback:', err.message);
    }
  } else {
    console.info('[NewsService] No VITE_NEWS_API_KEY found, using curated articles');
  }

  // Return enriched curated fallback
  const curated = CURATED_ARTICLES.map(a => ({
    ...a,
    relTime: formatRelTime(a.publishedAt),
  }));
  writeCache(curated);
  return curated;
}
