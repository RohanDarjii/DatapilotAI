# DataPilot AI — System Design Architecture

**Version:** 1.0 | **Status:** Proposed architecture, pending feasibility gates  
**Baseline:** DataPilot_AI_PRD_v1.0.md | **Date:** 2026-12-04  
**Budget:** €0 mandatory infrastructure expenditure; no automatic paid upgrades

## 1. Purpose and architectural decisions

DataPilot AI is a public, authenticated, multi-tenant analytics platform with local data processing. This document maps the approved PRD to components, trust boundaries, interfaces, storage, deployment and verification. It does not represent implemented or tested software.

| Decision | Rationale | Trade-off |
|---|---|---|
| Static Next.js application, modular monolith | One deployable frontend; no dedicated server | No server actions or runtime SSR |
| Supabase managed control plane | Real identity, organization membership and authorization | Network and provider quotas affect login |
| Browser analytics plane | No central dataset storage or compute bill | Device-dependent performance and storage |
| DuckDB-Wasm | Deterministic analytical execution | SQL safety and resource controls required |
| WebLLM with optional external adapters | Local default, user-selected alternatives | WebGPU availability and model downloads |
| Typed plans and deterministic compiler | Limit unsafe or fabricated AI operations | Smaller supported analytical vocabulary initially |
| Phased release | Validate core before adding BI and ML | Some approved modules arrive later |

Non-goals: shared cloud datasets, remote wipe, unrestricted code execution, always-on jobs, live database connectors in initial releases, central model training, real-time collaboration. No new paid service is assumed.

## 2. System context and trust boundaries

```mermaid
flowchart LR
    U[Authenticated user] --> B[Browser application]
    H[Cloudflare Pages static assets] --> B
    B <-->|Auth and tenant metadata| C[Supabase control plane]
    F[Local file picker] --> B
    B --> E[Local exports and backups]
    M[Trusted model distribution] -->|Pinned model downloads| B
    B -.->|Explicitly approved minimized context| A[Optional external AI]
    S[Platform admin] --> C
```

Cloudflare serves application assets, not uploaded datasets. Supabase receives identity and organization metadata. Local datasets, SQL results, conversations, dashboards, trained models and reports stay in the browser in local mode. External AI is an explicit exception, not an automatic fallback. Hosting, authentication and asset providers can observe ordinary connection metadata. Local storage does not imply anonymity or guaranteed GDPR compliance.

## 3. Container architecture

```mermaid
flowchart TB
    subgraph Cloud[Cloud control plane]
      Pages[Static hosting]
      Auth[Supabase Auth]
      DB[(PostgreSQL with RLS)]
      Fn[Privileged Edge Functions and transactional RPC]
      Auth --> DB
      Fn --> DB
    end
    subgraph Browser[Browser analytics plane]
      UI[Next.js React UI]
      Session[Session and workspace controller]
      Orchestrator[Typed AI workflow]
      Guard[Plan and SQL policy validation]
      Data[Dataset and version service]
      BI[Chart dashboard report service]
      DW[DuckDB worker]
      AW[WebLLM worker]
      MW[ML worker]
      Store[(IndexedDB and optional OPFS)]
      UI --> Session
      UI --> Data
      UI --> BI
      UI --> Orchestrator
      Orchestrator --> AW
      Orchestrator --> Guard --> DW
      Data --> DW
      Data --> Store
      BI --> DW
      BI --> Store
      UI --> MW
      MW --> Store
    end
    Pages --> UI
    Session <--> Auth
    Session <--> DB
    Session <--> Fn
```

### 3.1 Component responsibilities

