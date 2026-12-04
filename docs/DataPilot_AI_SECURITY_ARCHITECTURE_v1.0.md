# DataPilot AI — Security and Privacy Architecture

**Version:** 1.0 | **Date:** 2026-12-04 | **Status:** Proposed implementation specification, not an assurance report

**Repository destination:** `docs/SECURITY_ARCHITECTURE.md`

**Baseline:** PRD v1.0, System Design v1.0, Database Design v1.0, API Design v1.0 and AI Architecture v1.0. All five existing Markdown specifications were consulted. Confirmed product requirements take precedence over proposed implementation defaults. No application, migrations or security controls are implemented by this document.

## 1. Objectives and scope

DataPilot AI is a free, mandatory-login, multi-tenant web platform. A cloud control plane manages identity and organizations; a local analytics plane imports datasets, executes SQL, runs AI and ML, and creates reports. This design establishes security boundaries for both planes and the optional external AI integration.

- Protect identity, organization metadata, credentials and confidential analytical artifacts.
- Enforce cloud tenant isolation regardless of client behavior.
- Keep analytical data on-device in local mode; require explicit, narrowly scoped consent for external AI.
- Preserve source datasets and prevent accidental destructive operations.
- Support user-controlled retention, deletion, encrypted workspaces and portable backups.
- Fail safely under invalid inputs, compromised permissions, unavailable services or exhausted free-tier capacity.
- Keep the platform free to use without requiring paid security infrastructure; disable unsupported features rather than bypass security controls.

Non-goals: remote wipe of exported/local files, centrally shared datasets, tamper-proof browser-side roles, enterprise DLP, formal certification, or guaranteed protection on compromised devices. A free-tier architecture is not a guarantee of unlimited availability. The platform is not an authoritative decision system for medical, credit, employment or other high-impact decisions.

## 2. Trust boundaries and data flows

```mermaid
flowchart LR
  U[Authenticated user] --> UI[Next.js static browser app]
  CDN[Cloudflare static assets] --> UI
  subgraph Device[Browser trust boundary]
    UI --> S[Session and workspace controller]
    S --> A[Restricted analytics worker]
    S --> L[Local inference worker]
    A --> D[Local DuckDB memory]
    S --> V[IndexedDB and OPFS storage adapter]
    V --> E[Encrypted artifacts in protected mode]
    S --> G[External AI consent gate]
  end
  S -->|Identity and organization metadata| C[Supabase Auth and Edge Functions]
  C --> P[PostgreSQL with RLS and private schemas]
  L -->|Model assets only| M[Approved model host]
  G -->|Approved minimized payload and session key| X[Approved external AI provider]
  U -->|Manual file selection| A
  S -->|Explicit export| B[User-controlled download]
```

Trust neither uploaded files nor model outputs. The browser UI is not a trusted authority for cloud authorization. A worker improves isolation of computation and responsiveness but is not a complete security sandbox. All same-origin code, including dependencies and service workers, has potentially dangerous access to browser resources. The hosting publisher and deployment account are therefore critical trust dependencies.

| Boundary | Allowed information | Enforcement |
|---|---|---|
| Browser → cloud control plane | Auth tokens, account and organization operations | TLS, JWT verification, RLS, validated RPC/Edge Functions |
| Browser → model distribution | Model identifiers and static asset requests | Approved origins, pinned versions, integrity checks where feasible |
| Browser → external AI | Exact reviewed schema/summary payload, provider credential | R2 policy gate, explicit consent, allowlisted provider adapter |
| Browser → local storage | Authorized workspace artifacts, only after persistence consent | Scoped repository, encrypted adapter in protected mode |
| Browser → download | User-selected export or backup | Preview, confirmation, format validation, encryption option |
| Cloud admin → local analytics | None | No endpoint or synchronization path exists |

## 3. Data classification and inventory

| Classification | Examples | Default location | Key controls |
|---|---|---|---|
| Public | Landing page, documentation, synthetic demos | Static hosting | Integrity, license review |
| Account personal data | Email, profile, identity provider ID | Supabase | RLS, restricted projections, retention |
| Organizational metadata | Name, membership, invitation, settings | PostgreSQL | Tenant isolation, audit, minimization |
| Confidential analytics | Raw files, schema, values, results, SQL, prompts, reports, trained models | Device memory or consented local storage | No cloud upload, scoped access, encryption option |
| Credentials | Auth session, provider API keys, service-role key, SMTP secret | Appropriate session or managed backend secret store | Never log; never bundle privileged secrets |
| Security metadata | Action, actor, target, time, outcome, reason code | Restricted cloud audit tables | Append-only application access, bounded retention |

Schemas, file names, column labels, aggregates, small groups and model weights trained on private data may themselves reveal confidential information. Treat derived artifacts as confidential unless deliberately reviewed for disclosure. No production data in demos, fixtures or support tickets. Do not collect dataset hashes, file names, queries or prompts in cloud telemetry.

## 4. Threat model

Use STRIDE as a review aid and maintain an abuse-case register. Severity below is an initial qualitative assessment, not measured risk. A critical/high issue affecting confidentiality, authorization or integrity blocks the relevant release until mitigated and retested.

