import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { hybridSearchCatalog } from './server/search';
import {
  addItemToCart,
  applyPromoToCart,
  checkoutCart,
  getCartState,
  removeCartItem,
  removePromoFromCart,
  sanitizeSessionId,
  updateCartItemQty,
} from './server/store';
import { resetConciergeSession, runConciergeTurn } from './server/gemini';
import { getMetricsSummary, recordSample } from './server/telemetry';
import { runVerificationSuite } from './server/tests';
import type { ProductCategory } from './src/types/commerce';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Hybrid Dense + Sparse SKU Catalog API
  app.get('/api/catalog', (req, res) => {
    const t0 = performance.now();
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    const rawCat = typeof req.query.category === 'string' ? req.query.category : 'All';
    const validCategories: Array<ProductCategory | 'All'> = ['All', 'Audio', 'Workspace', 'Kitchen', 'Carry'];
    const category = validCategories.find((c) => c.toLowerCase() === rawCat.toLowerCase()) ?? 'All';
    const inStockOnly = req.query.inStock === 'true';
    const maxPrice = typeof req.query.maxPrice === 'string' ? Number(req.query.maxPrice) : undefined;

    const results = hybridSearchCatalog({
      query,
      category,
      inStockOnly,
      maxPrice: maxPrice && Number.isFinite(maxPrice) ? maxPrice : undefined,
      limit: 20,
    });

    recordSample({
      endpoint: '/api/catalog',
      ttftMs: null,
      totalMs: performance.now() - t0,
      status: 'ok',
    });

    res.json({ query, category, count: results.length, results });
  });

  // Cart API (session-keyed atomic state with stock guardrails)
  app.get('/api/cart', (req, res) => {
    const sessionId = sanitizeSessionId(typeof req.query.sessionId === 'string' ? req.query.sessionId : undefined);
    res.json(getCartState(sessionId));
  });

  app.post('/api/cart/items', (req, res) => {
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

  app.patch('/api/cart/items/:sku', (req, res) => {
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

  app.delete('/api/cart/items/:sku', (req, res) => {
    const sessionId = sanitizeSessionId(
      typeof req.query.sessionId === 'string' ? req.query.sessionId : req.body?.sessionId
    );
    const result = removeCartItem(sessionId, req.params.sku);
    res.json(result);
  });

  app.post('/api/cart/promo', (req, res) => {
    const sessionId = sanitizeSessionId(req.body?.sessionId);
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const result = applyPromoToCart(sessionId, code);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json(result);
  });

  app.delete('/api/cart/promo', (req, res) => {
    const sessionId = sanitizeSessionId(
      typeof req.query.sessionId === 'string' ? req.query.sessionId : req.body?.sessionId
    );
    res.json({ ok: true, cart: removePromoFromCart(sessionId) });
  });

  app.post('/api/cart/checkout', (req, res) => {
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

  // Reset AI concierge conversation thread for a session
  app.post('/api/concierge/reset', (req, res) => {
    const sessionId = sanitizeSessionId(req.body?.sessionId);
    resetConciergeSession(sessionId);
    res.json({ ok: true });
  });

  // Real-time SSE Concierge Endpoint (Gemini Interactions API + Tool Calling)
  app.post('/api/concierge/stream', async (req, res) => {
    const sessionId = sanitizeSessionId(req.body?.sessionId);
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (!message) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const sendEvent = (eventName: string, data: unknown) => {
      res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const t0 = performance.now();
    sendEvent('meta', { sessionId, startedAt: new Date().toISOString() });

    try {
      const outcome = await runConciergeTurn(sessionId, message, {
        onDelta: (text) => sendEvent('delta', { text }),
        onToolTrace: (trace) => sendEvent('tool_trace', trace),
        onCartUpdated: () => sendEvent('cart_updated', getCartState(sessionId)),
        onFirstToken: (ttftMs) => sendEvent('ttft', { ttftMs: Math.round(ttftMs) }),
      });

      recordSample({
        endpoint: '/api/concierge/stream',
        ttftMs: outcome.ttftMs,
        totalMs: outcome.totalMs,
        toolCount: outcome.toolTraces.length,
        guardrailBlocks: outcome.guardrailBlocks,
        status: 'ok',
      });

      sendEvent('done', {
        fullText: outcome.fullText,
        recommendedProducts: outcome.recommendedProducts,
        cart: getCartState(sessionId),
        ttftMs: outcome.ttftMs !== null ? Math.round(outcome.ttftMs) : null,
        totalMs: Math.round(outcome.totalMs),
        toolCount: outcome.toolTraces.length,
      });
    } catch (err: any) {
      const totalMs = performance.now() - t0;
      const errMessage = err?.message || 'Unable to reach AI concierge service.';
      recordSample({
        endpoint: '/api/concierge/stream',
        ttftMs: null,
        totalMs,
        status: 'error',
      });

      sendEvent('error', {
        message: errMessage,
      });
    } finally {
      res.end();
    }
  });

  // Live session telemetry endpoint (real measured data only)
  app.get('/api/metrics', (_req, res) => {
    res.json(getMetricsSummary());
  });

  // Automated server-side verification suite runner
  app.post('/api/tests/run', async (_req, res) => {
    const t0 = performance.now();
    const report = await runVerificationSuite();
    recordSample({
      endpoint: '/api/tests/run',
      ttftMs: null,
      totalMs: performance.now() - t0,
      status: report.failed === 0 ? 'ok' : 'error',
    });
    res.json(report);
  });

  // Mount Vite middleware in development or static dist in production
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Carty Shopping server listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Carty Shopping server:', err);
  process.exit(1);
});
