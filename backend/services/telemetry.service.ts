import crypto from 'node:crypto';
import type { LatencySample, MetricsSummary } from '../../src/types/commerce.ts';

const startedAt = new Date().toISOString();
const MAX_SAMPLES = 200;
const samples: LatencySample[] = [];
let totalToolCalls = 0;
let totalGuardrailBlocks = 0;
let totalErrors = 0;

export function recordSample(input: {
  endpoint: string;
  ttftMs: number | null;
  totalMs: number;
  toolCount?: number;
  guardrailBlocks?: number;
  status: 'ok' | 'error';
}): void {
  const sample: LatencySample = {
    id: crypto.randomUUID(),
    endpoint: input.endpoint,
    timestamp: new Date().toISOString(),
    ttftMs: input.ttftMs !== null ? Math.round(input.ttftMs) : null,
    totalMs: Math.max(1, Math.round(input.totalMs)),
    toolCount: input.toolCount ?? 0,
    guardrailBlocks: input.guardrailBlocks ?? 0,
    status: input.status,
  };

  samples.unshift(sample);
  if (samples.length > MAX_SAMPLES) {
    samples.length = MAX_SAMPLES;
  }

  totalToolCalls += sample.toolCount;
  totalGuardrailBlocks += sample.guardrailBlocks;
  if (sample.status === 'error') totalErrors += 1;
}

function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

export function getMetricsSummary(): MetricsSummary {
  const ttftVals = samples
    .map((s) => s.ttftMs)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const totalVals = samples.map((s) => s.totalMs);
  const conciergeCount = samples.filter((s) => s.endpoint === '/api/concierge/stream').length;

  return {
    requestCount: samples.length,
    conciergeCount,
    toolCallCount: totalToolCalls,
    guardrailBlockCount: totalGuardrailBlocks,
    errorCount: totalErrors,
    ttft: {
      p50: percentile(ttftVals, 50),
      p95: percentile(ttftVals, 95),
      p99: percentile(ttftVals, 99),
      mean: mean(ttftVals),
      min: ttftVals.length ? Math.min(...ttftVals) : null,
      max: ttftVals.length ? Math.max(...ttftVals) : null,
    },
    totalLatency: {
      p50: percentile(totalVals, 50),
      p95: percentile(totalVals, 95),
      p99: percentile(totalVals, 99),
      mean: mean(totalVals),
    },
    recentSamples: samples.slice(0, 24),
    startedAt,
  };
}
