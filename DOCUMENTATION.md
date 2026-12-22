# Carty Shopping — Application Documentation

## 1. What This Application Does

**Carty Shopping** is a real-time AI shopping concierge, storefront, and live cart builder tailored for Indian retail in **Indian Rupees (`₹` / INR)** with an **Indian heritage Christmas Utsav Sale** theme.

Users can:
- **Browse & Search the Catalog (`Catalog`):** Filter curated audio, workspace, kitchen, and carry hardware by category or stock availability, and search using a **hybrid dense-and-sparse retrieval engine** (BM25-style lexical matching + concept-vector cosine similarity merged via Reciprocal Rank Fusion).
- **Inspect Products & Pairings:** Open product detail modals with finish variants, live stock status, per-order quantity limits, India-ready specifications (`230V` / `BIS`), and compatible item suggestions.
- **Shop via AI Concierge (`Concierge`):** Chat with a streaming AI concierge powered by **Gemini Helium** (server-side via the Google GenAI Interactions API). The concierge executes real server-side tool calls (`search_catalog`, `check_stock_guardrail`, `add_to_cart`, `update_cart_item`, `remove_from_cart`, `apply_promo_code`, `check_compatibility`, `get_cart_summary`) and streams tool-call audit traces (JSON arguments, status, duration in ms) alongside inline product recommendation cards.
- **Manage a Guardrailed Live Cart (`Cart Drawer` & Concierge Sidebar):** Adjust quantities, apply Christmas Utsav Sale promo codes (**`XMAS15`** for 15% off, **`SANTA2500`** for ₹2,500 off orders above ₹15,000, **`FREEDEL`** for complimentary pan-India delivery), view automatic **18% GST** and free delivery progress (`₹9,999` threshold), and complete express checkout via **UPI / Card** or **Cash on Delivery (COD)** with an order confirmation receipt.
- **Monitor Latency & Run Verification Tests (`Metrics`):** Inspect real session latency percentiles (**TTFT** and total request latency p50 / p95 / p99, tool-call count, guardrail block count) measured from actual API traffic, and run an interactive 6-test verification suite against the live backend engine.
- **Inspect Production Blueprints (`Architecture`):** Browse and copy reference manifests for a polyglot production deployment (PostgreSQL `pgvector` hybrid SQL, FastAPI WebSocket router, ONNX Runtime cross-encoder, Angular `NgModule` with `standalone: false`, Prometheus/OpenTelemetry, Docker Compose, and `pytest` + Playwright tests).

---

## 2. What It Is For

Carty Shopping demonstrates how to pair a modern e-commerce storefront with a **safe, tool-calling AI shopping assistant**:
- Prevents hallucinated prices, SKUs, or availability by forcing every recommendation and cart update through live backend tools.
- Enforces **atomic inventory and order-limit guardrails** (blocking out-of-stock, oversell, and max-per-order mutations while suggesting in-stock alternatives).
- Keeps promo eligibility consistent (automatically clearing conditional promo codes like `SANTA2500` if cart subtotal drops below `₹15,000`).
- Provides full transparency into AI decisions through expandable tool traces and real session latency metrics.

> **Scope Note:** The live running application is the **customer-facing Carty Shopping storefront & AI concierge**. Separate merchant-operations workflows such as **Automated Catalog Enrichment & Review Intelligence** (supplier PDF/photo OCR ingestion, diff-approval queues, defect spike clustering, or duplicate SKU merging) are **not** currently implemented in this codebase.

---

## 3. Modular Project Structure

The codebase is organized into separate **`frontend/`** and **`backend/`** folders with dedicated `services/` and `modules/` files. All frontend modules and Angular reference components explicitly use **`standalone: false`**.

