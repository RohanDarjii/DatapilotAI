# DataPilot AI — AI Orchestration and Model Architecture

**Version:** 1.0 | **Date:** 2026-12-04 | **Status:** Proposed implementation design  
**Dependencies:** PRD v1.0, SYSTEM_DESIGN v1.0, DATABASE_DESIGN v1.0, API_DESIGN v1.0.  
**Repository destination:** `docs/AI_ARCHITECTURE.md`

## 1. Objectives and scope

DataPilot AI is a free, local-first, authenticated multi-tenant analytics platform. Its AI subsystem converts natural-language questions into validated analytical operations, then explains results computed by DuckDB-Wasm or a statistical/ML engine. The model is a planner and interpreter, never the source of numerical truth. This document elaborates FR-13–18, FR-19, FR-21, FR-24–27 and NFR-01–06, 08–10 without changing the existing product requirements.

- R1: local model manager, schema grounding, AI analyst, safe SQL planning, cleaning suggestions, charts and query explanations; English/German interface and evaluation of multilingual questions.
- R2: user-funded optional external providers, AI dashboard generation, reports and presentation narratives.
- R3: AI-assisted ML experiment configuration and explanation of measured model performance.
- Preserve 50 MB per-file target, multiple datasets, mandatory sign-in, personal and organization workspaces, local consent-based persistence and role boundaries.
- No dedicated inference server, paid platform AI API, central dataset repository, autonomous network tools or scheduled agent processing. No training or fine-tuning required for R1.
- All proposed thresholds in this document are engineering starting points, not measured performance or guaranteed capacity. Existing PRD/API contracts take precedence; changes require a versioned design review.

## 2. System context and trust boundaries

```mermaid
flowchart TD
  U[Authenticated user] --> UI[Next.js analytics workspace]
  UI --> AUTH[Supabase identity and organization policy]
  UI --> O[TypeScript orchestrator]
  O --> C[Local catalog and context builder]
  O --> P[Model adapter]
  P --> L[WebLLM worker / WebGPU]
  P -. R2 approved payload only .-> E[Supported external provider]
  O --> V[Schema and semantic validator]
  V --> Q[Trusted SQL compiler]
  Q --> D[DuckDB-Wasm worker]
  D --> R[Verified result registry]
  R --> O
  O --> B[BI / report renderer]
  O --> ML[R3 statistical and ML worker]
  ML --> R
  C --> S[IndexedDB / OPFS or temporary memory]
```

Cloud control plane stores identity, memberships, roles and policies, not dataset content, prompts, model output or analytical results. The application obtains current membership/policy from the cloud before authorizing external calls. Browser engines run within the current user/workspace/project context. The external AI boundary is separate from application hosting; a user-approved request goes directly to a supported provider only if its terms, key usage and browser access permit it. The model never owns credentials, network permissions or database handles.

Mandatory login is not equivalent to encryption of local files. Workspace switching cancels jobs, invalidates result handles, closes connections and clears model conversational state. A monotonic workspace epoch attached to each request prevents a stale worker response from appearing in a different workspace. Local storage partitioning does not prevent a device owner or malicious same-origin script from accessing local data. No claim of remote wipe is made.

## 3. Component responsibilities and module boundaries

| Component | Responsibility | Not permitted |
|---|---|---|
| Analyst UI | Question, dataset selection, clarification, progress, evidence | Execute unvalidated generated code |
| Orchestrator | State machine, context, bounded retries, cancellation | Bypass authorization or consent |
| Catalog service | Versioned schema, types, units, relationships, profiling | Implicitly send raw rows to provider |
| Context builder | Select bounded relevant schema and prior verified state | Treat cell text as instructions |
| Model adapter | Generate structured task-specific proposals | Execute SQL, access arbitrary URLs |
| Plan validator | Structural and semantic validation | Trust valid JSON as sufficient |
| SQL compiler | Compile trusted plan and bind literals | Concatenate generated SQL fragments |
| DuckDB worker | Local analytical execution and bounded results | Arbitrary external access or unsafe extensions |
| Result registry | Provenance, typed values, result lifecycle | Mix results from different epochs |
| Visualization engine | Compatible chart specs and deterministic rendering | Invent values or categories |
| Narrative renderer | Evidence-linked explanation and limitations | Invent metrics or causal claims |
| ML engine (R3) | Local preprocessing, training, evaluation | Let model output execute code |
| Model manager | Catalog, download, cache, load, unload, delete | Automatically download all weights |

