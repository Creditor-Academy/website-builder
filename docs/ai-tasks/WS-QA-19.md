# WS-QA-19: Web Studio QA Minor WS-019 (Wed): Super Admin can read every site's form messages includin
Owner: assigned engineer (see internal sprint plan)   Sprint: S4   Branch: feature/ws-qa-19
Product: 6. Web Studio   Priority: P2   Estimate: 1 h   Status in plan: Planned

## Schedule
- 16 Dec Wed (WS-QA-19): 1 h, P2 - Web Studio QA Minor WS-019 (Wed): Super Admin can read every site's form messages including visitor emails; scope the Messages page to the user's own sites (or log and mask the access) for the test and QA logins; decision note for a team member in the EOD

## Goal
Web Studio QA Minor WS-019 (Wed): Super Admin can read every site's form messages including visitor emails; scope the Messages page to the user's own sites (or log and mask the access) for the test and QA logins; decision note for a team member in the EOD

Product context: [docs/product/features.md](../product/features.md), [docs/product/vision.md](../product/vision.md). Section match: TODO (PM to confirm which feature-list item this task closes).

## Acceptance criteria
- [ ] The work described in Goal is done exactly as written (no extra scope).
- [ ] QA result recorded per test case (pass/fail + evidence link) in the PR or tracker.
- [ ] PR title starts with WS-QA-19, links this brief, Team Lead reviewed, PM merges (AI never merges).
- [ ] EOD line: WS-QA-19 | <hours> | <tool> | <quota note> | <PR link>
- [ ] Detailed functional criteria: TODO (PM to confirm)

## Files touched (only these are relevant)
- TODO (Team Lead to confirm before coding; the AI agent must list files in its plan and get them confirmed)

## Decisions (do not revisit)
- Scope and hours as approved in the Sprint 4 plan (FINAL, 10 Dec 2026).
- No secrets or .env values in code, prompts or PRs.

## Current state (checked 16 Dec 2026)
Messages list websites with `getWebsites()` only, so an admin login no longer loads every site into the picker. The submissions API also filters on `website.owner_id`. Decision for Farah: scope messages to the caller's own sites. Do not add a masked cross-site inbox.
Repo: Creditor-Academy/website-builder (inferred: owner repo within product)
Last commit on default branch: 2d413110 "Merge pull request #59 from Creditor-Academy/pre-development" (author withheld, 2026-12-12)
- No PR, branch or commit in this repo references this task yet. Specific files/functions: TODO (Team Lead to confirm).

## Implementation plan
1. Owner confirms scope with the Team Lead on Monday stand-up.
2. Do the non-coding/judgement work (review, QA, deploy, access) as described in Goal.
3. Record evidence (links, screenshots, logs) in the PR or tracker.
4. Report in EOD with the task code.

## Dependencies and blockers
- Needs access/credentials: TODO (PM to confirm who grants)

## AI suitability: Low
Needs human judgement, access, review, QA or deploy work; AI only assists.

## Open questions
- TODO (PM to confirm): exact functional acceptance criteria and affected screens/endpoints.
