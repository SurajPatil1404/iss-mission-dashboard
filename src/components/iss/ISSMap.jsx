import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { motion } from 'framer-motion';
import { Satellite, Navigation, Eye, RefreshCw, MapPin } from 'lucide-react';
import { useISSPosition } from '../../hooks/useDataPolling';
import { useAppState } from '../../hooks/useDataPolling';
import { GlassCard, CardHeader, StatusBadge, PulseRing, Skeleton } from '../ui';
import { formatValue, formatCoords, cn } from '../../utils';
import useStore from '../../store';

// Custom pulsing ISS marker
function createISSIcon(visibility) {
  const color = visibility === 'daylight' ? '#fbbf24' : '#a78bfa';
  const ring = visibility === 'daylight' ? '#fbbf2440' : '#a78bfa40';
  return L.divIcon({
    className: '',
    html: `<div style="width:36px;height:36px;display:flex;align-items:center;justify-content:center;position:relative;">
      <div style="position:absolute;width:52px;height:52px;border-radius:50%;border:1.5px solid ${ring};animation:ping 1.8s ease-in-out infinite;top:50%;left:50%;transform:translate(-50%,-50%);"></div>
      <div style="position:absolute;width:34px;height:34px;border-radius:50%;border:1.5px solid ${color}50;top:50%;left:50%;transform:translate(-50%,-50%);"></div>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" xmlns="http://www.w3.org/2000/svg" style="position:relative;z-index:2;filter:drop-shadow(0 0 6px ${color})">
        <rect x="7" y="10" width="10" height="4" rx="1" fill="${color}"/>
        <rect x="1" y="11" width="6" height="2" rx="0.5" fill="${color}" opacity="0.7"/>
        <rect x="17" y="11" width="6" height="2" rx="0.5" fill="${color}" opacity="0.7"/>
        <circle cx="12" cy="12" r="2" fill="${color}"/>
      </svg>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20],
  });
}

// Trail marker (small dot for history)
function createTrailIcon(opacity = 0.5) {
  return L.divIcon({
    className: '',
    html: `<div style="width:6px;height:6px;border-radius:50%;background:#22d3ee;opacity:${opacity};box-shadow:0 0 4px #22d3ee;"></div>`,
    iconSize: [6, 6],
    iconAnchor: [3, 3],
  });
}

function MapFollower({ position, follow, theme }) {
  const map = useMap();
  useEffect(() => {
    if (follow && position) {
      map.setView([position.lat, position.lng], map.getZoom(), { animate: true, duration: 1.2 });
    }
  }, [position?.lat, position?.lng, follow]);

  return null;
}

export function ISSMap() {
  const { issPosition, issTrail, issLoading, issError, isSimulating } = useISSPosition();
  const { theme } = useAppState();
  const nearestPlace = useStore(s => s.nearestPlace);
  const [followISS, setFollowISS] = useState(false);
  const [showFootprint, setShowFootprint] = useState(true);
  const issIcon = issPosition ? createISSIcon(issPosition.visibility) : null;
  const trailPos = issTrail.map(p => [p.lat, p.lng]);

  const tileUrl = theme === 'dark'
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

  return (
    <GlassCard className="flex flex-col" style={{ height: '100%', minHeight: '440px' }} id="iss-map-panel">
      <CardHeader title="Live ISS Tracker" subtitle="Real-time orbital position · 25s refresh" icon={Satellite} accent="cyan">
        <div className="flex items-center gap-2">
          {isSimulating && (
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-400">SIM</span>
          )}
          {issPosition && <StatusBadge status={issPosition.visibility} label={issPosition.visibility === 'daylight' ? '☀ Daylight' : '🌑 Eclipse'} />}
          <PulseRing color={isSimulating ? 'amber' : 'cyan'} />
        </div>
      </CardHeader>

      <div className="relative flex-1 min-h-0" style={{ minHeight: '340px' }}>
        {/* Only show the initial-load spinner — never show an error overlay */}
        {issLoading && !issPosition ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
                <Satellite className="w-8 h-8 text-cyan-400" />
              </motion.div>
              <p className="text-sm font-mono" style={{ color: 'var(--text-muted)' }}>Acquiring ISS signal…</p>
            </div>
          </div>
        ) : (
          <MapContainer
            center={issPosition ? [issPosition.lat, issPosition.lng] : [0, 0]}
            zoom={3} minZoom={2} maxZoom={12}
            className="w-full h-full"
            zoomControl style={{ background: 'var(--bg-base)' }}
          >
            <TileLayer url={tileUrl} attribution='&copy; CARTO' subdomains="abcd" maxZoom={19} />
            <MapFollower position={issPosition} follow={followISS} theme={theme} />

            {/* Trail polyline */}
            {trailPos.length > 1 && (
              <Polyline positions={trailPos} pathOptions={{ color: '#22d3ee', weight: 1.5, opacity: 0.6, dashArray: '5 7' }} />
            )}

            {/* Trail dots */}
            {issTrail.slice(0, -1).map((p, i) => (
              <Marker key={i} position={[p.lat, p.lng]} icon={createTrailIcon(0.25 + (i / issTrail.length) * 0.55)} />
            ))}

            {/* Footprint */}
            {issPosition && showFootprint && (
              <Circle
                center={[issPosition.lat, issPosition.lng]}
                radius={(issPosition.footprint / 2) * 1000}
                pathOptions={{ color: '#22d3ee', weight: 1, opacity: 0.25, fillColor: '#22d3ee', fillOpacity: 0.04, dashArray: '4 8' }}
              />
            )}

            {/* ISS marker */}
            {issPosition && issIcon && (
              <Marker position={[issPosition.lat, issPosition.lng]} icon={issIcon}>
                <Popup>
                  <div className="space-y-1.5 min-w-[170px] text-xs">
                    <p className="font-bold text-cyan-400 text-sm mb-2">
                      🛸 International Space Station
                      {isSimulating && <span className="ml-2 text-amber-400 text-xs font-normal">(simulated)</span>}
                    </p>
                    <p><span className="opacity-50">ALTITUDE</span>  {formatValue(issPosition.altitude, 1)} km</p>
                    <p><span className="opacity-50">SPEED</span>      {formatValue(issPosition.speedKms ?? (issPosition.velocity / 3600), 3)} km/s</p>
                    <p><span className="opacity-50">VISIBILITY</span> {issPosition.visibility}</p>
                    {nearestPlace && <p><span className="opacity-50">OVER</span> {nearestPlace}</p>}
                  </div>
                </Popup>
              </Marker>
            )}
          </MapContainer>
        )}

        {/* Map controls */}
        <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-1.5">
          <motion.button id="map-follow" onClick={() => setFollowISS(f => !f)}
            className={cn('p-2 rounded-lg border text-xs transition-all duration-200',
              followISS ? 'bg-cyan-400/20 border-cyan-400/40 text-cyan-400' : 'glass-card border-white/10 text-muted-var hover:text-cyan-400')}
            whileTap={{ scale: 0.9 }} title="Follow ISS">
            <Navigation className="w-3.5 h-3.5" />
          </motion.button>
          <motion.button id="map-footprint" onClick={() => setShowFootprint(f => !f)}
            className={cn('p-2 rounded-lg border text-xs transition-all duration-200',
              showFootprint ? 'bg-violet-400/20 border-violet-400/40 text-violet-400' : 'glass-card border-white/10 text-muted-var hover:text-violet-400')}
            whileTap={{ scale: 0.9 }} title="Toggle footprint">
            <Eye className="w-3.5 h-3.5" />
          </motion.button>
        </div>

        {/* Coords overlay */}
        {issPosition && (
          <div className="absolute bottom-3 left-3 z-[1000] glass-card px-2.5 py-1.5 rounded-lg">
            <p className="font-mono text-xs text-cyan-400">{formatCoords(issPosition.lat, issPosition.lng)}</p>
          </div>
        )}
      </div>

      {/* Stats row */}
      {issPosition && (
        <div className="grid grid-cols-3 gap-0 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          {[
            { label: 'Altitude', val: formatValue(issPosition.altitude, 1), unit: 'km' },
            { label: 'Speed', val: formatValue(issPosition.speedKms ?? (issPosition.velocity / 3600), 3), unit: 'km/s' },
            { label: 'Positions', val: issTrail.length, unit: `/ ${15}` },
          ].map((s, i) => (
            <div key={s.label} className={cn('text-center py-2.5', i > 0 && 'border-l')} style={{ borderColor: 'var(--border-subtle)' }}>
              <p className="section-label">{s.label}</p>
              <p className="stat-value text-sm mt-0.5">{s.val}</p>
              <p className="text-xs text-muted-var">{s.unit}</p>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}
