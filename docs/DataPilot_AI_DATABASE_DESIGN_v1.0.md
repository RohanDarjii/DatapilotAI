# DataPilot AI — Database Design & ER Diagram

**Version:** 1.0 | **Date:** 2026-12-04 | **Status:** Proposed implementation design, pending engineering validation

**Baseline:** `DataPilot_AI_PRD_v1.0.md` and `DataPilot_AI_SYSTEM_DESIGN_v1.0.md` (both reviewed). Recommended repository path: `docs/DATABASE_DESIGN.md`.

## 1. Purpose and design decisions

DataPilot AI uses a cloud control plane and a browser-local analytics plane. Supabase PostgreSQL stores identity, organizations, permissions and administrative metadata. IndexedDB/Dexie stores consented local workspace metadata; OPFS stores large artifacts where supported. DuckDB-Wasm executes analytics over local data, not over the cloud database. No raw datasets, dataset names, SQL text, prompts, reports, trained models or external AI credentials are intentionally stored in the control plane.

| Decision | Design | Release |
|---|---|---|
| Cloud identity | Supabase Auth is authoritative; application profile references auth user UUID | R1 |
| Tenant boundary | Organization membership checked server-side; personal workspace independent | R1 |
| Local namespace | Authenticated user UUID + workspace UUID; projects subordinate | R1 |
| Persistence | Temporary by default; explicit consent before writing analytical content | R1 |
| Versioning | Immutable source and derived dataset versions | R1 |
| Storage | IndexedDB metadata, OPFS bytes; bounded IndexedDB fallback | R1 |
| Analytics | In-memory DuckDB by default; no persistent plaintext spills in protected mode | R1/R2 |
| Portability | Versioned backup archive with ID remapping; no identity or permission transfer | R2 |
| Encryption | Optional password-protected persistent workspaces and backups, reviewed before release | R2 |
| ML artifacts | Local training configurations, metrics, models and predictions | R3 |

**Non-goals:** central data warehouse, shared cloud datasets, real-time cross-device sync, live database connectors, remote wiping of locally copied files. Mandatory authentication does not turn browser storage into a server-enforced security boundary.

## 2. Storage topology and data classification

```mermaid
flowchart LR
    A[Authenticated browser] --> B[Supabase Auth]
    A --> C[PostgreSQL control plane]
    C --> D[RLS and privileged RPC / Edge Functions]
    A --> E[Local workspace manager]
    E --> F[Session memory]
    E --> G[IndexedDB metadata]
    E --> H[OPFS artifacts]
    E --> I[DuckDB-Wasm worker]
    I --> J[Local results and charts]
    J --> K[User-approved exports]
    A --> L[Separate public model cache]
```

| Data class | Location | Restrictions |
|---|---|---|
| Passwords, OAuth identities | Supabase Auth | Never duplicate in app tables |
| Account and organization metadata | PostgreSQL | RLS; minimal fields; no public enumeration |
| Invitation address and token digest | Private cloud table | Restricted privileged functions; no plaintext token persistence |
| Administrative audit events | Private cloud table | No analytical content or credential values |
| Imported data and derived versions | Session RAM or consented local artifacts | Never cloud synced |
| Analytical plans, prompts, results | Session RAM or consented local storage | Sensitive; no cloud telemetry |
| External API keys | Session memory only | No storage, backups, logs or default proxy |
| Public model weights | Separate browser cache | No user data; user can delete cache |
| External AI context | Explicit approved outbound request | Schema and computed summaries by default; preview/minimize; can still reveal sensitive information |

