PRODUCT REQUIREMENTS DOCUMENT / VERSION 1.0

## Turn your data into decisions.

A privacy-first, multi-tenant business intelligence and data science web platform.

Baseline: user-approved product scope \| Release strategy: phased \| Budget: €0 mandatory infrastructure target

## Executive summary

DataPilot AI enables businesses, analysts, students and individuals to import datasets, ask questions in natural language, clean and join data, execute SQL, create visualizations and dashboards, train statistical and machine learning models, and export reports. Analytical computation and local AI run on the user’s device. Cloud services manage identity, organizations and permissions, not raw datasets. Optional external AI uses user-provided credentials and minimized context.

## Document purpose

This PRD defines product behavior, scope, acceptance criteria and launch gates. It is the basis for subsequent system design, database design, UX and implementation planning. It does not authorize implementation or claim that feasibility tests have passed.

## Contents

| **Section** | **Topic**                                      |
|-------------|------------------------------------------------|
| 1–2         | Product objectives, users and scope            |
| 3–4         | Identity, roles and user journeys              |
| 5–7         | Core data, AI and BI requirements              |
| 8–9         | Data science, reporting and portability        |
| 10–11       | Architecture constraints, security and quality |
| 12–13       | Release plan, acceptance gates and risks       |

# 1 / Product objectives and scope

## Objectives

Make analytics accessible without coding while preserving advanced SQL tools. Produce reproducible, computed results rather than invented LLM statistics. Keep datasets local by default. Support personal and organization workspaces with mandatory authentication. Maintain a free product and avoid paid infrastructure dependencies.

## Target users

| **Persona**              | **Primary needs**                                                      |
|--------------------------|------------------------------------------------------------------------|
| Individual / student     | Explore datasets, learn analytics, create charts and export results.   |
| Analyst / engineer       | Join data, execute SQL, inspect lineage, clean data and train models.  |
| Business owner / manager | Understand KPIs, create dashboards and review reports.                 |
| Organization admin       | Manage memberships, roles and AI policies.                             |
| Platform administrator   | Manage identities and organizations without accessing analytical data. |

## 2 / Scope boundaries

In scope: mandatory email/password and Google login; multi-organization membership; personal workspaces; invitations and requests; local projects; CSV, XLSX, JSON and Parquet; 50 MB per file; all seven analytics modules; hybrid AI; English and German interface; multilingual AI; demo datasets; six export formats; optional persistence and backup/restore.

Out of scope for initial releases: shared cloud datasets, real-time collaboration, remote wipe of exported files, always-on scheduled jobs, arbitrary code execution, native mobile apps and live database connections. Live database connectors remain a future option requiring separate feasibility review.

Commercial model: free platform. Optional external AI provider charges are borne by the user; no automatic paid fallback or infrastructure upgrade.

# 3 / Identity and authorization

| **ID / release** | **Requirement and acceptance criteria**                                                                                                                                                    |
|------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| FR-01 / R1       | Mandatory login. Email/password registration, verification, recovery and Google OAuth. Unauthenticated users cannot enter the application. Invalid or expired sessions are handled safely. |
| FR-02 / R1       | Any registered user can create an organization and becomes its owner. Personal workspace exists independently. Users may belong to multiple organizations.                                 |
| FR-03 / R1       | Admins invite members or approve/reject access requests. Invitations expire and cannot be reused. Membership changes are enforced server-side.                                             |
| FR-04 / R1       | Workspace switching closes prior data connections and clears active state. A user cannot read another tenant’s cloud metadata by guessing identifiers.                                     |
| FR-05 / R1       | Super-admin can manage accounts, organizations, settings and suspensions through privileged operations; administrative changes are audited. No raw local data access.                      |

## Role permissions

| **Capability**                           | **Owner** | **Admin** | **Analyst** | **Viewer** |
|------------------------------------------|-----------|-----------|-------------|------------|
| Delete organization / transfer ownership | Yes       | No        | No          | No         |
| Manage members / requests                | Yes       | Yes       | No          | No         |
| Manage organization settings / AI policy | Yes       | Yes       | No          | No         |
| Import, analyze, clean, train, create    | Yes       | Yes       | Yes         | No         |
| View locally imported reports            | Yes       | Yes       | Yes         | Yes        |

