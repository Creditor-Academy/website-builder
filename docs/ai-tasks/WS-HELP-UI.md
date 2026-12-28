# WS-HELP-UI: Help Center, Support Form, and Community Link
Owner: Tushar Raman   Sprint: S6   Branch: helppage
## Goal
Replace the placeholder editor shell on `/help` with a dedicated Help Center page containing searchable quick answers, an accessible Email Support form (no live chat or phone number), and a Community link.

## Acceptance criteria
- [x] `/help` renders a Help Center with searchable FAQ quick answers.
- [x] Email Support form validates required fields, shows clear loading/success/retry error states, and never fails silently.
- [x] Community section renders with `Visit Community` link (no live chat, no phone number).
- [x] All form inputs have accessible labels and a single `<h1>` landmark structure.

## Files touched (only these are relevant)
- `src/pages/Help.tsx` – Help Center UI, FAQ accordion, Email Support form, and Community card (supports `embedded` mode for `/dashboard/help`).
- `src/pages/AdminHelp.tsx` – Admin Help & Support inbox (`/admin/help`) to review and resolve support requests.
- `src/pages/Help.test.tsx` – Unit tests for FAQ filtering, form validation, error/retry state, and Community link.
- `src/components/Common/sidebar.tsx` – Add `Help` below `Profile` in `/dashboard` sidebar and `Help & Support` in `/admin` sidebar.
- `src/App.tsx` – Add `/dashboard/help` and `/admin/help` routes.
- `src/pages/Footer.tsx` – Add `Help` link to landing page footer.

## Decisions (do not revisit)
- No live chat widget and no phone number on `/help` (per `WS-HELP-WORDS`).
- Uses `MarketingNav` + `Footer` + `useTheme()` to match `Contact.tsx` and public pages.

## Current state
Last commit: 8358708 "Merge pull request #96 from Creditor-Academy/feat/play-canvas-animations"
Done: Implemented `Help.tsx` (`/help` + `/dashboard/help` via `formsApi.submitForm`), `AdminHelp.tsx` (`/admin/help` via `messagesApi.getMessages` + `formsApi.markAsRead`), sidebar links in `sidebar.tsx`, footer link in `Footer.tsx`, and unit tests (`Help.test.tsx`, `AdminHelp.test.tsx`).
Not done: Commit, push `helppage`, and open PR targeting `development`.

## Next step (one, concrete)
Commit and push `helppage`, then open a PR targeting `development` for Vasu Bhatia's review.
