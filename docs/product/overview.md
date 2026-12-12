# Athena Web Studio – front end: product overview

> Generated from this repo's README/docs/code, the Sprint 4 plan and the AI Coding Tools Trial playbook. Fuller vision, features and setup docs will live in `docs/product/vision.md`, `features.md` and `setup.md` (filled from Farah's project documents, 12 Dec 2026).

## What it is
Multi-tenant no-code website builder: visual editor, templates, pages and sections, asset library, forms and messages, publishing to subdomains or custom domains (README, AGENTS.md).

## Who uses it
Institutions (universities, colleges) and individuals building websites; institution admins; super admins.

## Core features and flows
- Visual drag-and-drop / component editor
- Templates and site defaults
- Asset library, forms and form submissions
- Publish to subdomain or custom domain with SSL
- Dashboards for users, templates, websites and submissions

## Vocabulary
- Site / project = a website being built
- Section, block = editor building units
- Publish = generate and deploy the static site

## How this repo connects to others
- Backend: the Web Studio backend service (separate repo)
- Payments for plans via the shared payment provider

## Current focus
- QA fixes on sign-in, login messages and loading/retry states
- Editor fixes: headings, asset replacement, alt text, toasts, label accessibility, onboarding tour
- Retest and go / no-go for V1 and V2

## Do not
- Public repo: no internal URLs, emails, keys or customer data.
- Never show a silent failure: show a clear retry message on network errors.
- Default alt text must not be the generic word 'Image'.

## Open questions
- None recorded.