| Component | Responsibility | Must not do |
|---|---|---|
| Session controller | Login, session refresh, account status, membership snapshot | Treat UI route guards as server authorization |
| Workspace controller | Select user/tenant/project, manage job lifecycle | Reuse previous workspace state |
| Import service | Validate input, decode sheets/files, infer and confirm schema | Run imported scripts or formulas |
| Dataset service | Immutable source versions, lineage, joins and transforms | Silently overwrite originals |
| Query policy/compiler | Validate structured plans and restricted manual SQL | Trust LLM-generated text as executable code |
| DuckDB worker | Local analytical execution and profiling | Access network or arbitrary files |
| AI orchestrator | Intent, planning, repair and explanation | Invent facts, silently mutate data or send external context |
| ML worker | Preprocess, train, evaluate, predict | Train on test data or claim causality |
| BI/report service | Validated widgets, filters, exports | Render untrusted HTML or unsafe formulas |
| Storage service | Consent, namespace, encryption, quotas, backup | Persist external API keys |
| Admin services | Membership and platform operations with audit | Access private local datasets |

Workers exchange typed messages with job IDs, workspace epoch, progress and cancellation. Late results from old epochs are discarded. CPU-heavy operations run off the UI thread; WebGPU worker support is feature-tested.

## 4. Technology stack and module boundaries

| Layer | Candidate implementation |
|---|---|
| UI | Next.js static export, React, TypeScript, Tailwind, shadcn/ui, Zustand |
| Control plane | Supabase Auth, PostgreSQL, RLS, RPC and Edge Functions |
| Data | DuckDB-Wasm, Apache Arrow, SheetJS CE, CSV/JSON parsers |
| AI | WebLLM, candidate Qwen2.5 / Qwen3 compatible builds, Zod |
| ML | Simple Statistics, TensorFlow.js and task-specific algorithms |
| BI | Apache ECharts, React Grid Layout, Monaco Editor |
| Export | jsPDF, PptxGenJS, SheetJS CE, ZIP library |
| Persistence | IndexedDB/Dexie, OPFS where supported, Web Crypto |
| Localization/testing | i18next, Vitest, Playwright |
| Delivery | GitHub, CI, Cloudflare Pages |

Conceptual source layout (not generated code):

```text
src/
  app/                 static routes and layouts
  features/            identity, organizations, projects, datasets, analyst,
                       cleaning, sql, visualization, dashboards, ml, reports,
                       models, settings, platform-admin
  core/                session, workspace, jobs, errors, policy, contracts
  engines/             duckdb, query-compiler, ai, statistics, ml, exports
  workers/             analytics, inference, training, import
  storage/             metadata, files, crypto, backup, migrations
  adapters/            supabase, external-ai, model-distribution
  shared/              UI primitives, localization, validation
supabase/              migrations, RLS policies, functions, fixtures
tests/                 unit, integration, security, e2e, benchmark
docs/                  PRD, SYSTEM_DESIGN and subsequent designs
```

Dependency direction: features depend on core contracts and engine interfaces; engines do not import UI; adapters implement interfaces. Keep secrets and privileged logic outside the static build. Static routes such as `/app/datasets` use validated workspace context rather than relying on arbitrary server-generated dynamic routes.

## 5. Authentication and multi-tenancy

### Identity flow

```mermaid
sequenceDiagram
    participant U as User
    participant B as Browser
    participant A as Supabase Auth
    participant D as Control plane
    U->>B: Sign in
    B->>A: Email/password or Google OAuth
    A-->>B: Verified session
    B->>D: Fetch account status and memberships
    D-->>B: Authorized workspace list
    U->>B: Select workspace
    B->>B: Open isolated local namespace
```

Email registration requires verification and recovery; Google OAuth uses approved redirect URLs and PKCE where supported. Handle expired tokens, suspended users, logout, session refresh and account linking explicitly; avoid linking accounts solely by unverified email. Production email delivery is an R0 blocker. Google-only closed testing does not satisfy the public R1 requirement.

### Organization lifecycle

Any registered user can create an organization; transactional server operation creates organization, owner membership and default policies together. Users may belong to multiple organizations. Invitation tokens are random, hashed at rest, expiring, single-use and bound to the intended identity; acceptance and access-request approval are transactional. Allow join requests via explicit organization identifier or invitation, not unrestricted public enumeration. Owners can transfer ownership; admins cannot assign ownership or platform privileges. Prevent removal of the last owner under concurrency using transaction locking.

