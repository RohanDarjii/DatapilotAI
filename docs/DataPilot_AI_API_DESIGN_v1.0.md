# DataPilot AI — API Design & Module Interfaces

**Version:** 1.0 | **Date:** 2026-12-04 | **Status:** Proposed implementation contract, pending validation

**Baseline:** PRD v1.0, System Design v1.0 and Database Design v1.0, reviewed from the existing Markdown files. Repository target: `docs/API_DESIGN.md`.

## 1. Purpose and boundaries

DataPilot AI has two API surfaces: a cloud control plane for identity and tenancy, and typed in-process/worker interfaces for analytics. A static Next.js deployment on Cloudflare Pages does not run Next.js API routes. Supabase Auth, guarded PostgreSQL RPCs and Edge Functions provide the cloud API. DuckDB-Wasm, WebLLM and browser workers provide local computation. Do not send datasets to cloud endpoints or build an analytics proxy by default. This is a specification, not executable OpenAPI or application code.

| Surface | Transport | Data | Release |
|---|---|---|---|
| Identity | Supabase Auth SDK | Credentials, sessions, OAuth | R1 |
| Control plane | HTTPS JSON via Supabase Edge gateway and guarded RPC | Profiles, organizations, permissions, audit | R1 |
| Local analytics | TypeScript contracts and worker messages | Datasets, queries, AI prompts, results | R1 |
| Hybrid AI | Direct supported provider adapter | Approved minimized schema/summary | R2 |
| BI and export | Local worker calls | Dashboards, reports, backups | R2 |
| ML | Local worker calls | Features, models, predictions | R3 |

## 2. Context and routing

```mermaid
flowchart LR
  UI[Next.js static frontend] --> AUTH[Supabase Auth]
  UI --> EDGE[Versioned control API Edge Function]
  EDGE --> RPC[Guarded transaction RPCs]
  RPC --> PG[(PostgreSQL and RLS)]
  UI --> LOCAL[Local typed service facade]
  LOCAL --> SQL[DuckDB worker]
  LOCAL --> AI[WebLLM worker]
  LOCAL --> ML[ML worker R3]
  LOCAL --> STORE[(IndexedDB and OPFS)]
  AI --> CONSENT[Outbound consent gate R2]
  CONSENT --> EXT[Supported external provider]
```

Proposed physical base: `https://<project-ref>.supabase.co/functions/v1/control/v1`. The endpoint tables below use relative paths under that base; they are not Next.js routes. Auth operations use the SDK rather than a duplicated password API. A single Edge gateway is a proposed design for consistent envelopes; measured quotas may justify direct guarded RPC reads later. Every callable RPC must enforce its own authorization even if the gateway already checked it. No client service-role key. Prefer forwarding the caller token to RPCs so `auth.uid()` is authoritative. Use a separate narrowly scoped privileged path for Auth administration; never accept actor identity from request JSON. Disable broad direct table mutations per database design. Use allowlisted CORS origins, handle OPTIONS and verify actual bearer tokens independently of gateway configuration. HTTPS required.

## 3. API conventions

- Version major in path; additive optional fields allowed in v1. Breaking changes require a new version and migration plan. Local message and backup protocols version independently.
- JSON UTF-8; UUID identifiers; UTC RFC 3339 timestamps; snake_case wire fields; typed camelCase local adapters permitted. Locale `en` or `de`; IANA timezone. Stable machine-readable codes translated in UI. Reject unknown mutation fields, invalid enums and oversized requests.
- Authorization: `Bearer <access_token>`; public project key where SDK/gateway requires it. Never place tokens in query strings or logs. No cookie-based custom session scheme proposed. No caching of authenticated metadata: `Cache-Control: no-store`.
- Proposed control body limit 32 KiB, default page 25, max 100, cursor-based stable ordering. Opaque cursor bound to filters and caller scope; reject malformed cursor. No arbitrary search across tenants. Only allowlisted filters and sort keys.
- Client may send `X-Request-ID` UUID; server validates or generates it. `Idempotency-Key` required for creation/transition commands that can duplicate effects; scoped by actor, operation, tenant and request digest. Persist minimal safe outcome for proposed 24 hours if natural uniqueness insufficient; reauthorize before replay. Never store invitation plaintext or secrets in replay cache. Different payload under same key → conflict. Unknown outcome → fetch authoritative state before retry.
- Revision checks for settings, policies and platform configuration (`expected_revision`); stale update → 409, refetch and review. Use transactional locks for membership changes rather than client check-then-write.

Success example (201):

```json
{"data":{"id":"7b67fe25-11a1-4a2d-bb7e-b8bfbb807b90","name":"Demo Analytics","status":"active","role":"owner"},"meta":{"request_id":"a24a4b82-9ae0-4ba7-8cb6-3582ee647c94"}}
```

List response: `data` array, `meta.request_id`, `meta.next_cursor` nullable. Mutation returns 200 with safe projection, creation 201, accepted lifecycle job 202 only if a real durable workflow exists. Avoid inventing async jobs in R1; staged deletion returns current lifecycle state. Errors never expose SQL, stack traces, tokens, provider payload or confidential values.