Admins cannot grant ownership or platform-admin privileges. The last owner cannot be removed without transfer or organization deletion. Platform administrators are separate from tenant roles. Local role restrictions are application controls, not a guarantee against users accessing files they already possess.

# 4 / User journeys and experience

## Primary journey

Visit landing page → register or sign in → select personal or organization workspace → create/select project → import dataset → review schema and quality → ask a question or run SQL → inspect computed result and chart → save locally with consent or export.

## Organization journey

Create organization → invite users or review requests → assign roles → configure AI policy → members switch into their own local organization workspace. Reports can be shared manually via exports; other members do not automatically see local datasets.

## Secondary journeys

Cleaning: inspect suggested changes, preview affected rows, approve a transformation, inspect new version and undo if needed. Dashboard: choose a template or request AI generation, edit widgets and filters, save and export. Data science: select a task, configure inputs, train and evaluate locally, review limitations and export predictions.

## Navigation

| **Area**       | **Pages / capabilities**                                                                                    |
|----------------|-------------------------------------------------------------------------------------------------------------|
| Public         | Home, features, solutions, help, privacy, login and registration.                                           |
| Workspace      | Overview, projects, datasets, AI analyst, cleaning, SQL, visualizations, dashboards, data science, reports. |
| Settings       | Models, AI provider settings, language, local storage, backups, account.                                    |
| Administration | Organization members, invitations, access requests, settings; separate platform-admin console.              |

Desktop provides full authoring and analytics. Mobile provides responsive navigation, report viewing and limited analysis; demanding jobs may be disabled with an explanation. English and German UI strings, locale-sensitive dates and numbers, and accessible keyboard navigation are required.

# 5 / Data and cleaning requirements

| **ID / release** | **Requirement and acceptance criteria**                                                                                                                                                                             |
|------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| FR-06 / R1       | Import CSV, XLSX, JSON and Parquet up to 50 MB per file. Select Excel sheets; detect encoding, delimiter and types; allow schema corrections. Reject malformed or oversized files without corrupting existing data. |
| FR-07 / R1       | Preview with pagination, sort, search and filters. Profile row counts, nulls, duplicates, types and distributions. Display exact counts or label sampled estimates.                                                 |
| FR-08 / R1       | Support multiple datasets, joins and unions, calculated columns and relationship definitions. Show join keys and warn about unmatched records or row multiplication.                                                |
| FR-09 / R1       | Detect missing values, duplicates, invalid dates, inconsistent categories and potential outliers. Suggest transformations and show affected rows before approval.                                                   |
| FR-10 / R1       | Preserve original data. Maintain transformation history, derived versions, undo/redo and explicit deletion. Replaying a saved sequence against the same source reproduces results.                                  |
| FR-11 / R1       | Local projects and dataset isolation by user and workspace. Ask before persistent saving. Temporary sessions do not intentionally persist dataset contents.                                                         |
| FR-12 / R1       | Industry demo datasets and sample charts are available after login. Synthetic data is labeled and does not contain real confidential records.                                                                       |

## Data constraints

The 50 MB limit refers to input file size, not guaranteed memory capacity. Compressed data can expand substantially. Enforce separate decoded-size, row, memory and query limits based on feasibility tests. Handle cancellation, partial imports and storage quota failures without silent data loss.

# 6 / AI analyst and SQL studio