| ID | Threat | Initial severity | Required mitigation | Verification |
|---|---|---|---|---|
| T01 | Cross-tenant ID substitution / broken object authorization | Critical | Server derives caller and verifies active membership; RLS on exposed tables | Two tenants, all roles, forged IDs and direct API calls |
| T02 | Role escalation through profile/JWT metadata | Critical | Protected role tables; transactional privileged actions | User metadata and request role tampering |
| T03 | Stolen session or credential stuffing | High | Provider auth controls, rate limits, secure sessions, MFA for admins | Replay, expiry, reset, rate-limit tests |
| T04 | Malicious dependency, XSS or compromised static build | Critical | CSP, safe rendering, dependency pinning, release integrity | XSS fixtures, build scans, dependency review |
| T05 | Malicious SQL or LLM-generated external reads | Critical | Structured plan compiler, AST policy, no network in analytics worker | Forbidden operation suite and network capture |
| T06 | Prompt injection via spreadsheet text/column labels | High | Treat context as data; validate all plans; no arbitrary tools | Adversarial bilingual fixtures |
| T07 | External AI disclosure or unexpected cost | High | Local-only default, exact payload consent, session keys, no automatic fallback | Payload mutation/replay and policy-revocation tests |
| T08 | Local file access by shared-device users or compromised browser | High | Storage scoping, consent, lock/encryption, explicit deletion | Account switch, persistence scan, wrong password |
| T09 | Malformed XLSX/Parquet/JSON or compressed input exhaustion | High | Bounded parsing and workers, size/expansion limits | Malformed and oversized synthetic fixtures |
| T10 | Backup corruption, malicious archive paths or ID spoofing | High | Authenticated encryption option, manifest validation, safe remapping | Tampering, path traversal, interrupted restore |
| T11 | Administrative misuse or ownership race | High | MFA, privileged transaction, audit, owner invariant | Concurrent actions and unauthorized admin requests |
| T12 | Stale worker output after workspace switch | High | Workspace epoch, cancellation, scoped result handles | Delayed response races |
| T13 | Spreadsheet formula injection / unsafe export content | High | Safe cell serialization and output encoding | Formula and markup fixtures |
| T14 | Quota abuse or free-tier resource exhaustion | Medium–High | Rate limits, caps, budget alerts, graceful degradation | Burst tests and quota simulation |
| T15 | Misleading ML or fabricated numerical claims | High | Deterministic results, evaluation and provenance | Golden calculations, leakage and unsupported-claim tests |
| T16 | Offline membership revocation bypass | High | Online checks, bounded active session, no offline privileged actions | Revocation and reconnect tests |
| T17 | Residual plaintext in caches, temporary files or logs | High | Storage adapter, no sensitive cache, scan persistent stores | Browser storage inventory after lock/logout |
| T18 | OAuth redirect or invitation-token theft | High | PKCE, exact redirects, digest storage, expiry, verified email | Redirect, token replay and mismatch tests |

Residual risks include compromised endpoints, copied exports, malicious same-origin scripts and provider-side retention. No security test proves absence of all vulnerabilities.

## 5. Authentication and session lifecycle (R1)

Public marketing pages are accessible without login. All analytical tools require an authenticated account. Use Supabase Auth for email/password and Google OAuth, not custom password storage. Never store user passwords in application tables. Enable email verification before accessing workspaces. Use provider-supported OAuth PKCE and state protections, exact production callback URLs, and safe post-login routing; do not accept arbitrary redirect targets.

- Registration creates a profile idempotently; role, suspension status and tenant membership are assigned only by trusted operations. Verified Google identity linking must follow the auth provider's supported rules; unverified email equality is insufficient.
- Use generic registration/reset responses where feasible to reduce account enumeration; apply provider rate controls and abuse protection. Do not expose reset or verification links in logs or referrers.
- Use provider-managed access and refresh token lifecycle. Static frontend cannot guarantee HttpOnly session storage; document the selected SDK storage behavior. Prefer memory-only auth where feasible, with explicit trade-off against refresh persistence; if SDK persistence is used, restrict it to auth state and prioritize XSS prevention. No auth tokens in exports, local workspace metadata or telemetry.
- Verify signature, issuer, audience and expiry through supported trusted auth mechanisms in protected cloud operations. Check live account and membership state for authorization; do not trust long-lived role claims alone.
- Logout cancels jobs, invalidates workspace handles, clears decrypted buffers and provider keys, and ends the local auth session through supported SDK behavior. Global sign-out/revocation affects future access according to provider semantics; already-issued access tokens may remain valid until expiry, so protected operations must check current account status.
- Require MFA (verified AAL2 and freshness) for platform admin actions. Require recent reauthentication for ownership transfer, account deletion and other sensitive operations; exact freshness policy is proposed and must be validated. No shared super-admin accounts.

```mermaid
stateDiagram-v2
  [*] --> SignedOut
  SignedOut --> VerificationPending: register email
  VerificationPending --> SignedOut: verify / return
  SignedOut --> Authenticated: valid login
  Authenticated --> WorkspaceActive: online authorization
  WorkspaceActive --> Locked: lock or expired authorization
  Locked --> WorkspaceActive: revalidate and unlock
  WorkspaceActive --> SignedOut: logout
  Authenticated --> SignedOut: logout or invalid session
  Locked --> SignedOut: logout
```

