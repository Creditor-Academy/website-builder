# WS-CLARITY-HOME: Home page shows sooner, the tour button opens the tour
Owner: Web Studio team   Sprint: S6   Branch: fix/ws-clarity-home
## Goal
Correct the plain code points found on the public home page in the Clarity assessment of 29 Dec 2026.
## Acceptance criteria
- [ ] The prerendered home page stays visible while the app starts: no full-screen loader over it, no fade from invisible.
- [ ] "Watch quick tour" moves to the tour video on the same page.
- [ ] `//` answers with a 301 to `/` (query kept).
- [ ] Other routes load as before.
## Files touched (only these are relevant)
- src/main.tsx, src/lib/homePage.tsx, src/App.tsx – load the home page code before mounting over the prerendered page
- src/pages/Index.tsx – first screen no longer starts at opacity 0; tour button
- src/components/ui/productvideo.tsx – anchor for the tour button
- nginx.conf – `//` to `/`
## Decisions (do not revisit)
- Template count, trial length and published-site address on the page are not changed here: they need a product decision.
- The Clarity gate in index.html is not changed: it already leaves out localhost.
## Current state
Done: the changes above. Files parse.
Not done: build, prerender, unit tests, nginx -t and a browser check.
## Next step (one, concrete)
Run the build and compare the home page's largest contentful paint before and after on staging.
## Open questions
- None
