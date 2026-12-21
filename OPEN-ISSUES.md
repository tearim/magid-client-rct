# Open issues

Problems found by AI agents while working in this repo, left **unfixed on purpose** for the owner to resolve.
Agents add new findings here instead of fixing code they weren't asked to touch (see `CLAUDE.md` → "Working with the owner").
Issues in the client core belong in its own repo's `OPEN-ISSUES.md` (`tearim/magid-client-core`).
Delete an entry once it's resolved. Each entry: what's wrong, where, why it matters, and a suggested fix.

## Build / tooling

### B1. `npm run icons` overwrites the owner's icons (2026-12-17)
- `magid-app/scripts/make-icons.mjs` renders the rasters in `public/` from `favicon.svg`. Since 2026-12-14 they are the
  owner's ready-made files (`magid-red-icons.zip`, magid-ui-kit.md §9), which the script would replace with its own
  rendering; it doesn't know `favicon-48.png` either.
- Fix idea: remove the script and its `icons` entry in `package.json` and the READMEs, or let it write the manifest only.