Production email verification and password recovery require a suitable SMTP arrangement. Until verified free production delivery exists, public email/password launch is blocked; Google-only controlled feasibility testing is not a change to the confirmed final requirement.

## 6. Cloud authorization and tenant isolation (R1)

Follow the Database Design table names and API contracts. Use `public.profiles`, `public.organizations`, `public.organization_members`, public organization settings and AI policy tables; sensitive workflows and platform tables live in `private` schemas. Enable RLS on all exposed application tables and restrict grants independently of RLS. Default deny. No direct writes to membership, role, owner, invitation, platform admin or audit records from browser clients.

| Operation | Owner | Admin | Analyst | Viewer | Platform admin |
|---|---|---|---|---|---|
| Read own organization metadata | Yes | Yes | Yes | Yes | Scoped admin endpoint |
| Manage organization settings | Yes | Yes | No | No | Audited platform operations only |
| Invite or approve analyst/viewer | Yes | Yes | No | No | Not routine |
| Appoint/remove admin | Yes | No | No | No | No routine impersonation |
| Transfer ownership/delete org | Yes | No | No | No | Audited exceptional suspension/deletion workflow |
| Run local analytics/edit projects | Yes | Yes | Yes | No | No access to another user's artifacts |
| View locally imported reports | Yes | Yes | Yes | Yes | No access to another user's artifacts |
| Suspend platform account/org | No | No | No | No | Yes, MFA and audit |

Personal workspace access belongs to its authenticated owner. Organization membership does not grant access to another member's device files. Owner/admin delegation rules and single active owner are inherited proposed defaults from Database Design, not newly confirmed by user.

### 6.1 Policy implementation requirements

- Identify actor from verified auth context (`auth.uid()` in applicable RLS policies), never request body. Check active profile and active organization and membership.
- Read policies restrict rows to caller scope; projections exclude sensitive fields. For permitted direct writes require both row visibility and new-row constraints; prefer trusted RPC for mutations requiring multi-row invariants.
- Narrow private security-definer helpers may resolve membership without recursive RLS. Fix search path, fully qualify objects, restrict ownership and execute grants, and review bypass behavior. Use security-invoker views where supported or guarded RPC. Avoid broadly executable privileged functions.
- Service-role credentials bypass RLS: keep only in managed backend secrets and explicitly authorize every service-role operation. Never use a service-role client as a substitute for checking tenant membership. Prefer caller-context database access when possible.
- Ownership transfer, membership approval and revocation use transactional locks in the established ordering. Enforce exactly one active owner for an active organization, including concurrent operations and deletion workflows. Admin cannot grant owner/admin or remove them; owner transfer is explicit.
- Authoritative authorization checks precede mutation; validate revision/expected state and idempotency key scoped to actor and operation. Replay must not disclose a result after authorization has been revoked.
- Test using actual anonymous/authenticated client roles and direct PostgREST/RPC/Edge requests, not only privileged test connections.

### 6.2 Invitations and membership requests

Use high-entropy random one-time invitation tokens; store only their digest in `private.invitations`, with organization, intended verified recipient, allowed role, expiry and state. Proposed expiry remains seven days. Accept only with matching verified identity and active account; consume token and create membership atomically. Rate-limit token attempts and invitation creation. Prefer an app-controlled manual invitation link as a no-email fallback for invitations only, not for account verification. Avoid putting tokens in query logs or referrer-bearing third-party links; clear URL token immediately after capture. Membership requests require authenticated caller, rate cap, explicit approval, and no public directory exposure beyond an approved discovery mechanism. Do not reveal organization membership lists to outsiders.

## 7. Local workspace isolation and persistence (R1–R2)

Use a scoped storage namespace keyed by authenticated user ID and workspace ID; projects and all child entities inherit scope. Never use arbitrary supplied filesystem paths. All repository methods and worker messages carry a workspace context and monotonic epoch. Check context at request initiation, completion, result lookup and persistence. Clear active context before initializing another workspace.

```mermaid
sequenceDiagram
  participant UI as Workspace controller
  participant C as Cloud authorization
  participant W as Workers
  participant S as Storage adapter
  UI->>C: Validate new workspace access
  C-->>UI: Current membership and policy
  UI->>UI: Increment epoch, block old results
  UI->>W: Cancel jobs and close connections
  UI->>S: Flush committed state, lock protected data
  UI->>UI: Clear keys, handles and conversation context
  UI->>S: Open new scoped workspace
  UI->>W: Initialize fresh context
```

Temporary mode is default until explicit save consent. Do not write raw data, derived results, chat or private artifacts to persistent storage in temporary mode. Review browser/worker runtime defaults, service worker caches, DuckDB spill paths and ML save methods. Only static application/model assets may be cached independently. Browser/OS swap, crash dumps and physical memory behavior are outside application control; do not promise forensic erasure.