```json
{"error":{"code":"REVISION_CONFLICT","message":"Settings have changed. Reload and retry.","retryable":false,"fields":[{"field":"expected_revision","code":"STALE"}]},"meta":{"request_id":"a24a4b82-9ae0-4ba7-8cb6-3582ee647c94"}}
```

| HTTP | Codes / interpretation |
|---|---|
| 400 | INVALID_INPUT, INVALID_CURSOR, INVALID_INVITATION (generic) |
| 401 | AUTH_REQUIRED, SESSION_EXPIRED |
| 403 | ACCOUNT_SUSPENDED, EMAIL_UNVERIFIED, ROLE_FORBIDDEN, MFA_REQUIRED |
| 404 | NOT_FOUND (also inaccessible tenant resource to prevent enumeration) |
| 409 | REVISION_CONFLICT, OWNER_TRANSFER_REQUIRED, MEMBERSHIP_EXISTS, STATE_CONFLICT, IDEMPOTENCY_CONFLICT |
| 413 | PAYLOAD_TOO_LARGE |
| 422 | VALIDATION_FAILED, INVALID_TRANSITION |
| 429 | RATE_LIMITED, QUOTA_EXCEEDED; Retry-After when known |
| 503 | SERVICE_UNAVAILABLE, FREE_TIER_LIMIT; no automatic paid upgrade |
| 500 | INTERNAL_ERROR (generic, correlation ID only) |

Retry safe reads with bounded exponential backoff; refresh session once on expiration; never retry invalid requests or ambiguous writes blindly. Local errors use the same conceptual envelope with job_id rather than HTTP status.

## 4. Authentication and session lifecycle (R1)

| User operation | Supabase SDK contract | Guard / expected result |
|---|---|---|
| Register | signUp(email, password, redirect options) | Verify email before access; generic response avoids account enumeration |
| Verify | Configured Auth verification callback | Approved redirect, verified session, profile bootstrap |
| Password login | signInWithPassword | Active verified user, generic credential failure |
| Google login | signInWithOAuth(provider google) | PKCE flow, allowlisted redirect, provider identity validation |
| Callback | exchangeCodeForSession where applicable | Reject malformed/expired callback, remove code from URL |
| Recovery | resetPasswordForEmail | Generic response, approved redirect |
| Change password | updateUser in authorized recovery/session flow | Appropriate fresh authentication; revoke sessions as supported |
| Session | Auth SDK refresh and auth state events | Server checks active profile and membership on privileged operations |
| Logout | signOut | Cancel jobs, close local DB, clear decrypted state, session keys and temporary files |
| Admin MFA | Auth MFA enrollment/challenge/verify | Require verified AAL2 and freshness for privileged functions |

Public website may be visited anonymously; analytics tools require login. Profile bootstrap is idempotent and cannot set role/status from user metadata. Google identity linking must follow verified provider rules; never link merely because unverified email strings match. Production SMTP and OAuth configuration remain deployment gates; no insecure verification bypass. Local persisted data is not automatically deleted on logout, but must be locked and accessible only through intended namespace and unlock flow.

## 5. Cloud endpoint catalog: identity and organizations

All paths below require authenticated active account unless explicitly noted. Roles O=owner, A=admin, L=analyst, V=viewer, P=platform administrator. `org` means organization UUID. A member can read only authorized projections. Platform admin is not implicitly a tenant member. R1 unless marked otherwise.

| Method / path | Request | Response / authorization |
|---|---|---|
| GET /me | — | Own profile, verification/status, safe permissions, preferences; suspended user may see own status only |
| PATCH /me | display_name | Own safe profile; no email/status/role fields |
| PATCH /me/preferences | locale, timezone, allowed preference fields | Own saved preferences; no local data |
| GET /me/workspaces | cursor, limit | Personal workspace + active memberships and roles |
| POST /organizations | name | Created org, owner membership, settings, policy; any active user subject to quota |
| GET /organizations/{org} | — | Active member, safe organization projection |
| PATCH /organizations/{org} | name | O/A, validated fields only |
| GET /organizations/{org}/settings | — | Active member |
| PATCH /organizations/{org}/settings | locale, timezone, join_requests_enabled, expected_revision | O/A |
| GET /organizations/{org}/ai-policy | — | Active member |
| PATCH /organizations/{org}/ai-policy | mode, allowed_providers, expected_revision | O/A; raw context false in R2 baseline; enforcement R2 |
| POST /organizations/{org}/deletion | confirmation_name | O, mark deletion_pending and revoke access; purge per lifecycle |
| POST /organizations/{org}/leave | — | Active member except owner; revoke own membership |
| POST /organizations/{org}/ownership-transfer | successor_user_id, previous_owner_role | O, fresh auth; active successor; atomic role swap |
| GET /organizations/{org}/members | cursor, limit, status, role | O/A safe roster; other members only own membership via /me/workspaces |
| PATCH /organizations/{org}/members/{user} | role | O can manage non-owner roles; A only analyst/viewer; owner changes via transfer |
| POST /organizations/{org}/members/{user}/suspend | — | Same target hierarchy; owner protected |
| POST /organizations/{org}/members/{user}/restore | — | Same hierarchy, capacity checked |
| DELETE /organizations/{org}/members/{user} | — | Revoke rather than delete; owner protected |
| POST /me/deletion | confirmation, fresh auth | Proposed account lifecycle request; resolve ownership and restrictive references before Auth deletion |

