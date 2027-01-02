# WS-PR126-B1: Stop unchanged style fields from saving on blur
Owner: Vasu   Sprint: S6   Branch: fix/ws-pr126-style-blur
(Cut from `origin/development` at `074df47`, the head of PR #126.)

## Goal
On tablet and mobile, focusing a style field and leaving it without editing must not write a device override or re-save the website.

## Acceptance criteria
- [x] Blurring Width, Padding, or another StyleInput with no value change does not call `onChange`.
- [x] A real edit still saves, including dimension values that gain a `px` unit on blur.
- [x] A regression test covers the mobile no-edit blur case.
- [x] Related tests and lint pass.

## Files touched (only these are relevant)
- `docs/ai-tasks/WS-PR126-B1.md` – this brief
- `src/builder/components/CanvasProperties.tsx` – save StyleInput only when the committed value differs from the value on focus
- `src/builder/styleInputBlur.test.tsx` – regression test

## Decisions (do not revisit)
- Fix only blocking B1 from the PR #126 review. Canvas zoom, measuring, hit area, and width-fitting notes stay out of this branch.
- Do not push to `main` or `development`.
- Push this branch to origin with the same name `fix/ws-pr126-style-blur`.

## Current state
Last commit: `074df47` "Merge branch 'main' of github.com-work:Creditor-Academy/website-builder into development"
Done: StyleInput skips save when the committed value matches focus. Regression tests pass, including the no-edit mobile blur case. Related tests 56/56. Full suite 470/472; the 2 `bugSheetFixes` failures also fail on `development`. Lint 0 errors.
Not done: commit and push `fix/ws-pr126-style-blur`.

## Next step (one, concrete)
Commit, then push `fix/ws-pr126-style-blur` to origin with the same name.

## Open questions
- None.
