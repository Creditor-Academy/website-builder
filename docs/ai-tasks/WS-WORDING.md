# WS-WORDING: 15-day trial and no template number on the public pages
Owner: Web Studio team   Sprint: S6   Branch: fix/ws-trial-and-template-wording
## Goal
The public pages say one trial length (15 days, as for Athena LMS) and give no number of templates.
## Acceptance criteria
- [ ] The pricing page says 15 days on the Creator Pro button and in the trial question.
- [ ] No public page gives a number of templates.
## Files touched (only these are relevant)
- src/pages/Pricing.tsx
- src/components/landing/TemplatesScroll.tsx (same new link text as in PR #105)
- src/pages/publicAccessibility.test.tsx
## Decisions (do not revisit)
- Trial length 15 days and no template number: decided by the product owner on 29 Dec 2026.
## Current state
Done: the wording above. Files parse.
Not done: build, unit tests and a browser check.
## Next step (one, concrete)
Check that the server gives Creator Pro accounts a 15-day trial before this goes live.
## Open questions
- What trial length does the server apply? This repository doesn't show it.
