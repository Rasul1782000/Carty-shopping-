import React, { useEffect, useState } from 'react';
import { Search, ArrowRight, Plus, Check } from 'lucide-react';
import { HERO_IMAGE_URL } from '../../../src/data/catalog';
import type { HybridSearchResult, Product, ProductCategory } from '../../../src/types/commerce';
import { ProductVisual } from './ProductVisual';
import { formatINR } from '../../../src/utils/format';
import { catalogService } from '../../services/catalog.service';

interface CatalogViewProps {
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (sku: string) => Promise<{ ok: boolean; message?: string }>;
  onOpenConcierge: (initialPrompt?: string) => void;
  onApplyPromoCode: (code: string) => Promise<void>;
}

const CATEGORIES: Array<ProductCategory | 'All'> = ['All', 'Audio', 'Workspace', 'Kitchen', 'Carry'];

export const CatalogView: React.FC<CatalogViewProps> = ({
  onSelectProduct,
  onQuickAdd,
  onOpenConcierge,
  onApplyPromoCode,
}) => {
  const [category, setCategory] = useState<ProductCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [results, setResults] = useState<HybridSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addedSku, setAddedSku] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await catalogService.search(
          { query: searchQuery, category, inStockOnly },
          controller.signal
        );
        setResults(data.results ?? []);
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setError('Unable to reach the catalog search service.');
        }
      } finally {
        setLoading(false);
      }
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [category, searchQuery, inStockOnly]);

  const handleQuickAdd = async (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    setToastError(null);
    const inStockVariant = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
    const res = await onQuickAdd(inStockVariant.sku);
    if (res.ok) {
      setAddedSku(product.id);
      setTimeout(() => setAddedSku((curr) => (curr === product.id ? null : curr)), 1400);
    } else {
      setToastError(res.message || 'Stock guardrail prevented adding this item.');
      setTimeout(() => setToastError(null), 4000);
    }
  };

  return (
    <div className="space-y-16 pb-20">
      {/* Section 1: Indian Festive Hero Split */}
      <section className="border-b border-[#E6DED3] bg-white">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center gap-6 px-6 py-12 lg:py-20 lg:pr-12">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-xs font-medium text-[#8B1E2D]">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-[#B07D2B] shrink-0">
                  <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" fill="currentColor" />
                </svg>
                <span>Christmas Utsav Sale · Pan-India Edition</span>
              </div>

              <h1
                className="font-display text-[clamp(2.25rem,3.6vw,3.35rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-[#1C1414]"
                style={{ textWrap: 'balance' }}
              >
                Thoughtful gifts, curated live in your cart.
              </h1>

              <p className="max-w-md text-[15px] leading-relaxed text-[#5C524E]">
                Celebrate the season with 15% off using <span className="font-mono font-medium text-[#1C1414]">XMAS15</span> or save ₹2,500 above ₹15,000 with <span className="font-mono font-medium text-[#1C1414]">SANTA2500</span>. Search across Indian-voltage studio hardware and let our AI concierge build your festive cart.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenConcierge()}
                className="inline-flex items-center gap-2 rounded-md bg-[#8B1E2D] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] transition-colors duration-150 hover:bg-[#6E1622] cursor-pointer whitespace-nowrap"
              >
                <span>Open AI Concierge</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href="#featured-collection"
                className="inline-flex items-center rounded-md border border-[#D6CCC0] bg-[#FAF7F2] px-5 py-2.5 text-sm font-medium text-[#1C1414] transition-colors duration-150 hover:bg-[#EFE9E0] whitespace-nowrap"
              >
                Shop Christmas Sale
              </a>
            </div>

            {/* Subtle festive brass divider & offer summary */}
            <div className="border-t border-[#EFE9E0] pt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5C524E]">
              <span>Free delivery above ₹9,999</span>
              <span aria-hidden="true" className="text-[#B07D2B]">·</span>
              <span>UPI, Card &amp; COD</span>
              <span aria-hidden="true" className="text-[#B07D2B]">·</span>
              <button
                type="button"
                onClick={() => onApplyPromoCode('XMAS15')}
                className="font-medium text-[#1B4D3E] underline underline-offset-2 hover:text-[#13382D] cursor-pointer"
              >
                Apply XMAS15
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[300px] lg:min-h-[460px] bg-[#EFE9E0]">
            <img
              src={HERO_IMAGE_URL}
              alt="Curated modern hardware collection featuring obsidian wireless headphones, anodized aluminum task lamp, mechanical keyboard, and espresso accessory"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center lg:h-full"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Featured Collection with Hybrid Search & Filters */}
      <section id="featured-collection" className="mx-auto max-w-[1280px] px-6 space-y-8">
        <div className="flex flex-col gap-5 border-b border-[#E6DED3] pb-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1C1414]">
              Christmas Collection
            </h2>
            <p className="text-sm text-[#5C524E]">
              {results.length} {results.length === 1 ? 'item' : 'items'}
              {searchQuery.trim()
                ? ` ranked via hybrid dense + sparse RRF for "${searchQuery.trim()}"`
                : ' · Priced in Indian Rupees (₹) · Extra 15% off with XMAS15'}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A7D76]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search gifts, SKUs, chai, audio…"
                aria-label="Search catalog"
                className="h-9 w-full sm:w-64 rounded-md border border-[#D6CCC0] bg-white pl-9 pr-3 text-xs text-[#1C1414] placeholder:text-[#8A7D76] focus:border-[#8B1E2D] focus:outline-none focus:ring-2 focus:ring-[#8B1E2D]/15"
              />
            </div>

            <button
              type="button"
              onClick={() => setInStockOnly((v) => !v)}
              aria-pressed={inStockOnly}
              className={`h-9 rounded-md border px-3 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                inStockOnly
                  ? 'border-[#1B4D3E] bg-[#1B4D3E] text-[#FAF7F2]'
                  : 'border-[#D6CCC0] bg-white text-[#1C1414] hover:bg-[#FAF7F2]'
              }`}
            >
              In stock only
            </button>
          </div>
        </div>

        {/* Category segmented filter bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#EFE9E0] p-1">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors duration-150 ${
                    active ? 'bg-white text-[#1C1414] shadow-sm' : 'text-[#5C524E] hover:text-[#1C1414]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {toastError && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {toastError}
            </p>
          )}
        </div>

        {/* Grid */}
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-800">{error}</div>
        ) : loading ? (
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="animate-pulse space-y-3">
                <div className="aspect-[4/3] w-full rounded-lg bg-[#E6DED3]" />
                <div className="h-3 w-24 rounded bg-[#E6DED3]" />
                <div className="h-4 w-48 rounded bg-[#E6DED3]" />
              </div>
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-lg border border-[#E6DED3] bg-white px-6 py-16 text-center space-y-3">
            <p className="font-display text-lg font-medium text-[#1C1414]">No matching products found</p>
            <p className="text-xs text-[#5C524E]">
              Try clearing your filter or asking the AI concierge for a festive gift recommendation.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategory('All');
                setInStockOnly(false);
              }}
              className="mt-2 rounded-md border border-[#D6CCC0] bg-white px-4 py-1.5 text-xs font-medium text-[#1C1414] hover:bg-[#FAF7F2] cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((hit) => {
              const { product, totalStock, rrfScore } = hit;
              const isOos = totalStock === 0;
              const isAdded = addedSku === product.id;
              const xmasPrice = Math.round(product.price * 0.85);

              return (
                <article
                  key={product.id}
                  onClick={() => onSelectProduct(product)}
                  className="group flex h-full cursor-pointer flex-col transition-transform duration-200 ease-out hover:-translate-y-0.5"
                >
                  <div className="relative overflow-hidden rounded-lg border border-[#E6DED3] bg-[#EFE9E0]">
                    <ProductVisual
                      name={product.name}
                      imageUrl={product.imageUrl}
                      svgKey={product.svgKey}
                      className="aspect-[4/3] w-full"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between pt-3.5">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#5C524E]">
                        <span className="truncate">
                          {product.brand} · {product.category}
                        </span>
                        <span
                          className={`whitespace-nowrap shrink-0 font-medium ${
                            isOos
                              ? 'text-red-700'
                              : totalStock <= 3
                              ? 'text-[#B07D2B]'
                              : 'text-[#1B4D3E]'
                          }`}
                        >
                          {isOos ? 'Out of stock' : totalStock <= 3 ? `Low stock (${totalStock})` : 'In stock'}
                        </span>
                      </div>

                      <h3 className="font-display text-[16px] font-semibold leading-snug text-[#1C1414] group-hover:text-[#8B1E2D] transition-colors">
                        {product.name}
                      </h3>

                      {searchQuery.trim() && (
                        <p className="font-mono text-[10px] text-[#8A7D76] tabular-nums">
                          RRF {rrfScore.toFixed(4)} · dense {hit.denseScore.toFixed(2)} · sparse {hit.sparseScore.toFixed(2)}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[#EFE9E0] pt-3">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-[15px] font-medium text-[#1C1414] tabular-nums">
                          {formatINR(product.price)}
                        </span>
                        <span className="text-[11px] font-medium text-[#8B1E2D] tabular-nums">
                          {formatINR(xmasPrice)} XMAS15
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleQuickAdd(e, product)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          isAdded
                            ? 'bg-[#1B4D3E] text-[#FAF7F2]'
                            : isOos
                            ? 'border border-[#E6DED3] bg-[#FAF7F2] text-[#8A7D76] hover:bg-[#EFE9E0]'
                            : 'border border-[#D6CCC0] bg-white text-[#1C1414] hover:border-[#8B1E2D] hover:bg-[#8B1E2D] hover:text-[#FAF7F2]'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>Added</span>
                          </>
                        ) : isOos ? (
                          <span>Check stock</span>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Festive Concierge Strip with subtle Brass Rangoli Motif */}
      <section className="mx-auto max-w-[1280px] px-6">
        <div className="rounded-xl border border-[#E6DED3] bg-white px-6 py-8 md:px-10 md:py-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#1B4D3E]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-[#B07D2B]">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 2" />
                  <path d="M12 5L14 10L19 12L14 14L12 19L10 14L5 12L10 10L12 5Z" fill="currentColor" />
                </svg>
                <span>Christmas Utsav Gifting Concierge</span>
              </div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1C1414]">
                Build a festive bundle in seconds
              </h2>
              <p className="text-sm text-[#5C524E]">
                Ask our AI concierge for Indian-voltage workspace kits, Secret Santa gifts under ₹5,000, or live stock checks with automatic promo savings.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {[
                'Christmas gift ideas under ₹5,000',
                'Build a desk setup under ₹30,000 with XMAS15',
                'Check stock on 5 Axis Task Lamps',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onOpenConcierge(prompt)}
                  className="rounded-md border border-[#E6DED3] bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#1C1414] transition-colors hover:border-[#8B1E2D] hover:bg-white hover:text-[#8B1E2D] cursor-pointer text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