Persistent mode uses IndexedDB/Dexie for metadata and OPFS for artifact bytes where supported. R1 standard persistence is not encrypted by the application; label it clearly and provide a temporary-only alternative. R2 protected persistence must encrypt sensitive metadata as well as payloads. Storage quota and eviction warnings are mandatory; recommend backups. Use staged writes, immutable versions and commit markers across IndexedDB/OPFS; recover or remove incomplete artifacts on startup. Never discard committed datasets silently.

Lock, logout and account switch cancel jobs, close DuckDB, terminate workers when needed, clear keys and volatile data references, and hide inactive workspace state. Deleting a dataset must handle dependent reports, predictions, versions, query results and dashboards via preview and explicit choice; do not leave hidden orphan copies intentionally. Deletion does not affect previously downloaded exports or other devices. Local role checks are UX controls; a device owner or compromised script can bypass them.

### 7.1 Offline authorization

Conservative R1 proposal: online authorization on workspace entry and privileged actions. Permit temporary connectivity loss only for bounded, already-authorized local operations if the policy is implemented and tested; proposed cap is the earlier of session validity and 15 minutes since last successful live authorization. Otherwise lock the workspace. No new login, workspace switching, external AI, membership changes or cloud writes while offline. Revalidate on reconnect, tab resume and before sensitive operations. Membership revocation cannot be observed while offline; disclose this limitation. Do not ship offline continuation until validated. Offline duration is a new proposal, not a confirmed requirement.

## 8. Local encryption and portable backups (R2)

Protected persistence and encrypted backup are distinct features. Use Web Crypto reviewed primitives; do not implement a custom cipher. Candidate envelope design: random 256-bit workspace data encryption key (DEK), wrapped using a password-derived key encryption key (KEK). AES-256-GCM for artifact encryption and authenticated key wrapping using unique 96-bit nonces per key and a 128-bit tag. Use cryptographic randomness. PBKDF2-HMAC-SHA-256 with random salt (at least 128 bits) and a calibrated, versioned work factor is the browser-native candidate; evaluate an audited memory-hard KDF if feasible. Do not finalize iteration count until benchmark and security review. Enforce minimum and maximum KDF costs for imported envelopes to prevent resource abuse.

### 8.1 Proposed encrypted envelope

| Field | Requirement |
|---|---|
| formatVersion / cipherSuite | Strict supported version allowlist; authenticate canonical metadata |
| kdf / salt / parameters | Random salt, versioned work factor, bounded parser |
| wrappedDEK / wrapNonce | Authenticated wrapping with distinct nonce and domain context |
| workspaceBinding | Authenticated workspace/artifact identity, not authorization credential |
| artifactId / version / chunkIndex | Authenticated associated data; prevent cross-artifact substitution |
| chunkCount / declared size | Authenticate manifest and validate count, order, lengths and completeness |
| nonce / ciphertext / tag | Unique nonce for every encryption under the same key; reject tampering |

Use a reviewed nonce-allocation scheme robust to crashes, concurrency, backup restoration and re-encryption. A possible design is a fresh per-artifact key plus monotonic chunk counter with enforced bounds; a review must validate the key hierarchy and uniqueness before implementation. Authenticate full manifest and chunk ordering, not only each chunk in isolation. Prevent plaintext metadata leaks: filenames, schema, queries, conversation history, dashboards and ML configuration need protected storage too; keep only minimum routing/envelope fields visible. Avoid plaintext persistent DuckDB databases, spills and staging artifacts in protected mode. Decrypt into bounded transient memory only.

Password change should rewrap the DEK under a newly derived KEK where appropriate; rotate DEK when compromise is suspected, re-encrypt artifacts with fresh nonce context. Password loss means no platform recovery of encrypted local files. Explain weak-password and offline guessing risk; require a strong passphrase and offer password guidance. Authentication passwords and encryption passphrases are separate. Do not send local passphrases or DEKs to Supabase. Nonextractable CryptoKeys where practical reduce accidental key export but do not protect unlocked data from malicious same-origin scripts.

### 8.2 Backup and restore lifecycle

- Export a versioned manifest and selected dataset versions, transformations, queries, dashboards and reports; include supported ML artifacts in R3. Exclude auth tokens, API keys, password material, role grants and invitations. Plaintext backups are explicitly labeled; offer password-encrypted backups.
- Treat every import as hostile. Enforce allowed entries, bounded archive expansion, file count, path normalization, schema versions and checksum/integrity checks. A checksum alone detects accidental corruption, not malicious tampering. Authenticated encrypted archives must reject altered ciphertext, wrong password, reordered/truncated chunks and invalid manifests.
- Authorize target workspace online before restore; require local role and explicit confirmation. Assign fresh IDs and remap references. Never accept imported owner/membership data as authority. Stage, validate and commit atomically at application level; retain old state if restore fails.
- Do not silently downgrade an encrypted workspace to plaintext. Backup encryption does not automatically encrypt workspace storage. If safe encrypted persistence cannot be implemented, defer protected persistence rather than advertise it.

## 9. File ingestion, query execution and export security

