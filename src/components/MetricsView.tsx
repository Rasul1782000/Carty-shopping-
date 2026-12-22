import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Play, CheckCircle2, XCircle } from 'lucide-react';
import type { MetricsSummary, TestRunResponse } from '../types/commerce';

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
      const res = await fetch('/api/metrics');
      if (!res.ok) throw new Error('Unable to fetch session metrics.');
      const data: MetricsSummary = await res.json();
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
      const res = await fetch('/api/tests/run', { method: 'POST' });
      if (!res.ok) throw new Error('Verification run failed.');
      const data: TestRunResponse = await res.json();
      setTestRun(data);
      await loadMetrics();
    } catch (err: any) {
      setError(err?.message || 'Could not execute verification suite.');
    } finally {
      setRunningTests(false);
    }
  };

  const maxBarMs = Math.max(
    10,
    ...(metrics?.recentSamples.map((s) => s.totalMs) ?? [10])
  );

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 space-y-10 pb-20">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900">
            Session Latency & Verification
          </h1>
          <p className="text-sm text-zinc-500">
            Live percentiles measured directly from requests executed during this server session.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadMetrics}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleRunTests}
            disabled={runningTests}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer whitespace-nowrap"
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

      {/* Measured KPI Row */}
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

      {/* Latency Distribution Bar Chart (real request data) */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-900">
              Recent Request Latency (ms)
            </h2>
            <p className="text-xs text-zinc-500">
              Total round-trip duration for the last {metrics?.recentSamples.length ?? 0} server calls.
            </p>
          </div>
          {metrics && metrics.totalLatency.mean !== null && (
            <span className="font-mono text-xs text-zinc-500 tabular-nums">
              Mean {metrics.totalLatency.mean} ms
            </span>
          )}
        </div>

        {!metrics || metrics.recentSamples.length === 0 ? (
          <p className="py-12 text-center text-xs text-zinc-500">
            No samples recorded yet. Browse the catalog, message the concierge, or run the verification suite.
          </p>
        ) : (
          <div className="space-y-2.5 overflow-x-auto">
            {metrics.recentSamples.slice(0, 12).map((sample) => {
              const pct = Math.max(2, Math.round((sample.totalMs / maxBarMs) * 100));
              return (
                <div key={sample.id} className="grid grid-cols-[170px_1fr_84px] items-center gap-4 text-xs">
                  <span className="font-mono text-[11px] text-zinc-700 truncate">{sample.endpoint}</span>
                  <div className="h-3 w-full rounded bg-zinc-100 overflow-hidden">
                    <div
                      className={`h-full rounded transition-all duration-300 ${
                        sample.status === 'error'
                          ? 'bg-red-600'
                          : sample.endpoint === '/api/concierge/stream'
                          ? 'bg-[#1D4ED8]'
                          : 'bg-zinc-700'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-right text-zinc-600 tabular-nums">
                    {sample.totalMs} ms
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Automated Verification Suite */}
      <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-zinc-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-900">
              Guardrail & Cart Mutation Test Suite
            </h2>
            <p className="text-xs text-zinc-500">
              Executes 6 live contract assertions against the active Express catalog, guardrail, and session cart engine.
            </p>
          </div>
          {testRun && (
            <span className="font-mono text-xs text-zinc-600 tabular-nums">
              {testRun.passed}/{testRun.totalTests} passed · {testRun.totalDurationMs} ms
            </span>
          )}
        </div>

        {!testRun ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="text-sm text-zinc-600">
              Click <strong>Run Verification Suite</strong> above to test hybrid search RRF, stock guardrails, promo thresholds, and atomic cart rollback live.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {testRun.results.map((t) => (
              <div
                key={t.id}
                className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {t.status === 'passed' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-zinc-900">{t.name}</span>
                      <span className="text-zinc-400">·</span>
                      <span className="text-zinc-500">{t.suite}</span>
                    </div>
                    <p className="text-xs text-zinc-600">{t.details}</p>
                    <p className="font-mono text-[10px] text-zinc-400">{t.assertion}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 pl-7 sm:pl-0 shrink-0">
                  <span
                    className={`text-xs font-medium ${
                      t.status === 'passed' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {t.status === 'passed' ? 'Passed' : 'Failed'}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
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
  <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-1.5">
    <p className="text-xs font-medium text-zinc-500">{label}</p>
    <p className="font-mono text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">{value}</p>
    <p className="text-[11px] text-zinc-500">{sub}</p>
  </div>
);