Workspace switching is a local service action; GET /me/workspaces and organization policy refresh establish current eligibility. Organization UUID is workspace ID; personal workspace has stable local identifier scoped to authenticated UUID. No cloud dataset/project endpoints. Avoid global organization name discovery; joining by exact identifier via rate-limited command.

### Create organization example

`POST /organizations`, idempotency key required.

```json
{"name":"Acme Analytics"}
```

Transaction: authenticate → lock caller/quota guard → enforce configured limit → insert organization, owner membership, settings and AI policy (local_only default) → audit → commit. Return organization projection and owner role. Duplicate name is allowed; retry same key does not create second org.

### Ownership and policy updates

Exactly one active owner for each active organization. Transfer verifies successor membership and locks organization/affected memberships; demote existing owner then promote successor within transaction and assert invariant. Admin cannot grant/remove admin or owner. Example AI policy update:

```json
{"mode":"controlled_hybrid","allowed_providers":["gemini"],"expected_revision":3}
```

Server returns mode, provider list, `allow_raw_context:false`, revision 4 and updated_at. External calls still require user consent and provider compatibility. Organization policy is enforced in the application, not a way to control arbitrary network use on a user's device.

## 6. Invitations and access requests

| Method / path | Input | Result / guard |
|---|---|---|
| POST /organizations/{org}/invitations | intended_email, invited_role | O/A; admin role owner-only; digest stored, expiry proposed 7 days; token delivered after commit |
| GET /organizations/{org}/invitations | status, cursor, limit | O/A safe projection, never token/digest |
| POST /organizations/{org}/invitations/{id}/revoke | — | O/A subject to target role hierarchy; pending only |
| POST /organizations/{org}/invitations/{id}/resend | — | O/A; rate-limited; rotate token, invalidate old token |
| POST /invitations/accept | token | Active verified user, matched intended email, expiry and capacity validated; membership + resolved state |
| POST /membership-requests | organization_id | Active verified user, exact ID, request setting enabled; no public directory |
| GET /me/membership-requests | cursor, limit | Own request status |
| POST /me/membership-requests/{id}/cancel | — | Own pending request |
| GET /organizations/{org}/membership-requests | status, cursor, limit | O/A safe request queue |
| POST /organizations/{org}/membership-requests/{id}/decide | decision, assigned_role when approved | O/A; analyst/viewer only; default viewer proposed |

Invitation response includes id, invited_role, status, expires_at and delivery_state (`manual_link` or `sent`/`failed` when delivery exists); manual link token is returned once to authorized issuer only, never persisted in generic idempotency storage. Proposed manual-link fallback avoids transactional invitation email costs but does not solve account verification/reset. Use URL fragment or equivalent tested mechanism to avoid token leakage in referrers; strip token immediately, submit via POST; no logging. Acceptance is bound to verified Auth email, not user-entered address. Existing membership is never silently upgraded. Invalid, expired, wrong-recipient and unknown token responses should minimize enumeration. On simultaneous invite acceptance and request approval, lock organization then workflow rows; converge on one membership, no unauthorized promotion, resolve redundant pending workflow consistently. On delivery failure resend rotates token; do not pretend sending is part of DB transaction.

```mermaid
sequenceDiagram
  participant A as Owner or Admin
  participant C as Control API
  participant D as Transaction RPC
  participant U as Invitee
  A->>C: Create invitation
  C->>D: Verify actor, lock org, store digest
  D-->>C: Committed invitation
  C-->>A: Safe metadata and one-time link if manual
  U->>C: Accept token with verified session
  C->>D: Lock org/invite, verify email, expiry, capacity
  D-->>C: Membership and audit committed
  C-->>U: Authorized workspace
```

## 7. Platform administration and audit

P operations require live `private.platform_admins` record, active verified identity, MFA AAL2 and freshness for sensitive changes. Initial admin bootstrap through controlled deployment, never self-registration. No UI privilege claim is sufficient. Service-role operations enforce the same checks before bypassing RLS. Admin access to local analytics is not possible through these endpoints.

| Method / path | Input | Result |
|---|---|---|
| GET /admin/overview | — | Counts from authorized metadata; no local analytics activity claims |
| GET /admin/users | status, cursor, limit, bounded search | Minimal safe account projection |
| GET /admin/users/{id} | — | Safe account details |
| POST /admin/users/{id}/suspend | reason_code | Status, audited; resolve owned orgs via transfer or suspension workflow |
| POST /admin/users/{id}/restore | reason_code | Status; do not implicitly reactivate unrelated organizations |
| GET /admin/organizations | status, cursor, limit | Organization projections |
| POST /admin/organizations/{org}/suspend | reason_code | Suspended lifecycle, deny subsequent cloud actions |
| POST /admin/organizations/{org}/restore | reason_code | Validate owner invariant and capacity |
| POST /admin/organizations/{org}/deletion | confirmation_name, reason_code | Audited deletion_pending transition |
| GET /admin/settings | — | Allowlisted settings, revisions |
| PATCH /admin/settings/{key} | value, expected_revision | Validate typed setting, audit |
| GET /admin/audit-events | action, outcome, org, cursor, limit | Safe bounded audit events |
| GET /organizations/{org}/audit-events | cursor, limit | O/A tenant-scoped safe events |
| GET /features | — | Active user, safe release feature projection |
| GET /announcements | cursor, limit | Active users, published only (R2 proposed) |
| POST /admin/announcements | bounded content, publication state | P (R2 proposed) |
| POST /feedback | category, bounded user-entered message | Active user, warn not to submit analytical data (R2 proposed) |
| GET /admin/feedback | status, cursor, limit | P (R2 proposed) |

