import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatValue(value, decimals = 2, unit = '') {
  if (value === null || value === undefined || isNaN(value)) return '--';
  return `${Number(value).toFixed(decimals)}${unit ? ' ' + unit : ''}`;
}

export function formatCoords(lat, lng) {
  if (lat == null || lng == null) return '--';
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}°${latDir}, ${Math.abs(lng).toFixed(4)}°${lngDir}`;
}

export function formatNumber(n) {
  if (n == null || isNaN(n)) return '--';
  return Number(n).toLocaleString('en-US');
}

export function kmhToKms(kmh) { return kmh / 3600; }

export function debounce(fn, delay) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

export function clamp(val, min, max) { return Math.max(min, Math.min(max, val)); }
