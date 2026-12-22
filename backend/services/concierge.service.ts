import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { hybridSearchCatalog } from './search.service.ts';
import {
  addItemToCart,
  applyPromoToCart,
  checkCompatibilityForSku,
  checkStockGuardrail,
  getCartState,
  removeCartItem,
  updateCartItemQty,
} from './cart.service.ts';
import type { HybridSearchResult, ProductCategory, ToolTrace } from '../../src/types/commerce.ts';

let cachedClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

const sessionInteractionMap = new Map<string, string>();

export function resetConciergeSession(sessionId: string): void {
  sessionInteractionMap.delete(sessionId);
}

const SYSTEM_INSTRUCTION = `You are the Carty Shopping Concierge, a warm, sharp, product-savvy shopping specialist for Carty Shopping India (an architectural design, audio, workspace, kitchen, and carry goods storefront celebrating the Christmas Utsav Sale).

Core responsibilities:
1. Always quote all prices, subtotals, discounts, shipping, and GST in Indian Rupees (₹ / INR) using Indian formatting (e.g., ₹24,990, ₹9,999). Never use USD ($).
2. Always ground product advice, prices, SKUs, and inventory in real tool outputs. Never invent products, prices, or stock levels.
3. Before claiming an item is available or adding it to the cart, use \`search_catalog\` to retrieve accurate SKUs and \`check_stock_guardrail\` or \`add_to_cart\` to enforce real-time inventory and max-per-order limits.
4. If a stock guardrail blocks an action (out of stock, exceeds stock, or exceeds order limit), politely explain the exact reason and immediately present the in-stock alternative returned by the tool.
5. When a customer asks to build a bundle, festive gift, or setup (e.g., desk setup, travel kit, espresso station, Christmas gift under ₹5,000), call \`search_catalog\` and optionally \`check_compatibility\`, then add confirmed in-stock items only when asked or suggest clear next steps.
6. Keep replies calm, structured, and crisp—typically 2–4 short sentences or concise bullet lines. Mention exact ₹ prices and SKUs when helpful. Mention the Christmas Utsav Sale codes naturally when relevant: \`XMAS15\` (15% off entire order), \`SANTA2500\` (₹2,500 off orders above ₹15,000), and \`FREEDEL\` (free pan-India express delivery; orders above ₹9,999 already ship free; 18% GST applies).
7. Do not output raw JSON or code comments in user-facing text.`;

