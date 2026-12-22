import { apiRequest } from './api.service';
import type { MetricsSummary, TestRunResponse } from '../../src/types/commerce';

export const metricsService = {
  async getMetrics(): Promise<MetricsSummary> {
    const res = await fetch('/api/metrics');
    if (!res.ok) throw new Error('Unable to fetch session metrics.');
    return (await res.json()) as MetricsSummary;
  },

  async runVerificationSuite(): Promise<TestRunResponse> {
    const res = await apiRequest<TestRunResponse>('/api/tests/run', { method: 'POST' });
    if (!res.ok) throw new Error('Verification run failed.');
    return res.data;
  },
};
