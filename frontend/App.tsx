import { useCallback, useEffect, useRef, useState } from 'react';
import { Header, type AppView } from './modules/shared/shared.module';
import { CatalogView, ProductDetailModal } from './modules/catalog/catalog.module';
import { ConciergeView } from './modules/concierge/concierge.module';
import { MetricsView } from './modules/metrics/metrics.module';
import { ArchitectureView } from './modules/architecture/architecture.module';
import { CartDrawer } from './modules/cart/cart.module';
import { cartService, conciergeService } from './services';
import type {
  CartState,
  ChatMessage,
  OrderConfirmation,
  Product,
} from '../src/types/commerce';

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
    freeShippingThreshold: 9999,
    amountToFreeShipping: 9999,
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
  const [showSaleBanner, setShowSaleBanner] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const streamAbortRef = useRef<AbortController | null>(null);

  const refreshCart = useCallback(async () => {
    try {
      const next = await cartService.getCart(sessionId);
      setCart(next);
    } catch {
      // Keep current cart state on transient failure
    }
  }, [sessionId]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(
    async (sku: string, quantity = 1): Promise<{ ok: boolean; message?: string }> => {
      try {
        const res = await cartService.addItem(sessionId, sku, quantity);
        if (res.cart) setCart(res.cart);
        return { ok: res.ok, message: res.message };
      } catch {
        return { ok: false, message: 'Network error while checking inventory.' };
      }
    },
    [sessionId]
  );

  const updateCartQty = useCallback(
    async (sku: string, quantity: number): Promise<{ ok: boolean; message?: string }> => {
      try {
        const res = await cartService.updateItemQuantity(sessionId, sku, quantity);
        if (res.cart) setCart(res.cart);
        return { ok: res.ok, message: res.message };
      } catch {
        return { ok: false, message: 'Network error while updating cart.' };
      }
    },
    [sessionId]
  );

  const removeCartItem = useCallback(
    async (sku: string) => {
      try {
        const next = await cartService.removeItem(sessionId, sku);
        if (next) setCart(next);
      } catch {
        // Ignore transient network error
      }
    },
    [sessionId]
  );

  const applyPromo = useCallback(
    async (code: string): Promise<{ ok: boolean; message: string }> => {
      try {
        const res = await cartService.applyPromo(sessionId, code);
        if (res.cart) setCart(res.cart);
        return { ok: res.ok, message: res.message };
      } catch {
        return { ok: false, message: 'Could not validate promo code.' };
      }
    },
    [sessionId]
  );

  const handleApplyChristmasBannerOffer = useCallback(async () => {
    await applyPromo('XMAS15');
    setCartOpen(true);
  }, [applyPromo]);

  const removePromo = useCallback(async () => {
    try {
      const next = await cartService.removePromo(sessionId);
      if (next) setCart(next);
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
        const res = await cartService.checkout(sessionId, payload);
        if (res.cart) setCart(res.cart);
        return { ok: res.ok, order: res.order, error: res.error };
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

      const updateAssistant = (updater: (curr: ChatMessage) => ChatMessage) => {
        setMessages((prev) => prev.map((m) => (m.id === assistantId ? updater(m) : m)));
      };

      try {
        await conciergeService.streamTurn(
          sessionId,
          trimmed,
          {
            onDelta: (delta) =>
              updateAssistant((curr) => ({ ...curr, content: curr.content + delta })),
            onToolTrace: (trace) =>
              updateAssistant((curr) => ({
                ...curr,
                toolTraces: [...(curr.toolTraces ?? []), trace],
              })),
            onCartUpdated: (nextCart) => setCart(nextCart),
            onFirstToken: (ttftMs) => updateAssistant((curr) => ({ ...curr, ttftMs })),
            onDone: (payload) => {
              if (payload.cart) setCart(payload.cart);
              updateAssistant((curr) => ({
                ...curr,
                content: payload.fullText || curr.content,
                recommendedProducts: payload.recommendedProducts,
                ttftMs: payload.ttftMs ?? curr.ttftMs,
                totalMs: payload.totalMs ?? curr.totalMs,
                isStreaming: false,
              }));
            },
            onError: (errMsg) =>
              updateAssistant((curr) => ({ ...curr, error: errMsg, isStreaming: false })),
          },
          controller.signal
        );
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          updateAssistant((curr) => ({
            ...curr,
            isStreaming: false,
            error: 'Stream interrupted. Please try sending your message again.',
          }));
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
      await conciergeService.resetThread(sessionId);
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
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1414]">
      <Header
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        cartCount={cart.totals.itemCount}
        onOpenCart={() => setCartOpen(true)}
        showSaleBanner={showSaleBanner}
        onDismissBanner={() => setShowSaleBanner(false)}
        onApplyChristmasOffer={handleApplyChristmasBannerOffer}
      />

      <div className="flex md:hidden items-center gap-1 overflow-x-auto border-b border-[#E6DED3] bg-white px-4 py-2">
        {MOBILE_NAV.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'bg-[#8B1E2D] text-[#FAF7F2]' : 'text-[#5C524E] hover:bg-[#FAF7F2]'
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
            onApplyPromoCode={async (code) => {
              await applyPromo(code);
              setCartOpen(true);
            }}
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

      <footer className="border-t border-[#E6DED3] bg-white py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 px-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#5C524E]">
            © 2026 Carty Shopping India. Christmas Utsav codes:{' '}
            <span className="font-mono text-[#8B1E2D]">XMAS15</span>,{' '}
            <span className="font-mono text-[#8B1E2D]">SANTA2500</span>,{' '}
            <span className="font-mono text-[#1B4D3E]">FREEDEL</span>. All prices in INR (₹).
          </p>
          <div className="flex items-center gap-5 text-xs text-[#5C524E]">
            <button type="button" onClick={() => setActiveView('catalog')} className="hover:text-[#1C1414] cursor-pointer">
              Catalog
            </button>
            <button type="button" onClick={() => setActiveView('concierge')} className="hover:text-[#1C1414] cursor-pointer">
              Concierge
            </button>
            <button type="button" onClick={() => setActiveView('metrics')} className="hover:text-[#1C1414] cursor-pointer">
              Metrics
            </button>
            <button type="button" onClick={() => setActiveView('architecture')} className="hover:text-[#1C1414] cursor-pointer">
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
