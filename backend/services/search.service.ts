import { CATALOG, getTotalStock } from '../../src/data/catalog.ts';
import type { HybridSearchResult, Product, ProductCategory } from '../../src/types/commerce.ts';

const CONCEPT_KEYWORDS: Record<string, string[]> = {
  audio: ['headphone', 'headphones', 'audio', 'music', 'sound', 'anc', 'noise', 'quiet', 'studio', 'listen', 'podcast', 'ear'],
  wireless: ['wireless', 'bluetooth', 'cordless', 'bt', 'untethered'],
  travel: ['travel', 'trip', 'flight', 'commute', 'carry', 'backpack', 'bag', 'portable', 'pack', 'airport', 'everyday', 'on-the-go'],
  desk: ['desk', 'workspace', 'office', 'setup', 'wfh', 'work', 'typing', 'keyboard', 'lamp', 'light', 'mat', 'coding', 'monitor'],
  luxury: ['premium', 'luxury', 'sculptural', 'precision', 'walnut', 'titanium', 'architectural', 'best', 'flagship'],
  power: ['charge', 'charger', 'charging', 'power', 'watt', 'gan', 'usb', 'usb-c', 'usb4', 'cable', 'adapter', 'battery', 'dock'],
  kitchen: ['coffee', 'espresso', 'brew', 'barista', 'kitchen', 'grinder', 'burr', 'latte', 'mug', 'cup', 'tumbler', 'drink', 'pour-over'],
  ergonomics: ['comfort', 'ergonomic', 'focus', 'acoustic', 'dampen', 'tactile', 'dimming', 'lighting'],
  minimalist: ['minimal', 'minimalist', 'clean', 'modern', 'sleek', 'aluminum', 'matte', 'nordic', 'scandinavian'],
  budget: ['budget', 'cheap', 'affordable', 'under', 'gift', 'value', 'starter', 'small'],
};

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'for', 'and', 'or', 'of', 'to', 'in', 'with', 'my', 'me', 'i', 'need', 'want', 'show', 'find', 'looking', 'good', 'some', 'please', 'something',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9-\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

function buildQueryVector(tokens: string[]): Record<string, number> {
  const vec: Record<string, number> = {};
  for (const concept of Object.keys(CONCEPT_KEYWORDS)) {
    vec[concept] = 0;
  }
  for (const token of tokens) {
    for (const [concept, words] of Object.entries(CONCEPT_KEYWORDS)) {
      if (words.some((w) => w === token || (token.length >= 4 && w.startsWith(token)))) {
        vec[concept] += 1;
      }
    }
  }
  const norm = Math.sqrt(Object.values(vec).reduce((acc, v) => acc + v * v, 0));
  if (norm > 0) {
    for (const key of Object.keys(vec)) {
      vec[key] = vec[key] / norm;
    }
  }
  return vec;
}

function cosineSimilarity(a: Record<string, number>, b: Record<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const key of Object.keys(CONCEPT_KEYWORDS)) {
    const va = a[key] ?? 0;
    const vb = b[key] ?? 0;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function computeSparseScore(product: Product, queryTokens: string[]): { score: number; matchedTerms: string[] } {
  if (queryTokens.length === 0) return { score: 0, matchedTerms: [] };
  const docFields = [
    { text: product.sku, weight: 4.0 },
    { text: product.name, weight: 3.0 },
    { text: product.category, weight: 2.0 },
    { text: product.tags.join(' '), weight: 2.2 },
    { text: product.materials, weight: 1.0 },
    { text: product.description, weight: 1.2 },
  ];

  let totalScore = 0;
  const matched = new Set<string>();

  for (const token of queryTokens) {
    let termHit = false;
    for (const field of docFields) {
      const lower = field.text.toLowerCase();
      if (lower.includes(token)) {
        // Approximate BM25 saturation
        const occurrences = Math.min(3, lower.split(token).length - 1);
        totalScore += field.weight * (occurrences / (occurrences + 0.8));
        termHit = true;
      }
    }
    if (termHit) matched.add(token);
  }

  const maxPossible = queryTokens.length * 4.5;
  return {
    score: Math.min(1, Number((totalScore / Math.max(1, maxPossible)).toFixed(4))),
    matchedTerms: Array.from(matched),
  };
}

export interface SearchOptions {
  query?: string;
  category?: ProductCategory | 'All';
  maxPrice?: number;
  inStockOnly?: boolean;
  limit?: number;
}

export function hybridSearchCatalog(options: SearchOptions = {}): HybridSearchResult[] {
  const { query = '', category, maxPrice, inStockOnly = false, limit = 10 } = options;

  let candidates = [...CATALOG];
  if (category && category !== 'All') {
    candidates = candidates.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }
  if (typeof maxPrice === 'number' && Number.isFinite(maxPrice) && maxPrice > 0) {
    candidates = candidates.filter((p) => p.price <= maxPrice);
  }
  if (inStockOnly) {
    candidates = candidates.filter((p) => getTotalStock(p) > 0);
  }

  const tokens = tokenize(query);

  if (tokens.length === 0) {
    return candidates.slice(0, limit).map((product, index) => ({
      product,
      rrfScore: 1 / (60 + index + 1),
      denseScore: 0.5,
      sparseScore: 0.5,
      matchedTerms: [],
      rank: index + 1,
      totalStock: getTotalStock(product),
    }));
  }

  const queryVec = buildQueryVector(tokens);
  const scored = candidates.map((product) => {
    const dense = Number(Math.max(0, cosineSimilarity(queryVec, product.embeddingConcept)).toFixed(4));
    const sparse = computeSparseScore(product, tokens);
    return {
      product,
      denseScore: dense,
      sparseScore: sparse.score,
      matchedTerms: sparse.matchedTerms,
      totalStock: getTotalStock(product),
    };
  });

  // Reciprocal Rank Fusion (RRF, k = 60) across dense and sparse rankings
  const denseRanking = [...scored].sort((a, b) => b.denseScore - a.denseScore);
  const sparseRanking = [...scored].sort((a, b) => b.sparseScore - a.sparseScore);

  const denseRankMap = new Map(denseRanking.map((item, idx) => [item.product.id, idx + 1]));
  const sparseRankMap = new Map(sparseRanking.map((item, idx) => [item.product.id, idx + 1]));

  const RRF_K = 60;
  const fused = scored
    .map((item) => {
      const dRank = denseRankMap.get(item.product.id) ?? 99;
      const sRank = sparseRankMap.get(item.product.id) ?? 99;
      const rrf =
        (item.denseScore > 0 ? 1 / (RRF_K + dRank) : 0) +
        (item.sparseScore > 0 ? 1.15 / (RRF_K + sRank) : 0);
      return {
        ...item,
        rrfScore: Number(rrf.toFixed(5)),
      };
    })
    .filter((item) => item.denseScore > 0.08 || item.sparseScore > 0.05)
    .sort((a, b) => b.rrfScore - a.rrfScore || b.sparseScore - a.sparseScore);

  return fused.slice(0, limit).map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));
}
