import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { BLUEPRINT_FILES } from '../../../src/data/blueprints';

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
      // Clipboard unavailable
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 space-y-8 pb-20">
      <div className="space-y-2 border-b border-[#E6DED3] pb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1C1414]">
          Production Polyglot Blueprints
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#5C524E]">
          This live preview runs on React, TypeScript, Express, and server-side AI tool calling in Indian Rupees. Below are ready-to-copy reference manifests for deploying the full polyglot stack with PostgreSQL (pgvector), FastAPI, Redis, ONNX Runtime, Angular, Docker, OpenTelemetry, Prometheus, and pytest/Playwright.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[290px_1fr] items-start">
        <nav
          aria-label="Architecture blueprints"
          className="rounded-xl border border-[#E6DED3] bg-white divide-y divide-[#EFE9E0] overflow-hidden"
        >
          {BLUEPRINT_FILES.map((file) => {
            const active = file.id === selected.id;
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => setSelectedId(file.id)}
                className={`flex w-full flex-col items-start gap-0.5 px-4 py-3 text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#1C1414] text-[#FAF7F2]' : 'bg-white text-[#1C1414] hover:bg-[#FAF7F2]'
                }`}
              >
                <span className="font-mono text-xs font-medium">{file.path}</span>
                <span className={`text-[11px] ${active ? 'text-[#D6CCC0]' : 'text-[#5C524E]'}`}>
                  {file.layer} · {file.language}
                </span>
              </button>
            );
          })}
        </nav>

        <section className="rounded-xl border border-[#E6DED3] bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6DED3] px-5 py-3.5 bg-[#FAF7F2]">
            <div className="space-y-0.5">
              <p className="font-mono text-xs font-semibold text-[#1C1414]">{selected.path}</p>
              <p className="text-xs text-[#5C524E]">{selected.summary}</p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#D6CCC0] bg-white px-3 text-xs font-medium text-[#1C1414] hover:bg-[#EFE9E0] cursor-pointer whitespace-nowrap"
            >
              {copiedId === selected.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#1B4D3E]" />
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

          <pre className="overflow-x-auto clean-scroll bg-[#1C1414] p-5 font-mono text-[12px] leading-relaxed text-[#FAF7F2]">
            <code>{selected.code}</code>
          </pre>
        </section>
      </div>
    </div>
  );
};
