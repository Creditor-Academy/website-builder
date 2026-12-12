# WS-QA-05: Web Studio QA Major WS-005 (Tue): new sites publish with dead default links (/about and /c
Owner: assigned engineer (see internal sprint plan)   Sprint: S4   Branch: feature/ws-qa-05
Product: 6. Web Studio   Priority: P1   Estimate: 3 h   Status in plan: Planned

## Schedule
- 15 Dec Tue (WS-QA-05): 3 h, P1 - Web Studio QA Major WS-005 (Tue): new sites publish with dead default links (/about and /contact give 404, 'Get Started Free' and 'Watch Demo' go to '#'); point the defaults at real pages or anchors and block publish while a link is dead; PR + screenshot of the published site

## Goal
Web Studio QA Major WS-005 (Tue): new sites publish with dead default links (/about and /contact give 404, 'Get Started Free' and 'Watch Demo' go to '#'); point the defaults at real pages or anchors and block publish while a link is dead; PR + screenshot of the published site

Product context: [docs/product/features.md](../product/features.md), [docs/product/vision.md](../product/vision.md). Section match: TODO (PM to confirm which feature-list item this task closes).

## Acceptance criteria
- [ ] The work described in Goal is done exactly as written (no extra scope).
- [ ] QA result recorded per test case (pass/fail + evidence link) in the PR or tracker.
- [ ] PR title starts with WS-QA-05, links this brief, Team Lead reviewed, PM merges (AI never merges).
- [ ] EOD line: WS-QA-05 | <hours> | <tool> | <quota note> | <PR link>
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
3. Implement on branch feature/ws-qa-05 from the default branch; small commits prefixed with WS-QA-05.
4. Run the repo lint/build/tests from docs/product/setup.md; fix failures.
5. Self-QA against the acceptance criteria; attach evidence.
6. Open the PR, request Team Lead review; PM merges.

## Dependencies and blockers
- None found in the plan. TODO (PM to confirm)

## AI suitability: High
Well-specified code change; an AI agent (Antigravity/Copilot or a cloud agent) can draft the PR for human review.

## Open questions
- TODO (PM to confirm): exact functional acceptance criteria and affected screens/endpoints.