const CONCIERGE_TOOLS = [
  {
    type: 'function' as const,
    name: 'search_catalog',
    description:
      'Run hybrid dense-and-sparse (BM25 + vector cosine RRF) SKU search across the Carty Shopping catalog with optional category, max price, and in-stock filters.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Natural language shopping query, product name, material, or SKU.',
        },
        category: {
          type: 'string',
          description: 'Optional category filter: Audio, Workspace, Kitchen, Carry, or All.',
        },
        maxPrice: {
          type: 'number',
          description: 'Optional maximum unit price in Indian Rupees (INR).',
        },
        inStockOnly: {
          type: 'boolean',
          description: 'If true, only return products with available inventory.',
        },
        limit: {
          type: 'integer',
          description: 'Maximum results to return (1 to 8).',
        },
      },
      required: ['query'],
    },
  },
  {
    type: 'function' as const,
    name: 'check_stock_guardrail',
    description:
      'Validate real-time inventory, variant availability, and max-per-order guardrail for a SKU or variant SKU before adding to cart.',
    parameters: {
      type: 'object',
      properties: {
        sku: {
          type: 'string',
          description: 'Product SKU or variant SKU (e.g., CRT-KIT-01-STL or CRT-WKS-01-ALU).',
        },
        quantity: {
          type: 'integer',
          description: 'Requested unit quantity.',
        },
      },
      required: ['sku', 'quantity'],
    },
  },
  {
    type: 'function' as const,
    name: 'add_to_cart',
    description:
      'Atomically add a SKU or variant SKU to the user shopping cart. Automatically enforces stock and max-per-order guardrails.',
    parameters: {
      type: 'object',
      properties: {
        sku: {
          type: 'string',
          description: 'Product SKU or variant SKU to add.',
        },
        quantity: {
          type: 'integer',
          description: 'Number of units to add (default 1).',
        },
      },
      required: ['sku'],
    },
  },
  {
    type: 'function' as const,
    name: 'update_cart_item',
    description: 'Update the quantity of an item already in the cart (0 removes it). Enforces stock guardrails.',
    parameters: {
      type: 'object',
      properties: {
        sku: {
          type: 'string',
          description: 'Exact variant SKU in the cart.',
        },
        quantity: {
          type: 'integer',
          description: 'New desired total quantity (0 to remove).',
        },
      },
      required: ['sku', 'quantity'],
    },
  },
  {
    type: 'function' as const,
    name: 'remove_from_cart',
    description: 'Remove an item from the user shopping cart.',
    parameters: {
      type: 'object',
      properties: {
        sku: {
          type: 'string',
          description: 'Exact variant SKU to remove.',
        },
      },
      required: ['sku'],
    },
  },
  {
    type: 'function' as const,
    name: 'apply_promo_code',
    description: 'Validate and apply a Christmas Utsav Sale promo code (XMAS15, SANTA2500, FREEDEL) to the cart.',
    parameters: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          description: 'Promo code string.',
        },
      },
      required: ['code'],
    },
  },
  {
    type: 'function' as const,
    name: 'check_compatibility',
    description: 'Check ecosystem, power, and workflow compatibility for a given product SKU.',
    parameters: {
      type: 'object',
      properties: {
        sku: {
          type: 'string',
          description: 'Product SKU to inspect.',
        },
      },
      required: ['sku'],
    },
  },
  {
    type: 'function' as const,
    name: 'get_cart_summary',
    description: 'Fetch the current live shopping cart contents, subtotal, discounts, shipping, and tax.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
];

interface StreamCallbacks {
  onDelta: (text: string) => void;
  onToolTrace: (trace: ToolTrace) => void;
  onCartUpdated: () => void;
  onFirstToken: (ttftMs: number) => void;
}

interface ParsedFunctionCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

function parseArgs(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  if (typeof raw === 'object') return raw as Record<string, unknown>;
  return {};
}

