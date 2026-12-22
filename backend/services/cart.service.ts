import crypto from 'node:crypto';
import {
  CATALOG,
  FLAT_SHIPPING_COST,
  FREE_SHIPPING_THRESHOLD,
  PROMO_RULES,
  TAX_RATE,
  getProductBySku,
} from '../../src/data/catalog.ts';
import type {
  AppliedPromo,
  CartItem,
  CartState,
  CartTotals,
  GuardrailVerdict,
  OrderConfirmation,
} from '../../src/types/commerce.ts';

interface InternalSessionCart {
  sessionId: string;
  items: CartItem[];
  promoCode: string | null;
  updatedAt: string;
}

const sessionStore = new Map<string, InternalSessionCart>();

function getOrCreateSession(sessionId: string): InternalSessionCart {
  const safeId = sanitizeSessionId(sessionId);
  let cart = sessionStore.get(safeId);
  if (!cart) {
    cart = {
      sessionId: safeId,
      items: [],
      promoCode: null,
      updatedAt: new Date().toISOString(),
    };
    sessionStore.set(safeId, cart);
  }
  return cart;
}

export function sanitizeSessionId(raw?: string): string {
  if (!raw || typeof raw !== 'string') return 'default-session';
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || 'default-session';
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

function computeTotals(items: CartItem[], promoCode: string | null): { totals: CartTotals; promo: AppliedPromo | null } {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0));
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  let discount = 0;
  let freeShipOverride = false;
  let promo: AppliedPromo | null = null;

  if (promoCode && PROMO_RULES[promoCode]) {
    const rule = PROMO_RULES[promoCode];
    if (subtotal >= rule.minSubtotal) {
      if (rule.discountType === 'percent') {
        discount = roundMoney(subtotal * (rule.value / 100));
      } else if (rule.discountType === 'fixed') {
        discount = roundMoney(Math.min(subtotal, rule.value));
      } else if (rule.discountType === 'freeship') {
        freeShipOverride = true;
      }
      promo = {
        code: promoCode,
        description: rule.description,
        savings: rule.discountType === 'freeship' ? (subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_COST) : discount,
      };
    }
  }

  const discountedSubtotal = Math.max(0, roundMoney(subtotal - discount));
  const shipping =
    itemCount === 0 || freeShipOverride || discountedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : FLAT_SHIPPING_COST;
  const estimatedTax = roundMoney(discountedSubtotal * TAX_RATE);
  const total = roundMoney(discountedSubtotal + shipping + estimatedTax);
  const amountToFreeShipping = Math.max(0, roundMoney(FREE_SHIPPING_THRESHOLD - discountedSubtotal));

  return {
    promo,
    totals: {
      itemCount,
      subtotal,
      discount,
      shipping,
      estimatedTax,
      total,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      amountToFreeShipping,
    },
  };
}

export function getCartState(sessionId: string): CartState {
  const cart = getOrCreateSession(sessionId);
  const { totals, promo } = computeTotals(cart.items, cart.promoCode);
  return {
    sessionId: cart.sessionId,
    items: cart.items.map((item) => ({ ...item })),
    promo,
    totals,
    updatedAt: cart.updatedAt,
  };
}

export function deleteSessionCart(sessionId: string): void {
  sessionStore.delete(sanitizeSessionId(sessionId));
}

function findInStockAlternative(category: string, excludeProductId: string) {
  return CATALOG.find(
    (p) =>
      p.id !== excludeProductId &&
      p.category === category &&
      p.variants.some((v) => v.stock > 0)
  );
}