No arbitrary service-role REST endpoint, user impersonation or public admin grant endpoint. Administrative audit records follow DB dictionary: actor_id, organization_id, action, target_type/id, outcome, reason_code, request_id, occurred_at, allowlisted metadata. Success audit and DB mutation atomic; separate audit for failed transaction if required. Auth provider operations crossing transaction boundaries need reconciliation; immediately deny cloud access via profile status even if session revocation fails. Retention proposed 90 days. Account/organization deletion does not remotely erase local copies. No raw file names, SQL, prompts, model output or keys in audit.

## 8. Browser-local service protocol

Local calls are not HTTP endpoints. UI invokes typed asynchronous services through a facade, which dispatches heavy work to dedicated workers. No cloud API for file upload, SQL, AI prompts, ML training, or report generation. Use structured-clone messages, transferable buffers where appropriate, and bounded result batches. Never serialize complete datasets into JSON just to transfer between workers.

Illustrative TypeScript contract (design only):

```ts
type LocalContext = {
  userId: string; workspaceId: string; projectId: string;
  epoch: number; // increment on logout, lock or workspace/project switch
};
type Command<T> = {
  protocolVersion: 1; requestId: string; jobId: string;
  context: LocalContext; operation: string; input: T;
};
type LocalError = {
  code: string; message: string; retryable: boolean;
  jobId: string; fields?: { field: string; code: string }[];
};
type JobEvent<T> =
  | { kind: 'queued' | 'running'; jobId: string; epoch: number }
  | { kind: 'progress'; jobId: string; epoch: number; stage: string; percent: number | null }
  | { kind: 'completed'; jobId: string; epoch: number; result: T }
  | { kind: 'failed'; jobId: string; epoch: number; error: LocalError }
  | { kind: 'cancelled'; jobId: string; epoch: number };
```

Validate worker messages at runtime with schemas, including protocol, operation and resource ownership. Reject stale epochs and ignore late outputs. Context supplied by UI is routing metadata, not trusted cloud authorization; active authenticated session, current role and project partition are checked by the facade. Recheck before publishing results or committing mutations. Cancellation is cooperative where supported, otherwise terminate and reconstruct worker; do not mark a partially committed transaction as cancelled. Worker progress is ephemeral by default. Consent to persistent workspaces also governs saved job metadata, which must not include secrets. Single terminal event per job; cancellation of a finished job returns its existing terminal state. Limit concurrent memory-heavy operations; default one heavy query/training/model load per workspace browser session pending benchmarks.

| Local operation | Input | Result / behavior | Release |
|---|---|---|---|
| workspace.open | workspaceId, persistenceChoice | Authorized context, storage capabilities, fresh epoch | R1 |
| workspace.switch | targetWorkspaceId | Cancel prior jobs, release connections, clear active state | R1 |
| workspace.lock / close | current context | Release decrypted data and keys; no implicit persistence | R1/R2 |
| workspace.deleteLocal | workspaceId, confirmation | Delete metadata and artifacts; journal recovery on failure | R1 |
| project.create | name | Project ID within workspace | R1 |
| project.list / update / delete | filters or projectId, allowed changes | Scoped project summaries or mutation result | R1 |
| job.cancel | jobId | Cancel request acknowledgement and terminal event | R1 |
| storage.estimate | context | Browser quota estimate, usage, persistence capability | R1 |

## 9. Dataset ingestion, profiling and cleaning

| Operation | Input | Output | Release |
|---|---|---|---|
| dataset.inspectFile | File handle, declared format | Format, size, sheet candidates, parser warnings | R1 |
| dataset.import | File, selected sheets, parsing options, schema overrides, persistence consent | Dataset ID(s), source version IDs, schema and warnings | R1 |
| dataset.list | Project, pagination/filter | Scoped metadata | R1 |
| dataset.preview | versionId, limit, offset, typed sort/filter | Bounded page, schema, total if known | R1 |
| dataset.profile | versionId, sampling/resource budget | Counts, nulls, duplicates, distribution and sampling details | R1 |
| dataset.relationship.save | version IDs, column pairs, expected cardinality | Validated relationship and warnings | R1 |
| dataset.compare | two version IDs, optional key | Schema changes, row/aggregate differences, ambiguity warnings | R1 |
| dataset.delete | datasetId, confirmation, dependent artifact policy | Deletion journal and affected dependent references | R1 |
| transform.suggest | versionId, quality report | Typed candidate operations, rationale, risk | R1 |
| transform.preview | versionId, typed operations | Preview ID, affected rows, schema changes, warnings | R1 |
| transform.apply | previewId, approval, expected active version | Immutable derived version, lineage and commit receipt | R1 |
| transform.undo / redo | datasetId, expected active version | Repoint active version, never mutate source bytes | R1 |