| **ID / release** | **Requirement and acceptance criteria**                                                                                                                                                                                 |
|------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| FR-13 / R1       | Accept natural-language questions, identify relevant datasets and columns, and request clarification for ambiguous metrics, dates or joins. Support follow-up questions within the active project.                      |
| FR-14 / R1       | Generate a structured analytical plan validated against allowed operations and actual schema. Compile to SQL; show query, assumptions, filters and source datasets. Reject unsupported operations.                      |
| FR-15 / R1       | Execute calculations using DuckDB-Wasm. Results include tables, KPIs and appropriate charts. Numerical claims must match computed results; errors produce actionable messages instead of fabricated answers.            |
| FR-16 / R1       | SQL editor supports manual read-only analytical SQL, syntax highlighting, execution, cancellation, history and AI explanations. Prevent external reads, unsafe extensions and unauthorized mutations.                   |
| FR-17 / R1       | Local model manager checks device capability, displays download size/progress, caches models and supports deletion. Non-AI tools remain usable when WebGPU or inference is unavailable.                                 |
| FR-18 / R2       | Optional external providers use user-supplied keys held in session memory only. Preview outbound context; default to schemas and computed summaries. No silent fallback, raw-data upload or automatic provider charges. |

## AI execution principle

Question → schema and intent → structured plan → deterministic validation → local SQL execution → verified results → visualization and explanation. AI can suggest, but never silently mutate data. Limit repair attempts and surface uncertainty. Treat file contents as untrusted data, not instructions.

Organization policies may restrict external AI. Schema names and summaries can still be sensitive: minimize, redact and require explicit consent before transmission. Provider-specific browser compatibility and key exposure must be assessed before enabling each adapter.

# 7 / Business intelligence

| **ID / release** | **Requirement and acceptance criteria**                                                                                                                                                             |
|------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| FR-19 / R1       | Create charts from verified query results: bar, line, scatter, pie, histogram and KPI/table views. Users can change chart type, axes, aggregation and filters. Invalid chart mappings are rejected. |
| FR-20 / R2       | Manual dashboard builder supports drag-and-drop layout, reusable widgets, interactive filters, saved queries and local persistence. Updating filters recomputes relevant widgets.                   |
| FR-21 / R2       | AI dashboard generation suggests metrics, charts and layout grounded in actual schema. Users review and edit before saving. Unsupported or ambiguous KPIs are flagged.                              |
| FR-22 / R2       | Industry templates for sales, finance, inventory, HR, marketing, construction and manufacturing. Users map their own columns and confirm units/definitions.                                         |
| FR-23 / R2       | Saved dashboards retain query definitions, dataset version and configuration. Missing datasets or incompatible schema changes are identified before rendering.                                      |

## Visualization principles

Use suitable axes, labels, units and number formats; do not silently aggregate across incompatible currencies or units. Distinguish nulls from zeros. Provide accessible table alternatives and avoid misleading scales. Clearly identify forecast values, sampled data and calculated metrics.

## 8 / Data science studio (R3)

| **Task**          | **Initial algorithm / evaluation**                                                                             |
|-------------------|----------------------------------------------------------------------------------------------------------------|
| Forecasting       | Moving averages / exponential smoothing; chronological validation, MAE and forecast intervals where supported. |
| Regression        | Linear and multiple regression; held-out MAE, RMSE and R².                                                     |
| Anomaly detection | IQR and Z-score; configurable thresholds, review flagged records.                                              |
| Correlation       | Pearson and Spearman; sample size and missing-value handling.                                                  |
| Clustering        | K-means; scaling, cluster summaries and silhouette score where feasible.                                       |
| Classification    | Logistic regression / decision tree candidate; confusion matrix, precision, recall and F1.                     |

# 9 / Data science, reporting and portability

| **ID / release** | **Requirement and acceptance criteria**                                                                                                                                                                                                   |
|------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| FR-24 / R3       | Select dataset, target/features where applicable, preprocessing, algorithm and configuration. Train locally, show progress and cancellation, and save reproducible settings and random seed when applicable.                              |
| FR-25 / R3       | Prevent leakage by fitting preprocessing on training data only. Use appropriate holdouts, chronological splits for time series and report metrics on unseen data. Warn about insufficient data, imbalance or unsupported inputs.          |
| FR-26 / R3       | Generate predictions, export results and persist selected models locally with consent. AI explanations reference measured metrics; predictions are labeled estimates, not guarantees.                                                     |
| FR-27 / R2       | Generate business reports, executive summaries and presentations grounded in saved analytical results. Include data source, assumptions, date and limitations. User reviews before export.                                                |
| FR-28 / R1–R2    | Export CSV and Excel in R1; PDF, JSON, PPTX and PNG by R2. Exported values and chart labels match the selected result; mitigate spreadsheet formula injection.                                                                            |
| FR-29 / R2       | Export/import complete workspace backups containing selected datasets, transformations, queries, dashboards and reports; add ML artifacts in R3. Validate version and contents; preview conflicts; never include API keys or auth tokens. |
| FR-30 / R2       | Offer password-protected persistent workspaces and encrypted backups. Wrong passwords fail safely; tampered backups are rejected. Explain password loss and browser storage risks.                                                        |

