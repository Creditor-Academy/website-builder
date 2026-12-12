# Athena Web Studio: setup and delivery workflow

> Summarised from the product owner's project documents (Dec 2026). Public repo: only non-sensitive product information is included. If code and this doc disagree, ask the PM.

## Local setup

> Derived from the repo's own files (README, package.json, lockfiles, env example, config, CI). Env vars are listed by NAME only: never commit values or paste them into prompts. "(verify)" = inferred, not confirmed by running it.

**Stack:** React 18 + TypeScript + Vite 5 (SWC), Tailwind 3, shadcn/ui, Zustand, Vitest.

**Prerequisites:** Node.js 18+ and npm 9+ (README); build verified on Node 24.

**Clone and install**
```bash
git clone https://github.com/Creditor-Academy/website-builder.git && cd website-builder
npm ci
cp .env.example .env.local
```

**Environment variables (names only)**
- `VITE_API_BASE_URL`: base URL of the Web Studio backend API, e.g. http://localhost:5000/api/v1. **If unset the app falls back to a built-in default API**, so set it for local work
- `VITE_SITE_HOST`: host used for generated sites
- `PEXELS_API_KEY`: stock-photo key used only by the dev proxy (server-side, not shipped to the browser)
- `VITE_GTM_ID`: public analytics container id; **the production build fails at the prerender step without it** (seen when verifying)

**Services:** The Web Studio backend API (private companion service) on port 5000.

**Migrations and seed data:** None.

**Run in dev:** `npm run dev` (port 8080).

**Build, test, lint:** `npm run build` (vite build then `scripts/prerender.mjs`; needs `VITE_GTM_ID`), `npm run build:dev`, `npm test` (`vitest run`), `npm run lint`, `npm run preview`. `npm run check:pexels` reads `.env.local`.

**Default ports:** Dev 8080; backend 5000.

**Depends on / used by:** Web Studio backend API.

**Common pitfalls**
- Unset `VITE_API_BASE_URL` silently targets a hosted API.
- `nginx.conf` and `docs/nginx-live-server-seo.md` describe static hosting rules (real 404s, trailing-slash redirects).
- Do not commit `.env.local` or paste keys into prompts.


## Delivery workflow: coding → QA → PR → merge

1. Every change starts from a sprint task ID; write a short brief at `docs/ai-tasks/<TASK-CODE>.md` (template in `docs/ai-tasks/TEMPLATE.md`).
2. Work on a branch; never push directly to the default branch.
3. QA: one PR per bug or task, with a screenshot or recording and a preview/retest link; the fix counts only after the retest passes.
4. PR: a reviewer who is not the author; build green. No self-merges.
5. Merge: Team Lead reviews, PM merges. AI tools never merge.

Never put secrets or `.env` contents in code, prompts, docs or PRs.

## Regression checklist (every release)

All 9 templates: create, edit, publish, form submit, inbox, delete, custom domain; at 3 widths (mobile, tablet, desktop). Releases after launch are weekly, with a backup taken first and a rollback plan.