| Role | Authority |
|---|---|
| Owner | Tenant settings, memberships, role assignments, transfer/delete organization |
| Admin | Manage members and requests, settings, AI policy; no owner escalation |
| Analyst | Local import, analysis, transformations, dashboards, training and exports |
| Viewer | View locally imported reports; no authoring through application |
| Platform admin | Separate privileged role, MFA, audited account/organization administration |

Personal workspace belongs to the individual account. Organization membership does not create shared dataset access. Server-side authorization protects cloud metadata; client role controls are not enforcement against someone who already possesses local files.

### Server authorization design

Enable RLS on every exposed tenant table; deny by default. Check active membership and account status for reads/writes; use both USING and WITH CHECK policies as applicable. Never trust a client-supplied tenant ID or role without membership verification. Privileged RPC/functions derive caller from verified identity, recheck authorization, perform atomic mutations and write audit events. Restrict execution grants and secure search paths for security-definer functions. Service-role credentials only in managed server secrets. Platform admins require MFA and fresh authentication for destructive actions; log reason, actor, target and outcome. Suspension and revocation block new cloud actions; locally copied data cannot be remotely revoked.

## 6. Data architecture

### Cloud logical model

```mermaid
erDiagram
    PROFILES ||--o{ ORGANIZATION_MEMBERS : joins
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : contains
    ORGANIZATIONS ||--o{ INVITATIONS : issues
    ORGANIZATIONS ||--o{ MEMBERSHIP_REQUESTS : receives
    PROFILES ||--o{ MEMBERSHIP_REQUESTS : submits
    ORGANIZATIONS ||--|| ORGANIZATION_AI_POLICIES : defines
    PROFILES ||--o| PLATFORM_ADMINS : may_hold
    PROFILES ||--o{ AUDIT_EVENTS : acts
```

| Entity | Key design |
|---|---|
| profiles | auth user UUID, display name, status, preferences |
| organizations | UUID, name, status, created time |
| organization_members | unique organization/user pair, role, active state |
| invitations | organization, intended email, token digest, expiry, status |
| membership_requests | organization/user pair, status, decision metadata |
| organization_ai_policies | allowed modes, provider allowlist, policy version |
| platform_admins | user UUID, status; not user-editable |
| platform_settings | feature flags, configurable abuse limits |
| audit_events | actor, tenant if applicable, action, target, time, outcome |

Do not record query text, dataset names, raw rows, external keys or prompts in cloud logs. Detailed columns, indexes and RLS SQL are reserved for database design.

### Local logical model

Namespace by authenticated user UUID + workspace UUID; projects are children. Dataset records point to immutable source/derived versions. Queries, widgets, predictions and reports reference explicit dataset versions and transformation lineage. Persist metadata in IndexedDB and large bytes in OPFS where available; fallback to IndexedDB with conservative limits. DuckDB may use temporary in-memory tables; reconstruct from approved saved artifacts. Do not assume a persistent DuckDB file is encrypted by browser storage.

| Entity | Key relationships |
|---|---|
| workspace/project | account and tenant namespace |
| dataset/version | project, content hash, schema, source bytes or derived recipe |
| relationship | dataset versions, join keys, cardinality |
| transformation | input version, operation, parameters, output version |
| query/result | source versions, plan/SQL, assumptions, result reference |
| conversation | project, message history, query references |
| chart/dashboard/widget | versioned query, chart spec, filters, layout |
| experiment/model/prediction | dataset version, split, features, algorithm, seed, metrics |
| report | result references, template, export metadata |

### Persistence and deletion

Temporary mode is default until explicit save consent; do not intentionally write dataset bytes or results to persistent stores in temporary mode. Model caches are separate and contain no user data. On workspace switch/logout cancel workers, close connections, clear keys and UI state. Saved data remains only if user chose persistence; provide explicit delete and clear-all actions. Storage eviction, device sharing and browser profile access remain risks. Use quota estimation, staged writes and commit markers; clean abandoned imports and preserve committed versions after failures.