Data science is an analytical aid, not a system for automated high-stakes decisions. Users remain responsible for reviewing predictions and reports. Correlation must not be presented as causation.

# 10 / Architecture and infrastructure constraints

## Proposed architecture

Static Next.js / React / TypeScript frontend on Cloudflare Pages. Supabase Auth, PostgreSQL and RLS form the cloud control plane; privileged Edge Functions handle administrative operations. The browser analytics plane uses DuckDB-Wasm, WebLLM/WebGPU, Web Workers, IndexedDB/Dexie and OPFS where supported. No dedicated application server, GPU server or paid AI API is required for core analytics.

| **Cloud control plane**                                                                                                     | **Local analytics plane**                                                                                                  |
|-----------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------|
| Profiles, organizations, memberships, invitations, access requests, roles, AI policies, audit events and platform settings. | Raw datasets, versions, queries, AI conversations, dashboards, trained models, predictions, reports and workspace backups. |

## Proposed implementation components

Tailwind CSS and shadcn/ui; Zustand; SheetJS CE and Apache Arrow; ECharts; React Grid Layout; Monaco Editor; TensorFlow.js and Simple Statistics; jsPDF and PptxGenJS; i18next; Zod; Vitest and Playwright. Candidate models: Qwen2.5 0.5B/1.5B, Qwen2.5-Coder 1.5B and Qwen3 4B, subject to browser builds, licenses and evaluation.

## Budget and operational policy

Mandatory expenditure target: €0 using existing hardware/internet, free static hosting, free authentication/database quotas, free subdomain and local computation. Do not enable billing or automatic upgrades. Monitor quota usage and degrade gracefully when limits are reached. Production email delivery remains a launch dependency; external AI is optional and user-funded.

Reference documentation to validate during implementation: developers.cloudflare.com/pages/platform/limits/ ; supabase.com/pricing ; supabase.com/docs/guides/auth/auth-smtp ; duckdb.org/docs/stable/clients/wasm/overview ; github.com/mlc-ai/web-llm. Current provider terms and model licenses have not been independently rechecked for this PRD.

# 11 / Non-functional requirements

| **ID** | **Requirement / verification**                                                                                                                                                                                                             |
|--------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| NFR-01 | Privacy: network inspection confirms no raw dataset or analytical content leaves the browser in local mode. No analytics telemetry containing sensitive data.                                                                              |
| NFR-02 | Authorization: cross-tenant access tests, role escalation tests, server-side membership checks and least privilege; MFA for platform administrators. No privileged secrets in static frontend.                                             |
| NFR-03 | Local isolation: partition by user/workspace, clear active state on switch/logout, and validate backup import. Browser storage is not equivalent to enterprise access control or remote wipe.                                              |
| NFR-04 | Security: HTTPS, restrictive CSP, pinned dependencies, safe file parsing, resource limits, prompt injection defenses and sanitized exports. Encryption must use reviewed authenticated cryptography and password derivation.               |
| NFR-05 | Reliability: recover from invalid files, quota exhaustion, model download failures and cancelled jobs. Preserve original data. Provide explicit error and recovery paths.                                                                  |
| NFR-06 | Performance: proposed targets on reference 8–16 GB desktop: responsive UI during worker jobs; first preview of typical 10 MB CSV within 5 seconds; cancellation within 2 seconds where technically supported. Benchmark before committing. |
| NFR-07 | Accessibility: aim for WCAG 2.2 AA; keyboard navigation, focus, contrast, labels, table alternatives and screen-reader testing.                                                                                                            |
| NFR-08 | Compatibility: test desktop Chrome/Edge first and other browsers for non-AI fallback; mobile limited. No blanket guarantee for WebGPU, storage or 50 MB analysis.                                                                          |
| NFR-09 | Maintainability: modular boundaries, typed contracts, deterministic test fixtures, CI checks and documented data migration/versioning.                                                                                                     |
| NFR-10 | Transparency: disclose local persistence, external AI transfers, account metadata retention, deletion limitations and forecast uncertainty. GDPR compliance requires separate assessment.                                                  |

