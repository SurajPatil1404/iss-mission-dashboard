import { motion, AnimatePresence } from 'framer-motion';
import { Users, Clock, Star } from 'lucide-react';
import { useISSCrew } from '../../hooks/useDataPolling';
import { GlassCard, CardHeader, Skeleton } from '../ui';
import { cn } from '../../utils';

const PALETTE = [
  { bg:'bg-cyan-400/10',    border:'border-cyan-400/20',    text:'text-cyan-400',    grad:'from-cyan-400/20'    },
  { bg:'bg-violet-400/10',  border:'border-violet-400/20',  text:'text-violet-400',  grad:'from-violet-400/20'  },
  { bg:'bg-amber-400/10',   border:'border-amber-400/20',   text:'text-amber-400',   grad:'from-amber-400/20'   },
  { bg:'bg-emerald-400/10', border:'border-emerald-400/20', text:'text-emerald-400', grad:'from-emerald-400/20' },
  { bg:'bg-pink-400/10',    border:'border-pink-400/20',    text:'text-pink-400',    grad:'from-pink-400/20'    },
  { bg:'bg-blue-400/10',    border:'border-blue-400/20',    text:'text-blue-400',    grad:'from-blue-400/20'    },
  { bg:'bg-orange-400/10',  border:'border-orange-400/20',  text:'text-orange-400',  grad:'from-orange-400/20'  },
];

const ROLES = [
  'Commander', 'Pilot', 'Mission Specialist', 'Flight Engineer',
  'Science Officer', 'Systems Engineer', 'Medical Officer',
];

function CrewCard({ member, index }) {
  const c = PALETTE[index % PALETTE.length];
  const role = ROLES[index % ROLES.length];
  const initials = member.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  // Simulated mission day
  const days = Math.floor(30 + Math.abs(member.name.charCodeAt(0) - 65) * 4.3) % 180 + 15;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className={cn('group flex items-center gap-3 p-3 rounded-xl border transition-all duration-250 hover:scale-[1.01]', c.bg, c.border)}
    >
      <div className={cn('flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm bg-gradient-to-br to-transparent', c.grad, c.text)}>
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-primary-var truncate">{member.name}</p>
        <p className={cn('text-xs truncate', c.text)}>{role}</p>
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        <span className={cn('text-xs font-mono px-1.5 py-0.5 rounded border', c.bg, c.border, c.text)}>ISS</span>
        <span className="flex items-center gap-1 text-xs text-muted-var">
          <Clock className="w-2.5 h-2.5" />{days}d
        </span>
      </div>
    </motion.div>
  );
}

export function ISSCrew() {
  const { issCrew } = useISSCrew();
  const loading = !issCrew || issCrew.total === 0;

  return (
    <GlassCard className="flex flex-col h-full" id="iss-crew-panel">
      <CardHeader title="Active Crew Manifest" subtitle={`${issCrew.total || '—'} personnel aboard ISS`} icon={Users} accent="amber">
        <motion.div animate={{ opacity: [0.6, 1, 0.6] }} transition={{ duration: 2.5, repeat: Infinity }}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-400/20">
          <Star className="w-3 h-3 text-amber-400" />
          <span className="text-xs font-mono font-bold text-amber-400">{issCrew.total || '—'} CREW</span>
        </motion.div>
      </CardHeader>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {loading ? (
          Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3">
              <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
              <div className="flex-1 space-y-1.5"><Skeleton className="h-3 w-32" /><Skeleton className="h-2 w-20" /></div>
            </div>
          ))
        ) : (
          <AnimatePresence>
            {issCrew.crew.map((m, i) => <CrewCard key={m.name} member={m} index={i} />)}
          </AnimatePresence>
        )}
      </div>

      <div className="p-3 border-t grid grid-cols-3 gap-0 text-center" style={{ borderColor: 'var(--border-subtle)' }}>
        <div><p className="section-label">Nations</p><p className="text-xs mt-0.5">🇺🇸🇷🇺🇩🇪</p></div>
        <div className="border-x" style={{ borderColor: 'var(--border-subtle)' }}>
          <p className="section-label">Orbit</p>
          <p className="text-xs font-mono text-cyan-400 mt-0.5">~408 km</p>
        </div>
        <div><p className="section-label">Period</p><p className="text-xs font-mono text-amber-400 mt-0.5">92 min</p></div>
      </div>
    </GlassCard>
  );
}
