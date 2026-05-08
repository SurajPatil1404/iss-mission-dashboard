import { motion } from 'framer-motion';
import { Zap, TrendingUp, Globe2, Footprints, Sun, Moon, MapPin } from 'lucide-react';
import { useISSPosition } from '../../hooks/useDataPolling';
import { StatCard, Skeleton } from '../ui';
import { formatValue, cn } from '../../utils';
import useStore from '../../store';

export function ISSStatsBar() {
  const { issPosition, issLoading, nearestPlace } = useISSPosition();

  if (issLoading && !issPosition) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
      </div>
    );
  }

  const stats = issPosition ? [
    { label: 'Speed',      value: formatValue(issPosition.speedKms ?? issPosition.velocity / 3600, 3), unit: 'km/s', icon: Zap,        color: 'violet' },
    { label: 'Altitude',   value: formatValue(issPosition.altitude, 1),  unit: 'km',  icon: TrendingUp, color: 'cyan'   },
    { label: 'Latitude',   value: formatValue(issPosition.lat, 3),        unit: '°',   icon: Globe2,     color: 'amber'  },
    { label: 'Longitude',  value: formatValue(issPosition.lng, 3),        unit: '°',   icon: Globe2,     color: 'emerald'},
    { label: 'Footprint',  value: formatValue(issPosition.footprint, 0),  unit: 'km',  icon: Footprints, color: 'pink'   },
  ] : [];

  return (
    <motion.div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      {stats.map((s, i) => <StatCard key={s.label} {...s} />)}
    </motion.div>
  );
}

export function ISSVisibilityBadge() {
  const { issPosition } = useISSPosition();
  if (!issPosition) return null;
  const daylight = issPosition.visibility === 'daylight';
  return (
    <motion.div key={issPosition.visibility} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
      className={cn('flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border',
        daylight ? 'bg-amber-400/10 border-amber-400/25 text-amber-400' : 'bg-violet-400/10 border-violet-400/25 text-violet-400'
      )}>
      {daylight ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
      {daylight ? 'In Sunlight' : 'In Eclipse'}
    </motion.div>
  );
}
