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

## Rendering

### R7. An async text input is replaced when it sends `update-symbol`: fixed in the core, not released (2026-12-08)
- The cause was not the one noted here before (the core hasn't emptied `elements` during a request since 0.9.3). The
  server answers `update-symbol` by drawing the same scene again, with a new random `text-anchor` and the field's
  initial `input-value`; the core loaded that as a new scene (new `elements`, inputs put back to their initial
  values), and `App.tsx` mounts every new `elements` afresh (`sceneKey`).
- `../magid-client-core` (uncommitted, after 0.9.5): such an answer updates the scene in place. Nothing changed = the
  same `state.elements`, so with the release this client keeps the field without any change here.
- Left for this repo once the core is released (it changes nothing before):
  - `App.tsx`: `key={sceneSerial}` in place of `sceneKey(elements)` (and `lib/sceneKey.ts` goes), so that an update
    which does change the scene (a description showing the value typed) is no remount either.
  - `MagidRoot.tsx` and `ResponsesContainer.tsx` start the reveal again (`visibleNarrationCount` 1) whenever
    `elements` changes: that should follow the scene (`sceneSerial`), not the array.
  - A component test: type into an async input, answer with the redrawn scene, expect the same `<input>` element,
    still focused, with what was typed.
- magid-client-js has the same entry (its R1); the core fix covers it the same way.

### R10. No error boundary around the story (2026-12-08; the second half of the former R8)
- An exception while rendering or in an effect of anything under `MagidRoot` unmounts the whole app (blank page).
  `useAudio` no longer throws (R8, fixed), but nothing catches the next such error.
- Fix idea: an error boundary around `MagidRoot` in `App.tsx` (both chromes) that shows the error line and keeps the
  header, so the player can Refresh or End session.