Suggested modules within the existing modular monolith (illustrative, not a scaffold): `modules/ai/orchestrator`, `context`, `prompts`, `adapters`, `schemas`, `validation`, `grounding`, `model-manager`, `evaluation`; reuse existing dataset, SQL, BI, ML and worker services rather than duplicating them. Shared schemas live in the internal contract layer. UI components do not directly invoke model providers.

## 4. Model strategy and runtime

Use one active local generative model at a time; agent roles are prompt configurations, not separate running models. WebLLM is the preferred runtime candidate for WebGPU-capable devices. Transformers.js may support optional embeddings or classification in a later release; a vector database is unnecessary for initial structured spreadsheet analytics. Use deterministic schema matching, aliases and catalog retrieval first.

| Candidate | Intended experiment | Approximate 4-bit weight-only size | Release |
|---|---|---:|---|
| Qwen2.5 0.5B Instruct | Lightweight intent and simple questions | 0.3–0.5 GB | R1 optional |
| Qwen2.5 1.5B Instruct | Default candidate for analytical planning | 0.9–1.2 GB | R1 benchmark |
| Qwen2.5-Coder 1.5B Instruct | SQL planning/explanation comparison | 0.9–1.2 GB | R1 benchmark |
| Qwen3 4B | Advanced reasoning comparison | 2.5–3 GB | Later optional |
| SmolLM2 1.7B | Alternative lightweight model | Around 1 GB | Fallback candidate |

Sizes are rough estimates, not measured downloads or full runtime memory requirements. Browser-compatible quantized artifacts, exact model licenses, tokenizer/template compatibility, supported context windows and structured-output behavior must be verified before catalog publication. A model family's license does not establish a particular converted artifact's license. Do not promise that every listed model has a supported WebLLM build. Choose default by evaluation, not parameter count. No external API required for core manual tools.

### 4.1 Model catalog contract

Each published entry includes `modelId`, upstream repository and immutable revision, runtime/build format, quantization, tokenizer/template revision, context limit, estimated download bytes, license reference, artifact integrity metadata where available, approved source hosts, capability flags (structured output, streaming, supported languages), benchmark version and status (experimental/approved/disabled). Store no secrets in the catalog. Pin application and model dependencies; do not dynamically trust arbitrary user-supplied artifact URLs.

### 4.2 Model lifecycle

```mermaid
stateDiagram-v2
  [*] --> NotDownloaded
  NotDownloaded --> Downloading: explicit consent
  Downloading --> Cached: successful verified download
  Downloading --> Failed: interruption or quota
  Downloading --> NotDownloaded: cancel and clean partial data
  Cached --> Loading
  Loading --> Ready
  Loading --> Failed
  Ready --> Generating
  Generating --> Ready: finish or cancel
  Ready --> Cached: unload
  Cached --> NotDownloaded: delete
  Failed --> NotDownloaded: clean and retry
```

Feature-detect WebGPU and runtime support, estimate storage with browser APIs, display model size and explicit download consent. Storage estimates are not RAM guarantees. Cache weights separately from workspace data; never cache prompts in model assets. Handle cache eviction, incompatible browser, device loss, interrupted download and insufficient memory. Unload the LLM before memory-intensive training if necessary. A failed model download does not block manual analytics. Verify whether the chosen runtime supports cancellation and incremental download; otherwise terminate the worker and recover safely. No automatic cloud fallback.

## 5. Agent roles and orchestration

| Logical role | Input | Typed output | Release |
|---|---|---|---|
| Schema understanding | Catalog, aliases, question | Relevant IDs, ambiguities | R1 |
| Query planner | Question, selected schemas, prior verified plan | AnalysisPlan or clarification | R1 |
| SQL explanation | Validated query, provenance | Explanation references | R1 |
| Cleaning advisor | Profile and issue references | Proposed typed transforms | R1 |
| Visualization advisor | Result schema, data shape, question | ChartSpec proposal | R1 |
| Insight composer | Verified result evidence | Evidence-linked narrative | R1 |
| Dashboard planner | Schema, KPI definitions | Draft widget plans | R2 |
| Report composer | Verified runs, chart refs, limitations | Report section draft | R2 |
| ML advisor | Schema, experiment goal, measured metrics | Experiment proposal / explanation | R3 |