export function checkStockGuardrail(
  skuOrVariantSku: string,
  requestedQty: number
): GuardrailVerdict {
  if (!Number.isFinite(requestedQty) || requestedQty < 1 || !Number.isInteger(requestedQty)) {
    return {
      allowed: false,
      code: 'INVALID_QTY',
      message: 'Quantity must be a positive whole number.',
      availableStock: 0,
      requestedQty,
    };
  }

  const match = getProductBySku(skuOrVariantSku);
  if (!match || !match.variant) {
    return {
      allowed: false,
      code: 'INVALID_SKU',
      message: `SKU "${skuOrVariantSku}" was not found in the active catalog.`,
      availableStock: 0,
      requestedQty,
    };
  }

  const { product, variant } = match;
  if (variant.stock <= 0) {
    const inStockVariant = product.variants.find((v) => v.stock > 0);
    const alt = inStockVariant ? null : findInStockAlternative(product.category, product.id);
    return {
      allowed: false,
      code: 'OUT_OF_STOCK',
      message: inStockVariant
        ? `${product.name} (${variant.label}) is out of stock. ${inStockVariant.label} (${inStockVariant.sku}) has ${inStockVariant.stock} units available.`
        : `${product.name} (${variant.label}) is currently out of stock.`,
      availableStock: 0,
      requestedQty,
      alternativeSku: inStockVariant?.sku ?? alt?.variants.find((v) => v.stock > 0)?.sku,
      alternativeName: inStockVariant ? `${product.name} — ${inStockVariant.label}` : alt?.name,
    };
  }

  if (requestedQty > product.maxPerOrder) {
    return {
      allowed: false,
      code: 'EXCEEDS_MAX_ORDER',
      message: `Order limit guardrail: maximum ${product.maxPerOrder} units of ${product.name} per order (requested ${requestedQty}).`,
      availableStock: variant.stock,
      requestedQty,
    };
  }

  if (requestedQty > variant.stock) {
    return {
      allowed: false,
      code: 'EXCEEDS_STOCK',
      message: `Stock guardrail: only ${variant.stock} unit${variant.stock === 1 ? '' : 's'} of ${product.name} (${variant.label}) remain in inventory (requested ${requestedQty}).`,
      availableStock: variant.stock,
      requestedQty,
    };
  }

  return {
    allowed: true,
    code: 'OK',
    message: `Verified ${requestedQty} unit${requestedQty === 1 ? '' : 's'} available (${variant.stock} in stock, max ${product.maxPerOrder}/order).`,
    availableStock: variant.stock,
    requestedQty,
  };
}

export function addItemToCart(
  sessionId: string,
  skuOrVariantSku: string,
  quantity: number
): { ok: boolean; cart: CartState; verdict: GuardrailVerdict; addedItem?: CartItem } {
  const cart = getOrCreateSession(sessionId);
  const match = getProductBySku(skuOrVariantSku);

  if (!match || !match.variant) {
    const verdict = checkStockGuardrail(skuOrVariantSku, quantity);
    return { ok: false, cart: getCartState(sessionId), verdict };
  }

  const { product, variant } = match;
  const existing = cart.items.find((i) => i.sku === variant.sku);
  const targetQty = (existing?.quantity ?? 0) + quantity;
  const verdict = checkStockGuardrail(variant.sku, targetQty);

  if (!verdict.allowed) {
    return { ok: false, cart: getCartState(sessionId), verdict };
  }

  if (existing) {
    existing.quantity = targetQty;
    cart.updatedAt = new Date().toISOString();
    return { ok: true, cart: getCartState(sessionId), verdict, addedItem: { ...existing } };
  }

  const newItem: CartItem = {
    sku: variant.sku,
    productId: product.id,
    variantId: variant.id,
    variantLabel: variant.label,
    name: product.name,
    category: product.category,
    unitPrice: product.price + variant.priceDelta,
    quantity: targetQty,
    maxAvailable: Math.min(variant.stock, product.maxPerOrder),
    imageUrl: product.imageUrl,
    svgKey: product.svgKey,
  };
  cart.items.push(newItem);
  cart.updatedAt = new Date().toISOString();
  return { ok: true, cart: getCartState(sessionId), verdict, addedItem: { ...newItem } };
}

function reconcilePromo(cart: InternalSessionCart): void {
  if (!cart.promoCode) return;
  const rule = PROMO_RULES[cart.promoCode];
  if (!rule) {
    cart.promoCode = null;
    return;
  }
  const subtotal = roundMoney(cart.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));
  if (cart.items.length === 0 || subtotal < rule.minSubtotal) {
    cart.promoCode = null;
  }
}

export function updateCartItemQty(
  sessionId: string,
  sku: string,
  quantity: number
): { ok: boolean; cart: CartState; verdict: GuardrailVerdict } {
  const cart = getOrCreateSession(sessionId);
  const normalized = sku.trim().toUpperCase();
  const idx = cart.items.findIndex((i) => i.sku.toUpperCase() === normalized);

  if (idx === -1) {
    return {
      ok: false,
      cart: getCartState(sessionId),
      verdict: {
        allowed: false,
        code: 'INVALID_SKU',
        message: `Item ${sku} is not in your cart.`,
        availableStock: 0,
        requestedQty: quantity,
      },
    };
  }

  if (quantity <= 0) {
    cart.items.splice(idx, 1);
    reconcilePromo(cart);
    cart.updatedAt = new Date().toISOString();
    return {
      ok: true,
      cart: getCartState(sessionId),
      verdict: {
        allowed: true,
        code: 'OK',
        message: `Removed ${sku} from cart.`,
        availableStock: 0,
        requestedQty: 0,
      },
    };
  }

  const verdict = checkStockGuardrail(cart.items[idx].sku, quantity);
  if (!verdict.allowed) {
    return { ok: false, cart: getCartState(sessionId), verdict };
  }

  cart.items[idx].quantity = quantity;
  reconcilePromo(cart);
  cart.updatedAt = new Date().toISOString();
  return { ok: true, cart: getCartState(sessionId), verdict };
}