```text
/
├── server.ts                          # Thin Express server entry point (port 3000)
├── index.html                         # HTML shell & Google Fonts (Fraunces, DM Sans, IBM Plex Mono)
├── vite.config.ts                     # Vite build config + src/assets static copy plugin
├── tsconfig.json                      # TypeScript config (excludes dist & frontend/angular)
├── package.json                       # Dependencies & scripts (dev, start, build, lint)
├── metadata.json                      # App name, description & server-side Gemini capability
├── DOCUMENTATION.md                   # This documentation file
│
├── backend/
│   ├── app.module.ts                  # Registers all API module routers & mounts Vite/static dist
│   ├── modules/                       # Express feature routers
│   │   ├── catalog/catalog.module.ts      # GET /api/catalog
│   │   ├── cart/cart.module.ts            # GET/POST/PATCH/DELETE /api/cart/*
│   │   ├── concierge/concierge.module.ts  # POST /api/concierge/stream (SSE) & /reset
│   │   └── metrics/metrics.module.ts      # GET /api/metrics & POST /api/tests/run
│   └── services/                      # Core backend business logic
│       ├── search.service.ts              # Hybrid dense + sparse (RRF) SKU search engine
│       ├── cart.service.ts                # Session cart store, stock guardrails, promo & GST logic
│       ├── concierge.service.ts           # Server-side Gemini Helium streaming + tool execution
│       ├── telemetry.service.ts           # Real TTFT / p50 / p95 / p99 latency collector
│       └── verification.service.ts        # Live 6-assertion guardrail & mutation test runner
│
├── frontend/
│   ├── app.module.ts                  # Root module registry (standalone: false)
│   ├── App.tsx                        # Main UI shell wired to frontend/services & modules
│   ├── services/                      # Dedicated HTTP / SSE API client services
│   │   ├── api.service.ts                 # Resilient fetch wrapper with safe JSON parsing
│   │   ├── catalog.service.ts             # /api/catalog & /api/health client
│   │   ├── cart.service.ts                # /api/cart/* mutation client
│   │   ├── concierge.service.ts           # /api/concierge/stream SSE client
│   │   ├── metrics.service.ts             # /api/metrics & /api/tests/run client
│   │   └── index.ts                       # Barrel export
│   ├── modules/                       # Modular React UI feature modules (standalone: false)
│   │   ├── shared/                        # Header (3-zone nav + Christmas banner) & SharedModule
│   │   ├── catalog/                       # CatalogView, ProductDetailModal, ProductVisual
│   │   ├── cart/                          # CartDrawer (INR totals, GST, promos, UPI/COD checkout)
│   │   ├── concierge/                     # ConciergeView (chat, tool traces, live cart sidebar)
│   │   ├── metrics/                       # MetricsView (latency bars & live test runner)
│   │   └── architecture/                  # ArchitectureView (copyable blueprint code browser)
│   └── angular/                       # Angular NgModule reference files (standalone: false)
│       ├── app.module.ts                  # AppModule + AppComponent + provideHttpClient + en-IN locale
│       ├── concierge/                     # ConciergeModule & ConciergeComponent (standalone: false)
│       ├── cart/                          # CartModule & CartComponent (standalone: false)
│       └── services/carty-api.service.ts  # HttpClient + SSE concierge service
│
└── src/
    ├── main.tsx                       # Thin React bootstrapper importing frontend/app.module
    ├── index.css                      # Tailwind CSS v4 entry, @theme tokens & animations
    ├── data/catalog.ts                # 10-SKU INR catalog, promo codes, GST & shipping rules
    ├── data/blueprints.ts             # Polyglot reference files for the Architecture tab
    ├── types/commerce.ts              # Shared TypeScript interfaces
    ├── utils/format.ts                # en-IN Indian Rupee (₹) currency formatter
    └── assets/images/                 # Generated studio product & hero photography
```

---

## 4. Languages Used

| Language | Where It Is Used |
| --- | --- |
| **TypeScript** (`.ts`, `.tsx`) | Primary language across the entire live `frontend/`, `backend/`, `src/`, `server.ts`, `vite.config.ts`, and `frontend/angular/` reference modules. |
| **HTML5** | Root entry shell (`index.html`). |
| **CSS (Tailwind CSS v4)** | Global styling, custom theme font tokens, scrollbars, and motion rules (`src/index.css`). |
| **JavaScript (ESM)** | Package runtime module format (`"type": "module"`). |
| **SQL** *(blueprint)* | PostgreSQL + `pgvector` hybrid dense/sparse RRF search schema inside the Architecture tab (`db/schema.sql`). |
| **Python** *(blueprint)* | FastAPI WebSocket router, ONNX Runtime cross-encoder reranker, and `pytest`/Playwright test snippets inside the Architecture tab. |
| **YAML** *(blueprint)* | Docker Compose topology and Prometheus scrape configuration inside the Architecture tab. |

---

## 5. Frameworks, Runtime Libraries & Tools

### Live Runtime Dependencies (`package.json`)
- **React (`^19.0.1`) & React DOM (`^19.0.1`)** — Component UI library powering the storefront, concierge workspace, cart drawer, metrics dashboard, and blueprint viewer.
- **Express (`^4.21.2`)** — Backend HTTP & SSE API server hosting modular routers (`/api/catalog`, `/api/cart`, `/api/concierge`, `/api/metrics`, `/api/tests`, `/api/health`).
- **Google GenAI SDK (`@google/genai` `^2.4.0`)** — Server-side SDK calling **Gemini Helium** via `ai.interactions.create` with streaming SSE and multi-round function calling.
- **Vite (`^8.3.0`)** — Development middleware and production bundler.
- **Tailwind CSS (`^4.3.3`)** — Utility-first CSS framework implementing the warm ivory, sindoor crimson, pine emerald, and antique brass festive design system.
- **Lucide React (`^0.546.0`)** — Clean functional UI icons (bag, search, checkmarks, alerts, send, trash, copy).
- **dotenv (`^17.2.3`)** — Loads server-side environment variables (`GEMINI_API_KEY`, `PORT`, etc.).

