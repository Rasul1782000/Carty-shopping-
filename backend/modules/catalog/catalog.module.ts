import { Router } from 'express';
import { hybridSearchCatalog } from '../../services/search.service.ts';
import { recordSample } from '../../services/telemetry.service.ts';
import type { ProductCategory } from '../../../src/types/commerce.ts';

export const catalogModuleRouter = Router();

catalogModuleRouter.get('/', (req, res) => {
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

export const CatalogBackendModule = {
  name: 'CatalogBackendModule',
  basePath: '/api/catalog',
  router: catalogModuleRouter,
};