## 3. Cloud conceptual ER diagram

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFILES : identifies
    PROFILES ||--o{ ORGANIZATION_MEMBERS : joins
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : contains
    ORGANIZATIONS ||--o{ INVITATIONS : issues
    PROFILES ||--o{ INVITATIONS : creates
    ORGANIZATIONS ||--o{ MEMBERSHIP_REQUESTS : receives
    PROFILES ||--o{ MEMBERSHIP_REQUESTS : submits
    ORGANIZATIONS ||--|| ORGANIZATION_AI_POLICIES : defines
    PROFILES ||--o| PLATFORM_ADMINS : may_hold
    PROFILES o|--o{ AUDIT_EVENTS : acts
    ORGANIZATIONS o|--o{ AUDIT_EVENTS : concerns
    PROFILES ||--o| USER_PREFERENCES : configures
    ORGANIZATIONS ||--|| ORGANIZATION_SETTINGS : configures
    PROFILES o|--o{ FEEDBACK : submits
```

`auth.users` is managed by Supabase. Platform settings and announcements are global records without tenant ownership. Diagram relationships represent logical lifecycle; optional audit references may be cleared or pseudonymized on deletion.

## 4. PostgreSQL conventions

- UUID primary keys for domain records; `profiles.id` is the Auth UUID. Composite keys for memberships and one-to-one configuration tables. UUID generation on server for cloud objects.
- `timestamptz` in UTC for event times; UI formats using user locale. `created_at` defaults to server clock; `updated_at` maintained by trusted mutation path.
- Required fields are NOT NULL unless marked `?`. Enumerated status/role values enforced by CHECK or enum. All client-supplied strings, arrays and JSON have size and schema validation.
- `public` contains only explicitly exposed metadata tables/views. Sensitive workflow tables and helper functions reside in a non-exposed schema such as `private`. Default privileges revoked; grant narrowly. Names below are logical names; schema assignments listed explicitly.
- Do not use email as a user primary key. Use verified Auth identity for invitation acceptance; email normalization must match the configured Auth provider and must not invent provider-specific alias equivalence.
- No secrets in database defaults or frontend environment variables. Provider service-role credentials only in managed server secrets.

## 5. Cloud table dictionary

Notation: PK = primary key, FK = foreign key, UQ = unique, `?` = nullable. `uuid`, `text`, `bool`, `int`, `jsonb`, `timestamptz` refer to PostgreSQL types. All foreign key actions must be explicitly implemented; see §8.

### 5.1 `public.profiles` (R1)

| Column | Type | Constraints / purpose |
|---|---|---|
| id | uuid | PK, FK auth.users.id |
| display_name | text | User-editable, bounded |
| status | text | active / suspended / deletion_pending; server-only |
| created_at | timestamptz | Server time |
| updated_at | timestamptz | Server time |

Auth remains authoritative for email, email verification, password and linked identities. Profile bootstrap is idempotent and server-controlled; it cannot grant platform privileges. User edits go through a field-allowlisted RPC.

### 5.2 `public.organizations` (R1)

| Column | Type | Constraints / purpose |
|---|---|---|
| id | uuid | PK |
| name | text | Required, bounded, nonblank |
| status | text | active / suspended / deletion_pending |
| created_by | uuid? | FK profiles; provenance, NOT ownership authority |
| created_at | timestamptz | Server time |
| updated_at | timestamptz | Server time |

Organization ID is the stable organization workspace ID. Names need not be globally unique. Join via exact identifier through a rate-limited RPC; do not expose a public directory by default.

### 5.3 `public.organization_members` (R1)

| Column | Type | Constraints / purpose |
|---|---|---|
| organization_id | uuid | PK part, FK organizations |
| user_id | uuid | PK part, FK profiles |
| role | text | owner / admin / analyst / viewer |
| status | text | active / suspended / revoked |
| joined_at | timestamptz | Server time |
| updated_at | timestamptz | Server time |
| changed_by | uuid? | FK profiles, last administrative actor |

Proposed simplification: exactly one active owner per active organization; ownership transfer is atomic. Partial unique index prevents multiple active owners; transaction invariants prevent zero active owners. Suspend/delete an owner's account only after explicit transfer or an audited organization suspension workflow. Admins may manage analyst/viewer memberships; owner-only assignment/removal of admin role is a conservative proposed safeguard. Platform admins are not implicit members.

### 5.4 `private.invitations` (R1)

| Column | Type | Constraints / purpose |
|---|---|---|
| id | uuid | PK |
| organization_id | uuid | FK organizations |
| intended_email | text | Restricted PII; verified identity must match |
| token_digest | bytea | UQ; hash of cryptographically random high-entropy token |
| invited_role | text | admin / analyst / viewer; admin invitation owner-only |
| invited_by | uuid? | FK profiles |
| status | text | pending / accepted / revoked / expired |
| expires_at | timestamptz | Required, future at creation |
| accepted_by | uuid? | FK profiles |
| resolved_at | timestamptz? | Resolution time |
| created_at | timestamptz | Server time |

One pending invitation per organization and normalized email (partial unique index). Expired pending rows are transitioned to expired within the locked issuance/acceptance transaction; do not use `now()` in a partial index predicate. Never expose token digests to client. Plain invitation token returned once or sent by trusted email workflow; no logging. Acceptance binds verified email and active identity; reject replay or wrong account. Existing active membership is never silently upgraded by an invitation.

### 5.5 `private.membership_requests` (R1)

| Column | Type | Constraints / purpose |
|---|---|---|
| id | uuid | PK |
| organization_id | uuid | FK organizations |
| requester_id | uuid | FK profiles |
| status | text | pending / approved / rejected / cancelled |
| requested_at | timestamptz | Server time |
| decided_by | uuid? | FK profiles |
| decided_at | timestamptz? | Server time |
| assigned_role | text? | analyst / viewer (proposed default viewer); never owner |

Unique pending request per organization/user. Requester may cancel pending request; owner/admin may approve or reject. Reject active existing membership; handle simultaneous invitation acceptance and request approval idempotently. Client sees safe projection only.

### 5.6 `public.organization_settings` (R1)

| Column | Type | Constraints / purpose |
|---|---|---|
| organization_id | uuid | PK, FK organizations |
| locale | text | en / de |
| timezone | text | Valid IANA identifier |
| join_requests_enabled | bool | Default true (proposed) |
| revision | int | Positive, optimistic concurrency |
| updated_at | timestamptz | Server time |

No local dataset or project metadata. Configurable membership limits derive from trusted platform settings, not freely editable tenant JSON.

### 5.7 `public.organization_ai_policies` (R1 foundation, R2 enforcement)

| Column | Type | Constraints / purpose |
|---|---|---|
| organization_id | uuid | PK, FK organizations |
| mode | text | local_only / controlled_hybrid |
| allowed_providers | jsonb | Validated list of supported provider IDs |
| allow_raw_context | bool | Default false; R2 baseline false |
| revision | int | Positive; invalidate cached policy on change |
| updated_by | uuid? | FK profiles |
| updated_at | timestamptz | Server time |

Organization default proposed local_only until owner/admin explicitly enables supported hybrid mode. Personal workspace uses local preferences; external requests always need preview/consent. This is a cooperative app policy, not a way to control arbitrary network activity by users on their own devices.

### 5.8 `private.platform_admins` (R1)

| Column | Type | Constraints / purpose |
|---|---|---|
| user_id | uuid | PK, FK profiles |
| status | text | active / revoked |
| granted_by | uuid? | FK profiles; null for initial trusted bootstrap |
| granted_at | timestamptz | Server time |
| revoked_at | timestamptz? | Resolution time |

Never writable by regular client or organization owner. Initial administrator provisioned via controlled deployment operation. Privileged actions require active admin record, verified identity, MFA assurance and appropriate freshness; do not trust user-editable JWT metadata. Define break-glass procedure and prevent inadvertent loss of last platform admin.

### 5.9 `private.platform_settings` (R1)

| Column | Type | Constraints / purpose |
|---|---|---|
| key | text | PK, allowlisted setting name |
| value | jsonb | Validated per key |
| revision | int | Positive |
| updated_by | uuid? | FK profiles |
| updated_at | timestamptz | Server time |

Keys: registration_enabled, organization_creation_enabled, max_organizations_per_user, max_members_per_organization, invite_rate_limit, request_rate_limit, external_ai_enabled, release_feature_flags. Exact limits TBD after free-tier and abuse testing. Public-safe feature flags delivered through a projection, never privileged settings or secrets.

### 5.10 `private.audit_events` (R1)

| Column | Type | Constraints / purpose |
|---|---|---|
| id | uuid | PK |
| occurred_at | timestamptz | Server time |
| actor_id | uuid? | FK profiles; nullable for system events/deletion |
| organization_id | uuid? | FK organizations |
| action | text | Allowlisted action code |
| target_type | text | Allowlisted entity class |
| target_id | uuid? | Logical ID; may remain after deletion, subject to retention |
| outcome | text | success / denied / failed |
| request_id | uuid | Correlation ID |
| reason_code | text? | Bounded, allowlisted code |
| metadata | jsonb | Strictly allowlisted, bounded, no analytical content |

Append-only for application roles; administrative retention/deletion via restricted maintenance. Successful mutation and audit commit together. Failed transaction audit, if required, recorded separately without claiming atomicity; sanitize all fields. Audit read endpoints return safe projections only. No raw IP or free-text reason by default. Retention period proposed 90 days pending privacy and quota review; not a legal compliance determination.

### 5.11 `public.user_preferences` (R1)

| Column | Type | Constraints / purpose |
|---|---|---|
| user_id | uuid | PK, FK profiles |
| locale | text | en / de |
| theme | text | system / light / dark |
| timezone | text | Valid IANA identifier |
| revision | int | Positive |
| updated_at | timestamptz | Server time |

Device-specific model choices, last active project, storage consent and provider keys stay local. Cloud preferences do not imply data synchronization.

### 5.12 `private.announcements` and `private.feedback` (R2 proposed)

| Table | Columns (required unless ?) |
|---|---|
| announcements | id uuid PK; title text; body text; locale text; status draft/published/archived; published_at timestamptz?; created_by uuid? FK profiles; created_at, updated_at timestamptz |
| feedback | id uuid PK; user_id uuid? FK profiles; category text; message text; status open/reviewed/closed; created_at, updated_at timestamptz |

Expose published announcements through a safe read endpoint. Feedback is an explicitly user-submitted exception to metadata-only storage; warn against confidential content, prohibit attachments and bound lengths. No automatic logs or dataset samples attached. Feedback is optional and may be deferred to preserve the zero-budget launch.

## 6. Authorization and Row Level Security

### 6.1 Access matrix

| Resource | Anonymous | Active user | Tenant member | Owner/admin | Platform admin |
|---|---|---|---|---|---|
| Own profile/preferences | Deny | Read own; approved edits | Same | Same | Audited safe management endpoint |
| Organization record | Deny | Deny unless member | Read active own tenants | Update via RPC | Audited management endpoint |
| Membership roster | Deny | Own memberships via safe view/RPC | Read limited own membership; roster per policy | Safe roster and approved mutations | Audited endpoint |
| Invitations/requests | Deny | Own safe request/acceptance RPC | No direct table access | Tenant-scoped workflow RPC | Audited support endpoint |
| Tenant settings/policy | Deny | Deny unless member | Read own tenant | Validated mutation RPC | Audited endpoint |
| Platform admin/settings | Deny | No direct access | No direct access | No direct access | MFA-gated RPC/functions |
| Audit events | Deny | No direct access | No direct access | Tenant-scoped safe administrative log endpoint | MFA-gated endpoint |

Tenant viewer/analyst distinction affects UI workflow, not possession of local data. Tenant role changes and account status must be read from authoritative records, not stale claims supplied by the browser.

### 6.2 RLS implementation specification

Enable RLS on each exposed table, and deny direct mutation by default. Private schema tables have no client grants; apply defense-in-depth RLS where appropriate. Select policies check `auth.uid()`, active account, active organization and active membership. Own-profile read may permit suspended users to see their status but grants no access to tenant data. Restrict select columns or use controlled projections; RLS alone is row-level, not column-level protection.

Avoid recursive membership policies: use narrowly scoped, security-definer boolean helpers in a private schema, owned by a dedicated trusted role with only necessary access. Fully qualify objects, fix search_path, revoke PUBLIC execution and grant only intended roles. Verify helper ownership/RLS behavior on actual deployment. Do not rely on a user-supplied actor UUID. Views must not bypass RLS; use supported security-invoker behavior or guarded RPC. Service role bypasses RLS, so every privileged endpoint rechecks identity, role, account status and tenant explicitly.

Policy pseudocode (illustrative, not executable migration):

```text
active_member(org):
  caller = verified auth.uid()
  return caller exists AND profile.status == active
    AND organization.status == active
    AND membership(org, caller).status == active

can_manage(org, operation, target_role):
  require active_member(org)
  require caller.role in {owner, admin}
  require operation and target_role allowed by role matrix
  forbid owner changes except explicit owner-only transfer
  forbid admin granting/removing admin or owner (proposed)
```

No broad direct INSERT/UPDATE/DELETE grants on organization or membership tables. RPCs perform atomic, validated changes. User self-service profile/preference updates are allowlisted; status, identity and role columns cannot be set by client. Platform operations use separate MFA-gated authorization, not tenant helpers.

## 7. Transaction and concurrency contracts

| Operation | Atomic server-side sequence |
|---|---|
| Create organization | Verify account; lock caller/quota guard; enforce limit; insert org + owner membership + settings + AI policy + audit |
| Invite member | Lock org; verify manager; enforce role/rate/cap rules; expire stale invite; create digest and expiry; audit; deliver token after commit |
| Accept invitation | Lock org then invitation; verify token digest, verified email, expiry and active account; check capacity; insert/reactivate allowed membership; mark accepted; resolve pending request; audit |
| Request membership | Verify active account and exact org ID; rate limit; reject existing membership; insert pending request idempotently |
| Approve request | Lock org then request; verify manager; validate role and capacity; create membership; resolve request/invite state; audit |
| Transfer ownership | Lock org and affected memberships; verify owner and active successor; demote old owner then promote successor in one transaction; assert owner invariant; audit |
| Revoke member | Lock org; verify actor authority and target role; protect owner; mark revoked; audit; return new membership state |
| Suspend organization/account | Privileged authorization; enforce ownership invariant or suspend affected orgs; audit; deny subsequent cloud actions |
| Update policy/settings | Validate schema; check expected revision; increment revision; audit; reject stale updates |
| Delete organization | Owner or audited platform operation; mark deletion_pending and block access; purge children per lifecycle policy; preserve permitted audit records |

Use consistent lock order: quota/account guards when required, organization rows sorted by ID, then membership/invitation/request rows. Retry transient serialization/deadlock errors with bounded backoff. For account-wide operations touching many organizations, lock in deterministic order and recheck all invariants. Unique constraints are the final duplicate defense. Idempotency keys or natural unique constraints handle network retry; if a generic idempotency table becomes necessary, scope it by actor, operation and key with bounded retention. External email delivery is not part of a DB transaction; failed delivery is recoverable by authorized resend with token rotation. No plaintext token outbox.

## 8. Constraints, indexes and deletion behavior

### 8.1 Initial index plan

| Table | Index / constraint | Rationale |
|---|---|---|
| profiles | PK(id) | Identity lookup |
| organizations | (created_by), (status, created_at) | FK and administrative filtering |
| organization_members | PK(org_id,user_id); (user_id,status,organization_id) | Membership and workspace lookup |
| organization_members | UNIQUE(organization_id) WHERE role='owner' AND status='active' | At most one active owner |
| organization_members | (organization_id,status,role) | Roster and capacity checks |
| invitations | UNIQUE(token_digest); UNIQUE(org_id,intended_email) WHERE status='pending' | Replay lookup and pending deduplication |
| invitations | (organization_id,status,expires_at) | Workflow/expiry |
| membership_requests | UNIQUE(org_id,requester_id) WHERE status='pending' | Request deduplication |
| membership_requests | (requester_id,status), (organization_id,status,requested_at) | User and admin lists |
| audit_events | (organization_id,occurred_at DESC), (actor_id,occurred_at DESC), (occurred_at) | Scoped history and retention |
| announcements | (status,published_at DESC) | Published feed |
| feedback | (status,created_at), (user_id) | Review queue |

`org_id` in index shorthand means `organization_id`. Add indexes for remaining FK columns when query plans or deletion costs justify them. Do not duplicate PK indexes. Use keyset pagination for administrative logs and rosters with stable `(timestamp,id)` ordering; adjust composite indexes based on EXPLAIN results. No table partitioning initially; revisit only with measured need.

### 8.2 Referential actions

- Profile FK to auth.users: CASCADE after trusted account deletion workflow has resolved ownership and restrictive references. Memberships and preferences: CASCADE on profile deletion. Ownership invariant must be enforced by workflow and deferred validation where appropriate, not just cascade.
- Organization members, invitations, requests, settings, AI policies: CASCADE on final organization purge, after blocking access. Organization creator, workflow actor and policy updater references: SET NULL on profile deletion.
- Invitation accepted_by, membership changed_by, request decided_by, platform settings updater, admin granted_by: SET NULL on profile deletion. Requester and admin principal references: CASCADE after trusted lifecycle checks.
- Audit actor and organization references: SET NULL; target identifiers and metadata subject to explicit retention/pseudonymization. Feedback submitter and announcement author: SET NULL or erase per approved retention policy.
- Soft state transitions (`revoked`, `suspended`, `deletion_pending`) preserve workflow history until bounded retention purge. Do not allow direct Auth account deletion to bypass ownership safeguards; restrict deletion to trusted workflow and account for provider-side administrative deletion as an operational risk.

## 9. Browser-local ER diagram

```mermaid
erDiagram
    WORKSPACES ||--o{ PROJECTS : contains
    PROJECTS ||--o{ DATASETS : contains
    DATASETS ||--o{ DATASET_VERSIONS : versions
    DATASET_VERSIONS ||--o{ VERSION_INPUTS : parent
    DATASET_VERSIONS ||--o{ VERSION_INPUTS : child
    DATASET_VERSIONS ||--o{ TRANSFORMATIONS : produces
    DATASET_VERSIONS ||--o{ DATASET_RELATIONSHIPS : left_side
    DATASET_VERSIONS ||--o{ DATASET_RELATIONSHIPS : right_side
    PROJECTS ||--o{ SAVED_QUERIES : contains
    SAVED_QUERIES ||--o{ QUERY_RUNS : executes
    PROJECTS ||--o{ CONVERSATIONS : contains
    CONVERSATIONS ||--o{ MESSAGES : contains
    QUERY_RUNS ||--o{ VISUALIZATIONS : grounds
    PROJECTS ||--o{ DASHBOARDS : contains
    DASHBOARDS ||--o{ DASHBOARD_WIDGETS : contains
    PROJECTS ||--o{ ML_EXPERIMENTS : contains
    ML_EXPERIMENTS ||--o{ ML_MODELS : trains
    ML_MODELS ||--o{ PREDICTIONS : produces
    PROJECTS ||--o{ REPORTS : contains
    PROJECTS ||--o{ ARTIFACTS : owns
```

All records belong to one user/workspace namespace. References cannot cross namespaces or projects unless explicitly imported/copied with authorization and new IDs. Relationships to source versions, artifacts and result references are also validated by repository services, even when omitted from diagram for readability.

## 10. Local data dictionary and indexing

Local types: UUID strings, ISO UTC timestamps, integer counts, JSON objects validated by versioned schemas, binary artifacts stored separately. Use stable IDs, never raw filenames as filesystem paths or SQL identifiers. Each persisted record inherits namespace and project where relevant; common fields `id`, `createdAt`, `updatedAt`, `schemaVersion`. Use compound keys/indexes only on IndexedDB-compatible scalar values. JSON arrays/objects are not compound index keys unless explicitly normalized.

Recommended physical structure: one Dexie database per user/workspace namespace, internal tables indexed by project and ID; a small separate non-sensitive registry maps namespace IDs to storage consent and format version. In encrypted mode registry contains only opaque IDs and minimum encryption metadata, no dataset names or analytical content. Personal workspace ID is generated locally or deterministically derived from user ID with separate type discriminator; organization workspace ID is cloud organization UUID. No cloud project records.

| Store / release | Fields beyond common fields | Primary indexes / relationships |
|---|---|---|
| workspaces R1 | userId, workspaceType, organizationId?, persistenceMode, protectionMode, lastOpenedAt | id; registry userId/workspaceId; one personal namespace per user |
| projects R1 | name, description?, archivedAt? | id; updatedAt |
| datasets R1 | projectId, name, sourceFormat, currentVersionId, originalVersionId, status | id; projectId; [projectId+updatedAt] |
| dataset_versions R1 | projectId, datasetId, versionNumber, artifactId?, recipeId?, contentHash, schema, rowCount?, decodedBytes?, status | id; unique [datasetId+versionNumber]; datasetId |
| version_inputs R1 | childVersionId, parentVersionId, ordinal | [childVersionId+ordinal]; parentVersionId |
| dataset_relationships R1 | projectId, leftVersionId, rightVersionId, keyPairs, joinType, cardinalityHint?, validationStats | id; projectId; leftVersionId; rightVersionId |
| transformations R1 | projectId, outputVersionId, operation, parameters, approvalTime, affectedCount?, engineVersion | id; unique outputVersionId; projectId |
| saved_queries R1 | projectId, title, sourceVersionIds, plan?, sql, parameterSchema, revision | id; projectId |
| query_runs R1 | projectId, queryId?, sourceVersionIds, sql, boundParameters, assumptions, resultArtifactId?, rowCount?, status, startedAt, finishedAt?, errorCode? | id; projectId; queryId; startedAt |
| conversations R1 | projectId, title, sourceVersionIds | id; projectId |
| messages R1 | conversationId, role, text, queryRunIds, providerId?, modelVersion?, ordinal | id; unique [conversationId+ordinal] |
| visualizations R1 | projectId, queryRunId, chartSpec, title, revision | id; projectId; queryRunId |
| dashboards R2 | projectId, title, layout, globalFilters, revision, templateId? | id; projectId |
| dashboard_widgets R2 | dashboardId, savedQueryId?, visualizationId?, sourceVersionIds, widgetType, config, filterBindings | id; dashboardId |
| reports R2 | projectId, title, sourceRunIds, dashboardId?, sourceVersionIds, templateVersion, contentArtifactId?, exportArtifactIds, status | id; projectId |
| ml_experiments R3 | projectId, sourceVersionId, taskType, targetColumnId?, featureColumnIds, splitSpec, preprocessingSpec, algorithm, hyperparameters, seed?, engineVersion, status, metrics | id; projectId; sourceVersionId |
| ml_models R3 | experimentId, modelArtifactId, formatVersion, inputSchema, fittedPreprocessingArtifactId?, metrics | id; experimentId |
| predictions R3 | projectId, modelId, inputVersionId, outputArtifactId, generatedAt, rowCount | id; projectId; modelId |
| artifacts R1+ | projectId, kind, storageBackend, relativePathOrBlobKey, byteLength, checksum, state, encryptionVersion?, mediaType | id; projectId; state |
| jobs R1+ | projectId, type, status, progress?, createdAt, finishedAt?, errorCode?, stagingArtifactIds | id; projectId; status |
| local_preferences R1 | locale override?, model selection?, consentVersion, limitsProfile | singleton id |

Temporary mode uses equivalent typed in-memory repositories; no analytical record is persisted until affirmative consent. Jobs in temporary mode stay in RAM. Never persist full errors if they may contain row values or SQL. Saved queries and results are intentionally sensitive local records; do not expose them in cloud logs. Local model-weight cache uses a separate store keyed by trusted model revision, not this schema.

## 11. Dataset schemas, lineage and analytical execution

Each dataset version has an ordered schema descriptor: `columnId`, `sourceHeader`, `displayName`, `physicalName`, `logicalType`, `nullable`, optional precision/scale, date/time semantics and parsing policy. Physical names are generated safe identifiers (e.g. `c_0001`), stable within a version, and never directly interpolate user headers into SQL. Preserve duplicate headers by assigning distinct IDs. Supported types include string, boolean, integer, decimal, floating, date, timestamp and explicitly handled JSON; ambiguous dates and numeric formats require user confirmation. Preserve leading zeros for identifier-like values. Use decimal arithmetic for monetary data when appropriate; do not silently coerce to binary float.

Source versions keep original bytes and parsed logical schema. Derived versions contain materialized artifacts or deterministic recipes referencing immutable inputs. Joins/unions can have multiple parent versions via version_inputs; transformations form a DAG, reject cycles. A result references exact source versions and engine/configuration versions. Undo/redo changes currentVersionId only; never overwrites original bytes. Deleting a referenced version must either be blocked or show an explicit dependency cascade preview; no silent invalidation of dashboards/reports.

DuckDB worker opens only the active authorized workspace/project and registers approved local artifacts with generated table names. It is an execution/cache layer, not the source of truth. Rebuild transient database from saved artifacts after restart. AI-generated plan is a validated typed structure compiled to allowlisted analytical SQL. Manual SQL uses parser/AST validation, runtime settings and worker isolation. Read-only SELECT is not by itself safe: block external I/O, arbitrary table functions, extension installation/loading, ATTACH/COPY/EXPORT, unsafe pragmas, multi-statement execution and unapproved functions. Enforce local table allowlist, bound query output and time; verify actual DuckDB-Wasm capability in R0. Transformations run through separate approved mutation workflow on derived versions.

## 12. Storage lifecycle and consistency

IndexedDB and OPFS do not share a transaction. Use an application-level commit protocol:

```mermaid
sequenceDiagram
    participant U as User
    participant W as Import worker
    participant F as OPFS or blob store
    participant M as Metadata repository
    U->>W: Select file and persistence consent
    W->>W: Validate size, decode limits, schema
    W->>F: Write staged artifact and checksum
    W->>M: Commit metadata and artifact pointer
    M-->>W: Committed
    W-->>U: Dataset ready
    Note over F,M: Startup reconciliation removes abandoned staging and detects missing artifacts
```

1. Estimate available quota, validate 50 MB input cap and decoded resource limits. Temporary mode bypasses persistent writes entirely.
2. Write to a unique staged artifact path, close/flush where supported, verify byte length/checksum. Avoid relying on unsupported atomic file rename.
3. Commit artifact pointer, dataset/version records and lineage in one IndexedDB transaction. Committed metadata is the visibility marker; staged path may become permanent by reference.
4. On failure delete staging best-effort; retain prior committed records. Reconciliation scans orphaned files, missing artifacts and incomplete jobs after restart. Missing committed bytes mark version unavailable; do not silently regenerate from different input.
5. Deletion marks metadata tombstone, cancels dependent jobs, removes bytes and finalizes metadata; retry incomplete deletion. Reference-count or graph-check shared artifacts before physical removal.

One heavy job per workspace initially; use cross-tab coordination (Web Locks where available or robust lease/fencing strategy) to prevent two tabs mutating a namespace concurrently. Use IndexedDB transactions and revisions for conflicting edits. On logout/switch cancel jobs, terminate workers, close connections, clear keys and active state. Saved data is retained only under consent; users can explicitly delete it. Browser storage eviction and OS/browser copies mean forensic erasure cannot be guaranteed.

## 13. Encryption and backup design (R2)

Protected persistence is a distinct storage adapter, not simply encrypting exported ZIPs. Use reviewed Web Crypto AES-GCM with unique nonce per key/message, random salt and calibrated PBKDF2-HMAC-SHA-256 (or reviewed memory-hard alternative). Version the KDF parameters, cipher suite and chunk format. Authenticate envelope metadata, chunk identity/order and total manifest; validate sizes and KDF bounds before allocation. No custom cryptography. Derive or wrap keys using a reviewed design; keep unlocked keys in memory and clear on lock/logout. No password recovery by platform.

Persist sensitive metadata as encrypted payloads as well as file bytes; only opaque routing/index information remains plaintext. Local names, column schemas, query text and conversation history must not leak via registry, cache or temporary files. Rebuild searchable indices in memory after unlock where needed. DuckDB persistent database/spill files are disabled in protected mode unless separately validated. Standard unencrypted persistence must be clearly labeled until protected mode passes review. XSS, compromised dependencies and unlocked sessions remain outside at-rest encryption protection.

### Backup manifest (logical fields)

| Field | Purpose |
|---|---|
| formatVersion / minReaderVersion | Compatibility gate |
| backupId / exportedAt | Archive provenance |
| workspaceType / includedProjectIds | Informational scope, never authority |
| entitySchemas | Version per serialized entity kind |
| entities | Records and reference graph |
| artifacts | Opaque archive path, kind, length, checksum, format |
| encryptionEnvelope? | Versioned KDF/cipher/chunk metadata |

Export selected workspace contents, including datasets, recipes, queries, dashboard specs and reports; ML artifacts in R3. Exclude tokens, credentials, API keys, platform role records and unrelated model caches. A checksum detects accidental corruption, not authenticity; authenticated encryption detects tampering when key is correct. Import only into an authorized target workspace; reject traversal paths, duplicate entries, excessive expansion, unknown executable artifacts and unsupported schemas. Preview conflicts, assign fresh IDs and remap every reference, stage all bytes, then commit metadata atomically. No imported membership, role or policy grants. Restore failure rolls back staged data. Optional password protection is a proposed design from SDA; exact cryptographic format remains a release gate.

## 14. Cloud/local synchronization, retention and deletion

Cloud authentication and membership revalidation occur before workspace entry and privileged actions. A revocation blocks future cloud actions; it cannot remotely erase locally retained data or prevent access outside the app. Offline use remains a conservative proposal: R1 requires online revalidation on entry/switch; bounded existing-session offline use only after revocation policy is approved. No cloud writes or external AI offline. Never treat a locally cached role as authoritative.

| Item | Proposed policy |
|---|---|
| Pending invitations | Expire after 7 days, proposed; purge resolved records after bounded retention |
| Membership requests | Retain resolved entries for 90 days, proposed |
| Audit metadata | 90 days, proposed; security/privacy review required |
| Local datasets/results | Temporary unless user opts in; retained until user deletes or browser evicts |
| Model cache | User-controlled deletion; independent of workspace |
| API keys | Session memory only; clear on logout/reload/workspace change |
| Account deletion | Revoke access, resolve ownership, purge/pseudonymize cloud metadata according to approved policy; local clear action per device |
| Backups | User-managed files; platform cannot recall exported copies |

Retention values are design proposals, not legal requirements. No automatic paid storage upgrades. Monitor free-tier database size, active users, function calls and email delivery. Bound audit and workflow record volume; rate-limit invites and requests; prefer indexed queries. If limits are exhausted, fail gracefully or disable affected writes while preserving existing local data. Do not assume automated cloud backups on free tier; document available recovery and perform controlled metadata-only exports where appropriate.

## 15. Migrations and release strategy

| Release | Cloud migration scope | Local schema scope |
|---|---|---|
| R0 feasibility | Test Auth, RLS helpers, SMTP, transaction locks, quotas | DuckDB safety, OPFS fallback, multi-file limits, model inference |
| R1 core | Profiles, organizations, memberships, invitations, requests, settings, AI policy foundation, platform admins/settings, audit, preferences | Workspace/project/dataset/version/lineage, cleaning, queries, conversations, charts, artifacts/jobs |
| R2 BI | Hybrid policy enforcement, optional feedback/announcements | Dashboards/widgets, reports, backup format, protected storage migration |
| R3 data science | No raw ML data tables in cloud | Experiments, model artifacts and predictions |

Use ordered SQL migrations in `supabase/migrations/` with review and repeatable local tests. Separate schema changes, seed data and privilege changes; no production credentials in seed scripts. Use additive changes before destructive migrations; validate backfills and rollback/recovery plan. Dexie schema versions are independent of cloud migration numbers and backup versions. Metadata upgrade in transaction; large artifact rewrite staged outside transaction with resumable markers. Do not drop prior encrypted data until verified migration commit. Unknown future backup formats fail safely. Synthetic seed datasets and users only; no real user information in fixtures.

Suggested repository locations:

```text
supabase/migrations/          # Cloud schema and authorization migrations
supabase/tests/               # RLS, workflow and constraint tests
src/lib/storage/              # IndexedDB/OPFS/memory adapters
src/lib/storage/migrations/   # Local schema upgrades
src/lib/analytics/            # DuckDB worker and safe query compiler
src/lib/workspaces/           # Namespace and authorization lifecycle
src/lib/backup/               # R2 archive and encryption implementation
docs/DATABASE_DESIGN.md       # This document
```

## 16. Acceptance criteria and validation plan

| Test | Expected outcome | PRD mapping |
|---|---|---|
| Unauthenticated access and guessed tenant UUID | No protected metadata returned | FR-01, FR-04, NFR-02 |
| Suspended account and revoked membership with existing token | Subsequent cloud authorization denied | FR-04, FR-05 |
| Analyst/viewer/admin privilege escalation | Unauthorized role/status mutations denied | FR-03, NFR-02 |
| Concurrent create/approve/invite near cap | No duplicate memberships or quota bypass | FR-02, FR-03 |
| Concurrent ownership transfers/removal | Exactly one active owner for active org | FR-02, FR-03 |
| Expired, replayed or wrong-email invitation | Rejected; no membership change | FR-03 |
| Platform admin without required MFA | Privileged action denied | FR-05 |
| Temporary import, analysis and logout | No intentional persistent analytical data; workers closed | FR-11, NFR-01/03 |
| Two users/tenants on same browser profile | No accidental cross-namespace retrieval through app | FR-04, FR-11 |
| Multi-file import, malformed compressed file, quota exhaustion | Bounded failure; original versions intact | FR-06–10, NFR-05/06 |
| Cancelled/failed OPFS write and simulated crash | Reconciliation restores consistent metadata or reports missing data | FR-10, NFR-05 |
| Join/union and undo/redo | Exact source lineage retained; original untouched | FR-08–10 |
| Unsafe SQL or external file/network read | Denied by validated runtime boundary | FR-14–16 |
| Network inspection in local mode | No analytical content leaves device | NFR-01 |
| External AI request | Preview approved minimized payload; no key persisted | FR-18 |
| Backup restore conflict or malicious archive | No partial commit; IDs remapped; permissions unaffected | FR-29 |
| Wrong password/tampered encrypted workspace | Safe rejection; no persistent plaintext | FR-30 |
| Schema migration interrupted | Old committed records recoverable or explicit safe failure | NFR-05/09 |
| ML reproducibility and artifact deletion | Versioned settings/metrics retained; dependencies handled | FR-24–26 |

Test with distinct authenticated principals across at least two organizations, including owner/admin/analyst/viewer and platform admin. Execute authorization tests using actual client roles, not just service-role sessions. Test on reference browsers and devices with synthetic datasets. Measure cloud query plans and storage usage rather than assume scale.

## 17. Open decisions and risks

| Issue | Resolution / gate |
|---|---|
| Free production email | Verify SMTP sender, delivery quotas, email/password verification and recovery before public R1 |
| Owner cardinality and admin delegation | Proposed exactly one owner; owner-only admin role changes; confirm during implementation review |
| Quotas and retention | Exact numeric limits and retention periods require testing/privacy review |
| Offline access | Define revalidation/revocation window; default to online entry |
| Browser memory and storage | Benchmark 50 MB inputs, joins, decoded data, storage fallback and multi-tab behavior |
| Local encryption | Review authenticated format, password derivation, metadata leakage and migration before R2 |
| External AI | Verify provider CORS, key handling, privacy and allowed outbound context before R2 |
| SQL safety | Validate parser allowlist and real worker/runtime egress controls before R1 |
| Provider terms | Verify free-tier conditions and licenses at deployment; no automatic paid upgrades |

## 18. References and next deliverable

Internal baselines: DataPilot AI PRD v1.0 and System Design Architecture v1.0. Technical references for implementation validation (not a claim of live verification):

- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Auth: https://supabase.com/docs/guides/auth
- PostgreSQL constraints: https://www.postgresql.org/docs/current/ddl-constraints.html
- Dexie: https://dexie.org/docs/Tutorial/Design
- OPFS: https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system
- DuckDB-Wasm: https://duckdb.org/docs/stable/clients/wasm/overview
- Web Crypto: https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API

Next document: API Design and Internal Module Interfaces, including authenticated cloud operations, request/response contracts, errors, idempotency, and local worker interfaces. This database design is a specification only: no SQL migrations, database provisioning, code execution or security testing have been performed.
