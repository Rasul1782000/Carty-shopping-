import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { BLUEPRINT_FILES } from '../data/blueprints';

export const ArchitectureView: React.FC = () => {
  const [selectedId, setSelectedId] = useState(BLUEPRINT_FILES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selected = BLUEPRINT_FILES.find((f) => f.id === selectedId) ?? BLUEPRINT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selected.code);
      setCopiedId(selected.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 space-y-8 pb-20">
      <div className="space-y-2 border-b border-zinc-200 pb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900">
          Production Polyglot Blueprints
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-600">
          This live preview runs on React, TypeScript, Express, and server-side AI tool calling so it works immediately in the browser. Below are ready-to-copy reference manifests for deploying the full polyglot stack with PostgreSQL (pgvector), FastAPI, Redis, ONNX Runtime, Angular, Docker, OpenTelemetry, Prometheus, and pytest/Playwright.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[290px_1fr] items-start">
        {/* File List */}
        <nav
          aria-label="Architecture blueprints"
          className="rounded-xl border border-zinc-200 bg-white divide-y divide-zinc-100 overflow-hidden"
        >
          {BLUEPRINT_FILES.map((file) => {
            const active = file.id === selected.id;
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => setSelectedId(file.id)}
                className={`flex w-full flex-col items-start gap-0.5 px-4 py-3 text-left transition-colors cursor-pointer ${
                  active ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-800 hover:bg-zinc-50'
                }`}
              >
                <span className="font-mono text-xs font-medium">{file.path}</span>
                <span className={`text-[11px] ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>
                  {file.layer} · {file.language}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Code Viewer */}
        <section className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 px-5 py-3.5 bg-zinc-50/70">
            <div className="space-y-0.5">
              <p className="font-mono text-xs font-semibold text-zinc-900">{selected.path}</p>
              <p className="text-xs text-zinc-500">{selected.summary}</p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-zinc-100 cursor-pointer whitespace-nowrap"
            >
              {copiedId === selected.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy file</span>
                </>
              )}
            </button>
          </div>

          <pre className="overflow-x-auto clean-scroll bg-[#111827] p-5 font-mono text-[12px] leading-relaxed text-zinc-100">
            <code>{selected.code}</code>
          </pre>
        </section>
      </div>
    </div>
  );
};