### Encryption proposal (R2)

Offer password-protected local workspaces and encrypted backups using reviewed Web Crypto primitives: AES-GCM with unique nonce per encryption, random salt and calibrated PBKDF2-HMAC-SHA-256 (or reviewed memory-hard alternative), versioned format and authenticated metadata. Keys remain in memory; no password recovery by platform. Persist encrypted chunks, not plaintext DuckDB database files or temporary spills, in protected mode. Decrypt only into bounded transient memory. Validate tampering, nonce uniqueness, wrong passwords and migration. Encryption cannot protect against compromised scripts or an unlocked session. Until verified, label standard persistence as unencrypted and never claim protection it does not provide.

## 7. Dataset ingestion, cleaning and query execution

```mermaid
flowchart LR
    F[File selection] --> V[Format and size checks]
    V --> P[Bounded parser]
    P --> S[Schema preview and confirmation]
    S --> T[Register local table]
    T --> Q[Profile and quality checks]
    Q --> A[Analysis ready]
    S -->|Explicit save consent| L[Local version store]
```

Accept CSV, XLSX, JSON and Parquet, target 50 MB decimal input size per file (50,000,000 bytes). Check actual content and format, malformed structures, compressed expansion and row/column limits. XLSX: select sheets, never execute formulas/macros; disclose cached formula values. CSV: encoding, delimiter, locale and type confirmation. JSON: support tabular arrays initially; require explicit flattening for nested objects. Parquet: inspect schema and bound decoding. Normalize identifiers internally while retaining display names; preserve decimal precision, dates, currency and null semantics. Use paginated/virtualized previews and avoid unnecessary JS object copies.

Cleaning is a proposed typed operation (fill, cast, normalize, deduplicate, filter, derive). Preview affected rows/counts and potential loss; user confirms before applying. Store immutable input and reproducible transformation recipe; undo/redo moves version pointer. Joins require explicit keys, cardinality checks, duplicate-key warnings and row expansion guard. Distinguish sampled quality estimates from exact counts.

### Query safety

AI produces structured plan, not arbitrary executable SQL. Allowlist dataset IDs, columns, aggregations, filters, joins, grouping, sorting and bounded limits. Compiler quotes internal identifiers and binds literal values. Validate types and units. Reject unsupported functions and ambiguous intent; ask for clarification. Manual SQL uses an independently tested restricted parser/AST policy, not keyword filtering: single read-only SELECT/approved CTE, allowlisted functions and registered tables only; reject external reads, file paths, extension loads, ATTACH, COPY, PRAGMA, mutations, unsafe table functions and multiple statements. Disable external access/autoload/autoinstall as supported and verify the actual WASM build. Run analytics worker with network egress restricted through worker CSP and no auth/API keys. If isolation or SQL policy cannot be demonstrated, disable unrestricted manual SQL and retain constrained query builder until resolved.

Use result caps, memory limits, cancellation and worker restart on timeout. A limit on returned rows alone does not bound intermediate computation. Track query ID, source versions, filters, actual SQL, duration and errors locally. Export larger results only through separately bounded operations.

## 8. AI orchestration

```mermaid
sequenceDiagram
    participant U as User
    participant O as Orchestrator
    participant L as Model adapter
    participant V as Validator and compiler
    participant D as DuckDB worker
    U->>O: Analytical question
    O->>L: Schema and permitted context
    L-->>O: Structured plan
    O->>V: Validate plan
    alt Ambiguous or invalid
        V-->>O: Validation errors
        O-->>U: Clarification or safe failure
    else Valid
        V->>D: Compiled SQL and parameters
        D-->>O: Computed result
        O->>L: Bounded result summary
        L-->>O: Explanation and chart suggestion
        O-->>U: Verified table, chart, query and caveats
    end
```

