# Athena Web Studio: setup and delivery workflow

> Summarised from the product owner's project documents (Dec 2026). Public repo: only non-sensitive product information is included. If code and this doc disagree, ask the PM.

> Local setup commands: see README and the Quick Start section of `AGENTS.md`.

## Delivery workflow: coding → QA → PR → merge

1. Every change starts from a sprint task ID; write a short brief at `docs/ai-tasks/<TASK-CODE>.md` (template in `docs/ai-tasks/TEMPLATE.md`).
2. Work on a branch; never push directly to the default branch.
3. QA: one PR per bug or task, with a screenshot or recording and a preview/retest link; the fix counts only after the retest passes.
4. PR: a reviewer who is not the author; build green. No self-merges.
5. Merge: Team Lead reviews, PM merges. AI tools never merge.

Never put secrets or `.env` contents in code, prompts, docs or PRs.

## Regression checklist (every release)

All 9 templates: create, edit, publish, form submit, inbox, delete, custom domain; at 3 widths (mobile, tablet, desktop). Releases after launch are weekly, with a backup taken first and a rollback plan.
