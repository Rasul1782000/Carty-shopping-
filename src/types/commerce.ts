export type ProductCategory = 'Audio' | 'Workspace' | 'Kitchen' | 'Carry';

export interface ProductVariant {
  id: string;
  label: string;
  colorHex: string;
  sku: string;
  stock: number;
  priceDelta: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: ProductCategory;
  price: number;
  shortTag: string;
  description: string;
  specs: string[];
  materials: string;
  imageUrl?: string;
  svgKey?: 'tumbler' | 'charger' | 'deskmat' | 'cablekit' | 'grinder';
  variants: ProductVariant[];
  compatibleWith: string[];
  tags: string[];
  maxPerOrder: number;
  embeddingConcept: Record<string, number>;
}

export interface HybridSearchResult {
  product: Product;
  rrfScore: number;
  denseScore: number;
  sparseScore: number;
  matchedTerms: string[];
  rank: number;
  totalStock: number;
}

export interface CartItem {
  sku: string;
  productId: string;
  variantId: string;
  variantLabel: string;
  name: string;
  category: ProductCategory;
  unitPrice: number;
  quantity: number;
  maxAvailable: number;
  imageUrl?: string;
  svgKey?: Product['svgKey'];
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  estimatedTax: number;
  total: number;
  freeShippingThreshold: number;
  amountToFreeShipping: number;
}

export interface AppliedPromo {
  code: string;
  description: string;
  savings: number;
}

export interface CartState {
  sessionId: string;
  items: CartItem[];
  promo: AppliedPromo | null;
  totals: CartTotals;
  updatedAt: string;
}

export interface GuardrailVerdict {
  allowed: boolean;
  code: 'OK' | 'OUT_OF_STOCK' | 'EXCEEDS_STOCK' | 'EXCEEDS_MAX_ORDER' | 'INVALID_SKU' | 'INVALID_QTY';
  message: string;
  availableStock: number;
  requestedQty: number;
  alternativeSku?: string;
  alternativeName?: string;
}

export interface ToolTrace {
  id: string;
  name: string;
  args: Record<string, unknown>;
  result: unknown;
  durationMs: number;
  status: 'ok' | 'blocked' | 'error';
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  toolTraces?: ToolTrace[];
  recommendedProducts?: HybridSearchResult[];
  ttftMs?: number;
  totalMs?: number;
  isStreaming?: boolean;
  error?: string;
}

export interface LatencySample {
  id: string;
  endpoint: string;
  timestamp: string;
  ttftMs: number | null;
  totalMs: number;
  toolCount: number;
  guardrailBlocks: number;
  status: 'ok' | 'error';
}

export interface MetricsSummary {
  requestCount: number;
  conciergeCount: number;
  toolCallCount: number;
  guardrailBlockCount: number;
  errorCount: number;
  ttft: {
    p50: number | null;
    p95: number | null;
    p99: number | null;
    mean: number | null;
    min: number | null;
    max: number | null;
  };
  totalLatency: {
    p50: number | null;
    p95: number | null;
    p99: number | null;
    mean: number | null;
  };
  recentSamples: LatencySample[];
  startedAt: string;
}

export interface TestCaseResult {
  id: string;
  suite: 'Tool Calling' | 'Stock Guardrail' | 'Cart Mutation' | 'Hybrid Search';
  name: string;
  status: 'passed' | 'failed';
  durationMs: number;
  assertion: string;
  details: string;
}

export interface TestRunResponse {
  runId: string;
  executedAt: string;
  totalTests: number;
  passed: number;
  failed: number;
  totalDurationMs: number;
  results: TestCaseResult[];
}

export interface OrderConfirmation {
  orderId: string;
  customerName: string;
  shippingCity: string;
  paymentMethod: 'card' | 'cod';
  items: CartItem[];
  totals: CartTotals;
  promoCode: string | null;
  createdAt: string;
}
