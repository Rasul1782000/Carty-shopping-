import path from 'node:path';
import express, { type Express } from 'express';
import { createServer as createViteServer } from 'vite';
import { CatalogBackendModule } from './modules/catalog/catalog.module.ts';
import { CartBackendModule } from './modules/cart/cart.module.ts';
import { ConciergeBackendModule } from './modules/concierge/concierge.module.ts';
import { MetricsBackendModule, TestsBackendModule } from './modules/metrics/metrics.module.ts';

export const BACKEND_MODULES = [
  CatalogBackendModule,
  CartBackendModule,
  ConciergeBackendModule,
  MetricsBackendModule,
  TestsBackendModule,
];

export async function createBackendApp(options: { rootDir: string; isProd: boolean }): Promise<Express> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Register modular backend feature routers
  for (const mod of BACKEND_MODULES) {
    app.use(mod.basePath, mod.router);
  }

  // Health endpoint for integration verification
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'Carty Shopping Backend',
      modules: BACKEND_MODULES.map((m) => m.basePath),
      timestamp: new Date().toISOString(),
    });
  });

  // Mount Vite middleware in dev or static dist in production
  if (!options.isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(options.rootDir, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  return app;
}
