import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CartState {
  sessionId: string;
  items: Array<{ sku: string; name: string; unitPrice: number; quantity: number }>;
  totals: { itemCount: number; subtotal: number; discount: number; total: number };
}

@Injectable({ providedIn: 'root' })
export class CartyApiService {
  private readonly sessionId = 'default-session';

  constructor(private readonly http: HttpClient) {}

  getCart(): Observable<CartState> {
    return this.http.get<CartState>(`/api/cart?sessionId=${encodeURIComponent(this.sessionId)}`);
  }

  addItem(sku: string, quantity = 1): Observable<unknown> {
    return this.http.post('/api/cart/items', { sessionId: this.sessionId, sku, quantity });
  }

  applyPromo(code: string): Observable<unknown> {
    return this.http.post('/api/cart/promo', { sessionId: this.sessionId, code });
  }

  async streamConcierge(
    message: string,
    onDelta: (text: string) => void,
    onError?: (err: string) => void
  ): Promise<void> {
    try {
      const res = await fetch('/api/concierge/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: this.sessionId, message }),
      });
      if (!res.ok || !res.body) {
        onError?.(`Unable to reach concierge (${res.status}).`);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';
        for (const frame of frames) {
          if (frame.includes('event: delta')) {
            const line = frame.split('\n').find((l) => l.startsWith('data:'));
            if (!line) continue;
            const payload = JSON.parse(line.slice(5).trim());
            if (payload.text) onDelta(payload.text);
          } else if (frame.includes('event: error')) {
            const line = frame.split('\n').find((l) => l.startsWith('data:'));
            if (!line) continue;
            const payload = JSON.parse(line.slice(5).trim());
            onError?.(payload.message || 'Concierge stream error.');
          }
        }
      }
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Network error.');
    }
  }
}