State machine: idle → context → plan → validate → execute → visualize → explain → complete; explicit clarification, cancelled and failed states. Allow at most two repair attempts initially (proposal). Logical schema, planning, SQL, visualization and insight roles reuse one model; no separate agent servers. Structured plan fields: source version IDs, measures, dimensions, join keys, predicates, date range, ordering, limit, assumptions and clarification flag. Validate via schema plus semantic checks. Narratives reference computed values; numeric KPIs rendered directly from engine output; suppress unsupported claims and provide table-only fallback. Treat data cells as untrusted text, not instructions. No automatic data modification or external fallback.

### Model lifecycle and external providers

Feature-detect WebGPU, memory and storage; present model size/license/source, download progress, cancellation and deletion. Pin compatible model artifacts and verify integrity where distribution supports it. Candidate Qwen2.5 0.5B/1.5B, Qwen2.5-Coder 1.5B and Qwen3 4B are not final; benchmark German/English analytics. Keep manual SQL, cleaning and charts available without LLM. Download models on demand, cache separately, unload before heavy ML work.

External adapters (R2) must satisfy provider terms and browser/CORS checks. Keys held only in session memory, never logs, storage, URLs or frontend bundles. Use fixed HTTPS provider endpoints rather than arbitrary proxies. Show exact minimized outbound payload before consent; schemas and aggregates can still disclose confidential information, so redact identifiers and small-group summaries where appropriate. Apply organization policy, current membership and explicit consent; no raw dataset transmission by default. No provider enabled until tested. User funds optional provider charges. No server proxy that silently increases platform cost or handles raw data.

## 9. BI, machine learning and export design

Chart specs are typed mappings from verified results to chart type, axes, units, series, sorting and filters. Validate compatibility, distinguish null/zero, provide table alternatives. Dashboards (R2) store versioned query and layout specs; refresh affected widgets on filter changes; missing versions produce explicit errors. AI dashboard output is draft until user reviews. Industry templates map actual columns and units; demo data is synthetic.

ML (R3) uses independent worker jobs with task-specific algorithms. Preprocessing fitted only on training split; preserve random seed, dataset version, feature list and parameters. Chronological split for forecasting; stratified split where appropriate for classification; no leakage from targets or future observations.

| Task | Initial candidate | Evaluation/output |
|---|---|---|
| Forecast | Moving average, exponential smoothing | Walk-forward MAE, intervals only if supported |
| Regression | Linear/multiple regression | Held-out MAE, RMSE, R² |
| Anomaly | IQR, z-score | Thresholds, flagged records and review |
| Correlation | Pearson, Spearman | Coefficients, missing-value handling; no causal claims |
| Clustering | K-means | Standardized features, cluster sizes, silhouette where practical |
| Classification | Logistic regression, decision tree | Confusion matrix, precision, recall, F1; baseline comparison |

Algorithms may require libraries beyond TensorFlow.js and Simple Statistics; select and test implementations in R3. No arbitrary Python execution. Export CSV/XLSX/JSON for data, PNG for charts, PDF for reports, PPTX for presentations. Escape spreadsheet formula injection, sanitize filenames, use safe text rendering and bound export sizes. Reports identify source versions, assumptions, units and model limitations. Do not present synthetic forecasts as measured performance.

### Workspace portability

Versioned archive with manifest, dataset artifacts, metadata, dashboard specs, reports and eventually supported trained models. Include checksums, format version and declared sizes; exclude auth tokens, API keys and provider credentials. Validate paths, archive expansion, schema and integrity before restore. Require target workspace authorization and explicit confirmation; assign fresh IDs and remap references. Stage then commit atomically at application level; rollback on failure. Imported archives do not confer membership or permissions. Optional authenticated encryption as above.

## 10. Internal contracts and operational flows

These interfaces are conceptual contracts, not implemented endpoints. The separate API/module design will specify schemas and error codes.

