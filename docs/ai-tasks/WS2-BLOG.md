# WS2-BLOG: blog post manager in the dashboard
Owner: (to assign)   Sprint: WS2   Branch: feature/ws2-blog
## Goal
A website owner can write, edit, publish, unpublish and delete blog posts from the dashboard, using the blog API the back end already has.
## Acceptance criteria
- [x] Typed client for `/websites/:id/blog/posts` that sends only fields the back end accepts.
- [x] `/dashboard/blog` and `/admin/blog`, linked in the sidebar next to Messages, with website picker, search, status filter, and loading, empty and error states.
- [x] Form with title, slug, excerpt, body, cover image, tags, SEO title and description.
- [x] The page says that published posts reach the live site at the next website publish.
- [ ] Checked in a browser against the real API.
## Files touched (only these are relevant)
- `src/api/blog.ts`, `src/api/blog.test.ts` – client
- `src/lib/blogPost.ts`, `src/lib/blogPost.test.ts` – slug, validation, payloads
- `src/pages/DashboardBlog.tsx` – list page
- `src/components/dashboard/BlogPostForm.tsx`, `BlogBodyEditor.tsx` – form
- `src/utils/sanitize.ts` (+ test) – body allow-list matching the publish step
- `src/components/editor/MediaLibrary.tsx` – optional `websiteId` prop
- `src/App.tsx`, `src/components/Common/sidebar.tsx` – routes and link
## Decisions (do not revisit)
- The body is saved as `{ html }`: the publish step does not parse markdown, it prints it as plain paragraphs.
- `seo` is never sent as null, and hidden SEO keys are kept, because an update replaces the whole object.
- No new dependency: the editor is the existing `Editable` with `document.execCommand`.
## Current state
Done: code and tests. `blogPost.test.ts` passes. Not run (needs `npm ci`): vitest suite, lint, build, browser check.
## Next step (one, concrete)
Run `npm ci && npm test && npm run lint && npm run build`, then try the flow in a browser.
## Open questions
- Back end: publishing does not remove old files, so unpublished, deleted or renamed posts stay reachable at their old address.
- Back end: the published page's base CSS resets margins and link styles, so paragraphs, lists and links in a post body look plain.
