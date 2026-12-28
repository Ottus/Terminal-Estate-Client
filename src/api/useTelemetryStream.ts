import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { parseSseChunk } from '../lib/format';

export type StreamStatus = 'connected' | 'reconnecting' | 'disconnected';

/**
 * Header-authenticated SSE client (fetch ReadableStream).
 * Never puts the RS256 JWT into a URL query string.
 */
export function useTelemetryStream(accessToken: string | null): StreamStatus {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StreamStatus>('disconnected');

  useEffect(() => {
    if (!accessToken) {
      setStatus('disconnected');
      return;
    }

    let cancelled = false;
    let controller: AbortController | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    async function connect() {
      if (cancelled) return;
      controller = new AbortController();
      setStatus('reconnecting');
      try {
        const res = await fetch('/api/v1/telemetry/stream', {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          throw new Error(`SSE HTTP ${res.status}`);
        }
        setStatus('connected');
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const parsed = parseSseChunk(buffer, chunk);
          buffer = parsed.remainder;
          for (const ev of parsed.events) {
            if (ev.event === 'terminal-health') {
              void queryClient.invalidateQueries({ queryKey: ['estate'] });
            }
          }
        }
      } catch {
        // Silently degrade and retry; TanStack Query polling stays active
      }

      if (!cancelled) {
        setStatus('reconnecting');
        retryTimer = setTimeout(() => {
          void connect();
        }, 5000);
      }
    }

    void connect();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      controller?.abort();
    };
  }, [accessToken, queryClient]);

  return status;
}
