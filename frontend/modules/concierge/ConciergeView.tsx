import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Plus,
} from 'lucide-react';
import type { CartState, ChatMessage, HybridSearchResult, ToolTrace } from '../../../src/types/commerce';
import { ProductVisual } from '../catalog/ProductVisual';
import { formatINR } from '../../../src/utils/format';

interface ConciergeViewProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  cart: CartState;
  onSendMessage: (text: string) => void;
  onResetChat: () => void;
  onQuickAdd: (sku: string) => Promise<{ ok: boolean; message?: string }>;
  onUpdateQty: (sku: string, qty: number) => Promise<{ ok: boolean; message?: string }>;
  onRemoveItem: (sku: string) => Promise<void>;
  onOpenCheckout: () => void;
}

const STARTER_PROMPTS = [
  'Build a desk setup under ₹30,000 and apply XMAS15',
  'Suggest Christmas Secret Santa gifts under ₹5,000',
  'Check stock on 5 Axis Task Lamps (CRT-WKS-01-ALU)',
  'Add the Forma Espresso machine in Raw Steel (OOS test)',
];

export const ConciergeView: React.FC<ConciergeViewProps> = ({
  messages,
  isStreaming,
  cart,
  onSendMessage,
  onResetChat,
  onQuickAdd,
  onUpdateQty,
  onRemoveItem,
  onOpenCheckout,
}) => {
  const [input, setInput] = useState('');
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isStreaming]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const toggleTrace = (id: string) => {
    setExpandedTraces((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleQty = async (sku: string, qty: number) => {
    setCartNotice(null);
    const res = await onUpdateQty(sku, qty);
    if (!res.ok && res.message) setCartNotice(res.message);
  };

  const handleCardAdd = async (hit: HybridSearchResult) => {
    setCartNotice(null);
    const variant = hit.product.variants.find((v) => v.stock > 0) ?? hit.product.variants[0];
    const res = await onQuickAdd(variant.sku);
    if (!res.ok && res.message) setCartNotice(res.message);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px] items-start">
        {/* Main Streaming Concierge Panel */}
        <section className="flex min-h-[calc(100vh-180px)] max-h-[calc(100vh-148px)] flex-col overflow-hidden rounded-xl border border-[#E6DED3] bg-white">
          {/* Panel header */}
          <div className="flex h-14 items-center justify-between border-b border-[#E6DED3] bg-[#FAF7F2] px-5 shrink-0">
            <div>
              <h1 className="font-display text-base font-semibold text-[#1C1414]">
                AI Shopping Concierge
              </h1>
              <p className="text-[11px] text-[#5C524E]">
                INR pricing · Christmas Utsav Sale (XMAS15 / SANTA2500) · Live stock guardrails
              </p>
            </div>
            <button
              type="button"
              onClick={onResetChat}
              disabled={isStreaming}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D6CCC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1414] hover:bg-[#FAF7F2] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              <span>New thread</span>
            </button>
          </div>

          {/* Messages scroll area */}
          <div className="flex-1 overflow-y-auto clean-scroll px-5 py-6 space-y-6">
            {messages.length === 0 ? (
              <div className="mx-auto max-w-lg py-10 space-y-6">
                <div className="space-y-2 text-center">
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1C1414]">
                    How can I help build your festive cart?
                  </h2>
                  <p className="text-sm text-[#5C524E]">
                    Ask for INR gift recommendations, verify live stock limits, check compatibility, or apply Christmas Utsav Sale offers.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => onSendMessage(prompt)}
                      className="rounded-lg border border-[#E6DED3] bg-[#FAF7F2] p-3.5 text-left text-xs font-medium leading-relaxed text-[#1C1414] transition-colors hover:border-[#8B1E2D] hover:bg-white hover:text-[#8B1E2D] cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} space-y-2.5 animate-fade-in-up`}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[82%] rounded-lg bg-[#1C1414] px-4 py-2.5 text-sm leading-relaxed text-[#FAF7F2]">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="w-full max-w-[92%] space-y-3">
                      {/* Tool Execution Traces */}
                      {msg.toolTraces && msg.toolTraces.length > 0 && (
                        <div className="divide-y divide-[#E6DED3] rounded-lg border border-[#E6DED3] bg-[#FAF7F2]">
                          {msg.toolTraces.map((trace: ToolTrace) => {
                            const isOpen = Boolean(expandedTraces[trace.id]);
                            return (
                              <div key={trace.id} className="text-xs">
                                <button
                                  type="button"
                                  onClick={() => toggleTrace(trace.id)}
                                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-[#EFE9E0]/60 cursor-pointer"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    {isOpen ? (
                                      <ChevronDown className="h-3.5 w-3.5 text-[#8A7D76] shrink-0" />
                                    ) : (
                                      <ChevronRight className="h-3.5 w-3.5 text-[#8A7D76] shrink-0" />
                                    )}
                                    <span className="font-mono font-medium text-[#1C1414] truncate">
                                      {trace.name}
                                    </span>
                                    <span
                                      className={`text-[11px] font-medium whitespace-nowrap ${
                                        trace.status === 'blocked' || trace.status === 'error'
                                          ? 'text-red-700'
                                          : 'text-[#1B4D3E]'
                                      }`}
                                    >
                                      {trace.status === 'blocked'
                                        ? 'Guardrail blocked'
                                        : trace.status === 'error'
                                        ? 'Error'
                                        : 'Verified'}
                                    </span>
                                  </div>
                                  <span className="font-mono text-[10px] text-[#8A7D76] tabular-nums shrink-0">
                                    {trace.durationMs.toFixed(1)} ms
                                  </span>
                                </button>
                                {isOpen && (
                                  <div className="border-t border-[#E6DED3] bg-white px-3 py-2.5 space-y-2 font-mono text-[11px] text-[#1C1414] overflow-x-auto">
                                    <div>
                                      <span className="text-[#8A7D76]">args: </span>
                                      <span>{JSON.stringify(trace.args)}</span>
                                    </div>
                                    <pre className="whitespace-pre-wrap break-words text-[10px] text-[#5C524E]">
                                      {JSON.stringify(trace.result, null, 2)}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Assistant text or error */}
                      {msg.error ? (
                        <div
                          role="alert"
                          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                        >
                          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                          <span>{msg.error}</span>
                        </div>
                      ) : (
                        <div className="text-sm leading-relaxed text-[#1C1414] whitespace-pre-wrap">
                          {msg.content || (msg.isStreaming ? 'Searching catalog and checking guardrails…' : '')}
                        </div>
                      )}

                      {/* Inline Recommended Products */}
                      {msg.recommendedProducts && msg.recommendedProducts.length > 0 && (
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-1">
                          {msg.recommendedProducts.map((hit) => (
                            <div
                              key={hit.product.id}
                              className="flex items-center gap-3 rounded-lg border border-[#E6DED3] bg-white p-2.5"
                            >
                              <ProductVisual
                                name={hit.product.name}
                                imageUrl={hit.product.imageUrl}
                                svgKey={hit.product.svgKey}
                                className="h-14 w-14 rounded shrink-0 border border-[#EFE9E0]"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-[#1C1414]">
                                  {hit.product.name}
                                </p>
                                <p className="font-mono text-[10px] text-[#5C524E] tabular-nums">
                                  {formatINR(hit.product.price)} · {hit.totalStock} left · RRF {hit.rrfScore.toFixed(3)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCardAdd(hit)}
                                className="inline-flex h-7 items-center gap-1 rounded border border-[#D6CCC0] bg-white px-2 text-[11px] font-medium text-[#1C1414] hover:border-[#8B1E2D] hover:bg-[#8B1E2D] hover:text-[#FAF7F2] cursor-pointer shrink-0 whitespace-nowrap"
                              >
                                <Plus className="h-3 w-3" />
                                <span>Add</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {(msg.ttftMs !== undefined || msg.totalMs !== undefined) && !msg.isStreaming && (
                        <p className="font-mono text-[10px] text-[#8A7D76] tabular-nums">
                          {msg.ttftMs !== undefined ? `TTFT ${msg.ttftMs} ms` : ''}
                          {msg.ttftMs !== undefined && msg.totalMs !== undefined ? ' · ' : ''}
                          {msg.totalMs !== undefined ? `Total ${msg.totalMs} ms` : ''}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          {/* Composer */}
          <form onSubmit={handleSubmit} className="border-t border-[#E6DED3] bg-[#FAF7F2] p-4 shrink-0">
            <div className="flex items-center gap-2.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isStreaming}
                placeholder="Ask for Christmas gifts in ₹, stock checks, or promo codes…"
                className="h-10 flex-1 rounded-md border border-[#D6CCC0] bg-white px-3.5 text-sm text-[#1C1414] placeholder:text-[#8A7D76] focus:border-[#8B1E2D] focus:outline-none focus:ring-2 focus:ring-[#8B1E2D]/15 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isStreaming || !input.trim()}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#8B1E2D] px-4 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#6E1622] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </div>
          </form>
        </section>

        {/* Sticky Live Cart Builder Sidebar */}
        <aside className="rounded-xl border border-[#E6DED3] bg-white lg:sticky lg:top-28">
          <div className="flex h-14 items-center justify-between border-b border-[#E6DED3] bg-[#FAF7F2] px-5 rounded-t-xl">
            <h2 className="font-display text-base font-semibold text-[#1C1414]">
              Live Cart ({cart.totals.itemCount})
            </h2>
            <span className="font-mono text-xs text-[#5C524E] tabular-nums">
              {formatINR(cart.totals.total)}
            </span>
          </div>

          <div className="max-h-[420px] overflow-y-auto clean-scroll px-5 py-4 space-y-3">
            {cartNotice && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{cartNotice}</span>
              </div>
            )}

            {cart.items.length === 0 ? (
              <p className="py-10 text-center text-xs leading-relaxed text-[#5C524E]">
                Items added by you or the concierge appear here instantly in INR with stock-guardrail checks.
              </p>
            ) : (
              <div className="divide-y divide-[#EFE9E0]">
                {cart.items.map((item) => (
                  <div key={item.sku} className="py-3 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#1C1414]">{item.name}</p>
                        <p className="text-[11px] text-[#5C524E]">
                          {item.variantLabel} · <span className="font-mono">{item.sku}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.sku)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#8A7D76] hover:text-red-700 cursor-pointer p-0.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="inline-flex h-6 items-center rounded border border-[#E6DED3] bg-[#FAF7F2]">
                        <button
                          type="button"
                          onClick={() => handleQty(item.sku, item.quantity - 1)}
                          className="px-2 text-xs text-[#1C1414] hover:bg-[#EFE9E0] cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-5 text-center font-mono text-[11px] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQty(item.sku, item.quantity + 1)}
                          className="px-2 text-xs text-[#1C1414] hover:bg-[#EFE9E0] cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-mono text-xs font-medium text-[#1C1414] tabular-nums">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[#E6DED3] bg-[#FAF7F2] px-5 py-4 space-y-3 rounded-b-xl">
            <div className="space-y-1 text-xs text-[#5C524E]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(cart.totals.subtotal)}</span>
              </div>
              {cart.totals.discount > 0 && (
                <div className="flex justify-between text-[#1B4D3E]">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Promo ({cart.promo?.code})
                  </span>
                  <span className="font-mono tabular-nums">−{formatINR(cart.totals.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-mono tabular-nums">
                  {cart.totals.shipping === 0 ? 'Free' : formatINR(cart.totals.shipping)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>GST (18%)</span>
                <span className="font-mono tabular-nums">{formatINR(cart.totals.estimatedTax)}</span>
              </div>
              <div className="flex justify-between border-t border-[#E6DED3] pt-2 text-sm font-semibold text-[#1C1414]">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatINR(cart.totals.total)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={cart.items.length === 0}
              onClick={onOpenCheckout}
              className="w-full rounded-md bg-[#8B1E2D] py-2 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#6E1622] disabled:opacity-40 cursor-pointer"
            >
              Review &amp; Checkout
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