Maximum 50 MB per imported file is a product target; proposed enforcement uses 50,000,000 bytes consistently in UI and validation. File signatures, format-specific limits, decompression budgets, row/column and nesting limits must be validated. Excel sheet selection may create multiple datasets; large expansion may fail safely even below limit. JSON supports bounded tabular record arrays initially; nested fields require explicit flattening or rejection. Preserve identifiers with leading zeros, nulls distinct from zero, dates and decimal/currency semantics; warn on lossy conversions. Do not execute spreadsheet formulas/macros or embedded scripts. File bytes and parser errors remain local. Source version immutable; staged artifact write, verified manifest, metadata commit, recover orphaned artifacts on crash. Preview approval binds exact source version and operation digest; cannot reuse against changed data.

Example logical transform command:

```json
{"versionId":"version-001","operations":[{"type":"normalize_date","columnId":"order_date","sourceFormat":"dd.MM.yyyy","invalidPolicy":"flag"},{"type":"deduplicate","columnIds":["order_id"],"keep":"first","orderBy":["source_row_number"]}]}
```

Illustrative response: previewId, operationDigest, sourceVersionId, affectedRowCount (or sampled estimate), before/after bounded samples, warnings and new schema. Apply requires explicit user approval; deterministic ordering required for deduplication. Never remove flagged outliers by default. Cleaning results, joins and computed columns preserve version lineage.

## 10. SQL and analytical plan interfaces

The LLM proposes typed plans, not trusted executable programs. Validate dataset/version membership, column IDs, types, operator allowlist, aggregation semantics, join cardinality, grouping, ordering and result budget. Compile identifiers from trusted catalog and parameterize literal values; do not concatenate model text. Manual SQL uses separate read-only parser/AST validation, restricted functions, no network/extension installation, attachment, import/export commands, filesystem reads, arbitrary DDL/DML, multi-statement execution or unbounded recursion. Engine-level sandbox controls are required in addition to parser validation. Fail closed if controls cannot be enforced on actual DuckDB-Wasm build.

```ts
type AnalysisPlan = {
  versionIds: string[];
  joins?: { leftVersionId: string; rightVersionId: string;
    leftColumnId: string; rightColumnId: string; type: 'inner' | 'left' | 'right' | 'full' }[];
  dimensions: { versionId: string; columnId: string; grain?: 'day' | 'month' | 'year' }[];
  metrics: { id: string; op: 'sum' | 'avg' | 'count' | 'count_distinct' | 'min' | 'max';
    versionId: string; columnId?: string }[];
  filters: { versionId: string; columnId: string;
    op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'is_null'; value?: unknown }[];
  orderBy: { fieldId: string; direction: 'asc' | 'desc' }[];
  limit: number;
};
```

This is the initial subset; unions/calculated expressions use separately validated typed operation nodes. `count` with omitted column means count rows, explicit column counts non-null values. Aggregation across currencies or incompatible units requires confirmation/conversion supplied by user; no assumed conversion rates. Date filters use explicit boundaries and timezone/date semantics. Joins can multiply rows; show cardinality warnings and require confirmation for ambiguous many-to-many joins. Query plan result truncation must never be treated as full-dataset aggregation. Provide provenance for every result.

| Operation | Input | Output |
|---|---|---|
| sql.validate | queryText, version bindings | Validation result, safe statement or rejection |
| sql.execute | validated query reference, parameters, budget | Result handle, schema, provenance, execution stats |
| sql.cancel | jobId | Cancellation request; terminal state separately |
| sql.save / list / delete | project, query/config metadata | Local saved query record |
| analysis.validatePlan | structured plan, active catalog | Validated plan or clarification/errors |
| analysis.compile | validated plan | SQL text, bound parameters, version bindings |
| analysis.execute | validated plan, budget | Result handle and verified metrics |
| result.page | resultHandle, offset, limit | Bounded rows, truncation flag |
| result.release | resultHandle | Free worker resources |

Result contract: runId, sourceVersionIds, planDigest, SQL, parameter bindings (local only), column schema, rowCount where known, previewRows, resultHandle, truncation/sampling flags, warnings, startedAt, elapsedMs, engineVersion. Use explicit lossless representation for int64/decimal and dates rather than unsafe JSON number casts. Chart and report layers reference result IDs rather than copying all result data. Result handles are scoped to epoch and project; persisted result artifacts are separate consented objects.

## 11. AI analyst and hybrid provider APIs

| Operation | Input | Result | Release |
|---|---|---|---|
| model.capabilities | device/browser check | WebGPU availability, estimated memory/storage, supported modes | R1 |
| model.list | public pinned catalog | Model ID, format, size, license reference, download state | R1 |
| model.download / load / unload / delete | modelId | Progress and state; cancelable where supported | R1 |
| analyst.ask | question, conversationId, selected version IDs, locale | Clarification, grounded result or typed error | R1 |
| analyst.cancel | jobId | Cancellation and cleanup | R1 |
| analyst.history / clear | project/conversation ID | Local messages or deletion | R1 |
| analyst.explainQuery | runId or validated SQL | Explanation with assumptions | R1 |
| provider.configureSession | provider ID, key, model ID | In-memory session handle only | R2 |
| provider.previewContext | operation, approved scope, provider | Exact outbound content preview and digest | R2 |
| provider.authorizeContext | preview ID, explicit approval | Single-use authorization bound to digest/provider/epoch | R2 |
| provider.generate | authorized context handle | Validated structured response or provider error | R2 |
| provider.clearSession | provider ID or all | Remove key references; no persistence | R2 |

