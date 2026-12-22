export interface BlueprintFile {
  id: string;
  path: string;
  layer: 'Database' | 'Backend' | 'ML Serving' | 'Frontend' | 'Observability' | 'Testing' | 'Infrastructure';
  language: string;
  summary: string;
  code: string;
}

export const BLUEPRINT_FILES: BlueprintFile[] = [
  {
    id: 'pgvector-sql',
    path: 'db/schema.sql',
    layer: 'Database',
    language: 'sql',
    summary: 'PostgreSQL + pgvector hybrid dense & sparse (BM25/tsvector) SKU search with Reciprocal Rank Fusion.',
    code: `CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE products (
  sku             TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  brand           TEXT NOT NULL,
  category        TEXT NOT NULL,
  unit_price_inr  NUMERIC(10, 2) NOT NULL CHECK (unit_price_inr > 0),
  stock_qty       INTEGER NOT NULL CHECK (stock_qty >= 0),
  max_per_order   INTEGER NOT NULL DEFAULT 4 CHECK (max_per_order > 0),
  tsv             TSVECTOR GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(sku, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(category, '')), 'B')
  ) STORED,
  embedding       VECTOR(768) NOT NULL,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_tsv ON products USING GIN (tsv);
CREATE INDEX idx_products_vec ON products USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- Hybrid Dense + Sparse RRF Search (k = 60)
CREATE OR REPLACE FUNCTION hybrid_search_skus(
  q_text TEXT,
  q_vec  VECTOR(768),
  match_limit INT DEFAULT 8,
  rrf_k INT DEFAULT 60
) RETURNS TABLE(sku TEXT, name TEXT, rrf_score DOUBLE PRECISION) AS $$
WITH dense AS (
  SELECT p.sku, ROW_NUMBER() OVER (ORDER BY p.embedding <=> q_vec) AS rank
  FROM products p WHERE p.stock_qty > 0 LIMIT 40
),
sparse AS (
  SELECT p.sku, ROW_NUMBER() OVER (
    ORDER BY ts_rank_cd(p.tsv, websearch_to_tsquery('english', q_text)) DESC
  ) AS rank
  FROM products p
  WHERE p.tsv @@ websearch_to_tsquery('english', q_text) LIMIT 40
)
SELECT
  p.sku,
  p.name,
  COALESCE(1.0 / (rrf_k + d.rank), 0.0) + COALESCE(1.15 / (rrf_k + s.rank), 0.0) AS rrf_score
FROM products p
LEFT JOIN dense d ON d.sku = p.sku
LEFT JOIN sparse s ON s.sku = p.sku
WHERE d.sku IS NOT NULL OR s.sku IS NOT NULL
ORDER BY rrf_score DESC
LIMIT match_limit;
$$ LANGUAGE sql STABLE;`,
  },
  {
    id: 'fastapi-ws',
    path: 'backend/main.py',
    layer: 'Backend',
    language: 'python',
    summary: 'FastAPI WebSocket concierge router with Redis atomic cart state, stock guardrails, and OTel spans.',
    code: `from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from redis.asyncio import Redis
from opentelemetry import trace
import json, time

app = FastAPI(title="Carty Shopping Concierge")
redis = Redis(host="redis", port=6379, decode_responses=True)
tracer = trace.get_tracer("carty.concierge")

async def atomic_add_to_cart(session_id: str, sku: str, qty: int, stock_map: dict):
    available = stock_map.get(sku, 0)
    if available <= 0:
        return {"allowed": False, "code": "OUT_OF_STOCK", "available": 0}

    key = f"cart:{session_id}"
    async with redis.pipeline(transaction=True) as pipe:
        while True:
            await pipe.watch(key)
            current = int(await redis.hget(key, sku) or 0)
            if current + qty > available:
                await pipe.unwatch()
                return {"allowed": False, "code": "EXCEEDS_STOCK", "available": available}
            pipe.multi()
            pipe.hset(key, sku, current + qty)
            pipe.expire(key, 86400)
            await pipe.execute()
            return {"allowed": True, "code": "OK", "new_qty": current + qty}

@app.websocket("/ws/concierge/{session_id}")
async def concierge_ws(ws: WebSocket, session_id: str):
    await ws.accept()
    try:
        while True:
            payload = json.loads(await ws.receive_text())
            t0 = time.perf_counter()
            with tracer.start_as_current_span("concierge.turn") as span:
                span.set_attribute("session.id", session_id)
                # 1. Intent + hybrid rerank (ONNX Runtime)
                # 2. Stream tokens from vLLM / llama.cpp engine
                # 3. Record TTFT histogram on first token
                await ws.send_json({
                    "event": "done",
                    "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
                })
    except WebSocketDisconnect:
        return`,
  },
  {
    id: 'onnx-reranker',
    path: 'ml/reranker_onnx.py',
    layer: 'ML Serving',
    language: 'python',
    summary: 'Quantized INT8 ONNX Runtime cross-encoder reranker exported from PyTorch / Hugging Face.',
    code: `import numpy as np
import onnxruntime as ort
from transformers import AutoTokenizer

class CrossEncoderReranker:
    def __init__(self, model_path: str = "models/bge-reranker-base-int8.onnx"):
        opts = ort.SessionOptions()
        opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        opts.intra_op_num_threads = 4
        self.session = ort.InferenceSession(model_path, opts, providers=["CPUExecutionProvider"])
        self.tokenizer = AutoTokenizer.from_pretrained("BAAI/bge-reranker-base")

    def score(self, query: str, candidates: list[str]) -> list[float]:
        pairs = [[query, doc] for doc in candidates]
        encoded = self.tokenizer(
            pairs,
            padding=True,
            truncation=True,
            max_length=192,
            return_tensors="np",
        )
        logits = self.session.run(
            None,
            {
                "input_ids": encoded["input_ids"].astype(np.int64),
                "attention_mask": encoded["attention_mask"].astype(np.int64),
            },
        )[0].squeeze(-1)
        return (1.0 / (1.0 + np.exp(-logits))).tolist()`,
  },
  {
    id: 'angular-ui',
    path: 'frontend/angular/concierge/concierge.component.ts',
    layer: 'Frontend',
    language: 'typescript',
    summary: 'Modular Angular NgModule component with standalone: false wired to backend via CartyApiService.',
    code: `import { NgModule, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CartyApiService } from '../services/carty-api.service';

@Component({
  selector: 'app-concierge',
  standalone: false,
  template: \`
    <section class="grid grid-cols-[1fr_360px] gap-6">
      <div class="chat-stream">
        <article *ngFor="let msg of messages" class="msg">{{ msg.text }}</article>
      </div>
      <aside class="live-cart">
        <h3>Cart ({{ itemCount }})</h3>
        <p class="subtotal">Subtotal: ₹{{ subtotal | number:'1.0-0':'en-IN' }}</p>
      </aside>
    </section>
  \`,
})
export class ConciergeComponent implements OnInit {
  messages: Array<{ id: string; text: string }> = [];
  itemCount = 0;
  subtotal = 0;

  constructor(private readonly api: CartyApiService) {}

  ngOnInit(): void {
    this.api.getCart().subscribe((cart) => {
      this.itemCount = cart.totals.itemCount;
      this.subtotal = cart.totals.subtotal;
    });
  }
}

@NgModule({
  declarations: [ConciergeComponent],
  imports: [CommonModule, FormsModule],
  exports: [ConciergeComponent],
})
export class ConciergeModule {}`,
  },
  {
    id: 'prometheus-otel',
    path: 'observability/prometheus.yml',
    layer: 'Observability',
    language: 'yaml',
    summary: 'Prometheus scrape config and Grafana TTFT / p99 latency PromQL alert definitions.',
    code: `global:
  scrape_interval: 10s
  evaluation_interval: 10s

scrape_configs:
  - job_name: carty-fastapi
    static_configs:
      - targets: ["api:8000"]
  - job_name: carty-vllm
    static_configs:
      - targets: ["vllm:8001"]
  - job_name: otel-collector
    static_configs:
      - targets: ["otel-collector:8889"]

# Key Grafana PromQL panels:
# TTFT p99 (ms):
#   histogram_quantile(0.99, sum(rate(carty_ttft_ms_bucket[5m])) by (le))
# Stock guardrail block rate:
#   sum(rate(carty_guardrail_blocks_total[5m])) by (code)
# Tool-call error ratio:
#   sum(rate(carty_tool_errors_total[5m])) / sum(rate(carty_tool_calls_total[5m]))`,
  },
  {
    id: 'docker-compose',
    path: 'docker-compose.yml',
    layer: 'Infrastructure',
    language: 'yaml',
    summary: 'Full multi-service container topology wiring FastAPI, Redis, pgvector, vLLM, OTel, Prometheus, and Grafana.',
    code: `services:
  postgres:
    image: pgvector/pgvector:pg16
    environment:
      POSTGRES_DB: carty
      POSTGRES_USER: carty
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD}
    volumes:
      - ./db/schema.sql:/docker-entrypoint-initdb.d/01_schema.sql

  redis:
    image: redis:7-alpine
    command: ["redis-server", "--appendonly", "yes"]

  vllm:
    image: vllm/vllm-openai:latest
    command: ["--model", "Qwen/Qwen2.5-7B-Instruct-AWQ", "--enable-auto-tool-choice"]

  api:
    build: ./backend
    depends_on: [postgres, redis, vllm]
    environment:
      REDIS_URL: redis://redis:6379/0
      OTEL_EXPORTER_OTLP_ENDPOINT: http://otel-collector:4317
    ports: ["8000:8000"]

  prometheus:
    image: prom/prometheus:latest
    volumes: ["./observability/prometheus.yml:/etc/prometheus/prometheus.yml"]
    ports: ["9090:9090"]

  grafana:
    image: grafana/grafana:latest
    ports: ["3001:3000"]`,
  },
  {
    id: 'pytest-playwright',
    path: 'tests/test_guardrails.py',
    layer: 'Testing',
    language: 'python',
    summary: 'pytest contract tests for stock guardrails plus Playwright E2E cart mutation flow.',
    code: `import pytest
from playwright.sync_api import Page, expect
from backend.main import atomic_add_to_cart

@pytest.mark.asyncio
async def test_oversell_guardrail_blocks_mutation():
    stock = {"CRT-WKS-01-ALU": 2}
    res = await atomic_add_to_cart("sess-test", "CRT-WKS-01-ALU", 5, stock)
    assert res["allowed"] is False
    assert res["code"] == "EXCEEDS_STOCK"
    assert res["available"] == 2

def test_e2e_concierge_cart_mutation(page: Page):
    page.goto("http://localhost:3000")
    page.get_by_role("button", name="Concierge").click()
    page.get_by_placeholder("Ask for products").fill("Add Kanso 75 keyboard")
    page.keyboard.press("Enter")
    expect(page.get_by_text("CRT-WKS-02-SLT")).to_be_visible(timeout=15000)
    expect(page.get_by_role("button", name="Cart (1)")).to_be_visible()`,
  },
];
