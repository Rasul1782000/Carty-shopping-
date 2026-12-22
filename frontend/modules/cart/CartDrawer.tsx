import React, { useState } from 'react';
import { X, Trash2, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import type { CartState, OrderConfirmation } from '../../../src/types/commerce';
import { ProductVisual } from '../catalog/ProductVisual';
import { formatINR } from '../../../src/utils/format';

interface CartDrawerProps {
  open: boolean;
  cart: CartState;
  onClose: () => void;
  onUpdateQty: (sku: string, quantity: number) => Promise<{ ok: boolean; message?: string }>;
  onRemoveItem: (sku: string) => Promise<void>;
  onApplyPromo: (code: string) => Promise<{ ok: boolean; message: string }>;
  onRemovePromo: () => Promise<void>;
  onCheckout: (payload: {
    customerName: string;
    shippingCity: string;
    paymentMethod: 'card' | 'cod';
  }) => Promise<{ ok: boolean; order?: OrderConfirmation; error?: string }>;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  cart,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onApplyPromo,
  onRemovePromo,
  onCheckout,
}) => {
  const [promoInput, setPromoInput] = useState('');
  const [promoStatus, setPromoStatus] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [guardrailNotice, setGuardrailNotice] = useState<string | null>(null);
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cod'>('card');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderConfirmation | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const freeShipProgress = Math.max(
    0,
    Math.min(
      100,
      Math.round(((cart.totals.subtotal - cart.totals.discount) / cart.totals.freeShippingThreshold) * 100)
    )
  );

  const handleQty = async (sku: string, qty: number) => {
    setGuardrailNotice(null);
    const res = await onUpdateQty(sku, qty);
    if (!res.ok && res.message) {
      setGuardrailNotice(res.message);
    }
  };

  const handlePromoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    const res = await onApplyPromo(promoInput.trim());
    setPromoStatus({ type: res.ok ? 'ok' : 'error', text: res.message });
    if (res.ok) setPromoInput('');
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    setSubmitting(true);
    const res = await onCheckout({ customerName, shippingCity, paymentMethod });
    setSubmitting(false);
    if (!res.ok) {
      setCheckoutError(res.error || 'Could not complete order.');
      return;
    }
    if (res.order) {
      setOrder(res.order);
      setStep('confirmed');
      setCustomerName('');
      setShippingCity('');
    }
  };

  const closeAndReset = () => {
    if (step === 'confirmed') setStep('cart');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1C1414]/40 backdrop-blur-[2px]"
      onClick={closeAndReset}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <aside
        className="flex h-full w-full max-w-[440px] flex-col bg-white shadow-2xl border-l border-[#E6DED3] animate-drawer-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex h-16 items-center justify-between border-b border-[#E6DED3] px-6 shrink-0 bg-[#FAF7F2]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#1C1414]">
              {step === 'cart'
                ? `Your Cart (${cart.totals.itemCount})`
                : step === 'checkout'
                ? 'Express Checkout'
                : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAndReset}
            aria-label="Close cart"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5C524E] hover:bg-[#EFE9E0] hover:text-[#1C1414] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto clean-scroll px-6 py-5 space-y-5">
          {step === 'confirmed' && order ? (
            <div className="space-y-5 py-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-6 w-6 text-[#1B4D3E] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#1C1414]">
                    Order {order.orderId} Confirmed
                  </h3>
                  <p className="mt-1 text-sm text-[#5C524E]">
                    Preparing Christmas dispatch for {order.customerName} in {order.shippingCity}. Payment method:{' '}
                    {order.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'UPI / Card'}.
                  </p>
                </div>
              </div>

              <div className="border-t border-b border-[#E6DED3] py-4 space-y-2.5">
                {order.items.map((item) => (
                  <div key={item.sku} className="flex items-center justify-between text-xs text-[#1C1414]">
                    <span>
                      {item.quantity} × {item.name} ({item.variantLabel})
                    </span>
                    <span className="font-mono tabular-nums">{formatINR(item.unitPrice * item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-sm font-semibold text-[#1C1414]">
                <span>Total payable</span>
                <span className="font-mono tabular-nums">{formatINR(order.totals.total)}</span>
              </div>

              <button
                type="button"
                onClick={closeAndReset}
                className="w-full rounded-md bg-[#1C1414] py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#332725] cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : step === 'checkout' ? (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="text-xs font-medium text-[#5C524E] hover:text-[#1C1414] cursor-pointer"
              >
                ← Back to cart
              </button>

              <div className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#1C1414]">Full name</span>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-md border border-[#D6CCC0] bg-white px-3 py-2 text-sm text-[#1C1414] focus:border-[#8B1E2D] focus:outline-none focus:ring-2 focus:ring-[#8B1E2D]/15"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#1C1414]">City & State</span>
                  <input
                    required
                    type="text"
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    placeholder="Bengaluru, Karnataka"
                    className="w-full rounded-md border border-[#D6CCC0] bg-white px-3 py-2 text-sm text-[#1C1414] focus:border-[#8B1E2D] focus:outline-none focus:ring-2 focus:ring-[#8B1E2D]/15"
                  />
                </label>

                <div className="space-y-2">
                  <span className="text-xs font-medium text-[#1C1414]">Payment method</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('card')}
                      className={`rounded-md border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        paymentMethod === 'card'
                          ? 'border-[#1C1414] bg-[#1C1414] text-[#FAF7F2]'
                          : 'border-[#E6DED3] bg-white text-[#1C1414] hover:border-[#B07D2B]'
                      }`}
                    >
                      UPI / Card
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className={`rounded-md border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        paymentMethod === 'cod'
                          ? 'border-[#1C1414] bg-[#1C1414] text-[#FAF7F2]'
                          : 'border-[#E6DED3] bg-white text-[#1C1414] hover:border-[#B07D2B]'
                      }`}
                    >
                      Cash on Delivery
                    </button>
                  </div>
                </div>
              </div>

              {checkoutError && (
                <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{checkoutError}</span>
                </div>
              )}

              <div className="border-t border-[#E6DED3] pt-4 space-y-1.5 text-xs text-[#5C524E]">
                <div className="flex justify-between">
                  <span>Items ({cart.totals.itemCount})</span>
                  <span className="font-mono tabular-nums">{formatINR(cart.totals.subtotal)}</span>
                </div>
                {cart.totals.discount > 0 && (
                  <div className="flex justify-between text-[#1B4D3E]">
                    <span>Christmas Savings ({cart.promo?.code})</span>
                    <span className="font-mono tabular-nums">−{formatINR(cart.totals.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Pan-India Delivery</span>
                  <span className="font-mono tabular-nums">
                    {cart.totals.shipping === 0 ? 'Free' : formatINR(cart.totals.shipping)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated GST (18%)</span>
                  <span className="font-mono tabular-nums">{formatINR(cart.totals.estimatedTax)}</span>
                </div>
                <div className="flex justify-between border-t border-[#E6DED3] pt-2 text-sm font-semibold text-[#1C1414]">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">{formatINR(cart.totals.total)}</span>
                </div>
              </div>
            </form>
          ) : cart.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="font-display text-lg font-medium text-[#1C1414]">Your cart is empty</p>
              <p className="mt-1.5 max-w-[260px] text-xs leading-relaxed text-[#5C524E]">
                Add festive gifts from the catalog or ask the AI shopping concierge to curate a setup with code XMAS15.
              </p>
            </div>
          ) : (
            <>
              {/* Free delivery progress */}
              <div className="space-y-2 pb-1">
                <div className="flex justify-between text-xs text-[#5C524E]">
                  <span>
                    {cart.totals.amountToFreeShipping > 0
                      ? `Add ${formatINR(cart.totals.amountToFreeShipping)} for free delivery`
                      : 'Free pan-India express delivery unlocked'}
                  </span>
                  <span className="font-mono tabular-nums">{freeShipProgress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFE9E0]">
                  <div
                    className="h-full bg-[#1B4D3E] transition-all duration-300"
                    style={{ width: `${Math.max(4, freeShipProgress)}%` }}
                  />
                </div>
              </div>

              {guardrailNotice && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{guardrailNotice}</span>
                </div>
              )}

              {/* Items */}
              <div className="divide-y divide-[#EFE9E0]">
                {cart.items.map((item) => (
                  <div key={item.sku} className="flex gap-4 py-4 first:pt-1">
                    <ProductVisual
                      name={item.name}
                      imageUrl={item.imageUrl}
                      svgKey={item.svgKey}
                      className="h-20 w-20 rounded-md shrink-0 border border-[#E6DED3]"
                    />
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#1C1414]">{item.name}</p>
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

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex h-7 items-center rounded border border-[#E6DED3] bg-white">
                          <button
                            type="button"
                            onClick={() => handleQty(item.sku, item.quantity - 1)}
                            aria-label={`Decrease quantity for ${item.name}`}
                            className="h-full px-2 text-xs text-[#1C1414] hover:bg-[#FAF7F2] cursor-pointer"
                          >
                            −
                          </button>
                          <span className="w-6 text-center font-mono text-xs tabular-nums text-[#1C1414]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleQty(item.sku, item.quantity + 1)}
                            aria-label={`Increase quantity for ${item.name}`}
                            className="h-full px-2 text-xs text-[#1C1414] hover:bg-[#FAF7F2] cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-mono text-sm font-medium text-[#1C1414] tabular-nums">
                          {formatINR(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <div className="border-t border-[#E6DED3] pt-4 space-y-2">
                {cart.promo ? (
                  <div className="flex items-center justify-between rounded-md border border-[#1B4D3E]/25 bg-[#1B4D3E]/5 px-3 py-2 text-xs text-[#1B4D3E]">
                    <span>
                      Code <strong className="font-mono">{cart.promo.code}</strong> applied ({cart.promo.description})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPromoStatus(null);
                        onRemovePromo();
                      }}
                      className="font-medium underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePromoSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Code: XMAS15, SANTA2500"
                      className="flex-1 rounded-md border border-[#D6CCC0] bg-white px-3 py-1.5 text-xs text-[#1C1414] placeholder:text-[#8A7D76] focus:border-[#8B1E2D] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-md border border-[#D6CCC0] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1414] hover:bg-[#FAF7F2] cursor-pointer whitespace-nowrap"
                    >
                      Apply
                    </button>
                  </form>
                )}
                {promoStatus && !cart.promo && (
                  <p className={`text-[11px] ${promoStatus.type === 'ok' ? 'text-[#1B4D3E]' : 'text-red-700'}`}>
                    {promoStatus.text}
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer Totals */}
        {step !== 'confirmed' && cart.items.length > 0 && (
          <div className="border-t border-[#E6DED3] bg-[#FAF7F2] px-6 py-4 space-y-3 shrink-0">
            {step === 'cart' && (
              <div className="space-y-1 text-xs text-[#5C524E]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatINR(cart.totals.subtotal)}</span>
                </div>
                {cart.totals.discount > 0 && (
                  <div className="flex justify-between text-[#1B4D3E]">
                    <span>Christmas Savings</span>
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
                  <span>Estimated GST (18%)</span>
                  <span className="font-mono tabular-nums">{formatINR(cart.totals.estimatedTax)}</span>
                </div>
                <div className="flex justify-between border-t border-[#E6DED3] pt-2 text-sm font-semibold text-[#1C1414]">
                  <span>Estimated total</span>
                  <span className="font-mono tabular-nums">{formatINR(cart.totals.total)}</span>
                </div>
              </div>
            )}

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#8B1E2D] py-2.5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#6E1622] cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full rounded-md bg-[#8B1E2D] py-2.5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#6E1622] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Confirming order…' : `Place Order · ${formatINR(cart.totals.total)}`}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
