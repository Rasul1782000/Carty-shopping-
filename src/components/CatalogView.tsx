import React, { useEffect, useState } from 'react';
import { Search, ArrowRight, Plus, Check } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/catalog';
import type { HybridSearchResult, Product, ProductCategory } from '../types/commerce';
import { ProductVisual } from './ProductVisual';

interface CatalogViewProps {
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (sku: string) => Promise<{ ok: boolean; message?: string }>;
  onOpenConcierge: (initialPrompt?: string) => void;
}

const CATEGORIES: Array<ProductCategory | 'All'> = ['All', 'Audio', 'Workspace', 'Kitchen', 'Carry'];

export const CatalogView: React.FC<CatalogViewProps> = ({
  onSelectProduct,
  onQuickAdd,
  onOpenConcierge,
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
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.set('q', searchQuery.trim());
        if (category !== 'All') params.set('category', category);
        if (inStockOnly) params.set('inStock', 'true');
        const res = await fetch(`/api/catalog?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) throw new Error('Failed to load catalog.');
        const data = await res.json();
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
      {/* Section 1: Storefront Hero Split */}
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center gap-6 px-6 py-12 lg:py-20 lg:pr-12">
            <div className="space-y-4">
              <p className="text-xs font-medium text-zinc-500">
                Design Hardware · Audio · Workspace · Carry
              </p>
              <h1
                className="font-display text-[clamp(2.25rem,3.6vw,3.35rem)] font-bold leading-[1.08] tracking-[-0.025em] text-zinc-900"
                style={{ textWrap: 'balance' }}
              >
                Shop with a live concierge that builds your cart.
              </h1>
              <p className="max-w-md text-[15px] leading-relaxed text-zinc-600">
                Search across curated everyday hardware with hybrid dense-and-sparse retrieval. Ask for complete setups, verify live stock guardrails, and mutate your cart in real time.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenConcierge()}
                className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1E40AF] cursor-pointer whitespace-nowrap"
              >
                <span>Open AI Concierge</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href="#featured-collection"
                className="inline-flex items-center rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 transition-colors duration-150 hover:bg-zinc-50 whitespace-nowrap"
              >
                Browse Catalog
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[300px] lg:min-h-[460px] bg-[#ECEDEF]">
            <img
              src={HERO_IMAGE_URL}
              alt="Curated minimalist hardware collection featuring obsidian wireless headphones, anodized aluminum task lamp, mechanical keyboard, and brushed steel espresso accessory"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center lg:h-full"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Featured Collection with Hybrid Search & Filters */}
      <section id="featured-collection" className="mx-auto max-w-[1280px] px-6 space-y-8">
        <div className="flex flex-col gap-5 border-b border-zinc-200 pb-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900">
              Curated Collection
            </h2>
            <p className="text-sm text-zinc-500">
              {results.length} {results.length === 1 ? 'item' : 'items'}
              {searchQuery.trim() ? ` ranked via hybrid dense + sparse RRF for "${searchQuery.trim()}"` : ' · Studio hardware & daily essentials'}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SKUs, materials, needs…"
                aria-label="Search catalog"
                className="h-9 w-full sm:w-64 rounded-md border border-zinc-300 bg-white pl-9 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>

            <button
              type="button"
              onClick={() => setInStockOnly((v) => !v)}
              aria-pressed={inStockOnly}
              className={`h-9 rounded-md border px-3 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                inStockOnly
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              In stock only
            </button>
          </div>
        </div>

        {/* Category segmented filter bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 rounded-lg bg-zinc-200/70 p-1">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors duration-150 ${
                    active ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'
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
                <div className="aspect-[4/3] w-full rounded-lg bg-zinc-200" />
                <div className="h-3 w-24 rounded bg-zinc-200" />
                <div className="h-4 w-48 rounded bg-zinc-200" />
              </div>
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center space-y-3">
            <p className="font-display text-base font-medium text-zinc-900">No matching products found</p>
            <p className="text-xs text-zinc-500">
              Try clearing your filter or asking the AI concierge for an alternative recommendation.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategory('All');
                setInStockOnly(false);
              }}
              className="mt-2 rounded-md border border-zinc-300 bg-white px-4 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer"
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

              return (
                <article
                  key={product.id}
                  onClick={() => onSelectProduct(product)}
                  className="group flex h-full cursor-pointer flex-col transition-transform duration-200 ease-out hover:-translate-y-0.5"
                >
                  <div className="relative overflow-hidden rounded-lg border border-zinc-200 bg-[#F1F2F4]">
                    <ProductVisual
                      name={product.name}
                      imageUrl={product.imageUrl}
                      svgKey={product.svgKey}
                      className="aspect-[4/3] w-full"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between pt-3.5">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-zinc-500">
                        <span className="truncate">
                          {product.brand} · {product.category}
                        </span>
                        <span
                          className={`whitespace-nowrap shrink-0 font-medium ${
                            isOos
                              ? 'text-red-700'
                              : totalStock <= 3
                              ? 'text-amber-700'
                              : 'text-zinc-500'
                          }`}
                        >
                          {isOos ? 'Out of stock' : totalStock <= 3 ? `Low stock (${totalStock})` : 'In stock'}
                        </span>
                      </div>

                      <h3 className="font-display text-[15px] font-semibold leading-snug text-zinc-900 group-hover:text-[#1D4ED8] transition-colors">
                        {product.name}
                      </h3>

                      {searchQuery.trim() && (
                        <p className="font-mono text-[10px] text-zinc-500 tabular-nums">
                          RRF {rrfScore.toFixed(4)} · dense {hit.denseScore.toFixed(2)} · sparse {hit.sparseScore.toFixed(2)}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3">
                      <span className="font-mono text-[15px] font-medium text-zinc-900 tabular-nums">
                        ${product.price.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleQuickAdd(e, product)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          isAdded
                            ? 'bg-emerald-700 text-white'
                            : isOos
                            ? 'border border-zinc-200 bg-zinc-50 text-zinc-500 hover:bg-zinc-100'
                            : 'border border-zinc-300 bg-white text-zinc-900 hover:border-zinc-900 hover:bg-zinc-900 hover:text-white'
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

      {/* Section 3: Concierge Guided Setup Strip */}
      <section className="mx-auto max-w-[1280px] px-6">
        <div className="rounded-xl border border-zinc-200 bg-white px-6 py-8 md:px-10 md:py-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <h2 className="font-display text-xl font-semibold tracking-tight text-zinc-900">
                Try guided bundle building with live stock guardrails
              </h2>
              <p className="text-sm text-zinc-600">
                Launch a prompt directly in the concierge workspace to see hybrid search ranking, tool-call traces, and atomic cart updates.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {[
                'Build a minimalist desk setup under $500',
                'Check stock on 5 Axis Task Lamps',
                'Best travel tech kit with promo CARTY10',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onOpenConcierge(prompt)}
                  className="rounded-md border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-[#1D4ED8] hover:bg-white hover:text-[#1D4ED8] cursor-pointer text-left"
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
