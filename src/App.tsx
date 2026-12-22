import { useCallback, useEffect, useRef, useState } from 'react';
import { Header, type AppView } from './components/Header';
import { CatalogView } from './components/CatalogView';
import { ConciergeView } from './components/ConciergeView';
import { MetricsView } from './components/MetricsView';
import { ArchitectureView } from './components/ArchitectureView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import type {
  CartState,
  ChatMessage,
  HybridSearchResult,
  OrderConfirmation,
  Product,
  ToolTrace,
} from './types/commerce';

const SESSION_KEY = 'carty_shopping_session_id';

function getOrCreateSessionId(): string {
  try {
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) return existing;
    const next = `cs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(SESSION_KEY, next);
    return next;
  } catch {
    return `cs_${Date.now().toString(36)}`;
  }
}

const EMPTY_CART: CartState = {
  sessionId: 'loading',
  items: [],
  promo: null,
  totals: {
    itemCount: 0,
    subtotal: 0,
    discount: 0,
    shipping: 0,
    estimatedTax: 0,
    total: 0,
    freeShippingThreshold: 150,
    amountToFreeShipping: 150,
  },
  updatedAt: new Date().toISOString(),
};

const MOBILE_NAV: Array<{ id: AppView; label: string }> = [
  { id: 'catalog', label: 'Catalog' },
  { id: 'concierge', label: 'Concierge' },
  { id: 'metrics', label: 'Metrics' },
  { id: 'architecture', label: 'Architecture' },
];

export default function App() {
  const [sessionId] = useState<string>(() => getOrCreateSessionId());
  const [activeView, setActiveView] = useState<AppView>('catalog');
  const [cart, setCart] = useState<CartState>({ ...EMPTY_CART, sessionId });
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const streamAbortRef = useRef<AbortController | null>(null);

  // Sync live cart from Express session store on boot
  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch(`/api/cart?sessionId=${encodeURIComponent(sessionId)}`);
      if (!res.ok) return;
      const data: CartState = await res.json();
      setCart(data);
    } catch {
      // Keep current local cart state on transient failure
    }
  }, [sessionId]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(
    async (sku: string, quantity = 1): Promise<{ ok: boolean; message?: string }> => {
      try {
        const res = await fetch('/api/cart/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, sku, quantity }),
        });
        const data = await res.json();
        if (data.cart) setCart(data.cart);
        if (!res.ok || !data.ok) {
          return { ok: false, message: data.verdict?.message || 'Unable to add item.' };
        }
        return { ok: true, message: data.verdict?.message };
      } catch {
        return { ok: false, message: 'Network error while checking inventory.' };
      }
    },
    [sessionId]
  );

  const updateCartQty = useCallback(
    async (sku: string, quantity: number): Promise<{ ok: boolean; message?: string }> => {
      try {
        const res = await fetch(`/api/cart/items/${encodeURIComponent(sku)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, quantity }),
        });
        const data = await res.json();
        if (data.cart) setCart(data.cart);
        if (!res.ok || !data.ok) {
          return { ok: false, message: data.verdict?.message || 'Quantity limit reached.' };
        }
        return { ok: true };
      } catch {
        return { ok: false, message: 'Network error while updating cart.' };
      }
    },
    [sessionId]
  );

  const removeCartItem = useCallback(
    async (sku: string) => {
      try {
        const res = await fetch(
          `/api/cart/items/${encodeURIComponent(sku)}?sessionId=${encodeURIComponent(sessionId)}`,
          { method: 'DELETE' }
        );
        const data = await res.json();
        if (data.cart) setCart(data.cart);
      } catch {
        // Ignore transient network error
      }
    },
    [sessionId]
  );

  const applyPromo = useCallback(
    async (code: string): Promise<{ ok: boolean; message: string }> => {
      try {
        const res = await fetch('/api/cart/promo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, code }),
        });
        const data = await res.json();
        if (data.cart) setCart(data.cart);
        return { ok: Boolean(data.ok), message: data.message || 'Promo check complete.' };
      } catch {
        return { ok: false, message: 'Could not validate promo code.' };
      }
    },
    [sessionId]
  );

  const removePromo = useCallback(async () => {
    try {
      const res = await fetch(`/api/cart/promo?sessionId=${encodeURIComponent(sessionId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.cart) setCart(data.cart);
    } catch {
      // Ignore transient error
    }
  }, [sessionId]);

  const checkout = useCallback(
    async (payload: {
      customerName: string;
      shippingCity: string;
      paymentMethod: 'card' | 'cod';
    }): Promise<{ ok: boolean; order?: OrderConfirmation; error?: string }> => {
      try {
        const res = await fetch('/api/cart/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, ...payload }),
        });
        const data = await res.json();
        if (data.cart) setCart(data.cart);
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Checkout failed.' };
        }
        return { ok: true, order: data.order };
      } catch {
        return { ok: false, error: 'Network error during checkout.' };
      }
    },
    [sessionId]
  );

  const sendConciergeMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;

      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      const assistantId = `a_${Date.now() + 1}`;
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: new Date().toISOString(),
        toolTraces: [],
        recommendedProducts: [],
        isStreaming: true,
      };

      setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);
      setIsStreaming(true);

      const controller = new AbortController();
      streamAbortRef.current = controller;

      try {
        const res = await fetch('/api/concierge/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, message: trimmed }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          let errText = 'Unable to connect to the AI shopping concierge.';
          try {
            const errJson = await res.json();
            if (errJson?.error) errText = errJson.error;
          } catch {
            // keep default error
          }
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, isStreaming: false, error: errText } : m))
          );
          setIsStreaming(false);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const updateAssistant = (updater: (curr: ChatMessage) => ChatMessage) => {
          setMessages((prev) => prev.map((m) => (m.id === assistantId ? updater(m) : m)));
        };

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
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataRaw += line.slice(5).trim();
              }
            }
            if (!dataRaw) continue;

            let payload: any;
            try {
              payload = JSON.parse(dataRaw);
            } catch {
              continue;
            }

            if (eventName === 'delta' && typeof payload.text === 'string') {
              updateAssistant((curr) => ({ ...curr, content: curr.content + payload.text }));
            } else if (eventName === 'tool_trace') {
              const trace = payload as ToolTrace;
              updateAssistant((curr) => ({
                ...curr,
                toolTraces: [...(curr.toolTraces ?? []), trace],
              }));
            } else if (eventName === 'cart_updated') {
              setCart(payload as CartState);
            } else if (eventName === 'ttft' && typeof payload.ttftMs === 'number') {
              updateAssistant((curr) => ({ ...curr, ttftMs: payload.ttftMs }));
            } else if (eventName === 'done') {
              if (payload.cart) setCart(payload.cart as CartState);
              updateAssistant((curr) => ({
                ...curr,
                content: payload.fullText || curr.content,
                recommendedProducts: (payload.recommendedProducts ?? []) as HybridSearchResult[],
                ttftMs: payload.ttftMs ?? curr.ttftMs,
                totalMs: payload.totalMs ?? curr.totalMs,
                isStreaming: false,
              }));
            } else if (eventName === 'error') {
              updateAssistant((curr) => ({
                ...curr,
                error: payload.message || 'The concierge encountered an upstream error.',
                isStreaming: false,
              }));
            }
          }
        }
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, isStreaming: false, error: 'Stream interrupted. Please try sending your message again.' }
                : m
            )
          );
        }
      } finally {
        setIsStreaming(false);
        streamAbortRef.current = null;
      }
    },
    [sessionId, isStreaming]
  );

  const resetChat = useCallback(async () => {
    streamAbortRef.current?.abort();
    setMessages([]);
    setIsStreaming(false);
    try {
      await fetch('/api/concierge/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
    } catch {
      // ignore
    }
  }, [sessionId]);

  const openConciergeWithPrompt = useCallback(
    (prompt?: string) => {
      setActiveView('concierge');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (prompt) {
        setTimeout(() => sendConciergeMessage(prompt), 80);
      }
    },
    [sendConciergeMessage]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#111827]">
      <Header
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        cartCount={cart.totals.itemCount}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Compact mobile view switcher */}
      <div className="flex md:hidden items-center gap-1 overflow-x-auto border-b border-zinc-200 bg-white px-4 py-2">
        {MOBILE_NAV.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <main className="flex-1">
        {activeView === 'catalog' && (
          <CatalogView
            onSelectProduct={setSelectedProduct}
            onQuickAdd={(sku) => addToCart(sku, 1)}
            onOpenConcierge={openConciergeWithPrompt}
          />
        )}

        {activeView === 'concierge' && (
          <ConciergeView
            messages={messages}
            isStreaming={isStreaming}
            cart={cart}
            onSendMessage={sendConciergeMessage}
            onResetChat={resetChat}
            onQuickAdd={(sku) => addToCart(sku, 1)}
            onUpdateQty={updateCartQty}
            onRemoveItem={removeCartItem}
            onOpenCheckout={() => setCartOpen(true)}
          />
        )}

        {activeView === 'metrics' && <MetricsView />}

        {activeView === 'architecture' && <ArchitectureView />}
      </main>

      <footer className="border-t border-zinc-200 bg-white py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-zinc-500">
            © 2026 Carty Shopping. Promo codes: <span className="font-mono text-zinc-700">CARTY10</span>,{' '}
            <span className="font-mono text-zinc-700">STUDIO25</span>,{' '}
            <span className="font-mono text-zinc-700">FREESHIP</span>.
          </p>
          <div className="flex items-center gap-5 text-xs text-zinc-500">
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => setActiveView('concierge')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              Concierge
            </button>
            <button
              type="button"
              onClick={() => setActiveView('metrics')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              Metrics
            </button>
            <button
              type="button"
              onClick={() => setActiveView('architecture')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              Architecture
            </button>
          </div>
        </div>
      </footer>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={addToCart}
        onAskConcierge={(prompt) => openConciergeWithPrompt(prompt)}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onApplyPromo={applyPromo}
        onRemovePromo={removePromo}
        onCheckout={checkout}
      />
    </div>
  );
}
