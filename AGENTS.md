# AGENTS.md — Athena Web Studio (Frontend)

> This file provides context for AI coding assistants (Antigravity, Gemini, Copilot, Cursor, etc.)
> working on the Frontend repository. Read this before making any changes.

---

## Project Overview

**Product:** Athena Web Studio — A multi-tenant SaaS website builder platform
**Stage:** Alpha — core editor and dashboard functional.
**Focus Area:** Frontend development (React + Vite + TypeScript + Tailwind CSS)

Athena Web Studio lets institutions (universities, colleges) and individuals build, publish, and manage professional websites without code. This repository contains the Frontend Single Page Application (SPA).

---

## Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| **Framework** | React 18+ | Strict Mode enabled |
| **Build Tool** | Vite | Fast HMR and optimized builds |
| **Language** | TypeScript 5+ | Strict typing enforced |
| **Styling** | Tailwind CSS | Utility-first CSS framework |
| **Routing** | React Router | Client-side routing |

---

## Repository Structure

```
website-builder/ (Frontend Root)
├── public/                  # Static public assets
├── src/                     # Application source code
│   ├── assets/              # Images, icons, local fonts
│   ├── components/          # Reusable UI components
│   ├── hooks/               # Custom React hooks
│   ├── layouts/             # Page layouts (e.g., Dashboard Layout)
│   ├── pages/               # Route components (Dashboard, Editor, Login)
│   ├── services/            # API client calls (Axios/Fetch wrappers)
│   ├── store/               # Global state management
│   ├── types/               # TypeScript interfaces and types
│   ├── utils/               # Helper functions
│   ├── App.tsx              # Root component
│   └── main.tsx             # Application entry point
├── .env.example             # Environment variable template
├── package.json             # Frontend dependencies
├── tailwind.config.ts       # Tailwind CSS configuration
├── tsconfig.json            # TypeScript configuration
└── vite.config.ts           # Vite configuration
```

---

## Architecture Patterns

### Component Architecture
1.  **Small & Reusable:** Break complex UIs down into small, reusable React components.
2.  **Tailwind CSS:** Use Tailwind for all styling. Avoid creating custom CSS files unless absolutely necessary for complex animations or overrides.
3.  **Strict Typing:** Ensure all props and state variables have explicit TypeScript interfaces. Avoid using `any`.

### API Integration
*   The frontend communicates with a separate Node.js API backend.
*   The API base URL is configured via the `VITE_API_BASE_URL` environment variable.
*   Authentication tokens (JWT) are handled via `httpOnly` cookies managed by the backend, meaning the frontend does not manually attach Bearer tokens to requests.

### Environment Variables
Environment variables must be prefixed with `VITE_` to be exposed to the React application.
```env
VITE_API_BASE_URL=/api/v1
VITE_SITE_HOST=https://webstudio.lmsathena.com
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

---

## Common Gotchas

1.  **Cookie-based Auth:** Because auth is cookie-based, ensure that your Axios/Fetch clients are configured to send credentials (`withCredentials: true` or `credentials: 'include'`).
2.  **Tailwind Classes:** When dynamically constructing Tailwind classes, ensure the full class string is present in the code so the PurgeCSS engine doesn't strip it out during build.
3.  **Vite Asset Imports:** Import images and SVGs using ESM imports (`import logo from './assets/logo.svg'`) rather than referencing relative public paths, to ensure Vite bundles them correctly.

---

## Quick Start

```bash
npm install        # Install dependencies
npm run dev        # Start local development server
npm run build      # Build for production
```

## AI tools trial (Sprint 4): add-on rules

### Product context
**Athena Web Studio – front end.** Multi-tenant no-code website builder: visual editor, templates, pages and sections, asset library, forms and messages, publishing to subdomains or custom domains (README, AGENTS.md).

Users: Institutions (universities, colleges) and individuals building websites; institution admins; super admins.

Key features: Visual drag-and-drop / component editor; Templates and site defaults; Asset library, forms and form submissions; Publish to subdomain or custom domain with SSL.

Connects to: Backend: the Web Studio backend service (separate repo); Payments for plans via the shared payment provider.

Current focus: QA fixes on sign-in, login messages and loading/retry states; Editor fixes: headings, asset replacement, alt text, toasts, label accessibility, onboarding tour; Retest and go / no-go for V1 and V2.

Do not: Public repo: no internal URLs, emails, keys or customer data. Never show a silent failure: show a clear retry message on network errors. Default alt text must not be the generic word 'Image'.

Full context: `docs/product/overview.md`. Vision, features and setup: `docs/product/` (vision.md, features.md, setup.md; pending).

Stack: React 18 + Vite 5 + TypeScript 5, Tailwind CSS 3, Zustand, TanStack Query, Zod 4, vitest.

Layout:
- `src/builder`, `src/features`, `src/components`, `src/pages`, `src/store`, `src/services`, `src/api`, `src/hooks`, `src/test`
- Existing: `AGENTS.md`, `.gemini/STYLE_GUIDE.md`, `.agents/rules/graphify.md`, `.agents/workflows/graphify.md`, `.github/chatmodes/`

Commands:
- Install: `npm ci`
- Dev: `npm run dev`
- Test: `npm test` (vitest run)
- Lint: `npm run lint`
- Build: `npm run build` (vite build + prerender)

Repo notes:
- PUBLIC repository: keep internal details, keys and customer data out of code and prompts.
- `.agents/rules/graphify.md` has no YAML frontmatter, so Antigravity silently ignores it. Add `trigger: always_on` or move it into AGENTS.md.
- An `AGENTS.md` already exists: append the trial section instead of replacing it.

<!-- product-docs:start -->
## Product documents (what we are building)

Athena Web Studio (Website Builder): multi-tenant no-code website builder, one of the seven Athena products. V1 + V2 is the product (no V3); later joins the shared Athena sign-in, AI credits and plan-based website limits.

Read these before any task, and build only what they and the sprint task describe:
- `docs/product/vision.md`: why this product exists and where it fits
- `docs/product/features.md`: feature status, scope and what is missing
- `docs/product/setup.md`: local setup (install, env var names, run, test) and the coding → QA → PR → merge workflow
- `docs/product/overview.md`: repo map, Sprint 4 tasks and owners, do-nots

If a request conflicts with these docs or the sprint, stop and ask the Team Lead or PM.
<!-- product-docs:end -->

## Working rules (AI Coding Tools Trial, Sprint 4)
1. Read `docs/ai-tasks/<TASK-CODE>.md` (the one matching the branch name) before editing. If it is missing, create it from `docs/ai-tasks/TEMPLATE.md` and stop for review.
2. Plan in at most 5 steps; implement one step at a time; change only the files listed in the brief; keep diffs small.
3. After each step run the related tests/lint, then update "Current state" and "Next step" in the brief.
4. Never open, edit, print or ask for `.env*` files, API keys, tokens, passwords, OTPs or database URLs. Config comes from environment variables only.
5. Never put customer or learner data in a prompt; use fake sample data.
6. Never push to `main`/`develop`, merge, deploy, or run seed, migration, backfill or payment/charge scripts against shared environments.
7. When I say "checkpoint", stop and update the brief only.
8. When done, list what changed and suggest a commit message: `<TASK-CODE>: <summary>`.
PRs: Team Lead reviews first, then the PM reviews and merges. Link the brief in the PR description.
