import { apiRequest } from './api.service';
import type { CartState, HybridSearchResult, ToolTrace } from '../../src/types/commerce';

export interface ConciergeStreamHandlers {
  onDelta: (text: string) => void;
  onToolTrace: (trace: ToolTrace) => void;
  onCartUpdated: (cart: CartState) => void;
  onFirstToken: (ttftMs: number) => void;
  onDone: (payload: {
    fullText: string;
    recommendedProducts: HybridSearchResult[];
    cart?: CartState;
    ttftMs?: number;
    totalMs?: number;
  }) => void;
  onError: (message: string) => void;
}

export const conciergeService = {
  async resetThread(sessionId: string): Promise<void> {
    await apiRequest('/api/concierge/reset', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    });
  },

  async streamTurn(
    sessionId: string,
    message: string,
    handlers: ConciergeStreamHandlers,
    signal?: AbortSignal
  ): Promise<void> {
    const res = await fetch('/api/concierge/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, message }),
      signal,
    });

    if (!res.ok || !res.body) {
      let errText = 'Unable to connect to the AI shopping concierge.';
      try {
        const errJson = await res.json();
        if (errJson?.error) errText = errJson.error;
      } catch {
        // Keep default fallback message
      }
      handlers.onError(errText);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split('\n\n');
      buffer = frames.pop() ?? '';

      for (const frame of frames) {
        if (!frame.trim()) continue;
        let eventName = 'message';
        let dataRaw = '';
        for (const line of frame.split('\n')) {
          if (line.startsWith('event:')) eventName = line.slice(6).trim();
          else if (line.startsWith('data:')) dataRaw += line.slice(5).trim();
        }
        if (!dataRaw) continue;

        let payload: any;
        try {
          payload = JSON.parse(dataRaw);
        } catch {
          continue;
        }

        if (eventName === 'delta' && typeof payload.text === 'string') {
          handlers.onDelta(payload.text);
        } else if (eventName === 'tool_trace') {
          handlers.onToolTrace(payload as ToolTrace);
        } else if (eventName === 'cart_updated') {
          handlers.onCartUpdated(payload as CartState);
        } else if (eventName === 'ttft' && typeof payload.ttftMs === 'number') {
          handlers.onFirstToken(payload.ttftMs);
        } else if (eventName === 'done') {
          handlers.onDone({
            fullText: payload.fullText ?? '',
            recommendedProducts: (payload.recommendedProducts ?? []) as HybridSearchResult[],
            cart: payload.cart as CartState | undefined,
            ttftMs: payload.ttftMs,
            totalMs: payload.totalMs,
          });
        } else if (eventName === 'error') {
          handlers.onError(payload.message || 'The concierge encountered an upstream error.');
        }
      }
    }
  },
};
