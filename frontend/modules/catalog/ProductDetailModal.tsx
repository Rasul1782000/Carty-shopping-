import React, { useState, useEffect } from 'react';
import { X, Check, AlertCircle, MessageSquare } from 'lucide-react';
import type { Product } from '../../../src/types/commerce';
import { ProductVisual } from './ProductVisual';
import { CATALOG } from '../../../src/data/catalog';
import { formatINR } from '../../../src/utils/format';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (sku: string, quantity: number) => Promise<{ ok: boolean; message?: string }>;
  onAskConcierge: (prompt: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onAddToCart,
  onAskConcierge,
}) => {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setSelectedVariantIdx(0);
    setQuantity(1);
    setFeedback(null);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const variant = product.variants[selectedVariantIdx] ?? product.variants[0];
  const finalPrice = product.price + (variant?.priceDelta ?? 0);
  const xmasPrice = Math.round(finalPrice * 0.85);
  const inStock = variant.stock > 0;
  const maxAllowed = Math.min(variant.stock, product.maxPerOrder);

  const compatibleProducts = product.compatibleWith
    .map((sku) => CATALOG.find((p) => p.sku === sku))
    .filter((p): p is Product => Boolean(p));

  const handleAdd = async () => {
    setBusy(true);
    setFeedback(null);
    const res = await onAddToCart(variant.sku, quantity);
    setBusy(false);
    if (res.ok) {
      setFeedback({ type: 'ok', text: `Added ${quantity} × ${variant.label} to your cart.` });
    } else {
      setFeedback({ type: 'error', text: res.message || 'Could not add item due to stock limits.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1414]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto clean-scroll rounded-xl border border-[#E6DED3] bg-white shadow-xl animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E6DED3] bg-white text-[#5C524E] transition-colors hover:bg-[#FAF7F2] hover:text-[#1C1414] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          {/* Left Gallery */}
          <div className="md:col-span-6 bg-[#EFE9E0]">
            <ProductVisual
              name={product.name}
              imageUrl={product.imageUrl}
              svgKey={product.svgKey}
              className="aspect-[4/3] w-full md:h-full"
            />
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="md:col-span-6 flex flex-col justify-between p-6 md:p-8">
            <div className="space-y-5">
              <div className="space-y-1.5 pr-8">
                <p className="text-xs text-[#5C524E]">
                  {product.brand} · {product.category} · <span className="font-mono">{variant.sku}</span>
                </p>
                <h2 id="pdp-title" className="font-display text-2xl font-semibold tracking-tight text-[#1C1414]">
                  {product.name}
                </h2>
                <div className="flex flex-wrap items-baseline gap-3 pt-1">
                  <span className="font-mono text-xl font-semibold text-[#1C1414] tabular-nums">
                    {formatINR(finalPrice)}
                  </span>
                  <span className="text-xs font-medium text-[#8B1E2D] tabular-nums">
                    {formatINR(xmasPrice)} with XMAS15
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      !inStock
                        ? 'text-red-700'
                        : variant.stock <= 3
                        ? 'text-[#B07D2B]'
                        : 'text-[#1B4D3E]'
                    }`}
                  >
                    {!inStock
                      ? 'Out of stock'
                      : variant.stock <= 3
                      ? `Low stock · ${variant.stock} left`
                      : `In stock · ${variant.stock} available`}
                  </span>
                </div>
                <p className="text-[11px] text-[#5C524E]">Inclusive of festive offer eligibility · 18% GST calculated at checkout</p>
              </div>

              <p className="text-sm leading-relaxed text-[#5C524E]">{product.description}</p>

              {/* Variant Selector */}
              <div className="space-y-2 border-t border-[#EFE9E0] pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#1C1414]">Finish</span>
                  <span className="text-[#5C524E]">{variant.label}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v, idx) => {
                    const selected = idx === selectedVariantIdx;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantIdx(idx);
                          setQuantity(1);
                          setFeedback(null);
                        }}
                        className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'border-[#1C1414] bg-[#1C1414] text-[#FAF7F2]'
                            : 'border-[#E6DED3] bg-white text-[#1C1414] hover:border-[#B07D2B]'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-sm border border-black/15"
                          style={{ backgroundColor: v.colorHex }}
                          aria-hidden="true"
                        />
                        <span>{v.label}</span>
                        {v.stock === 0 && <span className={selected ? 'text-[#D6CCC0]' : 'text-red-700'}>(OOS)</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity & CTA */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3">
                  <div className="inline-flex h-10 items-center rounded-md border border-[#E6DED3] bg-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      className="h-full px-3 text-sm font-medium text-[#1C1414] hover:bg-[#FAF7F2] disabled:opacity-40 cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-mono text-sm tabular-nums text-[#1C1414]">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="h-full px-3 text-sm font-medium text-[#1C1414] hover:bg-[#FAF7F2] cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdd}
                    disabled={busy}
                    className={`h-10 flex-1 rounded-md px-5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      inStock
                        ? 'bg-[#8B1E2D] text-[#FAF7F2] hover:bg-[#6E1622] disabled:opacity-60'
                        : 'bg-[#EFE9E0] text-[#5C524E] hover:bg-[#E6DED3]'
                    }`}
                  >
                    {busy ? 'Checking stock…' : inStock ? 'Add to Cart' : 'Check Availability'}
                  </button>
                </div>

                <p className="text-[11px] text-[#5C524E]">
                  Max {product.maxPerOrder} per order · Live stock guardrail runs on every mutation
                  {quantity > maxAllowed && inStock && ' (current quantity exceeds limit and will be checked)'}
                </p>

                {feedback && (
                  <div
                    role="status"
                    className={`flex items-start gap-2 rounded-md border px-3 py-2 text-xs ${
                      feedback.type === 'ok'
                        ? 'border-[#1B4D3E]/25 bg-[#1B4D3E]/5 text-[#1B4D3E]'
                        : 'border-red-200 bg-red-50 text-red-800'
                    }`}
                  >
                    {feedback.type === 'ok' ? (
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}
              </div>

              {/* Specs */}
              <div className="border-t border-[#EFE9E0] pt-4 space-y-2">
                <h3 className="text-xs font-semibold text-[#1C1414]">Key specifications</h3>
                <ul className="space-y-1 text-xs text-[#5C524E]">
                  {product.specs.map((spec) => (
                    <li key={spec}>· {spec}</li>
                  ))}
                </ul>
                <p className="pt-1 text-xs text-[#5C524E]">Materials: {product.materials}</p>
              </div>

              {/* Compatibility */}
              {compatibleProducts.length > 0 && (
                <div className="border-t border-[#EFE9E0] pt-4 space-y-2">
                  <h3 className="text-xs font-semibold text-[#1C1414]">Pairs cleanly with</h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5C524E]">
                    {compatibleProducts.map((cp) => (
                      <span key={cp.sku}>
                        {cp.name} <span className="font-mono text-[#8A7D76]">({formatINR(cp.price)})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-[#EFE9E0] pt-4">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskConcierge(`Check stock and Christmas gifting pairings for ${product.name} (${variant.sku}).`);
                }}
                className="inline-flex items-center gap-2 text-xs font-medium text-[#8B1E2D] hover:text-[#6E1622] cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Ask the AI concierge about this item</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
