import { formatMeters, projectRadarPoint } from '../lib/format';

interface GeofenceRadarSvgProps {
  registeredLat: number;
  registeredLon: number;
  lastLat: number | null;
  lastLon: number | null;
  distanceMeters: number | null;
  geoState: string;
}

/**
 * Pure offline SVG radar visualizing the CBN 70 m geo-fence and 55 m hysteresis clear band.
 * Zero external map tiles or internet egress required.
 */
export function GeofenceRadarSvg({
  registeredLat,
  registeredLon,
  lastLat,
  lastLon,
  distanceMeters,
  geoState,
}: GeofenceRadarSvgProps) {
  const size = 240;
  const center = size / 2;
  const maxMeters = 140;
  const maxPx = 92;

  const r55 = (55 / maxMeters) * maxPx;
  const r70 = (70 / maxMeters) * maxPx;
  const point = projectRadarPoint(
    registeredLat,
    registeredLon,
    lastLat,
    lastLon,
    distanceMeters,
    maxMeters,
    maxPx,
  );
  const dotColor =
    geoState === 'GEO_BREACH'
      ? '#be123c'
      : geoState === 'PENDING_BREACH' || geoState === 'LOW_ACCURACY'
        ? '#b45309'
        : '#047857';

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-56 h-56 sm:w-60 sm:h-60"
        role="img"
        aria-label="70 meter geofence radar"
      >
        <circle cx={center} cy={center} r={maxPx} fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
        <line x1={center - maxPx} y1={center} x2={center + maxPx} y2={center} stroke="#e2e8f0" strokeDasharray="3 3" />
        <line x1={center} y1={center - maxPx} x2={center} y2={center + maxPx} stroke="#e2e8f0" strokeDasharray="3 3" />

        {/* CBN 70 m geofence ring */}
        <circle
          cx={center}
          cy={center}
          r={r70}
          fill="rgba(244, 63, 94, 0.06)"
          stroke="#e11d48"
          strokeWidth="1.5"
        />
        {/* 55 m hysteresis clear band */}
        <circle
          cx={center}
          cy={center}
          r={r55}
          fill="rgba(16, 185, 129, 0.08)"
          stroke="#10b981"
          strokeWidth="1"
          strokeDasharray="4 3"
        />

        {/* Registered merchant anchor */}
        <circle cx={center} cy={center} r="4" fill="#0f172a" />

        {/* Terminal ping */}
        {point && (
          <>
            <line
              x1={center}
              y1={center}
              x2={center + point.x}
              y2={center + point.y}
              stroke={dotColor}
              strokeWidth="1.25"
              strokeDasharray="2 2"
            />
            <circle cx={center + point.x} cy={center + point.y} r="6.5" fill={dotColor} stroke="#fff" strokeWidth="2" />
          </>
        )}

        <text x={center} y={center - r70 - 5} textAnchor="middle" fontSize="9" fill="#be123c" fontWeight="600">
          70 m CBN limit
        </text>
        <text x={center} y={center + r55 - 5} textAnchor="middle" fontSize="8" fill="#047857">
          55 m clear
        </text>
        <text x={center} y={center + maxPx + 14} textAnchor="middle" fontSize="9" fill="#64748b">
          140 m outer ring{point?.clamped ? ' (ping clamped to rim)' : ''}
        </text>
      </svg>
      <p className="mt-1 text-xs text-slate-600">
        Last offset: <span className="font-semibold text-slate-900">{formatMeters(distanceMeters)}</span> from registered merchant anchor
      </p>
    </div>
  );
}
