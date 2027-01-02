# WS-RT-VASU: Sprint 6 retest fails and partials assigned to Vasu
Owner: Vasu   Sprint: S6   Branch: fix/ws-rt-vasu-retest
(Cut from `origin/development` at `074df47`.)

## Goal
Close the frontend causes of Vasu's Sprint 6 retest Fail and Partial items so a later live retest can pass.

## Acceptance criteria
- [ ] WS-RT-016: default CTA links no longer point at a missing `#contact`, and publish is blocked while a section hash has no matching target.
- [ ] WS-RT-081: user dashboard navigation includes Analytics, and project cards show page views for published sites.
- [ ] WS-RT-039: leftover `Your Brand` footers stamp to the project name, and published OG fallback is not `favicon.ico`.
- [ ] WS-RT-070: editor consent checkbox is larger and higher contrast.
- [ ] WS-RT-079: version history dates are formatted, using the latest available timestamp.
- [ ] WS-RT-034: Monthly Billing shows `Billed monthly`.
- [ ] Related unit tests pass.

## Files touched (only these are relevant)
- `docs/ai-tasks/WS-RT-VASU.md` – this brief
- `src/lib/defaultPageData.ts` – dead-link rewrite, blocking count, footer brand stamp
- `src/builder/defaults.ts` – default button href
- `src/builder/websiteDocument.ts` – stamp footer brand when a site loads
- `src/builder/bugSheetFixes.test.tsx` – link defaults
- `src/lib/defaultPageData.wsNew19.test.ts` – footer stamp
- `src/App.tsx` – user analytics route
- `src/components/Common/sidebar.tsx` – Analytics nav
- `src/pages/DashboardDeployment.tsx` – user analytics without admin deployment tools
- `src/pages/UserDashboard.tsx` – page views on cards
- `src/builder/components/CanvasPrimitives.tsx` – consent checkbox
- `src/components/editor/VersionHistoryPanel.tsx` – timestamps
- `src/pages/Pricing.tsx` – monthly billed copy if needed
- matching tests

## Decisions (do not revisit)
- Do not push to `main` or `development`. Work stays on this branch for a PR into `development`.
- Incomplete QA notes (signup, email delivery, sample-only section add, admin-only view) are retest items, not new product work.
- Published form `Sending...` timing lives in the backend static generator.

## Current state
Last commit: `074df47` "Merge branch 'main' of github.com-work:Creditor-Academy/website-builder into development"
Done: audit of `main`, `development`, and leftover branches. Frontend WS-RT-016 rewrite and publish blocking are in the working tree. Related dead-link tests passed.
Not done: footer brand, dashboard page views, consent checkbox, version timestamps, pricing monthly check.

## Next step (one, concrete)
Stamp leftover `Your Brand` footers to the project name.

## Open questions
- None.