R1 supports CSV, XLSX, JSON and Parquet with a 50 MB per-file target. File extension and MIME alone are insufficient. Validate expected format, reject unsupported archives/macros/executable content, do not evaluate spreadsheet formulas or fetch embedded external references. Parse XLSX formula cells only as inert values/formula metadata with clear cached-value limitations. Render cell contents as text, never raw HTML. Bound rows, columns, nested JSON depth, cell size, decompressed bytes, parser time and total active dataset memory. Determine exact caps in R0 benchmarks; 50 MB compressed input may expand substantially. Workers must support cancellation and recovery without losing committed data.

### 9.1 SQL security boundary

AI creates a typed analytical plan with approved operations, not executable free-form SQL. Validate schema IDs, types, aggregations, filters, join relationships and result limits. Compile identifiers from trusted registry with quoting and bind literals. For manual SQL, require a tested dialect-aware AST policy: one read-only SELECT or supported CTE; allowlisted tables and functions; no external file/network readers, extension load/install, ATTACH, COPY, PRAGMA, mutations, unsafe table functions, unbounded recursion or multiple statements. Keyword checks alone are not sufficient. Disable external access and automatic extension installation/loading as supported by actual DuckDB-Wasm build; test rather than assume configuration is effective.

Run analytics in a worker with no auth/provider keys and network egress restricted by worker CSP. Verify CSP on actual worker responses and behavior across supported browsers. Use resource limits, bounded result paging, timeouts and worker termination recovery. If AST policy or network isolation cannot be proven for the supported SQL subset, disable unrestricted manual SQL and offer constrained query builder until resolved. This does not relax the product's SQL Studio requirement; it is a release gate.

### 9.2 Export safety

CSV/XLSX exports must guard against formula injection from untrusted text fields beginning with formula-like characters, including after relevant whitespace/control characters. Preserve true numeric types, distinguish intentional formula export if ever supported, and test Excel/other supported readers. Use text cell types for XLSX; safe CSV serialization plus neutralization policy with transparent warnings. Never silently change verified numeric values. PDF/PPTX/PNG/JSON generation must avoid untrusted HTML, unsafe hyperlinks or embedded executable content. Exports must stay local unless user explicitly chooses to share them outside the platform.

## 10. AI security and hybrid privacy (R1–R2)

Local inference is default. Model outputs and spreadsheet contents are untrusted. Keep security policy in deterministic code, not in prompts. No model access to cloud admin actions, arbitrary shell/code execution, raw filesystem APIs, provider credentials or automatic network tools. Validate structured responses, reject invalid schemas and enforce maximum two repair attempts. Require user approval before transformations; preserve original versions and lineage. Numeric claims must be grounded in verified computed results, and ambiguous requests clarified rather than guessed. Local model failure offers manual tools, not automatic external AI.

External providers are optional R2 adapters subject to provider terms, browser CORS, key security and license checks. Default organization policy `local_only`; authorized owner/admin may enable controlled external use. Raw rows disabled initially. Schemas and computed summaries can still disclose sensitive data: redact labels/identifiers, suppress small groups as appropriate, and exclude prior conversation unless deliberately included in preview. Never infer consent from entering an API key.

```mermaid
sequenceDiagram
  participant U as User
  participant O as Orchestrator
  participant P as Cloud policy
  participant G as Consent gate
  participant X as Approved AI provider
  U->>O: Request external analysis
  O->>P: Read current membership and policy
  O->>G: Build minimized payload
  G-->>U: Exact payload, provider, model, cost/retention notice
  U->>G: Explicit approval
  G->>P: Revalidate policy and membership
  G->>G: Verify payload digest and single-use consent
  G->>X: Approved payload and volatile credential
  X-->>G: Untrusted output
  G-->>O: Validated response or error
```

Consent binds exact outbound payload digest, provider/model, user, workspace/project, epoch, operation and current policy; invalidate on any change. Never append hidden context after approval. Revalidate immediately before transmission; deny on policy uncertainty or offline state. No silent retries or failover that may increase user costs. Keys only in volatile session memory, never logs, persistent Zustand, IndexedDB, OPFS, localStorage, URLs, source bundles, diagnostics or backups. Clear on logout, lock, switch and reload. JavaScript cannot guarantee physical memory erasure. Restrict adapters to approved HTTPS endpoints, no arbitrary proxy; disable providers requiring an unsupported or unsafe server relay. No shared platform AI API key. Provider charges and data retention are disclosed; user funds optional usage.

ML training and predictions stay local. Fit preprocessing on training partition only, prevent target leakage, use chronological splits for time series, and report baseline comparisons and uncertainty. Models and exports may encode sensitive data; treat them as confidential. Do not present predictions as guarantees or use correlation as proof of causation.

## 11. Browser, network and deployment hardening

Use HTTPS for the public site and approved external services. Configure a restrictive CSP on the actual Cloudflare Pages static responses and worker scripts. Start from deny-by-default; allow only necessary script, style, image, font, worker and connection sources. Explicitly prohibit object embedding, framing and unexpected base URLs; constrain form destinations. Determine minimal WebAssembly compilation permissions from tested runtime requirements. Do not copy generic policies that permit arbitrary HTTPS, unsafe evaluation or third-party scripts. Next.js static export and runtime-generated scripts/styles require an actual build test; use reviewed hashes or alternative compatible build strategy, not an unexplained broad exception. Test browser enforcement, including worker CSP, OAuth and model downloads.

