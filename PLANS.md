# DataPilot AI implementation roadmap

**Status:** Planning baseline. No phase is implemented or approved for execution by this file. Implement one phase at a time, review its evidence, and obtain approval at the checkpoints below. The [PRD](docs/DataPilot_AI_PRD_v1.0.md) remains authoritative for functional acceptance.

## Standing constraints

- Keep mandatory infrastructure spending at €0. Do not enable billing, automatic upgrades, paid platform AI, or cloud dataset storage.
- Use a Next.js static export on Cloudflare Pages, Supabase for identity and tenant metadata, and browser-local analytics. Do not add a dedicated application or inference server without a documented, approved design change.
- Raw user datasets and row-level analytical data never leave the browser. R2 external AI is optional, user-funded, and limited to exact, reviewed, minimized context with current policy approval.
- Keep each release behind its security, privacy, correctness, accessibility, and performance gates. Record measurements and failures; proposed targets in the specifications are not measured results.
- Before adding a major dependency, provider, storage backend, or architectural layer, document the reason, alternatives, cost/security impact, and compatibility evidence and request approval.

## Phase map

| Phase | Depends on | Work and deliverables | Acceptance evidence | Approval checkpoint |
| --- | --- | --- | --- | --- |
| **R0 — feasibility** | Approved planning baseline | Minimal static-export and browser/control-plane probes; test auth callbacks, RLS/RPC, free SMTP, DuckDB safety, four file formats and 50 MB target, model artifacts, asset distribution, licenses, browsers, and cost limits. | Reproducible findings, supported-browser/device matrix, measured resource caps, confirmed free production email path or explicit public-launch block, safe SQL decision, model decision, and no known architecture blocker. | Review evidence and approve the tested R1 design, exact core dependencies, and any documented scope adjustment. |
| **R1 — core** | R0 gates and approved R1 design | Identity, personal/organization workspaces, privileged administration foundation, local projects, imports, profiling, joins, cleaning/versioning, restricted manual SQL, validated local AI, charts, demo data, CSV/XLSX exports, EN/DE UI. | PRD FR-01–17, FR-19, and initial FR-28 pass; tenant isolation, original-data integrity, numerical accuracy, local-mode egress, safe SQL, static export, accessible flows, and graceful failure tests pass. | Review security and product acceptance before public R1 or R2 work. Public email/password launch remains blocked until production SMTP works. |
| **R2 — BI, portability, protected storage** | Accepted R1; provider and cryptographic design reviews | Optional supported external AI, dashboards and templates, grounded reports, PDF/JSON/PPTX/PNG exports, complete workspace backup/restore, password-protected persistence and backups. | PRD FR-18, FR-20–23, FR-27–30 pass; outbound consent and exact payload tests, encryption review, tamper/wrong-password tests, backup round-trip, and report/value consistency pass. | Approve provider adapters and encrypted format before release; review R2 evidence before R3. |
| **R3 — data science** | Accepted R2; algorithm and resource review | Six local statistical/ML categories, reproducible preprocessing/training, evaluation, predictions, exports, and model artifact backup support. | PRD FR-24–26 pass; reference metrics, leakage prevention, chronological splits, reproducibility, cancellation, limits, and prediction labeling pass. | Review R3 safety and product evidence before release. |

## R0 priorities and decisions

R0 is the first implementation phase. Keep probes small and synthetic; they exist to settle design risks before a broad scaffold or public deployment.

1. **Static deployment:** Prove `output: 'export'`, fixed authenticated route shells, OAuth/verification callbacks, Cloudflare Pages headers/CSP, worker loading, and the actual build output. Check the per-asset limit before choosing a WASM/model distribution path.
2. **Identity and cloud authorization:** Prove email/password and Google flows in controlled tests, live account/membership checks, real-role RLS, private workflow tables, guarded RPCs, owner concurrency invariant, and admin MFA. Verify a production-capable free SMTP arrangement for public email verification and recovery; a manual invitation link does not replace it.
3. **Local data and SQL:** Benchmark CSV, XLSX, JSON, and Parquet with representative 50 MB inputs and expanded-data limits. Prove temporary mode does not intentionally persist analytical content. Verify DuckDB-Wasm read-only policy, external-access restrictions, worker egress, cancellation, and recovery after partial writes.
4. **Local AI:** Verify WebGPU fallback, an exact compatible model artifact and license, download origin/integrity, memory and latency, EN/DE planning accuracy, and the deterministic plan-to-SQL path. Narrow the supported question set if the model misses gates; do not add a paid fallback.
5. **Operations and cost:** Confirm current free-tier quotas, pause/backup behavior, safe preview environments, synthetic fixtures, secret handling, and a metadata-only recovery procedure.

R0 decisions are recorded in the architecture documents before R1 implementation. A failed gate blocks the affected public feature until a documented design adjustment is approved; it does not authorize a silent workaround.

## R1 implementation order within the phase

Complete these as reviewable vertical milestones, while retaining the PRD's full R1 exit criteria:

1. **Foundation:** static app shell, login/verification/recovery, workspace lifecycle, control-plane migrations/RLS/RPC, platform-admin foundation, local namespace and consent state.
2. **Deterministic data path:** synthetic CSV import → schema confirmation → local DuckDB query → verified result and provenance → chart → safe CSV export. Add persistence staging/recovery and workspace epoch handling.
3. **Coverage:** XLSX/JSON/Parquet, profiling, joins/unions, calculated columns, immutable cleaning/undo, manual restricted SQL, XLSX export, demo datasets, and EN/DE UI.
4. **AI and release:** model manager, typed analyst plans, clarification, evidence-linked narratives, adversarial bilingual evaluation, browser/device and accessibility matrix, direct tenant/security tests, and public-launch review.

R1 workspace entry and switching require online authorization. Organization members do not share local datasets automatically. The viewer role can consume manually shared reports when the R2 report journey is implemented. R1 persistence is opt-in and explicitly labeled unencrypted; temporary mode is the default.

## Verification and release practice

- Run only the checks relevant to the changed boundary during development, then the full applicable release suite at each gate: lint/types, unit and integration, static build, browser journeys, RLS with actual client roles, network privacy, adversarial SQL/files/model output, accessibility, and measured performance.
- Use synthetic datasets and distinct principals in at least two organizations. Compare analytical results with independently computed golden outputs. Track model accuracy on answerable cases separately from clarifications and abstentions.
- Keep cloud migrations additive where possible and test them before deployment. Version local storage and backups independently, and rehearse interruption, quota exhaustion, rollback, and recovery.
- Record phase results, remaining risks, exact dependency/model versions and licenses, and the approval decision before starting the next phase. Do not claim encryption, data isolation, numerical accuracy, or free production availability without the corresponding evidence.