```mermaid
sequenceDiagram
  participant U as User
  participant A as Analyst orchestrator
  participant M as Local LLM
  participant V as Validator
  participant D as DuckDB
  U->>A: Ask question with selected datasets
  A->>M: Schema and bounded context
  M-->>A: Typed plan or clarification
  A->>V: Validate plan and joins
  V-->>A: Approved plan or issues
  A->>D: Compile and execute safe SQL
  D-->>A: Computed result and provenance
  A->>M: Bounded verified result summary
  M-->>A: Explanation and chart suggestion
  A-->>U: Verified values, chart, SQL, warnings
```

Bound retries (proposed maximum two plan repairs). If ambiguity remains, ask user; if query fails, show error, not invented findings. Ground numeric claims in computed metrics; use deterministic formatting where possible. LLM output is untrusted JSON validated against schema, never directly interpreted as code or HTML. No autonomous network tools. Local model catalog uses pinned compatible artifacts, integrity checks where available and explicit download consent; non-AI fallback remains usable without WebGPU. Candidate models benchmarked separately.

Hybrid mode is opt-in. Default outbound scope: schema and computed summaries, which may themselves be sensitive. Preview exact payload including question, column labels and summary values; redact/minimize where possible. Raw rows disabled in initial hybrid release. Consent invalidates on payload, provider, policy, account or epoch change. Organization policy defaults local_only; refresh authoritative policy before external requests. Direct browser provider call only when supported by provider terms, key handling and CORS; otherwise adapter unavailable, no silent proxy or fallback. API keys held only in session memory, excluded from persistent state, analytics, backups, logs, URLs and errors. Clear on logout, workspace switch or lock. User pays provider charges if applicable. Session-only keys still exposed to malicious same-origin scripts; enforce CSP, dependency controls and avoid third-party scripts. Do not offer arbitrary URLs in initial release; allowlist supported provider hosts and models. External output validation and resource limits apply equally.

## 12. Visualization, dashboard and reporting interfaces

| Operation | Input | Result | Release |
|---|---|---|---|
| chart.suggest | verified result schema, analytical intent | Validated chart suggestions | R1 |
| chart.create / update | result/run reference, chart type, axes, aggregation, filters | Chart config ID and validated mappings | R1 |
| chart.render | chart config, bounded result handle | Renderable series and accessible table alternative | R1 |
| dashboard.create / update / delete | name, layout, widget configs, expected local revision | Dashboard ID/version | R2 |
| dashboard.generateDraft | dataset versions, business goal | Draft layout, metric definitions, query plans, warnings | R2 |
| dashboard.applyDraft | approved draft ID, version bindings | Saved dashboard | R2 |
| dashboard.refresh | dashboard ID, filter values | Per-widget result states; bounded concurrency | R2 |
| dashboard.template.apply | template ID, explicit column/unit mapping | Reviewed dashboard draft | R2 |
| report.generateDraft | selected run/chart/dashboard IDs, audience, locale | Narrative linked to verified values and limitations | R2 |
| report.save | approved draft, title | Local report artifact or temporary result | R2 |
| export.create | selected local artifact/run, format, options | Downloadable Blob/stream, MIME type, size, warnings | R1/R2 |

Chart configurations are typed and allowlisted; no raw JavaScript callbacks or arbitrary HTML from LLMs. Validate categorical/numeric/date mappings, series cardinality, units and missing values. Use aggregated or explicitly sampled plot data with disclosure; never silently truncate totals. Dashboard widgets bind dataset versions and query definitions, not assumed live sources. Missing/stale dependencies show repair states; version changes require review. Dashboard filter inputs map to typed query parameters. Report drafts include data source, date range, assumptions, sampling, forecast uncertainty and run provenance. Export CSV/XLSX in R1; PDF, JSON, PPTX, PNG in R2. Export numbers match verified result, labels localized, spreadsheet formula injection mitigated for untrusted strings without changing valid numeric types. No API keys, auth sessions or hidden unrelated records in export. Download URLs revoked after use; no cloud rendering service.

Example export options:

```json
{"source":{"type":"query_run","id":"run-001"},"format":"xlsx","scope":"full_result","locale":"de","includeProvenance":true}
```

Full-result export requires actual full result availability and budget check; otherwise prompt user to select bounded subset. PDF/PPTX can include rendered charts and editable text where supported; exact rendering fidelity must be tested.

## 13. Data Science Studio (R3)

| Operation | Input | Output |
|---|---|---|
| ml.recommend | task, version ID, schema, goal | Candidate algorithms and data suitability warnings |
| ml.prepare | features, target/time column, missing/categorical handling, split config | Validated experiment configuration and split summary |
| ml.train | experiment ID, algorithm, hyperparameters, seed, budget | Model handle, training progress, metrics and warnings |
| ml.evaluate | model handle, reserved evaluation data | Task-specific metrics, plots, holdout provenance |
| ml.predict | model handle, compatible version, mapping | Predictions, uncertainty where supported, warnings |
| ml.save / load / delete | model/artifact ID, persistence choice | Scoped artifact with version/compatibility metadata |
| ml.cancel | jobId | Cancel training; dispose tensors and partial state |
| ml.exportPredictions | prediction run ID, format | Local export |

