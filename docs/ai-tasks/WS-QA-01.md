# WS-QA-01: Web Studio QA CRITICAL WS-001 (Mon): sign-in from /login (no trailing slash) must stay on 
Owner: assigned engineer (see internal sprint plan)   Sprint: S4   Branch: feature/ws-qa-01
Product: 6. Web Studio   Priority: P0   Estimate: 2 h   Status in plan: Planned

## Schedule
- 14 Dec Mon (WS-QA-01): 2 h, P0 - Web Studio QA CRITICAL WS-001 (Mon): sign-in from /login (no trailing slash) must stay on https and log in, not redirect to http and show 'Incorrect email or password'; fix the redirect / proxy rule, then verify sign-in on https://webstudio.lmsathena.com; PR + screenshot or video in the EOD

## Goal
Web Studio QA CRITICAL WS-001 (Mon): sign-in from /login (no trailing slash) must stay on https and log in, not redirect to http and show 'Incorrect email or password'; fix the redirect / proxy rule, then verify sign-in on https://webstudio.lmsathena.com; PR + screenshot or video in the EOD

Product context: [docs/product/features.md](../product/features.md), [docs/product/vision.md](../product/vision.md). Section match: TODO (PM to confirm which feature-list item this task closes).

## Acceptance criteria
- [ ] The work described in Goal is done exactly as written (no extra scope).
- [ ] The bug is reproduced first, then shown fixed (steps + screenshot or log in the PR).
- [ ] QA result recorded per test case (pass/fail + evidence link) in the PR or tracker.
- [ ] PR title starts with WS-QA-01, links this brief, Team Lead reviewed, PM merges (AI never merges).
- [ ] EOD line: WS-QA-01 | <hours> | <tool> | <quota note> | <PR link>
- [ ] Detailed functional criteria: TODO (PM to confirm)

## Files touched (only these are relevant)
- TODO (Team Lead to confirm before coding; the AI agent must list files in its plan and get them confirmed)

## Decisions (do not revisit)
- Scope and hours as approved in the Sprint 4 plan (FINAL, 10 Dec 2026).
- No secrets or .env values in code, prompts or PRs.

## Current state (checked 12 Dec 2026)
Repo: Creditor-Academy/website-builder (inferred: owner repo within product)
Last commit on default branch: 2d413110 "Merge pull request #59 from Creditor-Academy/pre-development" (author withheld, 2026-12-12)
- No PR, branch or commit in this repo references this task yet. Specific files/functions: TODO (Team Lead to confirm).

## Implementation plan
1. Read this brief, docs/product/*.md and the referenced PRs above.
2. Write a short plan (files to change, approach) in the PR description; Team Lead confirms it.
3. Implement on branch feature/ws-qa-01 from the default branch; small commits prefixed with WS-QA-01.
4. Run the repo lint/build/tests from docs/product/setup.md; fix failures.
5. Self-QA against the acceptance criteria; attach evidence.
6. Open the PR, request Team Lead review; PM merges.

## Dependencies and blockers
- None found in the plan. TODO (PM to confirm)

## AI suitability: High
Well-specified code change; an AI agent (Antigravity/Copilot or a cloud agent) can draft the PR for human review.

## Open questions
- TODO (PM to confirm): exact functional acceptance criteria and affected screens/endpoints.
