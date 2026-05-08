import { motion } from 'framer-motion';
import {
  ResponsiveContainer, LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Activity, Zap, TrendingUp, Gauge, ArrowUp, ArrowDown, Cpu } from 'lucide-react';
import { useTelemetry, useISSPosition } from '../../hooks/useDataPolling';
import { useNews } from '../../hooks/useDataPolling';
import { GlassCard, CardHeader, StatCard, Skeleton } from '../ui';
import { formatValue, cn } from '../../utils';
import { CHART_COLORS } from '../../constants';
import { CATEGORY_COLORS } from '../../services/newsService';

// ─── Custom tooltip ───────────────────────────────────────────────────────────
function Tip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-3 py-2 rounded-xl border text-xs font-mono" style={{ borderColor: 'var(--border-active)' }}>
      <p className="text-muted-var mb-1">{label}</p>
      {payload.map((e, i) => (
        <p key={i} style={{ color: e.color }}>{e.name}: <b>{typeof e.value === 'number' ? e.value.toFixed(4) : e.value}</b></p>
      ))}
    </div>
  );
}

// ─── Speed Chart ──────────────────────────────────────────────────────────────
function SpeedChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={165}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="speedGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor={CHART_COLORS.violet} stopOpacity={0.35} />
            <stop offset="95%" stopColor={CHART_COLORS.violet} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 6" stroke="rgba(255,255,255,0.04)" />
        <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis domain={['auto', 'auto']} tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} tickFormatter={v => v.toFixed(3)} />
        <Tooltip content={<Tip />} />
        <Area type="monotoneX" dataKey="speed" stroke={CHART_COLORS.violet} strokeWidth={2}
          fill="url(#speedGrad)" dot={false} activeDot={{ r: 4, fill: CHART_COLORS.violet }}
          name="Speed (km/s)" isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

// ─── Altitude Chart ───────────────────────────────────────────────────────────
function AltChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={165}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="altGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor={CHART_COLORS.cyan} stopOpacity={0.35} />
            <stop offset="95%" stopColor={CHART_COLORS.cyan} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 6" stroke="rgba(255,255,255,0.04)" />
        <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis domain={['auto', 'auto']} tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} tickFormatter={v => v.toFixed(1)} />
        <Tooltip content={<Tip />} />
        <Area type="monotoneX" dataKey="altitude" stroke={CHART_COLORS.cyan} strokeWidth={2}
          fill="url(#altGrad)" dot={false} activeDot={{ r: 4, fill: CHART_COLORS.cyan }}
          name="Alt (km)" isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

// ─── News distribution donut ──────────────────────────────────────────────────
const PIE_COLORS = [
  CHART_COLORS.cyan, CHART_COLORS.violet, CHART_COLORS.amber,
  CHART_COLORS.emerald, CHART_COLORS.pink, CHART_COLORS.blue,
  CHART_COLORS.orange, CHART_COLORS.rose,
];

function NewsDonut({ news }) {
  // Count by category
  const counts = {};
  news.forEach(a => { counts[a.category] = (counts[a.category] || 0) + 1; });
  const data = Object.entries(counts).map(([name, value]) => ({ name, value }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data} cx="50%" cy="50%" innerRadius={58} outerRadius={85}
          paddingAngle={3} dataKey="value" nameKey="name"
          isAnimationActive
        >
          {data.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} strokeWidth={0} />)}
        </Pie>
        <Tooltip formatter={(v, name) => [`${v} articles`, name]}
          contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-active)', borderRadius: 8, fontSize: 12 }} />
        <Legend iconType="circle" iconSize={8}
          formatter={(v) => <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{v}</span>} />
      </PieChart>
    </ResponsiveContainer>
  );
}

// ─── System health bars ────────────────────────────────────────────────────────
const SYSTEMS = [
  { name: 'Life Support',   pct: 98, color: 'emerald' },
  { name: 'Power Arrays',   pct: 94, color: 'cyan'    },
  { name: 'Comms Array',    pct: 87, color: 'violet'  },
  { name: 'Thermal Control',pct: 91, color: 'amber'   },
  { name: 'Propulsion',     pct: 100,color: 'emerald' },
];