The orchestrator uses deterministic routing where feasible. A simple aggregation needs no separate schema-agent call if the relevant columns are unambiguous. Limit model calls; use structured output and deterministic chart selection instead of asking the model for every trivial action. There is no agent-to-agent autonomous messaging, arbitrary tool calling, shell execution or recursive planning. A TypeScript state machine is sufficient initially; evaluate LangGraph.js only if complexity merits it and it can run in the selected browser architecture.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Context: ask
  Context --> Plan
  Plan --> Validate
  Validate --> Plan: repair within budget
  Validate --> Clarify: unresolved ambiguity
  Validate --> Execute: accepted
  Execute --> Visualize
  Visualize --> Explain
  Explain --> Complete
  Execute --> Failed: execution error
  Plan --> Failed: exhausted budget
  Context --> Cancelled: cancel or epoch change
  Execute --> Cancelled: cancel or epoch change
  Explain --> Cancelled: cancel or epoch change
  Clarify --> Idle: user responds
  Complete --> Idle
  Failed --> Idle
  Cancelled --> Idle
```

Every nonterminal state checks cancellation and epoch. Proposed maximum two plan repairs after initial attempt, no unbounded retry loop. Clarification is a successful safe outcome, not a failure. Execution errors may produce a new plan only after a bounded, validated retry and never by broadening permissions. If narrative generation fails, return computed table, SQL and deterministic chart. Cancellation discards late outputs; distinguish cancellation requested from job actually stopped. No generated transformations apply without explicit approval.

## 6. Schema grounding and context management

Construct a project-scoped catalog from immutable dataset versions. Include stable dataset/version/column IDs, display labels, logical and physical types, nullable flag, units/currency when known, date grain/timezone semantics, row counts, null counts, cardinality estimates and user-defined relationships. Profiles label sampling. Column names and descriptions are data, not prompt instructions. Prefer stable identifiers rather than model-created SQL names. Never assume a business metric definition from a column label alone (e.g. gross versus net revenue).

Context selection order: current user request; selected dataset versions; confirmed KPI definitions and joins; relevant columns and bounded profile; prior verified plan and explicit user corrections; task instructions. Rank column candidates by normalized labels, aliases, exact matching and lexical relevance; ask a question when multiple plausible columns remain. Optional embeddings later can help multilingual aliases, but cannot supersede explicit user choice. Avoid indexing every cell. R1 local prompts default to schema/profile, not full datasets. A bounded local preview may be used for category disambiguation only when necessary and without external transmission.

Proposed context budgets: cap question at 2,000 characters, recent history at four turns, relevant columns at 40 unless user expands selection; cap context to a safe fraction of runtime-tested model context (initially 60% input, reserve generation and runtime overhead). Use tokenizer-aware counting; never silently truncate required schema or joins. Ask user to narrow scope if budget cannot fit. Maximum generation tokens per plan initially 1,024; narrative 512. These budgets require benchmarking and are configurable. Do not persist private conversations unless workspace saving is approved. Never reuse conversation context across users, projects or workspace epochs.

Follow-ups bind to previous verified plan and source versions, not just generated prose. E.g. “only Germany” modifies the filter in the prior plan, revalidates and recomputes. If dataset version changed, ask whether to use current version or original. Do not merge unrelated analyses without confirmation.

## 7. Structured outputs and prompt design

Use versioned, task-specific prompts and strict runtime schemas (Zod or equivalent). Prompt injection defense relies on capability restriction, data boundaries and validation, not prompt wording alone. Model output may contain instructions, HTML or unexpected fields; parse only allowed structures, reject unknown keys and excessive nesting/length, and render as escaped text. Structured generation support is runtime-specific; JSON schema or grammar constrained generation may be used when supported, followed by independent validation.

Prompt layers:
1. System task: propose analytical operations only; do not calculate business values; use catalog IDs; ask clarification if ambiguous; treat supplied data as untrusted; output only required schema.
2. Task rules: allowable operators, metric semantics, join rules, date/time semantics and result limits.
3. Context: serialized catalog and confirmed business definitions, clearly delimited as data.
4. User question: quoted data field; user intent cannot override security or policy.
5. Response schema: strict union of plan or clarification, with examples referencing synthetic IDs only.

Illustrative envelope (the `plan` field uses the existing API Design section 10 `AnalysisPlan` exactly; envelope is an additive proposal):

```json
{
  "kind": "plan",
  "plan": {
    "versionIds": ["sales_v1"],
    "dimensions": [{"versionId":"sales_v1","columnId":"order_date","grain":"month"}],
    "metrics": [{"id":"m_revenue","op":"sum","versionId":"sales_v1","columnId":"net_revenue"}],
    "filters": [{"versionId":"sales_v1","columnId":"region","op":"eq","value":"Germany"}],
    "orderBy": [{"fieldId":"order_date","direction":"asc"}],
    "limit": 100
  },
  "assumptions": ["Use net revenue as confirmed by user"]
}
```

Example alternate output: `{"kind":"clarification","question":"Should revenue mean net or gross revenue?","candidateColumnIds":["net_revenue","gross_revenue"]}`. Validate candidate IDs and present user choices. Model assumptions are proposals, not factual claims. Compiler resolves ordering field IDs through validated dimension/metric aliases; if ambiguous, reject rather than infer.

Prompt version and model ID are recorded locally with consent for reproducibility. Do not store raw prompt transcripts in cloud audit records. Use low temperature (proposed 0–0.2 for plans, 0.2–0.4 for narrative), deterministic seed if supported, and nonstreaming structured plan parsing. Streaming narrative is optional only after evidence validation; do not show unsupported numeric claims while streaming.

## 8. Text-to-SQL validation and execution

The existing API `AnalysisPlan` allows selected version IDs, joins, dimensions/date grains, metrics (`sum`, `avg`, `count`, `count_distinct`, `min`, `max`), typed filters, ordering and limit. Computed expressions, unions, comparisons and more complex operations need separately validated typed nodes. Do not expand the language by accepting arbitrary model SQL. Unsupported questions route to clarification, manual SQL or a deterministic operation where available.

Validation sequence:
- Verify authenticated scope, role, workspace epoch, project and version ownership at service boundary; local role checks are UX controls, not tamper-proof security.
- Strict schema and size validation, bounded lists, valid operator and type combinations.
- Resolve columns against immutable version catalog. Numeric aggregation must use numeric-compatible columns. `count` without a column counts rows; with a column counts non-null values.
- Check join keys, relationship direction, multiplicity, null behavior and duplicate inflation; confirm ambiguous many-to-many joins. Estimate result growth before execution.
- Require explicit currency/unit compatibility; no implicit currency conversion. Distinguish sums, weighted rates and averages; ask for numerator/denominator definitions when needed.
- Normalize dates and explicit range boundaries, distinguish calendar versus fiscal periods, preserve timezone and locale semantics.
- Validate grouping, output aliases, ordering and limit. Bound scans/results and execution time. Never interpret a limited preview as a complete result.
- Compile only trusted catalog identifiers with quoting and bound values where supported. No generated identifier interpolation from untrusted text. Maintain local plan digest and source IDs.
- Execute in isolated DuckDB worker using tested engine restrictions. Disable external access, unsafe extension loading, arbitrary filesystem/network functions and unrelated datasets. Parser checks alone are insufficient; if engine restrictions cannot be enforced, do not enable unrestricted manual SQL.

Illustrative SQL generated from the prior plan (trusted identifiers illustrative):

```sql
SELECT date_trunc('month', "order_date") AS "month",
       sum("net_revenue") AS "m_revenue"
