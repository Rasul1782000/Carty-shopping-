import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Play, CheckCircle2, XCircle } from 'lucide-react';
import type { MetricsSummary, TestRunResponse } from '../../../src/types/commerce';
import { metricsService } from '../../services/metrics.service';

export const MetricsView: React.FC = () => {
  const [metrics, setMetrics] = useState<MetricsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [testRun, setTestRun] = useState<TestRunResponse | null>(null);
  const [runningTests, setRunningTests] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await metricsService.getMetrics();
      setMetrics(data);
    } catch (err: any) {
      setError(err?.message || 'Unable to load metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  const handleRunTests = async () => {
    setRunningTests(true);
    setError(null);
    try {
      const data = await metricsService.runVerificationSuite();
      setTestRun(data);
      await loadMetrics();
    } catch (err: any) {
      setError(err?.message || 'Could not execute verification suite.');
    } finally {
      setRunningTests(false);
    }
  };

  const maxBarMs = Math.max(10, ...(metrics?.recentSamples.map((s) => s.totalMs) ?? [10]));

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 space-y-10 pb-20">
      <div className="flex flex-col gap-4 border-b border-[#E6DED3] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1C1414]">
            Session Latency &amp; Verification
          </h1>
          <p className="text-sm text-[#5C524E]">
            Live percentiles measured directly from requests executed during this server session.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadMetrics}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#D6CCC0] bg-white px-3.5 text-xs font-medium text-[#1C1414] hover:bg-[#FAF7F2] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleRunTests}
            disabled={runningTests}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#8B1E2D] px-4 text-xs font-semibold text-[#FAF7F2] hover:bg-[#6E1622] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{runningTests ? 'Running Suite…' : 'Run Verification Suite'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          label="TTFT p50 / p99"
          value={
            metrics && metrics.ttft.p50 !== null
              ? `${metrics.ttft.p50} / ${metrics.ttft.p99} ms`
              : '—'
          }
          sub={
            metrics && metrics.conciergeCount > 0
              ? `Measured across ${metrics.conciergeCount} concierge turn${metrics.conciergeCount === 1 ? '' : 's'}`
              : 'Send a concierge message to capture TTFT'
          }
        />
        <MetricCard
          label="Total Latency p95 / p99"
          value={
            metrics && metrics.totalLatency.p95 !== null
              ? `${metrics.totalLatency.p95} / ${metrics.totalLatency.p99} ms`
              : '—'
          }
          sub={
            metrics ? `${metrics.requestCount} recorded API request${metrics.requestCount === 1 ? '' : 's'}` : 'Loading…'
          }
        />
        <MetricCard
          label="Tool Calls Executed"
          value={metrics ? String(metrics.toolCallCount) : '—'}
          sub="Search, stock check, cart, and promo tools"
        />
        <MetricCard
          label="Guardrail Blocks"
          value={metrics ? String(metrics.guardrailBlockCount) : '—'}
          sub="Oversell, out-of-stock, and limit rejections"
        />
      </div>

      <section className="rounded-xl border border-[#E6DED3] bg-white p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#1C1414]">
              Recent Request Latency (ms)
            </h2>
            <p className="text-xs text-[#5C524E]">
              Total round-trip duration for the last {metrics?.recentSamples.length ?? 0} server calls.
            </p>
          </div>
          {metrics && metrics.totalLatency.mean !== null && (
            <span className="font-mono text-xs text-[#5C524E] tabular-nums">
              Mean {metrics.totalLatency.mean} ms
            </span>
          )}
        </div>

        {!metrics || metrics.recentSamples.length === 0 ? (
          <p className="py-12 text-center text-xs text-[#5C524E]">
            No samples recorded yet. Browse the catalog, message the concierge, or run the verification suite.
          </p>
        ) : (
          <div className="space-y-2.5 overflow-x-auto">
            {metrics.recentSamples.slice(0, 12).map((sample) => {
              const pct = Math.max(2, Math.round((sample.totalMs / maxBarMs) * 100));
              return (
                <div key={sample.id} className="grid grid-cols-[170px_1fr_84px] items-center gap-4 text-xs">
                  <span className="font-mono text-[11px] text-[#1C1414] truncate">{sample.endpoint}</span>
                  <div className="h-3 w-full rounded bg-[#EFE9E0] overflow-hidden">
                    <div
                      className={`h-full rounded transition-all duration-300 ${
                        sample.status === 'error'
                          ? 'bg-red-600'
                          : sample.endpoint === '/api/concierge/stream'
                          ? 'bg-[#8B1E2D]'
                          : 'bg-[#1B4D3E]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-right text-[#5C524E] tabular-nums">
                    {sample.totalMs} ms
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-[#E6DED3] bg-white overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-[#E6DED3] bg-[#FAF7F2] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#1C1414]">
              Guardrail &amp; Cart Mutation Test Suite
            </h2>
            <p className="text-xs text-[#5C524E]">
              Executes 6 live contract assertions against the active INR catalog, guardrail, and session cart engine.
            </p>
          </div>
          {testRun && (
            <span className="font-mono text-xs text-[#5C524E] tabular-nums">
              {testRun.passed}/{testRun.totalTests} passed · {testRun.totalDurationMs} ms
            </span>
          )}
        </div>

        {!testRun ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="text-sm text-[#5C524E]">
              Click <strong>Run Verification Suite</strong> above to test hybrid search RRF, stock guardrails, Christmas promo thresholds, and atomic cart rollback live.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EFE9E0]">
            {testRun.results.map((t) => (
              <div
                key={t.id}
                className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {t.status === 'passed' ? (
                    <CheckCircle2 className="h-4 w-4 text-[#1B4D3E] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#1C1414]">{t.name}</span>
                      <span className="text-[#D6CCC0]">·</span>
                      <span className="text-[#5C524E]">{t.suite}</span>
                    </div>
                    <p className="text-xs text-[#5C524E]">{t.details}</p>
                    <p className="font-mono text-[10px] text-[#8A7D76]">{t.assertion}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 pl-7 sm:pl-0 shrink-0">
                  <span
                    className={`text-xs font-medium ${
                      t.status === 'passed' ? 'text-[#1B4D3E]' : 'text-red-700'
                    }`}
                  >
                    {t.status === 'passed' ? 'Passed' : 'Failed'}
                  </span>
                  <span className="font-mono text-[11px] text-[#5C524E] tabular-nums">
                    {t.durationMs.toFixed(2)} ms
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const MetricCard: React.FC<{ label: string; value: string; sub: string }> = ({ label, value, sub }) => (
  <div className="rounded-xl border border-[#E6DED3] bg-white p-5 space-y-1.5">
    <p className="text-xs font-medium text-[#5C524E]">{label}</p>
    <p className="font-mono text-2xl font-semibold tracking-tight text-[#1C1414] tabular-nums">{value}</p>
    <p className="text-[11px] text-[#8A7D76]">{sub}</p>
  </div>
);