export function removeCartItem(sessionId: string, sku: string): { ok: boolean; cart: CartState; removed: boolean } {
  const cart = getOrCreateSession(sessionId);
  const normalized = sku.trim().toUpperCase();
  const before = cart.items.length;
  cart.items = cart.items.filter((i) => i.sku.toUpperCase() !== normalized);
  const removed = cart.items.length < before;
  if (removed) {
    reconcilePromo(cart);
    cart.updatedAt = new Date().toISOString();
  }
  return { ok: true, cart: getCartState(sessionId), removed };
}

export function applyPromoToCart(
  sessionId: string,
  code: string
): { ok: boolean; cart: CartState; message: string } {
  const cart = getOrCreateSession(sessionId);
  const normalized = code.trim().toUpperCase();
  const rule = PROMO_RULES[normalized];

  if (!rule) {
    return {
      ok: false,
      cart: getCartState(sessionId),
      message: `Promo code "${normalized}" is not valid. Try XMAS15, SANTA2500, or FREEDEL.`,
    };
  }

  const subtotal = roundMoney(cart.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));
  if (subtotal < rule.minSubtotal) {
    return {
      ok: false,
      cart: getCartState(sessionId),
      message: `${normalized} requires a minimum subtotal of ₹${rule.minSubtotal.toLocaleString('en-IN')} (current: ₹${subtotal.toLocaleString('en-IN')}).`,
    };
  }

  cart.promoCode = normalized;
  cart.updatedAt = new Date().toISOString();
  return {
    ok: true,
    cart: getCartState(sessionId),
    message: `Applied ${normalized}: ${rule.description}.`,
  };
}

export function removePromoFromCart(sessionId: string): CartState {
  const cart = getOrCreateSession(sessionId);
  cart.promoCode = null;
  cart.updatedAt = new Date().toISOString();
  return getCartState(sessionId);
}

export function checkCompatibilityForSku(skuOrVariantSku: string): {
  ok: boolean;
  baseSku?: string;
  baseName?: string;
  compatibleItems: Array<{ sku: string; name: string; price: number; category: string; inStock: boolean; reason: string }>;
} {
  const match = getProductBySku(skuOrVariantSku);
  if (!match) {
    return { ok: false, compatibleItems: [] };
  }
  const { product } = match;
  const compat = product.compatibleWith
    .map((targetSku) => CATALOG.find((p) => p.sku === targetSku))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((item) => ({
      sku: item.sku,
      name: item.name,
      price: item.price,
      category: item.category,
      inStock: item.variants.some((v) => v.stock > 0),
      reason:
        product.category === 'Kitchen' && item.category === 'Kitchen'
          ? 'Calibrated for 58mm extraction and workflow pairing.'
          : item.sku === 'CRT-WKS-04'
          ? 'Delivers PD 3.1 power tailored for this device.'
          : item.sku === 'CRT-WKS-05'
          ? 'Matched USB4 / angled cable kit for tidy routing.'
          : 'Designed to integrate cleanly in the same setup.',
    }));

  return {
    ok: true,
    baseSku: product.sku,
    baseName: product.name,
    compatibleItems: compat,
  };
}

export function checkoutCart(
  sessionId: string,
  payload: { customerName: string; shippingCity: string; paymentMethod: 'card' | 'cod' }
): { ok: boolean; order?: OrderConfirmation; error?: string; cart: CartState } {
  const cart = getOrCreateSession(sessionId);
  if (cart.items.length === 0) {
    return { ok: false, error: 'Your cart is empty.', cart: getCartState(sessionId) };
  }

  for (const item of cart.items) {
    const verdict = checkStockGuardrail(item.sku, item.quantity);
    if (!verdict.allowed) {
      return { ok: false, error: verdict.message, cart: getCartState(sessionId) };
    }
  }

  const state = getCartState(sessionId);
  const orderId = `CS-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${Date.now().toString().slice(-4)}`;
  const order: OrderConfirmation = {
    orderId,
    customerName: payload.customerName.trim().slice(0, 80),
    shippingCity: payload.shippingCity.trim().slice(0, 80),
    paymentMethod: payload.paymentMethod === 'cod' ? 'cod' : 'card',
    items: state.items,
    totals: state.totals,
    promoCode: state.promo?.code ?? null,
    createdAt: new Date().toISOString(),
  };

  cart.items = [];
  cart.promoCode = null;
  cart.updatedAt = new Date().toISOString();

  return { ok: true, order, cart: getCartState(sessionId) };
}