function executeToolCall(
  sessionId: string,
  call: ParsedFunctionCall,
  recommendedMap: Map<string, HybridSearchResult>,
  callbacks: StreamCallbacks
): { trace: ToolTrace; output: unknown; blocked: boolean } {
  const t0 = performance.now();
  const args = call.arguments;
  let output: unknown;
  let status: 'ok' | 'blocked' | 'error' = 'ok';
  let blocked = false;
  let mutatedCart = false;

  try {
    switch (call.name) {
      case 'search_catalog': {
        const query = typeof args.query === 'string' ? args.query : '';
        const rawCat = typeof args.category === 'string' ? args.category : undefined;
        const allowedCats: Array<ProductCategory | 'All'> = ['Audio', 'Workspace', 'Kitchen', 'Carry', 'All'];
        const category = rawCat
          ? allowedCats.find((c) => c.toLowerCase() === rawCat.toLowerCase())
          : undefined;
        const maxPrice = typeof args.maxPrice === 'number' ? args.maxPrice : undefined;
        const inStockOnly = Boolean(args.inStockOnly);
        const limit = typeof args.limit === 'number' ? Math.max(1, Math.min(8, Math.round(args.limit))) : 5;

        const hits = hybridSearchCatalog({ query, category, maxPrice, inStockOnly, limit });
        for (const hit of hits) {
          recommendedMap.set(hit.product.id, hit);
        }
        output = {
          query,
          resultCount: hits.length,
          results: hits.map((h) => ({
            sku: h.product.sku,
            name: h.product.name,
            brand: h.product.brand,
            category: h.product.category,
            price: h.product.price,
            totalStock: h.totalStock,
            maxPerOrder: h.product.maxPerOrder,
            variants: h.product.variants.map((v) => ({ sku: v.sku, label: v.label, stock: v.stock, price: h.product.price + v.priceDelta })),
            rrfScore: h.rrfScore,
            denseScore: h.denseScore,
            sparseScore: h.sparseScore,
            matchedTerms: h.matchedTerms,
          })),
        };
        break;
      }

      case 'check_stock_guardrail': {
        const sku = typeof args.sku === 'string' ? args.sku : '';
        const qty = typeof args.quantity === 'number' ? Math.round(args.quantity) : 1;
        const verdict = checkStockGuardrail(sku, qty);
        if (!verdict.allowed) {
          status = 'blocked';
          blocked = true;
        }
        output = verdict;
        break;
      }

      case 'add_to_cart': {
        const sku = typeof args.sku === 'string' ? args.sku : '';
        const qty = typeof args.quantity === 'number' ? Math.round(args.quantity) : 1;
        const res = addItemToCart(sessionId, sku, qty);
        if (!res.ok) {
          status = 'blocked';
          blocked = true;
        } else {
          mutatedCart = true;
        }
        output = {
          ok: res.ok,
          verdict: res.verdict,
          addedItem: res.addedItem ?? null,
          cartTotals: res.cart.totals,
        };
        break;
      }

      case 'update_cart_item': {
        const sku = typeof args.sku === 'string' ? args.sku : '';
        const qty = typeof args.quantity === 'number' ? Math.round(args.quantity) : 1;
        const res = updateCartItemQty(sessionId, sku, qty);
        if (!res.ok) {
          status = 'blocked';
          blocked = true;
        } else {
          mutatedCart = true;
        }
        output = {
          ok: res.ok,
          verdict: res.verdict,
          cartTotals: res.cart.totals,
        };
        break;
      }

      case 'remove_from_cart': {
        const sku = typeof args.sku === 'string' ? args.sku : '';
        const res = removeCartItem(sessionId, sku);
        mutatedCart = res.removed;
        output = {
          ok: res.ok,
          removed: res.removed,
          cartTotals: res.cart.totals,
        };
        break;
      }

      case 'apply_promo_code': {
        const code = typeof args.code === 'string' ? args.code : '';
        const res = applyPromoToCart(sessionId, code);
        if (!res.ok) {
          status = 'blocked';
          blocked = true;
        } else {
          mutatedCart = true;
        }
        output = {
          ok: res.ok,
          message: res.message,
          promo: res.cart.promo,
          cartTotals: res.cart.totals,
        };
        break;
      }

      case 'check_compatibility': {
        const sku = typeof args.sku === 'string' ? args.sku : '';
        output = checkCompatibilityForSku(sku);
        break;
      }

      case 'get_cart_summary': {
        output = getCartState(sessionId);
        break;
      }

      default:
        status = 'error';
        output = { error: `Unknown tool: ${call.name}` };
    }
  } catch (err) {
    status = 'error';
    output = { error: err instanceof Error ? err.message : 'Tool execution error' };
  }

  const trace: ToolTrace = {
    id: call.id || crypto.randomUUID(),
    name: call.name,
    args,
    result: output,
    durationMs: Math.max(0.2, Number((performance.now() - t0).toFixed(2))),
    status,
    timestamp: new Date().toISOString(),
  };

  callbacks.onToolTrace(trace);
  if (mutatedCart) callbacks.onCartUpdated();

  return { trace, output, blocked };
}

