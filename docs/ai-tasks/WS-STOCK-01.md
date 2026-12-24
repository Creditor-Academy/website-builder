# WS-STOCK-01: Ready image and video library by business type
Owner: Vasu Bhatia (review)   Sprint: S5   Branch: feat/ws-stock-library
## Goal
Stock media already searches Pexels, but a user who does not know what to search for starts from a general feed. Add a hand-picked set of photos and clips for 12 kinds of business, shown first when the user picks a business type.
## Acceptance criteria
- [ ] Stock (dashboard Assets page and editor panel) has a "Business type" row with 12 choices.
- [ ] Choosing one shows the hand-picked photos, or clips under Videos, without a live search.
- [ ] "See more … from Pexels", a typed word or any filter goes to live Pexels search for that business.
- [ ] Adding an item uses the existing stock import by Pexels id, so creator and source are saved with the asset.
- [ ] The preview shows the creator's name, linked to their Pexels page.
## Files touched (only these are relevant)
- src/data/stockLibrary.ts – the 82 photos and 27 clips, with id, creator, source page and description
- src/components/dashboard/PexelsStockSection.tsx – business type row, ready set, creator credit
- src/components/dashboard/PexelsStockSection.test.tsx – tests for the above and for the data
- src/api/pexels.ts – optional clip title, so a clip has a real name instead of "Video by …"
## Decisions (do not revisit)
- Only references are stored. The Pexels licence allows commercial use on customers' sites but not passing the files on as a stock library of our own.
- No backend change, seeding or migration.
- The live Pexels search and the old categories stay as they were.
## Current state
Done: code, data and tests written. Every picture and the opening frame of every clip was looked at; items with readable brands, adverts or private names were left out.
Not done: `npm test`, `npm run lint` and `npm run build` have not been run. Not checked on a running site.
## Next step (one, concrete)
Run the tests and build, then add one photo and one clip per business type on staging.
## Open questions
- Is `PEXELS_API_KEY` set on every server? The ready set shows without it, but adding an item needs it.
- The import limit is 25 MB per file. Clip sizes were not measured.
