import type { RadarPoint } from '../api/types';

export function formatNaira(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '₦0.00';
  }
  const num = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(num)) {
    return '₦0.00';
  }
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) {
    return '—';
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

export function formatMeters(m: number | null | undefined): string {
  if (m === null || m === undefined || !Number.isFinite(Number(m))) {
    return '—';
  }
  return `${Number(m).toFixed(1)} m`;
}

export function shortDigest(hash: string | null | undefined): string {
  if (!hash) {
    return 'GENESIS';
  }
  return hash.length > 16 ? `${hash.slice(0, 10)}…${hash.slice(-6)}` : hash;
}

/**
 * Projects a terminal coordinate relative to the registered merchant anchor onto an SVG radar.
 * 70 m CBN geofence maps cleanly inside the max 140 m visual radius (clamping >140 m pings on the rim).
 */
export function projectRadarPoint(
  anchorLat: number,
  anchorLon: number,
  pingLat: number | null,
  pingLon: number | null,
  distanceMeters: number | null,
  maxDisplayMeters = 140,
  radarRadiusPx = 92,
): RadarPoint | null {
  if (pingLat === null || pingLon === null) {
    return null;
  }
  const dLat = pingLat - anchorLat;
  const dLon = (pingLon - anchorLon) * Math.cos((anchorLat * Math.PI) / 180);
  const angle = Math.atan2(-dLat, dLon);
  const dist = distanceMeters !== null ? Math.max(0, Number(distanceMeters)) : 0;
  const clamped = dist > maxDisplayMeters;
  const visualDist = Math.min(dist, maxDisplayMeters);
  const r = (visualDist / maxDisplayMeters) * radarRadiusPx;
  return {
    x: Math.cos(angle) * r,
    y: Math.sin(angle) * r,
    clamped,
  };
}

/**
 * Parses SSE chunks into complete event frames (name + data) while keeping partial buffers intact.
 */
export function parseSseChunk(
  buffer: string,
  incoming: string,
): { events: Array<{ event: string; data: string }>; remainder: string } {
  const combined = (buffer + incoming).replace(/\r\n/g, '\n');
  const blocks = combined.split('\n\n');
  const remainder = blocks.pop() ?? '';
  const events: Array<{ event: string; data: string }> = [];

  for (const block of blocks) {
    if (!block.trim() || block.trim().startsWith(':')) {
      continue;
    }
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length > 0) {
      events.push({ event: eventName, data: dataLines.join('\n') });
    }
  }
  return { events, remainder };
}