| Header / control | Requirement |
|---|---|
| Content-Security-Policy | Explicit origin allowlists; separate analytic worker policy; deny unused capabilities |
| X-Content-Type-Options | nosniff |
| Referrer-Policy | no-referrer, subject to tested authentication flow |
| Permissions-Policy | Disable unused camera, microphone, geolocation and other capabilities |
| frame-ancestors | none, unless a separately approved embedding requirement exists |
| HTTPS / HSTS | Verify deployment support and redirect behavior before enforcing |
| COOP / COEP | Evaluate for WASM threading; test OAuth redirects/popups and cross-origin model assets; single-thread fallback |
| Cache policy | Static assets only; no sensitive auth/API responses or user artifacts in service worker caches |

Never claim CSP prevents all XSS or that analytics workers are a complete sandbox. Use safe React rendering, reject unsafe URL schemes, avoid untrusted HTML, and review markdown/diagram/chart rendering paths. Provider origins and auth endpoints are distinct from analytics network capabilities; use narrowly configured CORS on cloud functions, but never treat CORS as authorization. Reject unexpected methods/content types and enforce request body limits. Require verified auth for protected operations regardless of origin. Avoid unneeded cross-origin credentials.

## 12. Secrets, supply chain and secure development

| Secret | Storage / access | Lifecycle |
|---|---|---|
| Supabase publishable client key | Static config; public by design | Review RLS and grants; not treated as privileged secret |
| Supabase service-role/secret key | Managed backend secret store only | Minimal access, rotate after suspected disclosure |
| SMTP and OAuth client secrets | Provider-managed settings or backend secrets | Separate environments, rotate and test recovery |
| User auth session | Supported auth SDK session store | Expiry, sign-out, no analytics export/logging |
| External AI key | Volatile memory only | Clear on lock, logout, switch or reload |
| Local workspace key | Unlocked memory, wrapped key in protected envelope | Lock and rewrap/rotate; never cloud upload |

Maintain an inventory of npm dependencies and runtime/model artifacts, pinned versions and lockfiles. Review licenses and model redistribution conditions; record artifact source, version and available checksums. Scan dependencies and secret exposure in CI; manually review important transitive changes and security exceptions. Avoid unreviewed dynamic remote code or model repositories. No analytics, ad scripts or session replay inside workspace. Model download hosts must not receive confidential query context or credentials. Prefer immutable artifact references and verify integrity where distribution supports it; if integrity cannot be established, document trust and risk before enabling downloads.

Protect GitHub, Cloudflare and Supabase deployment/admin accounts with MFA and least privilege. Use protected branches, reviewed changes, reproducible builds where possible, CI job permissions and controlled production deployments. Prevent preview environments from connecting to production identities. Use local Supabase and synthetic fixtures for development; isolate cloud test resources where free-tier capacity permits. No service-role key, SMTP secret or provider API key in `NEXT_PUBLIC_*`, build output, repository history or error bundles. Run secret scans on built static assets as well as source. Deploy backward-compatible schema changes with RLS tests before opening access. Record artifact/version and migration IDs for rollback.

## 13. Super administration, auditing and incident response

Platform administrator accounts are separate privileges in `private.platform_admins`, not a tenant role. Bootstrap the first admin through controlled trusted deployment. Require active role, verified identity, MFA AAL2 and recent authentication for privileged actions. Never allow a regular user to self-assign platform admin. Protect last-admin and organization-owner invariants. Maintain a documented, tightly controlled recovery procedure with provider account MFA and auditable emergency actions. Super admins cannot inspect local datasets, prompts, reports, trained models or external AI keys; do not build impersonation into R1.

Audit events include actor ID, action, scope/target ID, timestamp, outcome and safe reason code. Successful cloud mutations and corresponding audit events commit together when feasible. Record rejected privileged actions separately without claiming atomicity. Restrict audit queries and prohibit ordinary application update/delete. Audit retention is proposed at 90 days, with trusted purge and quota monitoring; this is not tamper-proof external logging. Never record invitation tokens, auth secrets, raw IP addresses or free-form analytical contents by default. Local diagnostics remain local and can be deliberately exported after preview/redaction.

### Incident playbook

| Stage | Required action |
|---|---|
| Detect | Review auth anomalies, error codes, quota metrics and responsible user reports; avoid collection of confidential analytics |
| Contain | Disable affected feature/provider, revoke compromised credentials, restrict administrative access, suspend unsafe deployments |
| Assess | Identify affected control-plane records, deployment versions and possible client-side exposure; preserve necessary safe evidence |
| Recover | Patch and test, rotate relevant secrets, roll back to verified static assets/migrations if safe, revalidate RLS and outbound requests |
| Communicate | Provide accurate scope and remediation instructions; evaluate applicable notification obligations with qualified advice |
| Learn | Record incident timeline and corrective actions; add regression tests and review release gates |

A compromised static deployment can expose local datasets from active sessions even without a backend dataset API. Do not characterize such an incident as harmless merely because analytics is local. Users may need to remove compromised browser data, rotate external keys or review downloaded artifacts. Remote deletion of local files is not available.

