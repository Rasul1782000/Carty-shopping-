import { Router } from 'express';
import { getMetricsSummary, recordSample } from '../../services/telemetry.service.ts';
import { runVerificationSuite } from '../../services/verification.service.ts';

export const metricsModuleRouter = Router();
export const testsModuleRouter = Router();

metricsModuleRouter.get('/', (_req, res) => {
  res.json(getMetricsSummary());
});

testsModuleRouter.post('/run', async (_req, res) => {
  const t0 = performance.now();
  const report = await runVerificationSuite();
  recordSample({
    endpoint: '/api/tests/run',
    ttftMs: null,
    totalMs: performance.now() - t0,
    status: report.failed === 0 ? 'ok' : 'error',
  });
  res.json(report);
});

export const MetricsBackendModule = {
  name: 'MetricsBackendModule',
  basePath: '/api/metrics',
  router: metricsModuleRouter,
};

export const TestsBackendModule = {
  name: 'TestsBackendModule',
  basePath: '/api/tests',
  router: testsModuleRouter,
};
