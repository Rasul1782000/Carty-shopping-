import { apiRequest } from './api.service';
import type { HybridSearchResult, ProductCategory } from '../../src/types/commerce';

export interface CatalogQueryParams {
  query?: string;
  category?: ProductCategory | 'All';
  inStockOnly?: boolean;
  maxPrice?: number;
}

export interface CatalogResponse {
  query: string;
  category: string;
  count: number;
  results: HybridSearchResult[];
}

export const catalogService = {
  async search(params: CatalogQueryParams, signal?: AbortSignal): Promise<CatalogResponse> {
    const sp = new URLSearchParams();
    if (params.query?.trim()) sp.set('q', params.query.trim());
    if (params.category && params.category !== 'All') sp.set('category', params.category);
    if (params.inStockOnly) sp.set('inStock', 'true');
    if (typeof params.maxPrice === 'number' && params.maxPrice > 0) sp.set('maxPrice', String(params.maxPrice));

    const qs = sp.toString();
    const res = await fetch(`/api/catalog${qs ? `?${qs}` : ''}`, { signal });
    if (!res.ok) {
      throw new Error('Failed to load catalog.');
    }
    return (await res.json()) as CatalogResponse;
  },

  async checkHealth(): Promise<{ ok: boolean; modules: string[] }> {
    const res = await apiRequest<{ ok: boolean; modules: string[] }>('/api/health');
    if (!res.ok) throw new Error('Backend health check failed.');
    return res.data;
  },
};