| Task | Initial candidate methods | Evaluation requirements |
|---|---|---|
| Forecasting | Moving average, exponential smoothing | Chronological holdout, MAE/RMSE, interval assumptions |
| Regression | Linear / multiple linear | MAE, RMSE, R² with limitations |
| Classification | Logistic regression, selected decision trees | Confusion matrix, precision/recall/F1, class balance |
| Clustering | K-means | Inertia, silhouette when feasible, scaling disclosure |
| Anomaly | IQR, z-score | Flag counts, threshold, labeled metrics only when labels exist |
| Correlation | Pearson, Spearman | Sample size, missing-value policy, no causal claims |

Preprocessing fitted only on training split for supervised tasks; no leakage from holdout. Forecast split preserves time order; do not use future features. Warn on insufficient data, imbalance, distribution shift and unsuitable metrics. Training seed/config/version and source dataset lineage recorded locally. Correlation/anomaly may not require a trained model; return analysis result instead. Predictions are estimates; avoid high-stakes automated decisions. TensorFlow.js and statistical libraries are implementation candidates, not a promise every algorithm is available in one library. LLM advises and explains; deterministic libraries calculate metrics and train models. Model format compatibility and memory cleanup must be benchmarked.

## 14. Workspace backup, restoration and encryption (R2)

| Operation | Input | Result |
|---|---|---|
| backup.preview | workspace, selected projects/artifacts | Manifest summary, estimated size, exclusions |
| backup.export | approved selection, encryption option, password handle | Versioned archive and integrity metadata |
| backup.inspect | archive, optional unlock handle | Validated manifest, compatibility, conflicts, resource estimate |
| backup.restore | inspected archive ID, target context, conflict strategy, approval | Remapped IDs, restored local projects, commit/recovery state |
| workspace.enableProtection | workspace, password handle | Reviewed encryption configuration, staged conversion |
| workspace.unlock | workspace, password handle | Unlocked session; no server password recovery |
| workspace.changeProtection | authorized unlocked workspace, new password handle | Staged key/config rotation |

Never include Auth sessions, API keys, cloud role grants or invitation tokens. Restore grants no cloud permissions, requires active target workspace authorization and remaps local IDs. Validate manifest version, hashes/authentication, entry paths, uncompressed sizes, references and schema before commit. No executable archive content. Use staged restore and rollback/recovery journal; never overwrite existing workspace silently. Password-protected backups/workspaces use reviewed authenticated encryption and password KDF with random salt/nonces; parameters/version recorded and audited in security design. No bespoke crypto. Keep passwords/keys in memory only, minimize copies. Protected mode must avoid plaintext spills to OPFS/IndexedDB, caches and temporary exports. If implementation cannot assure that, restrict protected mode to memory-only processing until validated. Browser extensions, malicious scripts, copied files and forgotten passwords remain limitations.

## 15. Local error taxonomy and operational controls

| Code | Expected recovery |
|---|---|
| WORKSPACE_FORBIDDEN / STALE_CONTEXT | Close job, refresh authorization, switch safely |
| WORKSPACE_LOCKED | Request unlock, no data access until success |
| INVALID_FILE / FILE_TOO_LARGE / UNSUPPORTED_FORMAT | Explain limits, preserve existing data |
| PARSE_FAILED / SCHEMA_AMBIGUOUS | Review parser settings or schema mapping |
| RESOURCE_LIMIT / STORAGE_QUOTA | Reduce workload, clear optional cache, export/delete data |
| QUERY_UNSAFE / INVALID_PLAN | Reject before execution, revise query |
| QUERY_TIMEOUT / JOB_CANCELLED | Clean up, preserve committed versions |
| TRANSFORM_STALE / APPROVAL_REQUIRED | Recompute preview and request approval |
| MODEL_UNAVAILABLE / WEBGPU_UNSUPPORTED | Non-AI tools, compatible model selection |
| MODEL_DOWNLOAD_FAILED / MODEL_OUTPUT_INVALID | Bounded retry, actionable fallback |
| PROVIDER_NOT_SUPPORTED / CONSENT_REQUIRED | No request until supported and approved |
| PROVIDER_RATE_LIMIT / PROVIDER_AUTH_FAILED | User reviews provider settings; no key logging |
| BACKUP_INVALID / BACKUP_INCOMPATIBLE / UNLOCK_FAILED | Reject safely, preserve workspace |
| ML_DATA_INSUFFICIENT / ML_INCOMPATIBLE_SCHEMA | Review data/configuration |
| EXPORT_FAILED | Retry supported export, no cloud fallback |

Set per-operation time/row/memory budgets after feasibility benchmarks. Use worker heartbeat and cancellation; release resources on workspace switch. Offline analytics may continue only within a previously authorized session and bounded policy if explicitly enabled; no offline cloud administration, membership changes or external AI. Proposed conservative default requires online authorization for workspace entry and revalidation on reconnect; exact offline window remains open. Revocation cannot erase local copies or enforce immediate policy change on an offline device. Local storage eviction can lose data, so offer user-controlled backups and clear retention disclosures.

## 16. Security, observability and deployment checklist