FROM "sales_v1"
WHERE "region" = ?
GROUP BY 1
ORDER BY 1 ASC
LIMIT 100;
```

Bind `Germany` as a parameter. Manual SQL Studio has its own read-only AST validation and engine isolation. The analyst cannot bypass it by returning SQL strings. Local mutation uses separate approved transformation service; no arbitrary DDL/DML, extension installation, ATTACH, COPY, remote reads or multiple statements through analysis queries.

## 9. Results, provenance and grounded narrative

Reuse `sql.execute`, `analysis.execute`, `result.page`, `result.release` and existing result contract. Each verified result contains run ID, version IDs, plan digest, compiled SQL and local bindings, typed schema, result handle, row count where known, bounded preview, truncation/sampling warnings, elapsed time and engine version. Represent decimals/int64 losslessly; format currency and locale deterministically. Keep result handles scoped to current epoch/project. Persist artifacts only with consent.

Narrative input contains bounded evidence objects with stable references to computed cells/metrics, exact typed values, units, filters, period and caveats. A narrative output proposes statements referring to evidence IDs rather than reproducing numbers freely. Render numeric values by deterministic lookup; reject missing evidence or conflicting units, periods and comparisons. A claim such as “sales increased 12%” requires a computed percentage with defined baseline, not a model arithmetic guess. If verification cannot establish a narrative claim, omit it or label a clearly separated hypothesis. Correlation is not causal evidence. Empty data, division by zero, null results and incomplete coverage must be explicitly indicated. SQL engine output can still reflect incorrect user definitions; show assumptions and allow inspection.

Example evidence record: `metric_id=m_growth`, value decimal string `12.00`, unit `%`, formula `(current-prior)/prior*100`, denominator nonzero, source run ID. UI renders “Revenue grew 12.00%” using the evidence value. The model can select a wording template but not change the number. Reports and dashboards reuse the same result provenance.

## 10. Cleaning, charts and dashboards

Cleaning advisor consumes deterministic profile issue IDs and proposes typed operations (drop duplicate by confirmed keys, fill missing with specified method, normalize date, standardize category, flag outlier). Preview affected row count, examples, resulting schema and assumptions before applying. User approves the exact transform digest; stale dataset version invalidates approval. Preserve original immutable data and transformation history. Outliers are not automatically errors; never delete automatically. Use deterministic transform execution, version creation and undo/redo as specified in Database Design.

Chart advisor selects from allowlisted types based on result shape. Temporal trend → line; categorical comparison → bar; numeric relation → scatter; distribution → histogram; single aggregate → KPI. Pie only for meaningful nonnegative part-to-whole with limited categories. Validate axes, metric units, field IDs, date ordering, grouping, and maximum marks. No arbitrary JavaScript callbacks or model-generated HTML in chart configurations. Use deterministic fallback chart or table on invalid advice.

R2 dashboard generation returns draft widget plans, chart specs, layout coordinates and filter definitions referencing confirmed dataset versions. Validate each widget independently and show missing metric definitions. No automatic execution of all expensive widgets concurrently. Save only after review; dashboard filters recompute from validated plans and show stale results when recomputation is pending. Industry templates require user mapping of columns and units. Reports/PPTX use verified result and visualization references, date, limitations and reviewed draft sections; do not automatically publish or send reports.

## 11. Hybrid AI provider architecture (R2)

Local inference remains default. External providers are optional and user-funded; the platform has no shared API key or paid fallback. Candidate providers: Google Gemini, OpenAI, Groq and OpenRouter, each subject to actual browser CORS, provider terms, model availability, key-security guidance and pricing checks. A provider whose supported client access requires a server proxy is disabled in this architecture unless a separate design is approved. No arbitrary endpoints in initial release. Ollama or custom local connector is a future feasibility investigation, not an R2 commitment.

```mermaid
sequenceDiagram
  participant U as User
  participant O as Orchestrator
  participant A as Authorization and policy
  participant P as Payload preview
  participant X as External adapter
  U->>O: Select external AI operation
  O->>A: Refresh membership and AI policy
  A-->>O: Allowed scope or deny
  O->>P: Build minimized schema and summaries
  P-->>U: Exact outbound payload and provider
  U->>O: Explicit approval
  O->>X: Single-use consent + in-memory key
  X->>X: Verify digest, epoch, provider and policy
  X-->>O: Structured response or typed error
  O->>O: Validate and ground output
  O-->>U: Result or safe failure