| Contract | Input | Output / invariant |
|---|---|---|
| Identity session | Auth session | Verified identity, account status; never trust client role claims |
| Create organization | Validated name, request ID | Organization and owner membership created atomically |
| Invite / decide request | Tenant ID, target, role, action | Authorized, idempotent transition and audit event |
| Switch workspace | Authorized workspace ID | New epoch; previous connections and active jobs closed |
| Import dataset | File, parser settings, consent | Source version, inferred schema, warnings |
| Profile dataset | Version ID, budget | Counts and statistics, sampling disclosure |
| Execute analysis | Version IDs, validated plan | Result schema, rows, provenance, execution status |
| Preview / apply transform | Version ID, typed operation | Preview then committed derived version after approval |
| Generate dashboard | Approved schema, metric definitions | Validated draft layout and query specifications |
| Train model | Version, task, feature/target config, seed | Metrics, model artifact, prediction schema |
| Export report / backup | Authorized local references, format | Bounded downloadable artifact, no secrets |

Use a common error envelope with a stable error code, safe message, job/request ID and retryability. Avoid sensitive data in diagnostics. Use idempotency keys for retriable cloud mutations, unique constraints and transaction locks for membership changes. Browser jobs use progress events, cancellation tokens and epoch checks. Never retry a destructive operation automatically without knowing its outcome.

## 11. Security and privacy architecture

| Threat | Design control | Verification |
|---|---|---|
| Cross-tenant metadata access | RLS, active-membership checks, least privilege | Two-tenant negative tests across all roles |
| Role escalation | Server-side transitions, separate platform-admin table | Attempt self-promotion, owner deletion and forged tenant IDs |
| Credential theft/XSS | CSP, safe React rendering, reviewed dependencies, no untrusted HTML, session-only provider keys | Build secret scan, CSP tests, malicious dataset fixtures |
| SQL injection and external reads | Validated plans, parser policy, bound values, isolated worker | Adversarial SQL suite and network interception |
| Malicious files | Bounded decoding, parser worker, archive limits | Corrupt files, oversized decompression, formula injection tests |
| Prompt injection | Data treated as untrusted, fixed capabilities, no automatic actions | Malicious cells and provider-response fixtures |
| Data leakage on switch/logout | Namespace partitioning, worker teardown, clear keys/state | Concurrent jobs, stale responses, shared browser scenarios |
| External AI disclosure | Explicit consent, exact outbound payload preview, provider allowlist | Capture and inspect outbound requests |
| Backup tampering | Authenticated encryption option, schema/path/size validation | Wrong password, altered bytes, zip traversal tests |
| Administrative abuse | MFA, privileged functions, reason and audit events | Unauthorized admin calls and audit integrity checks |
| Resource abuse | Configurable limits, cancellation, cloud rate limits | Stress and quota tests |

Use HTTPS and restrictive Content Security Policy with explicit asset/auth/model origins. Prefer same-origin, pinned application dependencies; no third-party analytics scripts in the workspace. Separate workers that need model download egress from analytical workers. Validate actual worker CSP headers, not only page policy. Review cross-origin isolation headers if multithreaded WASM requires them; use single-thread fallback and test OAuth redirects. Prevent service worker caches from retaining credentials, user data or API responses; cache static assets and permitted model artifacts only. Apply dependency scanning and version pinning, and document upgrade/revocation procedures.

Privacy controls: explain local versus external mode, consent before saving, export/delete local data, account deletion and cloud retention policy. Account deletion must distinguish cloud records from browser copies and downloads. Do not promise remote wipe, enterprise DLP, end-to-end encryption of all browser data or GDPR compliance without validation. Determine applicable privacy notices and retention periods before public launch.

### Offline behavior (proposed)

Mandatory login requires online authentication at session start. Default R1 to online authorization on workspace entry and privileged actions. A temporary network loss may allow bounded local operations only while the existing session and cached membership remain valid, with clear offline status; no cloud writes, external AI or role changes offline. Require online revalidation on expiry and before workspace switching. Disable offline access if revocation policy cannot be safely reconciled. This is a proposed design, not an approved change to mandatory login.

## 12. Performance, resource management and compatibility

