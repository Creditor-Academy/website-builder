# WS-PR126-N1: Keep the final style value on blur
Owner: Vasu   Sprint: S6   Branch: fix/ws-pr126-style-commit
(Cut from `origin/development` at `6ea6187`, the head of PR #126.)

## Goal
Clearing a style field and retyping the original value must still save the final value on blur or Enter.

## Acceptance criteria
- [x] Width `100px` → clear → type `100` → blur or Enter stores `100px`.
- [x] Width `100px` → `80%` → `100` → blur stores `100px`.
- [x] Restoring an original `calc(...)` value still saves.
- [x] A no-edit blur still writes nothing.
- [x] Regression tests cover clearing and retyping.
- [x] Related tests and lint pass.

## Files touched (only these are relevant)
- `docs/ai-tasks/WS-PR126-N1.md` – this brief
- `docs/ai-tasks/WS-PR126-B1.md` – remove the outdated B1 note before promoting to main
- `src/builder/components/CanvasProperties.tsx` – skip commit only when the final value matches both the focus value and the stored value
- `src/builder/styleInputBlur.test.tsx` – regression tests for clear and retype

## Decisions (do not revisit)
- Keep the B1 no-edit blur behaviour.
- Do not push to `main` or `development`.
- Push this branch to origin with the same name `fix/ws-pr126-style-commit`.
- Canvas zoom, measuring, hit area, and width-fitting notes stay out of this branch.

## Current state
Last commit: `6ea6187` "Merge pull request #128 from Creditor-Academy/fix/ws-pr126-style-blur"
Done: StyleInput skips commit only when the final value matches both the focus value and the stored device value. Clear-and-retype tests pass, including mobile empty overrides. Related tests 60/60. Full suite 474/476; the 2 `bugSheetFixes` failures are pre-existing. Lint 0 errors. Outdated B1 brief removed.
Not done: commit and push `fix/ws-pr126-style-commit`.

## Next step (one, concrete)
Commit, then push `fix/ws-pr126-style-commit` to origin with the same name.

## Open questions
- None.
