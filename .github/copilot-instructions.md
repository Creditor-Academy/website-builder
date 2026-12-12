# Athena Web Studio front end (website-builder) – Copilot instructions

## Product context
**Athena Web Studio – front end.** Multi-tenant no-code website builder: visual editor, templates, pages and sections, asset library, forms and messages, publishing to subdomains or custom domains (README, AGENTS.md).

Users: Institutions (universities, colleges) and individuals building websites; institution admins; super admins.

Key features: Visual drag-and-drop / component editor; Templates and site defaults; Asset library, forms and form submissions; Publish to subdomain or custom domain with SSL.

Connects to: Backend: the Web Studio backend service (separate repo); Payments for plans via the shared payment provider.

Current focus: QA fixes on sign-in, login messages and loading/retry states; Editor fixes: headings, asset replacement, alt text, toasts, label accessibility, onboarding tour; Retest and go / no-go for V1 and V2.

Do not: Public repo: no internal URLs, emails, keys or customer data. Never show a silent failure: show a clear retry message on network errors. Default alt text must not be the generic word 'Image'.

Full context: `docs/product/overview.md`. Vision, features and setup: `docs/product/` (vision.md, features.md, setup.md; pending).


Read `AGENTS.md` in this repo first: it is the source of truth for stack, layout and conventions. Keep these two files the same in substance.

Commands:
- Install: `npm ci`
- Dev: `npm run dev`
- Test: `npm test` (vitest run)
- Lint: `npm run lint`
- Build: `npm run build` (vite build + prerender)

Repo notes:
- PUBLIC repository: keep internal details, keys and customer data out of code and prompts.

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
