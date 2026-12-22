import { Router } from 'express';
import {
  addItemToCart,
  applyPromoToCart,
  checkoutCart,
  getCartState,
  removeCartItem,
  removePromoFromCart,
  sanitizeSessionId,
  updateCartItemQty,
} from '../../services/cart.service.ts';
import { recordSample } from '../../services/telemetry.service.ts';

export const cartModuleRouter = Router();

cartModuleRouter.get('/', (req, res) => {
  const sessionId = sanitizeSessionId(typeof req.query.sessionId === 'string' ? req.query.sessionId : undefined);
  res.json(getCartState(sessionId));
});

cartModuleRouter.post('/items', (req, res) => {
  const t0 = performance.now();
  const sessionId = sanitizeSessionId(req.body?.sessionId);
  const sku = typeof req.body?.sku === 'string' ? req.body.sku : '';
  const quantity = typeof req.body?.quantity === 'number' ? Math.round(req.body.quantity) : 1;

  const result = addItemToCart(sessionId, sku, quantity);
  recordSample({
    endpoint: '/api/cart/items',
    ttftMs: null,
    totalMs: performance.now() - t0,
    guardrailBlocks: result.ok ? 0 : 1,
    status: result.ok ? 'ok' : 'error',
  });

  if (!result.ok) {
    res.status(409).json(result);
    return;
  }
  res.json(result);
});

cartModuleRouter.patch('/items/:sku', (req, res) => {
  const t0 = performance.now();
  const sessionId = sanitizeSessionId(req.body?.sessionId);
  const sku = req.params.sku;
  const quantity = typeof req.body?.quantity === 'number' ? Math.round(req.body.quantity) : 1;

  const result = updateCartItemQty(sessionId, sku, quantity);
  recordSample({
    endpoint: '/api/cart/items/:sku',
    ttftMs: null,
    totalMs: performance.now() - t0,
    guardrailBlocks: result.ok ? 0 : 1,
    status: result.ok ? 'ok' : 'error',
  });

  if (!result.ok) {
    res.status(409).json(result);
    return;
  }
  res.json(result);
});

cartModuleRouter.delete('/items/:sku', (req, res) => {
  const sessionId = sanitizeSessionId(
    typeof req.query.sessionId === 'string' ? req.query.sessionId : req.body?.sessionId
  );
  const result = removeCartItem(sessionId, req.params.sku);
  res.json(result);
});

cartModuleRouter.post('/promo', (req, res) => {
  const sessionId = sanitizeSessionId(req.body?.sessionId);
  const code = typeof req.body?.code === 'string' ? req.body.code : '';
  const result = applyPromoToCart(sessionId, code);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

cartModuleRouter.delete('/promo', (req, res) => {
  const sessionId = sanitizeSessionId(
    typeof req.query.sessionId === 'string' ? req.query.sessionId : req.body?.sessionId
  );
  res.json({ ok: true, cart: removePromoFromCart(sessionId) });
});

cartModuleRouter.post('/checkout', (req, res) => {
  const sessionId = sanitizeSessionId(req.body?.sessionId);
  const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
  const shippingCity = typeof req.body?.shippingCity === 'string' ? req.body.shippingCity.trim() : '';
  const paymentMethod = req.body?.paymentMethod === 'cod' ? 'cod' : 'card';

  if (!customerName || !shippingCity) {
    res.status(400).json({ ok: false, error: 'Please enter your name and shipping city.' });
    return;
  }

  const result = checkoutCart(sessionId, { customerName, shippingCity, paymentMethod });
  if (!result.ok) {
    res.status(409).json(result);
    return;
  }
  res.json(result);
});

export const CartBackendModule = {
  name: 'CartBackendModule',
  basePath: '/api/cart',
  router: cartModuleRouter,
};