- Authentication, current active account and membership checked server-side for every protected cloud operation. Test direct RPC/REST bypass attempts, not just UI or Edge routes.
- RLS and safe column projections; private workflow tables inaccessible directly. Guard security-definer functions with fixed search path, narrow grants and explicit actor checks. Server-side secrets never in `NEXT_PUBLIC_*` environment variables.
- MFA and recent authentication for privileged actions; rate-limit invites, access requests, registration and admin operations. Protect last owner/admin invariants and handle concurrency.
- Strict CSP compatible with vetted WASM/worker requirements, pinned dependency builds, trusted model origins, no unnecessary analytics scripts. Review OAuth redirects and CORS preflight.
- Record request IDs, operation codes, safe status/timing and bounded metadata in control-plane logs. No raw analytics telemetry, dataset names, prompts, SQL, keys, credentials or provider response bodies. Local diagnostics opt-in and sanitized; never automatically uploaded.
- Static hosting plus Supabase free-tier control services; no paid auto-upgrade, no background analytics server, no hosted ML inference. Free quotas and current provider terms must be verified before deployment. Cap abuse, avoid polling loops, use bounded metadata fetches and quota-aware degradation. Production SMTP remains unresolved; manual invitation link does not replace account verification.
- Use separate local/test fixtures and production resources within actual free-tier availability. Do not assume unlimited free staging projects. Preview builds must not point at live user data by default. Keep secrets in provider-managed environment, public config contains only intended publishable keys and base URLs.

## 17. Testing, acceptance criteria and traceability

| Requirement | Contract coverage | Acceptance test |
|---|---|---|
| FR-01–05 | §§4–7 | Verified login; wrong-tenant request denied; admin MFA; concurrent owner transfer preserves invariant; invite replay rejected |
| FR-06–12 | §§8–9 | All four imports; malformed/oversized file rejected; multi-sheet selection; exact/sampled profiling labeled; join warnings; original preserved; consent controls persistence |
| FR-13–17 | §§10–11 | Golden EN/DE query suite matches reference SQL; ambiguous prompts clarify; invalid plan/unsafe SQL rejected; worker cancellation; non-WebGPU fallback |
| FR-18 | §11 | External payload preview exact; denied consent sends nothing; org local-only blocks adapter; keys absent from storage/log/backup |
| FR-19–23 | §12 | Valid charts; invalid mapping rejected; dashboard filters recompute; version mismatch flagged; AI draft requires approval |
| FR-24–26 | §13 | Train/test separation, time split, known reference metrics, reproducibility, cancellation and artifact compatibility |
| FR-27–30 | §§12,14 | Export numerical consistency, safe CSV strings, backup round-trip, wrong password/tamper rejection, no secret export |
| NFR-01–10 | §§3,8,15–16 | Network privacy test, cross-tenant/role escalation tests, local isolation, dependency/CSP review, memory benchmarks, accessibility, browser matrix, migration and disclosure checks |

Additional contract tests: concurrent invitation/request resolution; retry after committed response loss; idempotency key payload conflict; stale revision; suspended account with previously issued JWT; owner suspension requiring safe workflow; malformed cursors; CORS denial; stale worker event after switching account; partial OPFS write recovery; cross-project result handle rejection; malicious spreadsheet prompt and formula content; compressed-file expansion limits. Run tests in local fixtures before hosted integration. Performance targets (10 MB CSV preview within five seconds, cancellation within two seconds where supported) remain proposed on reference desktop hardware per PRD, not measured outcomes.

## 18. Release sequencing, open decisions and references

R1: mandatory authentication, organization control API, super-admin foundation, local projects, data imports and profiling, transformations, safe SQL, local AI and charts, CSV/XLSX exports, EN/DE interface and demos. R2: hybrid AI, dashboard builder, reports, additional exports, backup/restore and workspace protection. R3: all six data science categories and ML artifact portability. Live DB connectors, cross-device collaboration, background scheduled reports and cloud dataset storage remain outside initial architecture.

Proposed decisions introduced here: versioned Edge gateway path and envelopes; 32 KiB cloud request budget; pagination 25/100; 24-hour minimal idempotency record where needed; manual invitation links; 50,000,000-byte import interpretation; one heavy operation per browser workspace session; maximum two AI plan repair attempts. These are engineering defaults for validation, not previously confirmed hard requirements. Generic idempotency persistence may require a new private table or alternative natural uniqueness; reconcile with database migration design. Offline authorization window, organization/member limits, production SMTP, final crypto/KDF parameters, deletion maintenance workflow and exact browser/provider compatibility remain unresolved. No API, migrations, infrastructure or executable OpenAPI file has been implemented.

References for implementation verification (not independently rechecked in this document):

- `PRD.md`, `SYSTEM_DESIGN.md`, `DATABASE_DESIGN.md` — project baselines.
- Supabase Auth / RLS / Edge Functions: https://supabase.com/docs
- DuckDB-Wasm: https://duckdb.org/docs/stable/clients/wasm/overview
- WebLLM: https://github.com/mlc-ai/web-llm
- Next.js static exports: https://nextjs.org/docs/app/guides/static-exports
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits/
- Browser storage: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API

Next deliverable: AI Orchestration and Model Architecture, expanding model selection/benchmark methodology, structured plan schemas, prompt boundaries, validation, provider adapters and deterministic numerical grounding.