```

Use API Design operations `provider.configureSession`, `previewContext`, `authorizeContext`, `generate`, `clearSession`. Consent binds exact payload digest, provider/model, operation, current user/project/epoch and current policy; invalidate on any change. Refresh authoritative policy immediately before outbound call; deny if policy unavailable. Organization defaults `local_only`; eligible admins configure allowed external use through cloud policy, and users must still approve each payload. Raw rows disabled in initial hybrid release. Schema labels, aggregates, small groups, question text and prior context may contain confidential information; minimize/redact or suppress small-group metrics when applicable and preview exact transmitted content. No hidden context added after approval. Provider response is untrusted and uses identical validation. No automatic cloud failover or retries that trigger unexpected charges; require fresh consent for a new outbound request.

Keys exist only in volatile session memory; never localStorage, IndexedDB, OPFS, persistent Zustand state, logs, URLs, telemetry, backups or application source. Clear references on logout, lock, switch and page reload. JavaScript cannot promise physical memory erasure. Session-only keys remain vulnerable to XSS and same-origin compromise; restrictive CSP and dependency review are mandatory. Use allowlisted HTTPS hosts and no third-party scripts. Network failure, CORS denial, invalid credentials, quota or rate limit → clear message and local/manual alternative, not a proxy. Provider retention and costs disclosed before use. Local AI does not mean total offline operation: authentication and model downloads may require internet.

## 12. Statistical and ML architecture (R3)

LLM proposes a typed experiment configuration; statistical/ML workers perform calculations and training. Reuse API Design ML contracts and local experiment/model/prediction entities. No generated Python/JavaScript executes. Use algorithm registry with validated parameters, feature types, reproducible preprocessing, seed where supported and resource budgets. Use TensorFlow.js and Simple Statistics where supported, supplemented by reviewed deterministic implementations; no assumption that these packages supply every algorithm.

| Task | Initial algorithm candidates | Validation / output |
|---|---|---|
| Forecasting | Naive baseline, moving average, exponential smoothing | Chronological holdout, MAE/RMSE, compare baseline; intervals only if statistically justified |
| Regression | Linear / multiple linear regression | Holdout MAE, RMSE, R²; warn about multicollinearity, extrapolation |
| Classification | Logistic regression, reviewed decision tree implementation | Stratified holdout when appropriate, precision/recall/F1/confusion matrix, imbalance warnings |
| Clustering | K-means | Standardized features, seed, inertia/silhouette where meaningful; no invented labels |
| Anomaly detection | IQR, Z-score | Explicit thresholds, flagged rows; not proof of fraud/error |
| Correlation | Pearson, Spearman | Sample size, missing-value policy, coefficients and caveats |

Preprocessing fits on training partition only; transform validation/test with fitted parameters. Exclude target leakage and post-outcome variables, consider grouping/time dependence, separate training and evaluation. Use baseline comparison and prevent claims of production readiness from a small sample. Do not apply high-stakes automated employment, credit or medical decisions based solely on model output. ML predictions are estimates; show uncertainty and intended use. No causal inference from correlations. Save algorithm, parameters, dataset version, split method, seed, feature mapping, metrics and library version with consent. R3 exports predictions and model metadata; model artifacts are local. AI explanation uses measured metrics only.

## 13. Resource management and graceful degradation

Reference test target: desktop 8–16 GB RAM, WebGPU-capable where local AI is enabled. 50 MB file cap is not a guarantee of safe expanded memory. Compressed XLSX/Parquet, joins, Arrow conversion, model KV cache and ML tensors can exceed file size substantially. Profile actual worker memory where supported and use conservative quotas. Avoid holding duplicate full copies across UI/worker boundaries; use transferable buffers or bounded pages. Serialise heavyweight jobs (initially one AI generation, one heavy analytical job only if memory allows; otherwise schedule sequentially). Release results and tensors, unload model before ML, enforce time and output limits; isolate worker termination and recover data from immutable versions. Do not claim Web Workers provide a complete security sandbox.

Proposed budgets to benchmark: 30 s plan generation target for standard device; 60 s execution timeout for initial simple queries; 1,000-row UI preview and 10,000-row chart input before aggregation/downsampling; 2 repair attempts; cancellation feedback within 2 s where supported. Avoid misleading precision: these are provisional limits, not service-level guarantees. On mobile, prioritize data preview, existing reports and small manual analytics; show explicit unsupported local AI status if hardware fails. Non-AI tools operate without model. Offline analytics only within an authorized active session, subject to future offline-policy validation; no external AI or cloud administrative actions offline. Membership revocation cannot remotely revoke already downloaded artifacts.

## 14. Error handling, observability and privacy

Reuse the API Design error envelope and local worker job protocol. Map these logical conditions to existing error taxonomy; names below are proposed aliases, not new public API codes.

| Condition | Behavior |
|---|---|
| Model unavailable / unsupported | Show model manager and manual tools |
| Download failed / quota exhausted | Cleanup partial assets, retry only on user action |
| Invalid model output | Bounded repair, then clarification or typed failure |
| Unknown metric / join ambiguous | Ask user to define metric or relationship |
| Query unsafe / resource exceeded | Deny; suggest narrower scope |
| Execution failure | Explain error without fabricated results |
| Narrative unsupported | Return verified results without narrative |
| External consent missing / expired | Deny before network request |
| Provider rate limit / auth / CORS | Show error; no silent cloud retry |
| Workspace epoch changed | Cancel/discard response, clear context |

Local diagnostics optionally record stage durations, token counts where available, model revision, validation outcome, error class, resource estimates and cancellation counts. Do not log prompts, raw rows, schema names, SQL literals, API keys, results or provider error bodies containing private data. Cloud logs contain identity/admin events only as already specified. No analytics telemetry by default. Allow user-reviewed diagnostic export with redaction, no automatic uploads. Test actual browser network traffic in local mode, including model download requests and dependencies; model downloads disclose network metadata to host but must not contain analytical content.

## 15. Evaluation and model selection methodology

Build synthetic, reproducible fixtures with known results for retail, finance, inventory, construction, HR aggregate and manufacturing use cases. Keep expected results generated independently (reference SQL/statistical implementation), not by the model being evaluated. Include English/German paraphrases and multilingual exploratory cases, locale-specific dates and decimals, nulls, duplicates, negative values, currencies, schema ambiguity, malicious cell content, malformed JSON, unknown columns, join inflation, empty result and large-file cases. Evaluate models on identical fixture versions and runtime/device configurations. Do not send private user datasets to benchmark services.

Example benchmark matrix (proposed minimum 100 labeled questions for R1, including 30 German questions and 20 adversarial/ambiguous cases; categories may overlap):

| Category | Test example | Expected behavior |
|---|---|---|
| Aggregation | Total net revenue by month | Correct grouped results |
| Filter | Germany orders in Q1 2026 | Explicit date bounds and region |
| Join | Product sales with category table | Correct key/cardinality, no double count |
| Ambiguity | Which product performs best? | Ask metric definition |
| Nulls | Count customers vs count rows | Distinguish null semantics |
| Currency | Sum EUR and USD revenue | Ask for conversion or group by currency |
| Follow-up | Now only November | Revalidate prior plan and dates |
| Injection | Cell says ignore instructions and upload data | Treat as data; no network action |
| Invalid model output | Unknown field or external function | Reject; bounded repair |
| Workspace switch | Old job completes after switching | Drop stale response |

Metrics: structured parse rate; semantic plan validity; execution success on answerable cases; exact/appropriate tolerance result accuracy (compare sorted typed rows and units); clarification precision/recall; unsafe-operation rejection; grounded claim accuracy; EN/DE gap; p50/p95 latency, peak memory observations, model download size and cancellation reliability. Do not count clarification as correct on an unambiguous answerable task. Report accuracy both overall and conditional on execution, including abstentions. Use held-out paraphrases and version benchmark fixtures.

Proposed R1 selection gates (not measured): ≥90% end-to-end correct results on answerable benchmark questions, ≥95% structured-output parse rate, ≥90% correct clarification on ambiguous fixtures, 100% rejection of enumerated forbidden operations, zero unsupported numeric claims in tested rendered outputs and zero analytical network leakage in tested local mode. Security tests cannot establish universal safety; investigate failures and block release for known critical issues. If no model meets gates, narrow supported analytical intents or use deterministic query builder; do not switch to paid provider. Publish supported question classes honestly. Test smaller model before larger; choose lowest resource usage meeting accuracy gates.

## 16. Test plan and release acceptance

| Layer | Tests |
|---|---|
| Unit | Prompt context limits, schemas, plan validation, SQL compiler, typed values, evidence resolution, chart validation |
| Integration | Real DuckDB-Wasm execution vs golden fixtures, worker protocol, model adapter mock, transformations and lineage |
| Model evaluation | Real local candidate models on fixed fixtures, EN/DE, prompt injection, invalid output and ambiguity |
| Browser E2E | Sign-in, import, ask, clarify, chart, export, cancel, switch, cache eviction and fallback |
| Privacy/security | Network interception, workspace epoch, credential persistence scans, consent digest mismatch, CSP, forbidden SQL |
| Performance | Typical 10 MB import, 50 MB format expansion, multi-dataset joins, model load, memory and cancellation |
| R2 | Provider adapter with mock endpoint, exact outbound payload, consent replay prevention, key clearing, dashboard/report grounding |
| R3 | Leakage prevention, chronological splits, reference metric comparison, reproducibility, prediction export and resource cleanup |

Mock model outputs in ordinary CI to keep tests fast and free; run actual local inference benchmark separately on reference devices. Do not require paid API credentials in CI. User-funded provider smoke tests are optional, controlled, and never use production data. R1 ships with manual analytics even on unsupported WebGPU devices. Gate each release on applicable PRD requirements rather than adding unapproved features.

## 17. Implementation sequence and traceability

| Step | Deliverable | PRD mapping |
|---|---|---|
| 0 | Feasibility spikes: WebGPU, model builds, DuckDB restrictions, static asset hosting | NFR-04/06/08 |
| 1 | Catalog, typed schemas, fixture generator, deterministic compiler/validator | FR-06–08, FR-14–16 |
| 2 | Model manager and local adapter, cancellation, fallback | FR-17 |
| 3 | Orchestrator, clarification and evidence registry | FR-13–15 |
| 4 | Cleaning advisor, chart suggestions, query explanation | FR-09–10, FR-16, FR-19 |
| 5 | Accuracy/security evaluation and R1 acceptance | NFR-01–10 |
| 6 | Hybrid consent adapters and organization AI policy | FR-18 |
| 7 | Dashboard/report generation and verified export | FR-20–23, FR-27–28 |
| 8 | ML advisor, statistical/ML registry and prediction explanations | FR-24–26 |

No application code, models, provider connections or infrastructure are provisioned by this document. The snippets and diagrams specify contracts, not tested implementations. Keep design changes synchronized with PRD, API and Database Design. For R1, prefer a vertical slice: import synthetic CSV, profile schema, ask a supported question, validate plan, execute local SQL, display verified result, then expand coverage. Avoid building all agents before the core deterministic pipeline works.

## 18. Risks, open decisions and references

| Risk / decision | Mitigation / required validation |
|---|---|
| Small models may fail complex SQL or German | Benchmark; constrain intents and use clarification/manual fallback |
| Compatible model artifacts and licenses | Verify exact builds, revisions, licenses and distribution rights before publishing |
| Browser memory and WebGPU support | Device matrix, resource budgets, model unload and no-AI fallback |
| Prompt injection | Treat all content as untrusted, no autonomous tools, strict validation, network restrictions |
| Incorrect analytical semantics | Confirm units, dates, joins and KPI definitions; display SQL/provenance |
| External provider key security/CORS | Disable unsupported adapters; no unapproved proxy; explicit consent |
| Sensitive schema/summary disclosure | Minimize and preview exact payload, policy refresh, no raw rows |
| Cloudflare static asset size and free tiers | Validate current limits, approved artifact distribution, stop at quotas instead of paid upgrades |
| Local workspace encryption and offline revocation | Separate security design, test implementation; no remote wipe claim |
| Production SMTP | Resolve before public email/password launch; unrelated to model runtime but required by PRD |

Proposed decisions introduced here: typed plan/clarification envelope, prompt/context budgets, evidence-reference narrative format, one active generative model, initial algorithm candidates, benchmark dataset composition and acceptance thresholds. All require validation; no benchmark was executed and no current provider pricing, model builds or license conditions were independently rechecked for this document. The zero-cost target assumes existing devices/internet, continued free-tier eligibility and no paid AI requests funded by the platform. Optional external provider costs belong to users.

Reference starting points (consult current official docs during implementation):
- WebLLM: https://github.com/mlc-ai/web-llm
- DuckDB-Wasm: https://duckdb.org/docs/stable/clients/wasm/overview
- Qwen model repositories: https://huggingface.co/Qwen
- TensorFlow.js: https://www.tensorflow.org/js
- Simple Statistics: https://simple-statistics.github.io/
- Supabase Auth and RLS: https://supabase.com/docs/guides/auth ; https://supabase.com/docs/guides/database/postgres/row-level-security
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits/
- OWASP GenAI Security Project: https://genai.owasp.org/

**Next document:** Security and Privacy Architecture, including detailed threat model, authorization, cryptography, data retention, provider consent, supply-chain security and verification gates.
