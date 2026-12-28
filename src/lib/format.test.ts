import { describe, expect, it } from 'vitest';
import {
  formatMeters,
  formatNaira,
  formatTimestamp,
  parseSseChunk,
  projectRadarPoint,
  shortDigest,
} from './format';

describe('formatNaira', () => {
  it('formats synthetic discrepancy amounts accurately', () => {
    expect(formatNaira('75000.00')).toContain('75,000.00');
    expect(formatNaira(72000)).toContain('72,000.00');
    expect(formatNaira(3000)).toContain('3,000.00');
    expect(formatNaira('75000.00')).toContain('₦');
  });

  it('returns zero fallback for null, undefined, or invalid values', () => {
    expect(formatNaira(null)).toBe('₦0.00');
    expect(formatNaira(undefined)).toBe('₦0.00');
    expect(formatNaira('')).toBe('₦0.00');
    expect(formatNaira('not-a-number')).toBe('₦0.00');
  });
});

describe('formatTimestamp & formatMeters & shortDigest', () => {
  it('formats ISO timestamps into UTC strings and handles invalid input', () => {
    expect(formatTimestamp('2026-12-27T09:00:12Z')).toBe('2026-12-27 09:00:12 UTC');
    expect(formatTimestamp(null)).toBe('—');
    expect(formatTimestamp('bad-date')).toBe('bad-date');
  });

  it('formats distances and digests cleanly', () => {
    expect(formatMeters(7.85)).toBe('7.8 m');
    expect(formatMeters(null)).toBe('—');
    expect(shortDigest(null)).toBe('GENESIS');
    expect(shortDigest('abcdef123456')).toBe('abcdef123456');
    expect(shortDigest('0123456789abcdef0123456789abcdef')).toBe('0123456789…abcdef');
  });
});

describe('projectRadarPoint', () => {
  const anchorLat = 6.601838;
  const anchorLon = 3.351486;

  it('returns null when ping coordinates are absent', () => {
    expect(projectRadarPoint(anchorLat, anchorLon, null, anchorLon, 10)).toBeNull();
    expect(projectRadarPoint(anchorLat, anchorLon, anchorLat, null, 10)).toBeNull();
  });

  it('keeps pings within 140 m unclamped and scales proportionally', () => {
    const inside = projectRadarPoint(anchorLat, anchorLon, 6.6022, anchorLon, 55);
    expect(inside).not.toBeNull();
    expect(inside!.clamped).toBe(false);
    expect(Math.hypot(inside!.x, inside!.y)).toBeCloseTo((55 / 140) * 92, 4);

    const breach = projectRadarPoint(anchorLat, anchorLon, 6.6026, anchorLon, 89);
    expect(breach).not.toBeNull();
    expect(breach!.clamped).toBe(false);
    expect(Math.hypot(breach!.x, breach!.y)).toBeCloseTo((89 / 140) * 92, 4);
  });

  it('clamps pings beyond 140 m to the outer rim', () => {
    const far = projectRadarPoint(anchorLat, anchorLon, 6.6031, 3.3524, 172.8);
    expect(far).not.toBeNull();
    expect(far!.clamped).toBe(true);
    expect(Math.hypot(far!.x, far!.y)).toBeCloseTo(92, 4);
  });
});

describe('parseSseChunk', () => {
  it('parses terminal-health events, skips keepalive comments, and preserves partial remainders', () => {
    const first = parseSseChunk(
      '',
      ': keepalive\n\nevent: terminal-health\ndata: {"id":"1"}\n\nevent: terminal-health\ndata: {"id":',
    );
    expect(first.events).toEqual([{ event: 'terminal-health', data: '{"id":"1"}' }]);
    expect(first.remainder).toBe('event: terminal-health\ndata: {"id":');

    const second = parseSseChunk(first.remainder, '"2"}\n\n');
    expect(second.events).toEqual([{ event: 'terminal-health', data: '{"id":"2"}' }]);
    expect(second.remainder).toBe('');
  });

  it('handles CRLF line endings and multi-line data fields', () => {
    const parsed = parseSseChunk('', 'event: terminal-health\r\ndata: line1\r\ndata: line2\r\n\r\n');
    expect(parsed.events).toEqual([{ event: 'terminal-health', data: 'line1\nline2' }]);
    expect(parsed.remainder).toBe('');
  });
});
