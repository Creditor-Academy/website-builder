# fix-ws-v1-footer-site-name: Default footer shows the project name
Owner: Vasu   Sprint: S4   Branch: fix/ws-v1-footer-site-name
(Cut from `origin/main` at `0ed34ad`.)

## Goal
A new site’s default footer shows the project name, not “Web Studio”.

## Acceptance criteria
- [x] Adding the default footer uses the current project name in the brand and copyright.
- [x] Local starter pages stamp that same project name onto a default “Web Studio” footer.
- [x] Related unit tests pass.

## Files touched (only these are relevant)
- `docs/ai-tasks/fix-ws-v1-footer-site-name.md` – this brief
- `src/lib/defaultPageData.ts` – `createDefaultFooter` accepts a brand
- `src/builder/catalog.ts` – catalog default footer uses the project name
- `src/builder/components/ElementsPanel.tsx` – pass the project name when adding a footer
- `src/builder/components/CanvasDnd.tsx` – same for drag-and-drop
- `src/store/useBuilderStore.ts` – stamp the project name on create
- `src/lib/defaultPageData.wsNew19.test.ts` or a small footer test – coverage

## Decisions (do not revisit)
- Other footer presets keep their sample brands (Northwind, Lumen, and so on). Only the default columns footer is WS-011.
- Unsplash template photos are a backend catalog fix.

## Current state
Last commit: `0ed34ad` "Merge pull request #119 from Creditor-Academy/fix/prerender-wait-for-title"
Done: default footer and leftover “Web Studio” / “Home” brands now use the project name. 25 related tests passed. Branch is not pushed.
Not done: review and PR.

## Next step (one, concrete)
Leave this branch unpushed for review.

## Open questions
- None.