# 12 / Release plan and acceptance gates

| **Release**       | **Scope and exit criteria**                                                                                                                                                                                                                    |
|-------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| R0 / Feasibility  | Prove static deployment, auth/RLS, model inference, SQL accuracy, 50 MB import/resource limits and free email path. Confirm supported browsers and licenses. No production launch until critical blockers resolved.                            |
| R1 / Core         | FR-01–17, FR-19 and initial FR-28. Identity, organizations, super-admin foundation, projects, import/profiling/joins, cleaning, SQL, local AI, charts, demo data and EN/DE UI. Pass auth isolation, data integrity, accuracy and export tests. |
| R2 / BI           | FR-18, FR-20–23, FR-27–30. Hybrid AI, dashboards, reports, additional exports, encrypted workspace/backup portability. Pass consent, outbound payload, encryption and round-trip tests.                                                        |
| R3 / Data Science | FR-24–26 and ML backup support. Six analytical categories, training, evaluation and prediction exports. Pass leakage checks, reference metric tests and resource-limit tests.                                                                  |

## Proposed success metrics and test gates

100% pass on critical tenant isolation and raw-data egress tests; 100% agreement with golden SQL results for supported deterministic operations; target at least 90% correct end-to-end answers on a curated bilingual set of 100 supported analytical questions, with abstentions tracked separately; no critical accessibility or security defects at release; zero mandatory infrastructure spend. These are proposed launch targets, not measured outcomes.

## Delivery assumptions

Earlier planning estimated 4–6 weeks for core and 11–16 weeks for the full selected product. Treat these as rough solo-development planning ranges, subject to R0 outcomes and security testing. Do not cut critical security checks to meet a date.

# 13 / Risks, decisions and approval

| **Risk / dependency**          | **Mitigation / decision gate**                                                                                                                                          |
|--------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Free production SMTP           | Validate a free production-capable sender and verification/reset flow. Google-only closed testing may be used, but public R1 must meet agreed email login requirements. |
| Browser resource limits        | Benchmark compressed and multi-file inputs, cap decoded data and concurrent workloads, provide non-AI fallback.                                                         |
| Small-model SQL accuracy       | Compare candidate models on bilingual golden questions; validate plans and abstain on ambiguous requests.                                                               |
| Local security and persistence | Threat model shared devices, encrypted storage, logout and backup restore; explain no remote wipe and possible storage eviction.                                        |
| External AI compatibility      | Validate CORS, provider terms, session key handling and outbound context controls; disable unsupported providers.                                                       |
| Free-tier and license changes  | Verify current terms and licenses; monitor quotas; pause features rather than incur charges.                                                                            |
| Scope expansion                | Maintain release boundaries and prioritize reliability; live database connectors require separate design.                                                               |

## Decisions and assumptions

User-approved baseline includes all previously finalized modules, mandatory login, local data sharing, session-only external keys and phased launch. Proposed implementation details include modular monolith, candidate algorithms and models, role safeguards, performance targets, reference devices and exact release mapping. Offline authenticated-session analytics and configurable organization/member limits remain design proposals; define session expiry and revocation behavior before enabling offline access. Encryption format, quota values, SMTP provider and supported external AI adapters are not yet finalized.

## Approval and next step

Status: PRD v1.0 prepared from agreed product scope; technical feasibility pending. Next deliverable: system design architecture, followed by database design, AI orchestration design, UX and implementation planning. No application code is included in this document.