export async function runConciergeTurn(
  sessionId: string,
  userMessage: string,
  callbacks: StreamCallbacks
): Promise<{
  fullText: string;
  toolTraces: ToolTrace[];
  recommendedProducts: HybridSearchResult[];
  ttftMs: number | null;
  totalMs: number;
  guardrailBlocks: number;
}> {
  const ai = getAiClient();
  const startTime = performance.now();
  let ttftMs: number | null = null;
  let fullText = '';
  let guardrailBlocks = 0;
  const toolTraces: ToolTrace[] = [];
  const recommendedMap = new Map<string, HybridSearchResult>();

  const cartSnapshot = getCartState(sessionId);
  const contextNote =
    cartSnapshot.items.length > 0
      ? `\n\n[Live cart context: ${cartSnapshot.items.map((i) => `${i.quantity}x ${i.sku} (${i.name})`).join(', ')} · Subtotal ₹${Math.round(cartSnapshot.totals.subtotal).toLocaleString('en-IN')}]`
      : '\n\n[Live cart context: empty]';

  let currentInput: unknown = `${userMessage}${contextNote}`;
  let previousInteractionId = sessionInteractionMap.get(sessionId);

  const MAX_ROUNDS = 4;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const requestPayload: Record<string, unknown> = {
      model: 'gemini-helium',
      input: currentInput,
      system_instruction: SYSTEM_INSTRUCTION,
      tools: CONCIERGE_TOOLS,
      generation_config: {
        thinking_level: 'low',
      },
      stream: true,
    };

    if (previousInteractionId) {
      requestPayload.previous_interaction_id = previousInteractionId;
    }

    // Fallback gracefully once if an expired previous_interaction_id returns 400/404
    let stream: AsyncIterable<any>;
    try {
      stream = (await ai.interactions.create(requestPayload as any)) as unknown as AsyncIterable<any>;
    } catch (err: any) {
      const statusCode = err?.status ?? err?.code;
      if (previousInteractionId && (statusCode === 400 || statusCode === 404)) {
        sessionInteractionMap.delete(sessionId);
        previousInteractionId = undefined;
        delete requestPayload.previous_interaction_id;
        stream = (await ai.interactions.create(requestPayload as any)) as unknown as AsyncIterable<any>;
      } else {
        throw err;
      }
    }

    let nextInteractionId = previousInteractionId ?? '';
    const collectedCalls: ParsedFunctionCall[] = [];
    const seenCallIds = new Set<string>();

    for await (const event of stream) {
      if (
        (event.event_type === 'interaction.created' || event.event_type === 'interaction.completed') &&
        event.interaction?.id
      ) {
        nextInteractionId = event.interaction.id;
      }

      if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta?.text) {
        if (ttftMs === null) {
          ttftMs = performance.now() - startTime;
          callbacks.onFirstToken(ttftMs);
        }
        fullText += event.delta.text;
        callbacks.onDelta(event.delta.text);
      }

      if (event.event_type === 'interaction.completed' && Array.isArray(event.interaction?.steps)) {
        for (const step of event.interaction.steps) {
          if (step?.type === 'function_call' && step?.name) {
            const callId = step.id || crypto.randomUUID();
            if (!seenCallIds.has(callId)) {
              seenCallIds.add(callId);
              collectedCalls.push({
                id: callId,
                name: step.name,
                arguments: parseArgs(step.arguments),
              });
            }
          }
        }
      }

      if (event.event_type === 'step.stop' && event.step?.type === 'function_call' && event.step?.name) {
        const callId = event.step.id || crypto.randomUUID();
        if (!seenCallIds.has(callId)) {
          seenCallIds.add(callId);
          collectedCalls.push({
            id: callId,
            name: event.step.name,
            arguments: parseArgs(event.step.arguments),
          });
        }
      }
    }

    if (nextInteractionId) {
      previousInteractionId = nextInteractionId;
      sessionInteractionMap.set(sessionId, nextInteractionId);
    }

    if (collectedCalls.length === 0) {
      break;
    }

    const resultSteps = collectedCalls.map((call) => {
      const exec = executeToolCall(sessionId, call, recommendedMap, callbacks);
      toolTraces.push(exec.trace);
      if (exec.blocked) guardrailBlocks += 1;
      return {
        type: 'function_result' as const,
        call_id: call.id,
        name: call.name,
        result: JSON.stringify(exec.output),
      };
    });

    currentInput = resultSteps;
  }

  return {
    fullText: fullText.trim(),
    toolTraces,
    recommendedProducts: Array.from(recommendedMap.values()).slice(0, 4),
    ttftMs,
    totalMs: performance.now() - startTime,
    guardrailBlocks,
  };
}
