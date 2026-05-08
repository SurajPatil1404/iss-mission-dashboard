import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../utils';

// ─── Glass Card ───────────────────────────────────────────────────────────────
export function GlassCard({ children, className, animate = true, delay = 0, id, ...props }) {
  const Comp = animate ? motion.div : 'div';
  const anim = animate ? {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.38, delay, ease: [0.22, 1, 0.36, 1] },
  } : {};
  return (
    <Comp id={id} className={cn('glass-card rounded-xl overflow-hidden', className)} {...anim} {...props}>
      {children}
    </Comp>
  );
}

// ─── Card Header ─────────────────────────────────────────────────────────────
export function CardHeader({ title, subtitle, icon: Icon, accent = 'cyan', children, className }) {
  const colors = {
    cyan:    'text-cyan-400 border-cyan-400/25',
    violet:  'text-violet-400 border-violet-400/25',
    amber:   'text-amber-400 border-amber-400/25',
    emerald: 'text-emerald-400 border-emerald-400/25',
    pink:    'text-pink-400 border-pink-400/25',
    blue:    'text-blue-400 border-blue-400/25',
  };
  const c = colors[accent] || colors.cyan;
  return (
    <div className={cn('flex items-center justify-between px-4 py-3 border-b', 'border-subtle', className)}>
      <div className="flex items-center gap-2.5">
        {Icon && (
          <div className={cn('p-1.5 rounded-lg border bg-current/5', c)}>
            <Icon className={cn('w-3.5 h-3.5', c.split(' ')[0])} />
          </div>
        )}
        <div>
          <h3 className="text-sm font-semibold text-primary-var">{title}</h3>
          {subtitle && <p className="text-xs text-muted-var mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
export function StatCard({ label, value, unit, icon: Icon, color = 'cyan', delta, className }) {
  const map = {
    cyan:    { text: 'text-cyan-400',    bg: 'bg-cyan-400/8',    border: 'border-cyan-400/15' },
    violet:  { text: 'text-violet-400',  bg: 'bg-violet-400/8',  border: 'border-violet-400/15' },
    amber:   { text: 'text-amber-400',   bg: 'bg-amber-400/8',   border: 'border-amber-400/15' },
    emerald: { text: 'text-emerald-400', bg: 'bg-emerald-400/8', border: 'border-emerald-400/15' },
    pink:    { text: 'text-pink-400',    bg: 'bg-pink-400/8',    border: 'border-pink-400/15' },
    blue:    { text: 'text-blue-400',    bg: 'bg-blue-400/8',    border: 'border-blue-400/15' },
    orange:  { text: 'text-orange-400',  bg: 'bg-orange-400/8',  border: 'border-orange-400/15' },
  };
  const c = map[color] || map.cyan;
  return (
    <motion.div
      className={cn('flex flex-col gap-2 p-3.5 rounded-xl border', c.bg, c.border, 'transition-all duration-200', className)}
      whileHover={{ y: -2, scale: 1.01 }}
    >
      <div className="flex items-center justify-between">
        <span className="section-label">{label}</span>
        {Icon && <Icon className={cn('w-3.5 h-3.5 opacity-50', c.text)} />}
      </div>
      <div className="flex items-end gap-1.5">
        <motion.span
          key={String(value)}
          initial={{ opacity: 0.5, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn('font-mono font-bold text-lg leading-none', c.text)}
          style={{ textShadow: '0 0 12px currentColor' }}
        >
          {value ?? '--'}
        </motion.span>
        {unit && <span className="text-xs text-muted-var mb-0.5">{unit}</span>}
      </div>
      {delta !== undefined && (
        <span className={cn('text-xs font-mono', delta >= 0 ? 'text-emerald-400' : 'text-red-400')}>
          {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(4)}
        </span>
      )}
    </motion.div>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
export function StatusBadge({ status, label, className }) {
  const isGood = ['daylight', 'online', 'nominal'].includes(status);
  const isWarn = ['warning', 'degraded'].includes(status);
  return (
    <div className={cn('flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border', className,
      isWarn
        ? 'bg-amber-400/10 border-amber-400/20 text-amber-400'
        : isGood
          ? 'bg-emerald-400/10 border-emerald-400/20 text-emerald-400'
          : 'bg-violet-400/10 border-violet-400/20 text-violet-400',
    )}>
      <span className={cn('w-1.5 h-1.5 rounded-full animate-pulse',
        isWarn ? 'bg-amber-400' : isGood ? 'bg-emerald-400' : 'bg-violet-400')} />
      {label || status}
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
export function Skeleton({ className }) {
  return <div className={cn('animate-pulse rounded-lg bg-white/5', className)} />;
}

// ─── Pulse Ring ──────────────────────────────────────────────────────────────
export function PulseRing({ color = 'cyan', size = 'sm' }) {
  const sizes  = { sm: 'w-2 h-2', md: 'w-3 h-3' };
  const colors = { cyan: 'bg-cyan-400', emerald: 'bg-emerald-400', amber: 'bg-amber-400', red: 'bg-red-400', violet: 'bg-violet-400' };
  return (
    <span className="relative flex items-center justify-center">
      <span className={cn('animate-ping absolute rounded-full opacity-60', sizes[size], colors[color])} />
      <span className={cn('relative rounded-full', sizes[size], colors[color])} />
    </span>
  );
}

// ─── Icon Button ─────────────────────────────────────────────────────────────
export function IconButton({ onClick, title, icon: Icon, active, color = 'cyan', className, id }) {
  const cMap = {
    cyan:    'hover:text-cyan-400 hover:bg-cyan-400/10',
    violet:  'hover:text-violet-400 hover:bg-violet-400/10',
    amber:   'hover:text-amber-400 hover:bg-amber-400/10',
    emerald: 'hover:text-emerald-400 hover:bg-emerald-400/10',
    red:     'hover:text-red-400 hover:bg-red-400/10',
  };
  return (
    <motion.button
      id={id}
      onClick={onClick}
      title={title}
      className={cn(
        'p-1.5 rounded-lg text-muted-var border border-transparent transition-all duration-200',
        cMap[color],
        active && `text-${color}-400 bg-${color}-400/10 border-${color}-400/20`,
        className,
      )}
      whileTap={{ scale: 0.90 }}
    >
      <Icon className="w-3.5 h-3.5" />
    </motion.button>
  );
}

// ─── Toggle Switch ────────────────────────────────────────────────────────────
export function Toggle({ checked, onChange, label, size = 'sm' }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <div
        onClick={() => onChange(!checked)}
        className={cn(
          'relative rounded-full transition-all duration-300 cursor-pointer',
          size === 'sm' ? 'w-8 h-4' : 'w-10 h-5',
          checked ? 'bg-cyan-500' : 'bg-white/10',
        )}
      >
        <motion.div
          className={cn(
            'absolute top-0.5 rounded-full bg-white shadow',
            size === 'sm' ? 'w-3 h-3' : 'w-4 h-4',
          )}
          animate={{ x: checked ? (size === 'sm' ? 16 : 20) : 2 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
        />
      </div>
      {label && <span className="text-xs text-secondary-var">{label}</span>}
    </label>
  );
}

// ─── Toast Container ─────────────────────────────────────────────────────────
export function ToastContainer() {
  const toasts = useStore_toast();
  const removeToast = useStore_removeToast();
  const iconMap = { success: '✓', error: '✕', info: 'ℹ' };
  const colorMap = { success: 'text-emerald-400', error: 'text-red-400', info: 'text-cyan-400' };

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 60, scale: 0.92 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.88 }}
            transition={{ duration: 0.25 }}
            className={cn('toast-item pointer-events-auto', `toast-${t.type}`)}
            onClick={() => removeToast(t.id)}
          >
            <span className={cn('font-bold', colorMap[t.type])}>{iconMap[t.type]}</span>
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// Lazy circular import workaround for toast
import useStore from '../../store';
const useStore_toast = () => useStore(s => s.toasts);
const useStore_removeToast = () => useStore(s => s.removeToast);