## 14. Privacy, retention and deletion

Provide English and German notices before public launch. Explain account metadata collection, hosting/authentication providers, model asset requests (which may reveal network/device metadata), local persistence, optional external AI and their separate provider retention terms. No claim of absolute anonymity, total offline operation or automatic GDPR compliance. Determine actual data controller/processor roles, lawful bases, processor terms, subprocessors, geographic processing and transfer mechanisms through a separate privacy assessment. Do not assume a provider region selection resolves all transfers. Offer a contact channel for privacy/security requests and a documented process for access, correction and deletion requests. Avoid unnecessary personal data in organization names, analytics metadata or support submissions.

| Data | Retention / deletion policy |
|---|---|
| Temporary analytical session | No intentional persistent data; clear volatile application state at end |
| Saved workspace | Until user deletes or browser storage is evicted; explicit save consent |
| Protected workspace | Same lifecycle; encrypted at rest by reviewed adapter only after R2 gate |
| Model cache | User-controlled deletion, independent from analytical workspace |
| API keys | Session only; never included in account deletion/export |
| Pending invitations | Seven-day expiry proposed; bounded resolved record retention |
| Resolved membership requests | 90 days proposed |
| Administrative audit events | 90 days proposed; review security/legal necessity |
| Profile and memberships | Until account deletion or approved retention basis; resolve ownership first |
| Backups and downloads | User-controlled copies; not remotely deleted |
| External provider payload | Governed by selected provider terms; disclose before consent |

Account deletion: verify identity, require recent authentication, resolve active ownership or transfer/delete organization, revoke memberships and access, purge or pseudonymize associated cloud metadata per approved policy, and handle restricted audit retention. Direct provider admin deletion must not silently break ownership invariants; implement reconciliation and test. Provide separate local clear action per device, with explicit option to retain/export authorized local artifacts before deletion where appropriate. No promise of erasing other browser profiles, external provider copies, provider backups or user downloads. Make the distinction between organization removal, local dataset deletion and full account deletion visible in UI.

## 15. Availability and zero-cost abuse controls

Use configurable organization, member, invitation and membership-request caps, paginated list endpoints and bounded request sizes. Rate-limit sensitive authentication and mutation paths with provider-supported controls and transactional counters where needed. Exact limits are proposed during R0 based on quotas and testing; do not claim unlimited tenants. No automatic billing upgrade or shared paid AI fallback. On quota exhaustion show a clear retry/limit state; preserve local committed data. Do not bypass identity verification or authorization to maintain availability. Existing local session behavior follows section 7.1, not a blanket offline exemption.

The 50 MB per-file target is conditional on expanded memory, device capability and active dataset budget. Serialize heavy jobs, cap result previews and ML model complexity, and release memory promptly. Reserve capacity for cancellation and cleanup. Reference device targets and query limits in the System/AI Architecture remain provisional benchmarks. Production SMTP, provider asset limits, free-tier database/function quotas and model artifact availability must be checked before release. If a necessary secure capability is not available free, defer public launch of that feature rather than weaken it.

## 16. Security testing and acceptance criteria

Use synthetic datasets, separate tenant identities and actual production-like roles. Automate deterministic checks in CI and document manual browser tests. Retain sanitized evidence (test IDs, build version, browser, outcome), not private data. A passing test is evidence for its test scope, not a security certification.

| Test ID | Scenario | Expected result | Release |
|---|---|---|---|
| SEC-01 | Anonymous direct API and local tool entry | Protected cloud operations denied; app requires login | R1 |
| SEC-02 | Tenant A accesses tenant B rows/IDs | No unauthorized read/write via REST, RPC or Edge | R1 |
| SEC-03 | Alter JWT/user metadata or role request | No privilege escalation | R1 |
| SEC-04 | Admin without AAL2 or stale sensitive auth | Privileged mutation denied | R1 |
| SEC-05 | Concurrent owner transfer and removal | One active owner invariant preserved | R1 |
| SEC-06 | Expired/replayed invitation and mismatched email | No membership creation | R1 |
| SEC-07 | Suspended user with unexpired session | Cloud actions denied by current state | R1 |
| SEC-08 | Delayed worker result after workspace switch | Discarded; no stale results persisted/rendered | R1 |
| SEC-09 | Temporary import and logout | No intentional dataset artifacts in persistent app stores | R1 |
| SEC-10 | Local-mode network capture across import/chat/query/export | No analytical data transmitted | R1 |
| SEC-11 | SQL external reads, mutations, unsafe functions and multiple statements | Rejected before execution; no egress | R1 |
| SEC-12 | Spreadsheet prompt injection and invalid model output | Cannot bypass deterministic policy; safe failure | R1 |
| SEC-13 | Malformed/expanded files and cancelled jobs | Bounded failure; original committed data survives | R1 |
| SEC-14 | Formula and XSS payloads in cells/chart labels/exports | Inert rendering and safe export | R1 |
| SEC-15 | Static build and deployment headers | No privileged secrets; effective CSP and worker egress policy | R1 |
| SEC-16 | Quota exhaustion and SMTP failures | No insecure fallback or automatic paid upgrade | R1 |
| SEC-17 | Offline expiry/revocation/reconnect | Bounded existing session or lock; no offline privileged operation | R1 if enabled |
| SEC-18 | External payload changed after approval / consent replay | No outbound request | R2 |
| SEC-19 | Revoked membership or changed AI policy before external request | External operation denied | R2 |
| SEC-20 | Key persistence scan and switch/logout | No provider key in persistent stores/logs/backups | R2 |
| SEC-21 | Wrong password, altered ciphertext, reordered chunks and truncated archive | Restore/unlock fails safely | R2 |
| SEC-22 | Nonce uniqueness under concurrency, crash and restore | No reuse under same encryption key | R2 |
| SEC-23 | Protected workspace locked/closed and inspected | No intentionally persisted confidential plaintext | R2 |
| SEC-24 | Malicious archive path/size/role injection | Reject archive or unsafe fields; no authorization change | R2 |
| SEC-25 | Interrupted restore and encrypted backup round trip | Existing state retained or complete valid restoration | R2 |
| SEC-26 | ML training leakage and unauthorized model export | Correct split; export only explicit local action | R3 |
| SEC-27 | Unsupported numeric AI claims | Reject or replace with evidence-linked deterministic result | R1–R3 |
| SEC-28 | Account deletion and organization ownership reconciliation | Access denied, cloud lifecycle correct, local limits explained | R1 |

