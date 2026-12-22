import { Router } from 'express';
import { getCartState, sanitizeSessionId } from '../../services/cart.service.ts';
import { resetConciergeSession, runConciergeTurn } from '../../services/concierge.service.ts';
import { recordSample } from '../../services/telemetry.service.ts';

export const conciergeModuleRouter = Router();

conciergeModuleRouter.post('/reset', (req, res) => {
  const sessionId = sanitizeSessionId(req.body?.sessionId);
  resetConciergeSession(sessionId);
  res.json({ ok: true });
});

conciergeModuleRouter.post('/stream', async (req, res) => {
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

    sendEvent('error', { message: errMessage });
  } finally {
    res.end();
  }
});

export const ConciergeBackendModule = {
  name: 'ConciergeBackendModule',
  basePath: '/api/concierge',
  router: conciergeModuleRouter,
};
