import React, { useState } from 'react';
import { X, Trash2, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import type { CartState, OrderConfirmation } from '../types/commerce';
import { ProductVisual } from './ProductVisual';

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

  const freeShipProgress = Math.min(
    100,
    Math.round(((cart.totals.subtotal - cart.totals.discount) / cart.totals.freeShippingThreshold) * 100)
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
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/35 backdrop-blur-[2px]"
      onClick={closeAndReset}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <aside
        className="flex h-full w-full max-w-[440px] flex-col bg-white shadow-2xl border-l border-zinc-200 animate-drawer-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-6 shrink-0">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-900">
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
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto clean-scroll px-6 py-5 space-y-5">
          {step === 'confirmed' && order ? (
            <div className="space-y-5 py-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-lg font-semibold text-zinc-900">
                    Order {order.orderId} Confirmed
                  </h3>
                  <p className="mt-1 text-sm text-zinc-600">
                    Preparing shipment for {order.customerName} in {order.shippingCity}. Payment method:{' '}
                    {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Card on File'}.
                  </p>
                </div>
              </div>

              <div className="border-t border-b border-zinc-200 py-4 space-y-2.5">
                {order.items.map((item) => (
                  <div key={item.sku} className="flex items-center justify-between text-xs text-zinc-700">
                    <span>
                      {item.quantity} × {item.name} ({item.variantLabel})
                    </span>
                    <span className="font-mono tabular-nums">${(item.unitPrice * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-sm font-semibold text-zinc-900">
                <span>Total charged</span>
                <span className="font-mono tabular-nums">${order.totals.total.toFixed(2)}</span>
              </div>

              <button
                type="button"
                onClick={closeAndReset}
                className="w-full rounded-md bg-zinc-900 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : step === 'checkout' ? (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900 cursor-pointer"
              >
                ← Back to cart
              </button>

              <div className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-zinc-700">Full name</span>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Maya Lin"
                    className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-zinc-700">Shipping city</span>
                  <input
                    required
                    type="text"
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    placeholder="Seattle, WA"
                    className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </label>

                <div className="space-y-2">
                  <span className="text-xs font-medium text-zinc-700">Payment method</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('card')}
                      className={`rounded-md border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        paymentMethod === 'card'
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                      }`}
                    >
                      Card Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className={`rounded-md border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        paymentMethod === 'cod'
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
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

              <div className="border-t border-zinc-200 pt-4 space-y-1.5 text-xs text-zinc-600">
                <div className="flex justify-between">
                  <span>Items ({cart.totals.itemCount})</span>
                  <span className="font-mono tabular-nums">${cart.totals.subtotal.toFixed(2)}</span>
                </div>
                {cart.totals.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({cart.promo?.code})</span>
                    <span className="font-mono tabular-nums">−${cart.totals.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-mono tabular-nums">
                    {cart.totals.shipping === 0 ? 'Free' : `$${cart.totals.shipping.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated tax</span>
                  <span className="font-mono tabular-nums">${cart.totals.estimatedTax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-zinc-200 pt-2 text-sm font-semibold text-zinc-900">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">${cart.totals.total.toFixed(2)}</span>
                </div>
              </div>
            </form>
          ) : cart.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="font-display text-base font-medium text-zinc-900">Your cart is empty</p>
              <p className="mt-1.5 max-w-[260px] text-xs leading-relaxed text-zinc-500">
                Add items from the catalog or ask the AI shopping concierge to build a tailored kit for you.
              </p>
            </div>
          ) : (
            <>
              {/* Free shipping progress */}
              <div className="space-y-2 pb-1">
                <div className="flex justify-between text-xs text-zinc-600">
                  <span>
                    {cart.totals.amountToFreeShipping > 0
                      ? `Add $${cart.totals.amountToFreeShipping.toFixed(2)} for free shipping`
                      : 'Free express shipping unlocked'}
                  </span>
                  <span className="font-mono tabular-nums">{freeShipProgress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div
                    className="h-full bg-[#1D4ED8] transition-all duration-300"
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
              <div className="divide-y divide-zinc-200">
                {cart.items.map((item) => (
                  <div key={item.sku} className="flex gap-4 py-4 first:pt-1">
                    <ProductVisual
                      name={item.name}
                      imageUrl={item.imageUrl}
                      svgKey={item.svgKey}
                      className="h-20 w-20 rounded-md shrink-0 border border-zinc-200"
                    />
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-900">{item.name}</p>
                          <p className="text-[11px] text-zinc-500">
                            {item.variantLabel} · <span className="font-mono">{item.sku}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.sku)}
                          aria-label={`Remove ${item.name}`}
                          className="text-zinc-400 hover:text-red-700 cursor-pointer p-0.5"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex h-7 items-center rounded border border-zinc-200 bg-white">
                          <button
                            type="button"
                            onClick={() => handleQty(item.sku, item.quantity - 1)}
                            aria-label={`Decrease quantity for ${item.name}`}
                            className="h-full px-2 text-xs text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                          >
                            −
                          </button>
                          <span className="w-6 text-center font-mono text-xs tabular-nums text-zinc-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleQty(item.sku, item.quantity + 1)}
                            aria-label={`Increase quantity for ${item.name}`}
                            className="h-full px-2 text-xs text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-mono text-sm font-medium text-zinc-900 tabular-nums">
                          ${(item.unitPrice * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <div className="border-t border-zinc-200 pt-4 space-y-2">
                {cart.promo ? (
                  <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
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
                      placeholder="Promo code (CARTY10, STUDIO25)"
                      className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
                    >
                      Apply
                    </button>
                  </form>
                )}
                {promoStatus && !cart.promo && (
                  <p className={`text-[11px] ${promoStatus.type === 'ok' ? 'text-emerald-700' : 'text-red-700'}`}>
                    {promoStatus.text}
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer Totals */}
        {step !== 'confirmed' && cart.items.length > 0 && (
          <div className="border-t border-zinc-200 bg-zinc-50/70 px-6 py-4 space-y-3 shrink-0">
            {step === 'cart' && (
              <div className="space-y-1 text-xs text-zinc-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">${cart.totals.subtotal.toFixed(2)}</span>
                </div>
                {cart.totals.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="font-mono tabular-nums">−${cart.totals.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-mono tabular-nums">
                    {cart.totals.shipping === 0 ? 'Free' : `$${cart.totals.shipping.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-zinc-200 pt-2 text-sm font-semibold text-zinc-900">
                  <span>Estimated total</span>
                  <span className="font-mono tabular-nums">${cart.totals.total.toFixed(2)}</span>
                </div>
              </div>
            )}

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1D4ED8] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full rounded-md bg-[#1D4ED8] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Confirming order…' : `Place Order · $${cart.totals.total.toFixed(2)}`}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