The 50 MB per-file target is not a guarantee of handling every file or multiple files simultaneously. Compressed inputs, joins, models and exports may exceed device memory. Enforce separate decoded-byte, row/column, total workspace, intermediate-query and output limits; derive production values from R0 benchmarks. Reject gracefully before exhausting storage or memory. Do not infer exact available RAM from browser APIs; use conservative capability tiers and measured workloads.

| Area | Proposed initial policy / target |
|---|---|
| Import | 50 MB input cap; staged parse, progress and cancellation; bounded decoded size |
| Jobs | One heavy analytics/ML job per workspace initially; avoid concurrent model loading and training |
| Query output | Paginate previews, bound result materialization; separate export limits |
| UI | Worker-based computation, virtualized tables, responsive navigation |
| Preview target | Typical 10 MB CSV first preview within 5 seconds on reference desktop; benchmark required |
| Cancellation | Target 2 seconds where supported; terminate/reinitialize worker when necessary |
| AI | On-demand model downloads; bounded context and generation; no-AI fallback |
| Local storage | Explicit consent, estimate quota, handle eviction and offer backups |
| Browser support | Chrome/Edge desktop first; validate Firefox/Safari fallback; mobile limited |

Use reference 8–16 GB desktop devices and lower-capability/mobile test devices. Measure cold/warm model startup, parser throughput, peak memory where observable, query latency, UI responsiveness, cancellation and export size. No production performance measurements exist yet.

## 13. Deployment and zero-cost operations

```mermaid
flowchart LR
    Dev[Local development] --> Git[GitHub repository]
    Git --> CI[Lint typecheck tests build]
    CI --> Preview[Preview static deployment]
    Preview --> Gate[Release approval and migration checks]
    Gate --> Prod[Cloudflare Pages production]
    Gate --> DB[Supabase production control plane]
```

Build static output; no Next.js server actions, runtime API routes or SSR dependencies. Public environment values may include Supabase URL and publishable client key; RLS is mandatory. Store service-role and SMTP credentials only in managed backend secrets. Use exact OAuth redirect allowlists. Keep development and production resources separate where free quotas allow; otherwise use local Supabase for development and isolate synthetic tests. Never test destructive migrations against production.

| Resource | Deployment choice | Cost policy |
|---|---|---|
| Website | Cloudflare Pages, free subdomain | Stay within free plan and asset limits |
| Authentication / metadata | Supabase free-tier project | Monitor active users, database and function quotas |
| Privileged operations | Supabase RPC / Edge Functions | Bound invocation frequency; no paid upgrade |
| AI / analytics / ML | User browser | No platform inference bill |
| Model/WASM distribution | Trusted compatible external artifacts | Verify availability, CORS, size, license and integrity |
| Email | Free production-capable SMTP, not yet selected | Launch blocker for public email/password login |
| External AI | User-supplied key | Optional provider charges borne by user |
| CI | GitHub Actions within included limits | No automatic paid usage |

Cloudflare's individual asset limit and Supabase's SMTP restrictions must be checked against current official documentation before deployment. Large WASM/model artifacts may require approved alternate hosting or compatible smaller builds; do not assume arbitrary third-party hosting will remain free. Provider conditions and licenses are not newly verified in this document. No credit-card or paid service assumption. If quotas are exhausted, surface a clear temporary limitation rather than upgrade. Monitor metadata-only health, auth failures, storage usage and administrative events; never collect dataset contents or SQL by default. Local error diagnostics can be exported deliberately by the user after redaction.

Deployment procedure: run tests and dependency/license review; validate static routes and asset headers; apply backward-compatible migrations; deploy preview; verify auth, RLS, CSP and network egress; approve production release; retain previous static build and compatible database migration rollback strategy. Version local storage schemas and backups; never discard old local records silently on upgrade. Cloud metadata backup/restore procedures must be tested separately from user-managed local backups and constrained by free-tier capabilities.

## 14. Release architecture and PRD traceability

