# WS-AI-GEN-1: AI site generator, part 1 — from a short form to a filled template

Owner: Tushar   Sprint: S6   Branch: `feat/ws-ai-gen-1` (cut from `origin/main` at `ef13dd7`)

## Goal
Add an AI Site Generator short-form flow in the dashboard project-creation modal that checks plan limits / AI credits, submits structured business inputs to `POST /api/v1/websites/ai-generate`, and opens the newly filled template website in `/builder/:id`.

## Acceptance criteria
- [x] Add `websiteApi.aiGenerateWebsite` and `planLimitsApi.getMyPlanLimits` API helpers with proper error propagation
- [x] Add `useBuilderStore.generateAiWebsite` action that stores the created website, initializes history/tour state, and returns `{ id, meta }`
- [x] Add a clean short-form AI generator mode in the Create Project dialog (`UserDashboard.tsx` / `AiSiteGeneratorForm.tsx`) collecting business/site name, industry/category, short description/offerings, target audience, primary CTA label, contact email, and optional template override
- [x] Surface active plan site limits and monthly AI credit usage (`GET /plan-limits/me`), show clear validation/quota/network retry errors (never silent failure), and navigate to `/builder/:id` on success
- [x] Feature unit tests (`AiSiteGeneratorForm.test.tsx` 5/5), `eslint` on touched files, and `vite build` pass (`npm test` 80/81 files passed with 2 pre-existing unrelated failures in `src/builder/bugSheetFixes.test.tsx`; `scripts/prerender.mjs` requires installed Chrome binary)

## 5-step plan
1. Add `src/api/planLimits.ts` and `aiGenerateWebsite` in `src/api/website.js`
2. Add `generateAiWebsite` action in `src/store/useBuilderStore.ts`
3. Build `src/components/dashboard/AiSiteGeneratorForm.tsx` with form validation, plan/AI-credit quota banner, retry handling, and loading state
4. Wire "Generate with AI" mode toggle into the Create Project modal in `src/pages/UserDashboard.tsx`
5. Add unit/component tests in `src/components/dashboard/AiSiteGeneratorForm.test.tsx`, run `npm test` / `npm run lint` / `npm run build`, and update brief status

## Files touched (only these are relevant)
- `docs/ai-tasks/WS-AI-GEN-1.md` – this brief
- `src/api/website.js` – add `aiGenerateWebsite` client method
- `src/api/planLimits.ts` – typed wrapper for `GET /plan-limits/me`
- `src/store/useBuilderStore.ts` – add `generateAiWebsite` action
- `src/components/dashboard/AiSiteGeneratorForm.tsx` – short-form UI and quota status display
- `src/pages/UserDashboard.tsx` – toggle between manual template picker and AI short form in Create Project dialog
- `src/components/dashboard/AiSiteGeneratorForm.test.tsx` – component and store unit tests

## Decisions (do not revisit)
- Companion backend lives on `Website-Builder-Backend` branch `feat/ws-ai-gen-1` (`POST /api/v1/websites/ai-generate`).
- Branched cleanly from `origin/main` (`ef13dd7`); never push to `main`/`development` directly.
- Never show silent failures; surface plan-limit, AI-credit, validation, and network retry errors clearly.
- Keep `AGENTS.md` working rules: implement step by step after brief approval.

## Current state
Last commit: `ef13dd7` "Merge pull request #124 from Creditor-Academy/development"
Done: Steps 1–5 complete plus live browser QA fixes (`AiSiteGeneratorForm.tsx` Admin banner now displays live site/AI usage alongside `(Admin bypass)`). Verified: `AiSiteGeneratorForm.test.tsx` 5/5 passed; ESLint on touched files 0 errors (1 pre-existing warning in `UserDashboard.tsx`); `vite build` exited 0 (`scripts/prerender.mjs` exited 1 without Chrome binary); `tsc -p tsconfig.app.json --noEmit` reported 0 errors on touched files (7 pre-existing test errors elsewhere). Earlier full Vitest run (prior to 1-line Admin label tweak covered by re-run of `AiSiteGeneratorForm.test.tsx`) passed 80/81 files (472/474 tests, 2 pre-existing unrelated failures in `src/builder/bugSheetFixes.test.tsx`).
Not done: Commit, push `feat/ws-ai-gen-1`, and PR review (awaiting user instruction).

## Next step (one, concrete)
Commit and open PRs for both `Website-Builder-Backend` (`feat/ws-ai-gen-1`) and `website-builder` (`feat/ws-ai-gen-1`) when requested.

## Open questions
- None (approved via clarification: both repos, hybrid LLM + deterministic fallback, plan limits & AI credits enforced in Part 1).