### Build & Development Dependencies
- **TypeScript (`^7.0.2`)** — Static type checking (`npm run lint` → `tsc --noEmit`).
- **tsx (`^4.21.0`)** — TypeScript execution runner used by `npm run dev`.
- **esbuild (`^0.25.0`)** — Fast bundling engine used under the hood by Vite/tsx.
- **Autoprefixer (`^10.4.21`)** — CSS vendor prefixing utility.
- **Type Definitions:** `@types/node` (`^22.14.0`), `@types/express` (`^4.17.21`), `@types/react` (`^19.3.0`), `@types/react-dom` (`^19.3.0`).

---

## 6. Plugins & Integrations

- **`@vitejs/plugin-react` (`^6.1.1`)** — React JSX transform and Vite integration.
- **`@tailwindcss/vite` (`^4.3.3`)** — Native Tailwind CSS v4 plugin integrated directly into Vite.
- **`copy-unbundled-src-assets` (custom Vite plugin in `vite.config.ts`)** — Copies `src/assets/` into `dist/src/assets/` after production builds so root-relative generated image URLs resolve reliably.
- **Google Fonts Integration (`index.html`)** — Loads `Fraunces` (editorial display serif), `DM Sans` (body prose), and `IBM Plex Mono` (tabular numerals for `₹` prices, SKUs, latency metrics, and JSON traces).
- **Browser `localStorage` Session Sync** — Persists the customer's anonymous session ID (`carty_shopping_session_id`) so the cart stays synced with the Express backend session store.
- **Server-Sent Events (SSE)** — Real-time unidirectional streaming channel from `POST /api/concierge/stream` to `frontend/services/concierge.service.ts` for token deltas, tool-call traces, TTFT timing, and instant cart updates.

---

## 7. Backend API Endpoints

| Method | Path | Module | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | `backend/app.module.ts` | Health check listing registered backend modules. |
| `GET` | `/api/catalog` | `catalog.module.ts` | Hybrid dense + sparse (RRF) catalog search (`q`, `category`, `inStock`, `maxPrice`). |
| `GET` | `/api/cart` | `cart.module.ts` | Fetch session cart, totals, GST (`18%`), delivery fee, and active promo. |
| `POST` | `/api/cart/items` | `cart.module.ts` | Add item with stock & max-per-order guardrail checks. |
| `PATCH` | `/api/cart/items/:sku` | `cart.module.ts` | Update quantity atomically (0 removes item; auto-reconciles promo eligibility). |
| `DELETE` | `/api/cart/items/:sku` | `cart.module.ts` | Remove item from cart and reconcile promo eligibility. |
| `POST` | `/api/cart/promo` | `cart.module.ts` | Validate & apply Christmas Utsav Sale codes (`XMAS15`, `SANTA2500`, `FREEDEL`). |
| `DELETE` | `/api/cart/promo` | `cart.module.ts` | Remove active promo code. |
| `POST` | `/api/cart/checkout` | `cart.module.ts` | Re-validate all stock guardrails and generate order confirmation (`CS-XXXX-YYYY`). |
| `POST` | `/api/concierge/stream` | `concierge.module.ts` | Stream AI concierge responses, tool traces, TTFT, and live cart updates via SSE. |
| `POST` | `/api/concierge/reset` | `concierge.module.ts` | Clear the server-side conversation thread ID for a session. |
| `GET` | `/api/metrics` | `metrics.module.ts` | Return real computed session latency percentiles (`p50`, `p95`, `p99`), tool & block counts. |
| `POST` | `/api/tests/run` | `metrics.module.ts` | Execute the 6-test live verification suite in an isolated session. |

---

## 8. Running & Verifying

- **Development server:** `npm run dev` (starts Express + Vite middleware on port `3000`)
- **Production server:** `npm start` (runs `node server.ts` — backend imports include explicit `.ts` extensions for Node 22 compatibility)
- **Production client build:** `npm run build`
- **Type check:** `npm run lint` (`tsc --noEmit`)
- **Required secret (server-side only):** `GEMINI_API_KEY` (configured externally in **Settings > Secrets**, never exposed to browser bundles)

---

## 9. Pricing, Tax & Christmas Utsav Sale Configuration

- **Currency:** Indian Rupees (`₹` / `INR`), formatted with `en-IN` lakh/crore grouping via `src/utils/format.ts`.
- **GST Rate:** `18%` (`TAX_RATE = 0.18` in `src/data/catalog.ts`).
- **Delivery:** Flat `₹499`; **free pan-India express delivery** above `₹9,999`.
- **Christmas Utsav Sale Promo Codes:**
  - `XMAS15` — 15% off your entire order.
  - `SANTA2500` — ₹2,500 off orders with subtotal ≥ `₹15,000`.
  - `FREEDEL` — Complimentary pan-India express delivery regardless of subtotal.