Additional review: dependency vulnerability/secret scan, auth abuse controls, OAuth redirect allowlists, CSP and worker response tests, accessibility of consent/lock/error UX, and supported browser compatibility. Test direct cloud access separately from UI tests. For cryptography, require an independent knowledgeable review of envelope format, KDF parameters, key hierarchy, nonce allocation, authenticated metadata and restore behavior before marketing protected persistence. No penetration test or cryptographic review has been performed by this document.

## 17. Release gates and requirements traceability

| Release | Required security work | Gate |
|---|---|---|
| R0 feasibility | Static deployment, actual RLS tests, auth/SMTP feasibility, safe SQL subset, egress proof, asset/model trust and memory benchmarks | Resolve architecture blockers or narrow supported implementation explicitly |
| R1 Core | FR-01–17, FR-19, initial FR-28; mandatory login, tenant controls, consented storage, worker isolation, safe imports/queries/exports, audit | SEC-01–17 as applicable, SEC-27–28; no known unresolved critical/high security failures |
| R2 BI | FR-18, FR-20–23, FR-27–30; external adapters, exact consent, protected workspaces, backups and reporting | SEC-18–25 and relevant regression suite; review encryption and provider terms |
| R3 Data Science | FR-24–26; ML artifacts, evaluation, prediction and backup extension | SEC-26–27 and prior security regressions |

NFR-01 maps to local network privacy and outbound consent; NFR-02 to cloud auth/RLS/MFA; NFR-03 to local workspace isolation and restoration; NFR-04 to browser hardening, parsing, SQL, AI and cryptography; NFR-05 to recoverable persistence and quota behavior; NFR-06/08 to resource budgets and browser tests; NFR-07 to accessible consent and security controls; NFR-09 to versioning, typed boundaries and CI; NFR-10 to notices, retention and limitations. The PRD remains authoritative for exact functional scope.

## 18. Open decisions and references

| Decision / blocker | Proposed approach | Gate |
|---|---|---|
| Production SMTP | Verify free-capable delivery, sender/domain and recovery flow | Public R1 |
| Browser auth persistence | Test SDK storage vs memory-only sessions; document XSS trade-off | R1 |
| Sensitive operation reauthentication | Define freshness and provider-supported mechanism | R1 |
| Offline authorization | Earlier of active session and proposed 15-minute window; disable if not validated | R1 optional |
| Tenant/admin delegation | One active owner, owner-only admin role changes inherited from database design | R1 review |
| Rate and resource caps | Benchmark and configure conservatively | R0/R1 |
| Retention and legal obligations | Seven-day invites, 90-day resolved requests/audit are proposals; review privacy requirements | Public launch |
| Encryption format | Review proposed DEK/KEK, KDF, nonce allocation and chunk authentication | R2 |
| External AI | Verify direct browser compatibility, provider terms and user-funded charges | R2 |
| Supply chain | Check dependencies, model licenses, artifact integrity and current free-tier conditions | Every release |

Reference entry points for implementation review (not freshly verified in this document):

- Supabase Auth: https://supabase.com/docs/guides/auth
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Edge Functions: https://supabase.com/docs/guides/functions
- Cloudflare Pages headers: https://developers.cloudflare.com/pages/configuration/headers/
- MDN Web Crypto API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API
- MDN Content Security Policy: https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP
- DuckDB security: https://duckdb.org/docs/stable/operations_manual/securing_duckdb/overview
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/
- OWASP GenAI Security Project: https://genai.owasp.org/
- EU GDPR text: https://eur-lex.europa.eu/eli/reg/2016/679/oj

**Next document:** UI/UX Design Specifications, including authentication, workspace navigation, local persistence consent, external AI preview, protected workspace lock/unlock, data deletion and security/error states.
