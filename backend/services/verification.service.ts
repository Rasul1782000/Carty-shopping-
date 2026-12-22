import crypto from 'node:crypto';
import { hybridSearchCatalog } from './search.service.ts';
import {
  addItemToCart,
  applyPromoToCart,
  checkCompatibilityForSku,
  checkStockGuardrail,
  deleteSessionCart,
  removeCartItem,
  updateCartItemQty,
} from './cart.service.ts';
import type { TestCaseResult, TestRunResponse } from '../../src/types/commerce.ts';

export async function runVerificationSuite(): Promise<TestRunResponse> {
  const runStart = performance.now();
  const testSession = `verify-${crypto.randomBytes(4).toString('hex')}`;
  const results: TestCaseResult[] = [];

  try {
    // 1. Hybrid dense + sparse search returns relevant ranked audio SKU
    {
      const t0 = performance.now();
      const hits = hybridSearchCatalog({ query: 'wireless noise cancelling headphones travel', limit: 3 });
      const passed = hits.length > 0 && hits[0].product.sku === 'CRT-AUD-01' && hits[0].rrfScore > 0;
      results.push({
        id: 'search-rrf-audio',
        suite: 'Hybrid Search',
        name: 'Dense + sparse RRF ranks ANC headphones first',
        status: passed ? 'passed' : 'failed',
        durationMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
        assertion: 'hits[0].sku === "CRT-AUD-01" && rrfScore > 0',
        details: hits.length
          ? `Top hit: ${hits[0].product.sku} (RRF ${hits[0].rrfScore}, dense ${hits[0].denseScore}, sparse ${hits[0].sparseScore})`
          : 'No results returned.',
      });
    }

    // 2. Out-of-stock guardrail intercepts zero-inventory SKU and suggests alternative
    {
      const t0 = performance.now();
      const verdict = checkStockGuardrail('CRT-KIT-01-STL', 1);
      const passed = !verdict.allowed && verdict.code === 'OUT_OF_STOCK' && Boolean(verdict.alternativeSku);
      results.push({
        id: 'guardrail-oos',
        suite: 'Stock Guardrail',
        name: 'Blocks out-of-stock variant and suggests in-stock alternative',
        status: passed ? 'passed' : 'failed',
        durationMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
        assertion: 'allowed === false && code === "OUT_OF_STOCK" && alternativeSku exists',
        details: `${verdict.code}: ${verdict.message}`,
      });
    }

    // 3. Oversell + max-order guardrail rejects excessive quantity
    {
      const t0 = performance.now();
      const verdict = checkStockGuardrail('CRT-WKS-01-ALU', 5);
      const passed = !verdict.allowed && (verdict.code === 'EXCEEDS_MAX_ORDER' || verdict.code === 'EXCEEDS_STOCK');
      results.push({
        id: 'guardrail-oversell',
        suite: 'Stock Guardrail',
        name: 'Prevents overselling low-stock desk lamp (stock: 2, max: 3)',
        status: passed ? 'passed' : 'failed',
        durationMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
        assertion: 'allowed === false && code in ["EXCEEDS_MAX_ORDER", "EXCEEDS_STOCK"]',
        details: `${verdict.code}: ${verdict.message}`,
      });
    }

    // 4. Atomic cart mutation lifecycle: add -> increment -> reject oversell -> remove
    {
      const t0 = performance.now();
      const addRes = addItemToCart(testSession, 'CRT-WKS-02-SLT', 1);
      const updRes = updateCartItemQty(testSession, 'CRT-WKS-02-SLT', 2);
      const overRes = updateCartItemQty(testSession, 'CRT-WKS-02-SLT', 9);
      const rmRes = removeCartItem(testSession, 'CRT-WKS-02-SLT');
      const passed =
        addRes.ok &&
        updRes.ok &&
        updRes.cart.totals.itemCount === 2 &&
        !overRes.ok &&
        overRes.cart.totals.itemCount === 2 &&
        rmRes.removed &&
        rmRes.cart.totals.itemCount === 0;
      results.push({
        id: 'cart-atomic-lifecycle',
        suite: 'Cart Mutation',
        name: 'Atomic add, increment, rollback on limit breach, and remove',
        status: passed ? 'passed' : 'failed',
        durationMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
        assertion: 'count transitions 1 -> 2 -> (blocked 9 keeps 2) -> 0',
        details: passed
          ? 'All 4 state transitions verified with zero partial mutation on rejected update.'
          : 'Unexpected cart state transition detected.',
      });
    }

    // 5. Christmas Sale promo threshold guardrail (SANTA2500 requires ₹15,000 minimum)
    {
      const t0 = performance.now();
      addItemToCart(testSession, 'CRT-KIT-03-CHK', 1); // ₹2,490
      const blocked = applyPromoToCart(testSession, 'SANTA2500');
      addItemToCart(testSession, 'CRT-CRY-01-CHR', 1); // +₹15,990 = ₹18,480
      const allowed = applyPromoToCart(testSession, 'SANTA2500');
      const passed = !blocked.ok && allowed.ok && allowed.cart.totals.discount === 2500;
      results.push({
        id: 'promo-threshold-guardrail',
        suite: 'Cart Mutation',
        name: 'Enforces minimum subtotal threshold on Christmas code SANTA2500',
        status: passed ? 'passed' : 'failed',
        durationMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
        assertion: 'rejected at ₹2,490, applied (-₹2,500) at ₹18,480',
        details: passed
          ? `Blocked: "${blocked.message}" · Applied discount: ₹${allowed.cart.totals.discount.toLocaleString('en-IN')}`
          : 'Promo threshold enforcement failed.',
      });
    }

    // 6. Compatibility tool-calling check for espresso machine
    {
      const t0 = performance.now();
      const compat = checkCompatibilityForSku('CRT-KIT-01');
      const passed = compat.ok && compat.compatibleItems.length >= 2;
      results.push({
        id: 'tool-compat-espresso',
        suite: 'Tool Calling',
        name: 'Compatibility resolver returns paired SKUs for Forma Espresso',
        status: passed ? 'passed' : 'failed',
        durationMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
        assertion: 'ok === true && compatibleItems.length >= 2',
        details: compat.compatibleItems.map((c) => `${c.sku} (${c.inStock ? 'in stock' : 'OOS'})`).join(' · '),
      });
    }
  } finally {
    deleteSessionCart(testSession);
  }

  const passed = results.filter((r) => r.status === 'passed').length;
  return {
    runId: `run-${Date.now().toString(36)}`,
    executedAt: new Date().toISOString(),
    totalTests: results.length,
    passed,
    failed: results.length - passed,
    totalDurationMs: Math.max(0.1, Number((performance.now() - runStart).toFixed(2))),
    results,
  };
}