| Stage | PRD alignment | Exit gate |
|---|---|---|
| R0 feasibility | Architecture risks, NFR-01–10 | Static deploy, auth/RLS, safe SQL, browser AI, representative 50 MB imports, SMTP and license validation |
| R1 core | FR-01–17, FR-19, initial FR-28 | Identity, organizations, admin foundation, data imports/joins, cleaning, local AI, SQL, charts, EN/DE, demo data |
| R2 BI | FR-18, FR-20–23, FR-27–30 | Dashboards, hybrid providers, reports, exports, secure local persistence/backup portability |
| R3 data science | FR-24–26 | Six ML/statistical categories, evaluated predictions and model backup support |

R1 includes consent-based local persistence as required by FR-11; protected workspace encryption and complete workspace backup/restore are R2 deliverables per PRD. Do not market encryption before the feature passes its security gate. The original source PRD remains authoritative for functional acceptance criteria.

### Test strategy

- Unit: plan validation/compiler, schema inference, transforms, SQL policy, chart mapping, statistics, role transitions, locale formatting and encryption serialization.
- Integration: DuckDB import/join/query, worker lifecycle, local persistence migrations, Supabase RLS and transactional RPC, auth redirects, backup round-trip, export integrity.
- End-to-end: personal and organization journeys, multiple memberships, invitations and requests, switching during running jobs, login expiry, model failures, mobile fallback and keyboard navigation.
- Security: all tenant/role combinations, XSS/prompt injection, external SQL access, compressed-file limits, network egress, credential leaks and administrative escalation.
- AI evaluation: curated 100-question bilingual suite with golden SQL outputs, ambiguous requests, joins and dates; proposed ≥90% end-to-end correctness with abstentions tracked separately. Require exact agreement for deterministic supported calculations and no critical privacy/security failures.
- ML: reference metric comparisons, reproducibility, leakage checks, chronological validation and baseline comparison.
- Accessibility: aim for WCAG 2.2 AA, keyboard/focus/contrast and accessible table alternatives.

All metrics are proposed acceptance targets, not observed results. Critical tenant isolation, privacy and numerical integrity tests must pass before public release.

## 15. Open architectural decisions and risk register

| Item | Proposed resolution | Gate |
|---|---|---|
| Free production SMTP | Select and verify sender/domain requirements, verification and reset delivery | R0 before public R1 |
| Browser model | Benchmark candidate builds and commercial licenses, select default | R0 |
| WASM/model assets | Verify static asset sizes, origin headers, integrity and distribution | R0 |
| Dataset resource limits | Benchmark multiple 50 MB files and decompression; choose measured caps | R0 |
| Manual SQL safety | Validate AST policy, worker egress and actual runtime settings | R0/R1 |
| Organization/member limits | Configurable caps, rate limits and approval workflows; values TBD | R1 |
| Offline access | Define revalidation/revocation window; default conservative | R1 |
| Encryption | Review key derivation, chunking, temporary plaintext and backup format | R2 |
| External provider adapters | Validate CORS, provider terms, privacy and key handling individually | R2 |
| ML algorithms | Select reliable browser implementations and evaluate resource budgets | R3 |
| Free-tier changes | Monitor usage and terms; no automatic upgrade; document migration options | All |

## 16. Reference documentation and subsequent deliverables

Implementation references (validate versions and current terms before selecting dependencies):

- Next.js static exports: https://nextjs.org/docs/app/guides/static-exports
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits/
- Supabase pricing: https://supabase.com/pricing
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase SMTP: https://supabase.com/docs/guides/auth/auth-smtp
- DuckDB-Wasm: https://duckdb.org/docs/stable/clients/wasm/overview
- WebLLM: https://github.com/mlc-ai/web-llm
- Web Crypto: https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API

Next deliverables: detailed cloud and local database design, RLS policy specification, API/internal module contracts, AI orchestration and evaluation design, security/privacy design, UI/UX specifications, implementation roadmap, testing and deployment guides.

**Approval status:** Architecture proposed using the approved PRD. Specific encryption choices, worker isolation mechanisms, resource limits, offline policy and exact dependency/model versions are design recommendations requiring feasibility testing. No application code, cloud resources or deployment have been created.
