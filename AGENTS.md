# DataPilot AI development guidelines

## Purpose and authority

DataPilot AI is a local-first, authenticated analytics application. Work in this repository must preserve the €0 mandatory infrastructure objective, the modular monolith, Next.js static export, Supabase control plane, and browser-local analytics. This file guides development; it does not authorize implementation by itself.

Read the relevant specifications before changing a feature:

| Document | Authority and focus |
| --- | --- |
| [PRD](docs/DataPilot_AI_PRD_v1.0.md) | Product scope, release mapping, and acceptance criteria; authoritative for functional requirements. |
| [System Design](docs/DataPilot_AI_SYSTEM_DESIGN_v1.0.md) | Runtime boundaries, modules, workflows, and deployment. |
| [Database Design](docs/DataPilot_AI_DATABASE_DESIGN_v1.0.md) | Cloud and local entities, RLS, lineage, and migrations. |
| [API Design](docs/DataPilot_AI_API_DESIGN_v1.0.md) | Cloud operations and browser-local contracts. |
| [AI Architecture](docs/DataPilot_AI_AI_ARCHITECTURE_v1.0.md) | Model evaluation, typed planning, validation, and grounding. |
| [Security Architecture](docs/DataPilot_AI_SECURITY_ARCHITECTURE_v1.0.md) | Trust boundaries, privacy, threats, and release gates. |
| [Implementation plan](PLANS.md) | Phase order, dependencies, and approval checkpoints. |

When specifications disagree, preserve the PRD's confirmed product scope and raise the conflict before changing architecture or acceptance criteria. Record approved design changes in the relevant documentation before implementing them. Do not silently substitute a new provider, storage location, authentication model, or deployment target.

## Approved architecture decisions

- Keep one repository and a modular monolith. Cloudflare Pages serves a statically exported Next.js application. Supabase Auth, PostgreSQL, RLS, guarded RPCs, and narrowly scoped Edge Functions form the cloud control plane. Browser workers perform import, SQL, local AI, visualization, and later ML.
- Store only identity, organization, policy, and minimal audit metadata in Supabase. Raw files, dataset names and schemas, SQL, prompts, results, reports, trained models, and backups remain on the device unless a later, explicitly approved outbound flow permits minimized context.
- Organization membership does not share local analytical data. Each member's local organization workspace is private to that user's browser. Manual report sharing is an R2 journey; the viewer role does not grant access to another member's files.
- R1 defaults to a temporary analytical session. Saving a local workspace requires consent and a clear statement that R1 persistence is not application-encrypted. Protected persistence is an R2 gate.
- R1 checks cloud authorization when opening or switching workspaces. Offline continuation is deferred. Public email/password launch waits for a verified production-capable free SMTP path.
- An active organization has exactly one owner. Only the owner appoints or removes admins. Release only SQL and natural-language question classes that pass their safety and accuracy gates.

## Module and runtime boundaries

- `src/app` should compose fixed, statically exportable routes. Do not depend on Next.js Server Actions, runtime API routes, request-time cookies, SSR, middleware/proxy, or unknown dynamic route IDs. Browser APIs must run only in browser-safe code.
- Feature modules own their UI, domain workflow, validation, and focused tests. Shared design primitives and cross-boundary contracts belong in `src/shared`. Reusable infrastructure adapters belong in `src/platform`. Engines and workers must not import React UI.
- The browser client may read narrowly exposed, RLS-protected cloud projections. Use guarded, transactional RPCs for membership and ownership changes. Use Edge Functions only for operations that genuinely require server secrets or Auth administration. Each callable backend operation independently authorizes its caller.
- Keep cloud, local worker, and backup contracts versioned. Every local job carries a workspace/project context, job ID, and workspace epoch. Cancel or discard stale work on logout, lock, account change, and workspace/project switch.
- Keep DuckDB-Wasm as an execution layer, not the source of truth. Preserve original bytes and immutable dataset versions; record lineage, assumptions, engine versions, and result provenance. Transformations require preview and user approval.

## Coding and dependency conventions

- Use strict TypeScript and small, explicit interfaces. Validate untrusted network responses, worker messages, imported files, model output, and backups at runtime. Keep wire/database fields `snake_case`; map them once to local `camelCase` types.
- Compile AI proposals from typed, allowlisted plans. Resolve identifiers from a trusted catalog and bind values. Do not execute model-produced SQL, JavaScript, or HTML. Treat cells, column labels, files, and provider responses as untrusted data.
- Preserve decimal, 64-bit integer, null, date, timezone, and unit semantics. Do not silently convert money to floating point, combine currencies, or present sampled results as exact.
- Prefer feature-owned components. Put only genuinely reusable accessible controls in the shared UI layer. Support English and German strings, locale formatting, keyboard navigation, and table alternatives for charts.
- Add a dependency only when a phase needs it and after checking runtime compatibility, browser support, license, bundle/asset size, maintenance, and security. Pin tested versions with one lockfile. Obtain approval before major dependencies, new cloud services, architectural changes, or a change to the €0 cost model. Avoid speculative abstractions and duplicate parsing/state libraries.

## Privacy and security rules

- Never upload raw user datasets or row-level analytical data to a cloud service. Never add analytical-content telemetry. Optional R2 external AI may send only the exact minimized context the user previews and explicitly approves, subject to current organization policy; no automatic fallback or hidden payload.
- Never commit, bundle, log, export, or expose service-role/secret keys, SMTP credentials, auth tokens, user AI keys, passwords, or encryption keys. Supabase URL and publishable client key are public build configuration, not privileged secrets. User AI keys stay in volatile session memory and are cleared on lock, logout, switch, and reload.
- Enforce tenant authorization in PostgreSQL with narrow grants and RLS. Keep sensitive workflow tables private. Do not trust UI guards, client-supplied actor IDs, editable JWT metadata, or a service-role key as authorization. Platform-admin actions require live authorization, MFA, and audit.
- Manual SQL requires a tested dialect-aware restricted subset, engine restrictions, resource budgets, and verified network isolation. Fail closed if these cannot be demonstrated. Block external reads, unsafe extensions, multiple statements, and mutations.
- Bound input bytes, decoded size, rows, columns, nesting, memory, query work, and output. Handle cancellation, partial writes, quota exhaustion, and storage eviction without silently damaging committed versions. Treat backup archives as hostile and validate before restore.
- Configure and verify Cloudflare response headers and CSP, including worker behavior. Do not describe standard browser persistence as encrypted or promise remote wipe, full offline operation, or guaranteed free-tier availability.

## Testing and development workflow

1. Implement one phase at a time according to [PLANS.md](PLANS.md). Start with an evidence-producing vertical slice; do not scaffold later releases prematurely.
2. Before a change, identify the relevant PRD requirement, trust boundary, and acceptance test. Ask for approval before major architecture, dependency, provider, or release-scope changes.
3. After implementation, run relevant type, lint, unit, integration, browser, security, static-export, and performance checks for the changed boundary. Do not claim a gate passed without evidence. Use synthetic fixtures, never private user data.
4. Test cloud authorization through actual anonymous and authenticated roles across at least two organizations, including direct REST/RPC/Edge attempts. Test local privacy with browser network inspection and stale worker responses after switching workspaces.
5. Keep migrations ordered and reviewable. Test RLS and transaction invariants before deployment. Keep local schema and backup versions independent of cloud migration numbers. Do not test destructive migrations against production.
6. Report what changed, why, tests run and results, unresolved risks, and the next approval checkpoint. Stop at the requested scope.

Do not initialize the application, install dependencies, provision services, deploy, commit, or push merely because these guidelines exist. Follow the user's current authorization for each task.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