// ─── Main export ──────────────────────────────────────────────────────────────
export function TelemetryCharts() {
  const { telemetryHistory } = useTelemetry();
  const { issPosition } = useISSPosition();
  const { news } = useNews();

  const latest = telemetryHistory[telemetryHistory.length - 1];
  const prev   = telemetryHistory[telemetryHistory.length - 2];
  const speedDelta = latest && prev ? latest.speed - prev.speed : 0;
  const altDelta   = latest && prev ? latest.altitude - prev.altitude : 0;

  const loading = telemetryHistory.length < 2;

  return (
    <div id="telemetry-panel" className="space-y-4">
      {/* Quick stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Orbital Speed" value={issPosition ? formatValue(issPosition.speedKms ?? (issPosition.velocity / 3600), 3) : '--'} unit="km/s" icon={Zap} color="violet" delta={speedDelta} />
        <StatCard label="Altitude"  value={issPosition ? formatValue(issPosition.altitude, 1) : '--'} unit="km" icon={TrendingUp} color="cyan" delta={altDelta} />
        <StatCard label="Latitude"  value={issPosition ? formatValue(issPosition.lat, 3) : '--'} unit="°" icon={Gauge} color="amber" />
        <StatCard label="Longitude" value={issPosition ? formatValue(issPosition.lng, 3) : '--'} unit="°" icon={Activity} color="emerald" />
      </div>

      {/* Speed chart (Haversine-calculated) */}
      <GlassCard delay={0.08}>
        <CardHeader title="Orbital Speed (Haversine)" subtitle="km/s computed from position delta" icon={Zap} accent="violet">
          {speedDelta !== 0 && (
            <span className={cn('flex items-center gap-1 text-xs font-mono', speedDelta >= 0 ? 'text-emerald-400' : 'text-red-400')}>
              {speedDelta >= 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
              {Math.abs(speedDelta).toFixed(5)}
            </span>
          )}
        </CardHeader>
        <div className="p-4">{loading ? <Skeleton className="h-40 w-full" /> : <SpeedChart data={telemetryHistory} />}</div>
      </GlassCard>

      {/* Altitude chart */}
      <GlassCard delay={0.12}>
        <CardHeader title="Altitude History" subtitle="km above Earth surface" icon={TrendingUp} accent="cyan" />
        <div className="p-4">{loading ? <Skeleton className="h-40 w-full" /> : <AltChart data={telemetryHistory} />}</div>
      </GlassCard>

      {/* News distribution donut */}
      {news.length > 0 && (
        <GlassCard delay={0.16}>
          <CardHeader title="News Distribution" subtitle="Articles by category" icon={Activity} accent="emerald" />
          <div className="px-4 pb-4"><NewsDonut news={news} /></div>
        </GlassCard>
      )}

      {/* System health */}
      <GlassCard delay={0.2}>
        <CardHeader title="System Health" subtitle="ISS subsystem status" icon={Cpu} accent="amber" />
        <div className="p-4 space-y-3">
          {SYSTEMS.map((sys, i) => (
            <motion.div key={sys.name} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.07 + 0.2 }}>
              <div className="flex justify-between text-xs mb-1">
                <span style={{ color: 'var(--text-secondary)' }}>{sys.name}</span>
                <span className={cn('font-mono font-bold',
                  sys.pct >= 95 ? 'text-emerald-400' : sys.pct >= 85 ? 'text-amber-400' : 'text-red-400'
                )}>{sys.pct}%</span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                <motion.div
                  className={cn('h-full rounded-full',
                    sys.color === 'emerald' ? 'bg-emerald-400' : sys.color === 'cyan' ? 'bg-cyan-400' :
                      sys.color === 'violet' ? 'bg-violet-400' : 'bg-amber-400'
                  )}
                  initial={{ width: 0 }}
                  animate={{ width: `${sys.pct}%` }}
                  transition={{ duration: 0.9, delay: i * 0.1 + 0.3, ease: 'easeOut' }}
                  style={{ boxShadow: '0 0 6px currentColor' }}
                />
              </div>
            </motion.div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
