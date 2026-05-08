import axios from 'axios';
import { API, MAP_CONFIG } from '../constants';

// ─── Rate-limit guard ─────────────────────────────────────────────────────────
let _lastFetchTime = 0;
const MIN_FETCH_INTERVAL = 20000; // 20 s client-side guard (API polling is 25 s)

// ─── Haversine distance (km) ──────────────────────────────────────────────────
export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Calculate speed km/s between two positions ───────────────────────────────
export function calcSpeedKms(prev, curr) {
  if (!prev || !curr) return null;
  const distKm = haversineKm(prev.lat, prev.lng, curr.lat, curr.lng);
  const dtSec = curr.timestamp - prev.timestamp; // UNIX seconds
  if (!dtSec || dtSec <= 0) return null;
  return distKm / dtSec;
}

// ─── Fetch ISS position (real API) ───────────────────────────────────────────
export async function fetchISSPosition() {
  const now = Date.now();
  if (now - _lastFetchTime < MIN_FETCH_INTERVAL) {
    throw new Error('RATE_LIMIT');
  }
  _lastFetchTime = now;

  const { data } = await axios.get(API.ISS_POSITION, { timeout: 10000 });
  return {
    lat: data.latitude,
    lng: data.longitude,
    altitude: data.altitude,
    velocity: data.velocity,
    visibility: data.visibility,
    timestamp: data.timestamp,
    footprint: data.footprint,
    daynum: data.daynum,
    solar_lat: data.solar_lat,
    solar_lon: data.solar_lon,
    units: data.units,
    fetchedAt: Date.now(),
    simulated: false,
  };
}

// ─── ISS Orbit Simulator ──────────────────────────────────────────────────────
// Physical constants
const ISS_ORBIT_PERIOD_SEC = 92.68 * 60;   // ~5561 seconds per orbit
const ISS_INCLINATION_DEG  = 51.6;          // orbital inclination
const ISS_SPEED_KMS        = 7.66;          // km/s orbital speed
const ISS_ALT_KM           = 408;           // nominal altitude

/**
 * Advance a position forward in time using simplified Keplerian orbit math.
 * @param {object} seed - { lat, lng, timestamp } baseline position
 * @param {number} elapsedSec - seconds since the seed position was captured
 * @returns simulated position object compatible with the real API shape
 */
export function simulateISSPosition(seed, elapsedSec = 0) {
  // Mean motion in radians/second
  const meanMotion = (2 * Math.PI) / ISS_ORBIT_PERIOD_SEC;
  // Advance the argument of latitude
  const deltaArg = meanMotion * elapsedSec; // radians

  // Convert seed lat/lng to an approximate argument of latitude
  const incRad = (ISS_INCLINATION_DEG * Math.PI) / 180;
  const seedLat = (seed.lat * Math.PI) / 180;
  const seedLng = (seed.lng * Math.PI) / 180;

  // Advance right-ascension of ascending node by Earth's rotation (15°/hr)
  const earthRotRad = ((15 / 3600) * elapsedSec * Math.PI) / 180;

  // New latitude: oscillates ±inclination using a sine wave
  // We track where in the orbit we are by computing the argument from the seed
  const seedArg = Math.asin(Math.min(1, Math.max(-1, Math.sin(seedLat) / Math.sin(incRad))));
  const newArg  = seedArg + deltaArg;
  const newLatRad = Math.asin(Math.sin(incRad) * Math.sin(newArg));

  // New longitude: seed lng + longitude advance from orbit + earth rotation correction
  const dLng = Math.atan2(
    Math.cos(incRad) * Math.sin(newArg),
    Math.cos(newArg),
  ) - Math.atan2(
    Math.cos(incRad) * Math.sin(seedArg),
    Math.cos(seedArg),
  ) - earthRotRad;

  let newLng = ((seed.lng + (dLng * 180) / Math.PI) + 540) % 360 - 180;

  // Altitude oscillates slightly (atmospheric drag simulation)
  const altNoise = Math.sin(elapsedSec / 300) * 1.5;
  const altitude = ISS_ALT_KM + altNoise;

  // Speed micro-variation
  const speedNoise = Math.sin(elapsedSec / 180) * 0.02;
  const speedKms   = ISS_SPEED_KMS + speedNoise;

  // Visibility: rough sunlight check based on solar angle
  const dayNum = (Date.now() / 1000 / 86400) + 2440587.5;
  const visibility = ((dayNum % (ISS_ORBIT_PERIOD_SEC / 86400)) < 0.6) ? 'daylight' : 'eclipsed';

  const newTimestamp = seed.timestamp + elapsedSec;

  return {
    lat:        (newLatRad * 180) / Math.PI,
    lng:        newLng,
    altitude,
    velocity:   speedKms * 3600,   // km/h (API compatibility)
    speedKms,
    visibility,
    timestamp:  newTimestamp,
    footprint:  4500 + altNoise * 10,
    fetchedAt:  Date.now(),
    simulated:  true,
  };
}

// ─── Fetch crew ───────────────────────────────────────────────────────────────
export async function fetchISSCrew() {
  try {
    const { data } = await axios.get(API.ASTROS, { timeout: 10000 });
    const issPeople = (data.people || []).filter(p => p.craft === 'ISS');
    return { total: issPeople.length || data.number, crew: issPeople };
  } catch {
    return {
      total: 7,
      crew: [
        { name: 'Oleg Kononenko',      craft: 'ISS' },
        { name: 'Nikolai Chub',         craft: 'ISS' },
        { name: 'Tracy Caldwell Dyson', craft: 'ISS' },
        { name: 'Matthew Dominick',     craft: 'ISS' },
        { name: 'Michael Barratt',      craft: 'ISS' },
        { name: 'Jeanette Epps',        craft: 'ISS' },
        { name: 'Alexander Grebenkin',  craft: 'ISS' },
      ],
    };
  }
}

// ─── Reverse geocode nearest place ───────────────────────────────────────────
const _geoCache = new Map();
export async function fetchNearestPlace(lat, lng) {
  const key = `${lat.toFixed(1)},${lng.toFixed(1)}`;
  if (_geoCache.has(key)) return _geoCache.get(key);
  try {
    const { data } = await axios.get(API.GEO(lat, lng), {
      timeout: 5000,
      headers: { 'Accept-Language': 'en' },
    });
    const place =
      data.address?.country ||
      data.address?.state ||
      data.display_name?.split(',').slice(-2).join(',').trim() ||
      classifyOcean(lat, lng);
    _geoCache.set(key, place);
    return place;
  } catch {
    return classifyOcean(lat, lng);
  }
}

export function classifyOcean(lat, lng) {
  if (lat > 60) return 'Arctic Ocean';
  if (lat < -60) return 'Southern Ocean';
  if (lng >= -80 && lng <= 20) return lat > 0 ? 'North Atlantic Ocean' : 'South Atlantic Ocean';
  if (lng > 20 && lng <= 120) return lat > 0 ? 'Indian Ocean / Asia' : 'Indian Ocean';
  return lat > 0 ? 'North Pacific Ocean' : 'South Pacific Ocean';
}

// ─── Seed telemetry history ───────────────────────────────────────────────────
export function generateTelemetryHistory(points = 20) {
  const now = Date.now() / 1000;
  return Array.from({ length: points }, (_, i) => ({
    time: new Date((now - (points - i) * 25) * 1000).toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }),
    altitude: ISS_ALT_KM + (Math.random() - 0.5) * 3,
    speed:    ISS_SPEED_KMS + (Math.random() - 0.5) * 0.04,
    timestamp: now - (points - i) * 25,
  }));
}
