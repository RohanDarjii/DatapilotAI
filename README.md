# DataPilot AI

**Turn your data into decisions.** DataPilot AI is a planned, privacy-first web application for importing and cleaning datasets, asking analytical questions, running SQL, building visualizations and dashboards, and eventually training local statistical and machine-learning models. Individuals and organizations use authenticated workspaces while analytical data stays on the user's device by default.

**Current status:** The repository contains a responsive landing page based on the DataPilot AI Google Stitch reference, plus static workspace and disabled authentication previews. The landing page's sales examples are synthetic and precomputed; switching examples does not run analytics. Authentication, datasets, analytics, AI, database migrations, and cloud services have not been implemented or provisioned.

## Product and architecture

The application is a modular monolith in one repository with three execution boundaries:

| Boundary | Proposed responsibility |
| --- | --- |
| Cloudflare Pages | Serve the Next.js static export, public pages, application shell, and static assets. |
| Supabase | Authenticate users and protect organization, membership, policy, and minimal audit metadata with PostgreSQL RLS and guarded operations. |
| User's browser | Parse local files, store consented workspaces, run DuckDB-Wasm queries and local AI, render charts, and create exports. |

The cloud control plane does not store raw datasets, analytical results, prompts, reports, or trained models. Organization members have separate local copies; membership does not automatically share files. Optional external AI is planned for R2 and requires a supported provider, organization permission, and explicit approval of the exact minimized outbound context. There is no automatic paid AI fallback.

## Proposed technology stack

| Area | Candidate choices | Timing |
| --- | --- | --- |
| Frontend | Next.js static export, React, TypeScript, Tailwind CSS, accessible shadcn/ui primitives | R0/R1 |
| Cloud control plane | Supabase Auth, PostgreSQL RLS, guarded RPCs, narrowly scoped Edge Functions | R0/R1 |
| Local analytics | DuckDB-Wasm, Web Workers, Apache Arrow where useful | R0/R1 |
| Local storage | In-memory temporary mode; IndexedDB/Dexie and OPFS adapter after consent | R1 |
| Local AI | WebLLM/WebGPU with a benchmarked, compatible model artifact; deterministic manual fallback | R0/R1 |
| UI tools | ECharts; lazy-loaded SQL editor; Zustand for small transient UI state; Zod for trust-boundary validation | R1 |
| Later features | Dashboard layout, report/PDF/PPTX export, protected backups, statistical and ML libraries | R2/R3 |
| Verification | Vitest, Playwright, Supabase RLS tests, browser privacy/security tests, device benchmarks | Each relevant phase |

The scaffold installs Next.js, React, Tailwind, self-hosted Manrope and Inter fonts, lint/format tools, and basic test tooling. The remaining packages are candidates, not installed or compatibility-approved versions. Exact packages, model artifacts, licenses, and browser limits must pass R0 feasibility checks before adoption. The deployment target has no Next.js runtime server, so authenticated work will use the browser and Supabase rather than Server Actions or runtime Next.js routes.

## Local setup

Use Node.js **22.15.0** (recorded in `.node-version`) and npm. From the repository root:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. The `/app/` page is a public placeholder and exposes no projects or analytical tools; the functional workspace will require authentication in R1. `/login/`, `/register/`, and `/forgot-password/` contain disabled previews and send no credentials.

The UI uses CSS design tokens for the approved midnight navy, indigo, periwinkle, and ice-white palette. Manrope is used for display typography and Inter for interface text. The language and theme selectors are local UI preferences; they do not represent a cloud account setting. The English/German dictionaries cover the current foundation, with landing-specific copy owned by the marketing feature. The landing page follows Stitch project `projects/6114897738600384584`, screen `node_12863197901593603558`, without bundling its CDN scripts or claiming that planned features are live.

No environment variables are needed to view the scaffold. Before a future Supabase integration, copy `.env.example` to `.env.local` and supply only the public Supabase URL and publishable key. `.env.local` is ignored by Git. `src/platform/config/public-env.ts` validates those values when the future adapter loads them. Never put service-role keys, SMTP secrets, auth tokens, or user AI keys in `NEXT_PUBLIC_*` variables.

## Validation and static output

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test:unit
npm run test:e2e
npm run build
```

`npm run validate` runs lint, type checking, unit tests, and the production build. The end-to-end smoke test uses installed Google Chrome locally; CI installs Playwright Chromium. `npm run build` writes the static site to `out/`. For a local check of the exported files, serve that directory with any static file server, for example:

```bash
python3 -m http.server 3000 --directory out
```

Cloudflare Pages should use the **Next.js (Static HTML Export)** preset, build command `npm run build`, and output directory `out`. `trailingSlash` produces directory-style routes such as `/app/index.html`. `public/_headers` supplies foundational security headers. Its inline-script/style CSP allowances support the current static Next.js bootstrap; tighten and verify the policy before introducing sensitive workspace features or new network origins. No Cloudflare or Supabase project has been configured by this scaffold.

## Development objectives

- Keep mandatory infrastructure spending at **€0** using free hosting and control-plane tiers, existing devices, and browser-local compute. Do not enable billing or automatic paid upgrades. Free-tier limits and availability are release gates, not guarantees.
- Preserve raw source files and reproducible transformation lineage. Analytical numbers come from deterministic execution; AI proposes validated plans and explains verified results.
- Support personal and multiple organization workspaces with server-enforced metadata isolation. Default to temporary sessions; ask before saving analytical content locally.
- Deliver accessible English and German UI, safe exports, visible assumptions and data provenance, and non-AI fallback when WebGPU is unavailable.
- Release in phases. Validate static export, production email delivery, RLS, safe SQL, browser file limits, model distribution, and licenses before public R1.

## Scope and documentation

The [PRD](docs/DataPilot_AI_PRD_v1.0.md) defines functional scope and acceptance criteria. The other specifications cover [system boundaries](docs/DataPilot_AI_SYSTEM_DESIGN_v1.0.md), [cloud and local data](docs/DataPilot_AI_DATABASE_DESIGN_v1.0.md), [APIs and module interfaces](docs/DataPilot_AI_API_DESIGN_v1.0.md), [AI orchestration](docs/DataPilot_AI_AI_ARCHITECTURE_v1.0.md), and [security and privacy](docs/DataPilot_AI_SECURITY_ARCHITECTURE_v1.0.md). See [PLANS.md](PLANS.md) for phase dependencies and approval gates and [AGENTS.md](AGENTS.md) for development rules.

Initial releases exclude shared cloud datasets, live database connectors, real-time collaboration, arbitrary code execution, scheduled background analytics, and remote wipe of exported or browser-stored files. Public email/password login requires a production-capable free SMTP path; until one is verified, only controlled feasibility testing can proceed. Saved R1 browser workspaces are not application-encrypted; protected persistence and portable encrypted backups are R2 work.
