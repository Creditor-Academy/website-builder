# WS-RT-VASU-REM: Remaining Sprint 6 retest frontend fixes
Owner: Vasu   Sprint: S6   Branch: fix/ws-rt-vasu-remaining
(Cut from `origin/main` at `ef13dd7`.)

## Goal
Fix the remaining frontend causes of Vasu's Sprint 6 retest items that are still broken on `main`.

## Acceptance criteria
- [ ] WS-RT-039: leftover `Your Brand` footers stamp to the project name.
- [ ] WS-RT-081: user dashboard navigation includes Analytics, and project cards show page views.
- [ ] WS-RT-070: editor consent checkbox is larger and higher contrast.
- [ ] WS-RT-079: version history uses the latest timestamp and a readable published label.
- [ ] WS-RT-034: Monthly Billing shows `Billed monthly`.
- [ ] WS-RT-083: draft preview uses the same page global styles as the editor when the page payload is thin.
- [ ] Related unit tests pass.

## Files touched (only these are relevant)
- `docs/ai-tasks/WS-RT-VASU-REM.md` – this brief
- `src/lib/defaultPageData.ts` – stamp `Your Brand`
- `src/builder/catalog.ts` – band footer brand
- `src/builder/websiteDocument.ts` – stamp on load
- `src/lib/defaultPageData.wsNew19.test.ts` – footer stamp
- `src/App.tsx` – user analytics route
- `src/components/Common/sidebar.tsx` – Analytics nav
- `src/pages/DashboardDeployment.tsx` – user analytics view
- `src/pages/UserDashboard.tsx` – page views on cards
- `src/builder/components/CanvasPrimitives.tsx` – consent checkbox
- `src/components/editor/VersionHistoryPanel.tsx` – timestamps
- `src/pages/Pricing.tsx` – monthly copy if needed
- `src/pages/DraftPreview.tsx` – shared preview styles
- matching tests

## Decisions (do not revisit)
- Dead-link WS-RT-016 stays on `fix/ws-rt-vasu-retest`.
- Do not push to `main` or `development`.
- Backend catalog, OG fallback, form script, and email stay on the backend.

## Current state
Last commit: `ef13dd7` "Merge pull request #124 from Creditor-Academy/development"
Done: remaining frontend fixes are in the working tree on `fix/ws-rt-vasu-remaining`. Footer stamp, Analytics nav, card page views, consent checkbox, version timestamps, monthly pricing label, and draft preview styles. 31 related tests passed.
Not done: commit, push, and PR. WS-RT-016 stays on `fix/ws-rt-vasu-retest`. Backend catalog/OG/form/email still needed.

## Next step (one, concrete)
Wait for a commit request, then push `fix/ws-rt-vasu-remaining`.

## Open questions
- None.
