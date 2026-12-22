import { apiRequest } from './api.service';
import type { CartState, GuardrailVerdict, OrderConfirmation } from '../../src/types/commerce';

interface CartMutationPayload {
  ok: boolean;
  cart?: CartState;
  verdict?: GuardrailVerdict;
  message?: string;
  error?: string;
  order?: OrderConfirmation;
}

export const cartService = {
  async getCart(sessionId: string): Promise<CartState> {
    const res = await fetch(`/api/cart?sessionId=${encodeURIComponent(sessionId)}`);
    if (!res.ok) throw new Error('Unable to load cart state.');
    return (await res.json()) as CartState;
  },

  async addItem(
    sessionId: string,
    sku: string,
    quantity = 1
  ): Promise<{ ok: boolean; cart?: CartState; message?: string }> {
    const res = await apiRequest<CartMutationPayload>('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify({ sessionId, sku, quantity }),
    });
    return {
      ok: res.ok && Boolean(res.data.ok),
      cart: res.data.cart,
      message: res.data.verdict?.message ?? (res.ok ? undefined : 'Unable to add item.'),
    };
  },

  async updateItemQuantity(
    sessionId: string,
    sku: string,
    quantity: number
  ): Promise<{ ok: boolean; cart?: CartState; message?: string }> {
    const res = await apiRequest<CartMutationPayload>(
      `/api/cart/items/${encodeURIComponent(sku)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ sessionId, quantity }),
      }
    );
    return {
      ok: res.ok && Boolean(res.data.ok),
      cart: res.data.cart,
      message: res.data.verdict?.message ?? (res.ok ? undefined : 'Quantity limit reached.'),
    };
  },

  async removeItem(sessionId: string, sku: string): Promise<CartState | undefined> {
    const res = await fetch(
      `/api/cart/items/${encodeURIComponent(sku)}?sessionId=${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' }
    );
    const data = (await res.json()) as CartMutationPayload;
    return data.cart;
  },

  async applyPromo(
    sessionId: string,
    code: string
  ): Promise<{ ok: boolean; cart?: CartState; message: string }> {
    const res = await apiRequest<CartMutationPayload>('/api/cart/promo', {
      method: 'POST',
      body: JSON.stringify({ sessionId, code }),
    });
    return {
      ok: Boolean(res.data.ok),
      cart: res.data.cart,
      message: res.data.message || 'Promo check complete.',
    };
  },

  async removePromo(sessionId: string): Promise<CartState | undefined> {
    const res = await fetch(`/api/cart/promo?sessionId=${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
    const data = (await res.json()) as CartMutationPayload;
    return data.cart;
  },

  async checkout(
    sessionId: string,
    payload: { customerName: string; shippingCity: string; paymentMethod: 'card' | 'cod' }
  ): Promise<{ ok: boolean; cart?: CartState; order?: OrderConfirmation; error?: string }> {
    const res = await apiRequest<CartMutationPayload>('/api/cart/checkout', {
      method: 'POST',
      body: JSON.stringify({ sessionId, ...payload }),
    });
    return {
      ok: res.ok && Boolean(res.data.ok),
      cart: res.data.cart,
      order: res.data.order,
      error: res.data.error ?? (res.ok ? undefined : 'Checkout failed.'),
    };
  },
};
