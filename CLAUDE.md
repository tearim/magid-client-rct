# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Before anything else: who is working?

Two kinds of people work here: the **owner** (a programmer; wrote this file) and **guest builders**, who develop
features by describing them and are not programmers. At the start of **every** session, before the staleness check
and before the first task, ask (with the question tool, in these plain words):

> Who's working today? **The owner (programmer)** / **A guest builder (I describe, you build)**

- **Owner:** this file as it stands.
- **Guest builder:** read `.claude/guest-mode.md` now and follow it for the whole session: plain-language
  explanations, a branch and checkpoints for every feature, an area that waits for the owner, and above all changes
  the guest can see right away.

Ask every session; don't remember the answer and don't guess it from the machine, the git user or the wording of the
first message. Either person may switch mode at any time by saying so.

## Then: staleness check

Run this at the start of **every** session, before the first task:

```bash
bash .claude/scripts/staleness-check.sh          # doc drift + tests / type-check / lint baseline (~1 min)
bash .claude/scripts/staleness-check.sh --quick  # doc drift only
```

It lists the commits since this file last changed and every path, document or identifier named here that no longer
exists, and records the current test/type/lint baseline. Then:
1. Compare its output with `OPEN-ISSUES.md`.
2. Tell the owner in a few lines what changed or broke since last time.
3. Fix stale statements in this file (doc edits only) before starting the actual task. Nothing in it may stay wrong.

**The code is the source of truth.** This file, `README.md` and old commit messages may lag. Example: commit 28283ae says
`animation-reset-N`, but the code and stories use `animation-resets-N`.

## Working with the owner

(With a guest builder, `.claude/guest-mode.md` adds to this section and changes parts of it.)

- **Report problems; don't fix them unasked.** The owner likes to fix some things personally. When you find a bug, smell
  or doc/code mismatch outside the task, add it to `OPEN-ISSUES.md` (where, why it matters, suggested fix) and mention it
  in your reply. Remove entries once resolved. Fix only what the task covers.
- **Assess requests before implementing.** If a requested change looks like a bad idea, say why and don't implement it
  unless the owner insists after hearing the reasons.
- **Tests specify correct behavior; they never document the current state.**
  - Test names (`describe`/`it`), comments and assertion messages never say whether the test currently passes or fails:
    no "RED", "GREEN", "BUG", "known bug", "currently fails", "should turn red when fixed".
  - Assert what the code **should** do. Never write a test that passes *because* a bug exists, and never branch inside a
    test on the state under test so that it passes either way.
  - In code the owner writes (you're assisting): a failing test is the deliverable. It marks a bug for the owner to
    debug. Don't "fix" the code or weaken the test to make it pass; report it and log it in `OPEN-ISSUES.md`.
  - In code you write yourself: make the tests pass, still with neutral names.
  - Before trusting a failure, check the test itself (wrong fixture, wrong premise). A `// precondition` assertion helps
    separate test mistakes from real bugs.
- **Don't add lint noise.** New code must not add `eslint` / `tsc` problems; the baseline is in the staleness-check output.
- **Most of this code was written by Claude; the owner edits parts of it.** Treat the owner's recent changes (see
  `git log`) as intentional, even where they diverge from patterns elsewhere.

## Related repository

The server lives in the sibling directory `../com.zarterstein` (Java, Maven; if it is elsewhere, set the
environment variable MAGID_SERVER_REPO to its path: the staleness check reads it). It is the source of truth for the wire protocol:
command handling is in `story-server/agnostic` (`MagidServerCoreActions`, `MagidServerRouter`), and the MagidML tag
reference is `MAGIDML-TAG-REFERENCE.md` there. Story content (for real `magid:///…` URLs, CSS classes, `implied-classes-of:` vars)
is in its `content/` directory. Read it when a protocol question comes up; don't change it from here.

### Messages between the repositories

[`claude-comms.md`](claude-comms.md) is this repository's inbox: the Claude working on the server leaves requests there.
Read it at the start of a session and tell the owner what is open. When something must change in the server repository,
write it into `../com.zarterstein/claude-comms.md`; the rules are at the top of the file.

## What this is

Web-ready React client for the Magid server — a declarative storytelling engine driven by
XML/Markdown-authored stories. The server exposes an HTTP API (`GET {baseUrl}?cmd=...`; `cmd` names server commands,
a reply to the story is `cmd=story-reply&reply=...`, built by the core) and returns a JSON payload per response describing what to render (narration, menus/choices, visual
transitions, CSS theming, background music). This client is the web counterpart to an existing
JavaFX desktop client and follows the same server contract — do not change the wire protocol
unilaterally.

The code grew from an original "React blueprint" document that is no longer in the repository
(sessions/auth, detached elements, stats dashboard, toasts, typing styles, etc. were added later). Read the code
directly.

### The client core: `@magiden/client-core` (separate repo)

Everything protocol-related lives in **`@magiden/client-core`**: GitHub `tearim/magid-client-core`, locally
the sibling directory `../magid-client-core` (extracted from this repo with its history on 2026-10-23). It is framework-free (no
React, no DOM) and has its own `CLAUDE.md`, `OPEN-ISSUES.md` and tests; **protocol, parsing and presentation-semantics
changes are made there, never here.** This repo depends on the npm release (`magid-app/package.json`:
`"@magiden/client-core": "^X.Y.Z"`); `npm install` puts it in `node_modules/@magiden/client-core` (`dist/` + `src/` for
reading). To try an unreleased core change here, `npm link` it or temporarily depend on `file:../../magid-client-core`,
then go back to the published version.
**After changing the core version, restart the dev server with a fresh dependency cache** (`npx -w magid-app vite --force`,
or delete `magid-app/node_modules/.vite`): Vite pre-bundles the core and may keep serving the old one, so the new app code
runs against the old core (seen with 0.2.0 → 0.3.0: anchors showed as text).

What the app gets from it (details in the core's `CLAUDE.md`):
- `MagidClient`: transport (`clientType` `react`), session, scene/freshness recovery, config, detached elements, story
  loading, one command at a time, `can(command)` from the server's `allowed-commands`, `mayUse(category)` from the
  caller's `allowed-categories` (core 0.9.2), `stylesheets`/`htmlPolicy` as state.
- Parsed response elements (`ParsedElement`, key-driven `ELEMENT_PARSERS`), `magid:///` anchors resolved to `baseUrl`.
- Presentation semantics: `parseMagidCss`, `getConsequentalTypingConfig`, `parseTextSegments`/`resolveCleanText`,
  `applyImpliedClasses`, `prepareDisplayText`/`truncateHtml` (sanitized HTML tree, `TAG_PROCESSORS`, image token).

Keep anything a non-React renderer would also need out of this repo; if the app needs something new of that kind, it
goes into the core first.

## Commands

Install once from the **repo root**; root scripts run in the `magid-app` workspace:

```powershell
npm install          # also installs @magiden/client-core from npm
npm run dev          # app dev server w/ HMR, default http://localhost:5173
npm run build        # app: tsc -b && vite build
npm run build:embed  # embeddable Magid: vite build --mode embed → magid-app/dist-embed/magid-embed.js + .css
npm run test         # vitest, jsdom: component tests (react-dom + act, no testing-library); protocol tests are in the core
npm run lint         # eslint
npm run typecheck    # app: tsc -b
```

Inside `magid-app` the usual `npm run test|lint|test:watch` work too.
Run tests matching a name: `npm test -- -t "parses a menu response"`.
`npm test` starts Vitest through `scripts/vitest.mjs`, from the project's real path: a terminal on Windows may spell the drive `c:\`, and Vitest started there directly (`npx vitest`, an IDE runner) loads itself twice and fails every suite ("reading 'config'"). Use `npm test -- <args>` to pass arguments.

Default dev target server (Magid backend) is `http://localhost:8090`; the client's own dev
server defaults to `http://localhost:5173`. The embedding example is `http://localhost:5173/examples/embed.html`
(`magid-app/examples/embed.html`: a host page with aggressive CSS; query options in its header comment).

## Architecture

### Mounting: full app or embedded (`magid-app/src/embed/`)

Every Magid is mounted with `mountMagid(element, options)` (`embed/mountMagid.tsx`, options in `embed/options.ts`):
`main.tsx` mounts the full app (`mode: 'app'`) on `#root`; a page that isn't Magid's own mounts an embedded one into
any element (the embed build's entry is `embed/index.ts`; plan and decisions in `EMBEDDING-PLAN.md`). Embedded
defaults: `chrome: 'story'` (no header/welcome/lobby/Options/Stats; server and story come from the options, a stored
session resumes and only a new one loads `story`, where the server lets the player choose: a story-bound server
already started its one), `isolation: 'shadow'`, `storagePrefix: 'magid.'`,
`fullscreen: 'off'`. `mountMagid` builds the instance's `MagidHost`, the targets for everything page-level:
- **App**: stylesheets as `<link>`s in `<head>`, keys on `window`, fullscreen and `-mg-window-*` on `<html>`, fades
  `fixed` over the window.
- **Embedded**: the root (`.magid-app-root.magid-embedded`, focusable) takes keys, `-mg-window-*` and fades (portal);
  `fullscreen: 'element'` makes the element fullscreen. With `'shadow'` the root lives in the element's shadow root and
  story CSS goes there through the core's `scopeStylesheet(css, ':host')` (`@font-face`/`@property` into `<head>`);
  with `'none'` it's scoped to `[data-magid-mount="N"]` in `<head>`. The app's own CSS reaches a shadow root as
  `magid-embed.css` next to the script (embed build) or as mirrored Vite `<style>`s (dev).
`main.tsx` doesn't mount directly: `startApp.ts` first reads `config.json` beside the page
(`config/runtimeConfig.ts`, Magid's PACKAGING-PLAN D1; README "Runtime configuration") into mount options:
`serverFreedom` with `servers` (the closed pool), `baseUrl` (bound) or `defaultServer` (open), `stories` (closed),
`storyBound` with its `story`, and `chrome: 'story'` (a bound story, or `client-controls: story-only`). They win over
the page's link (`config/pageLink.ts`: `?server=`, `story`, `menus`, `theme`; README "Sharing a story"), which only
fills in what they leave open (`linkStory`, `menus`, `reloaded`; a closed pool still follows a link to one of its
servers). The store enforces them (`setBaseUrl`, `selectStory`, `beginStory`; `serverAllowed`, `storyAllowed`
in `embed/options.ts`); WelcomePage, ServerLobbyPage and OptionsModal only leave out what would be refused.
Nothing in components may touch `document`/`window` directly: use the host (`useMagidHost()`).
`index.css` only styles inside `.magid-app-root`; the full app's `<body>` rules are in `app-page.css` (main.tsx only).

### The store is only an adapter

`magid-app/src/store/magidStore.ts`: `createMagidInstance(options, host)` creates one `MagidClient` per mount
(`clientType` `react`, storage via the instance's prefs, `disabledCommands` from its `clientConfig`), mirrors
`getState()` into a zustand store, and handles what is UI-only: `notice` → toasts, `viewport` → fullscreen of
`host.fullscreenTarget` (unless the user pref says no), `stylesheets` → `createStylesheetSync(host.stylesheets)`.
The instance reaches components through `MagidContext`; components use `useMagidStore` (`can` via
`useMagidStore((s) => s.can('set-xml'))` re-renders when the server's list changes), `useMagidStoreApi().getState()`
outside rendering, and `usePrefs`/`useUrlHistory`/`useClientConfig`/`useMountOptions`/`useMagidHost`. There are no
module-level singletons, so two Magids can share a page. Component tests wrap in `withMagid(magidTestInstance(), …)`
(`src/test/magidTestInstance.tsx`). Protocol changes belong in the core, never in the store or components.

### Component/UI flow

`App.tsx` decides which top-level screen to show based on store state, not routing (no router
in this app). Two lobbies (owner, 2026-12-06): `WelcomePage`, the client lobby (no session: the remembered servers,
Connect), and `ServerLobbyPage`, the server lobby (the stories to begin there: the default, the last five played, all).
The store opens sessions: `connect` (a new session goes to the lobby, `lobby`, where the server lets the player choose a
story, else straight into its story), `beginLinkedStory` (the link's story, refused with a notice) and
`beginOperatorStory` (story-only). A new session's first answer holds **no scene**: the reply `''` after it fetches one.
While they work, `opening` keeps every screen away so that none flashes by. Otherwise `MagidRoot` renders the elements,
mounted afresh for each scene (keyed by the core's `sceneSerial`: an async input's update of the scene is no new scene)
inside `StoryErrorBoundary`, which shows an error line with "Show the scene again" in place of a scene that throws.
An ended session stays ended: `selectStory` opens no session, End session is remembered (`session.ended`) and stops the
startup connect. With `chrome: 'story'` (embedded) it renders only `MagidRoot` (or a loading/error line), the blocked
banner and toasts. `MagidRoot`/`MagidElement` dispatches
`ParsedElement`s to focused renderers (`MenuScene`, `NarrationText`, `ImageElement`, `CommandButton`,
`VisualFade`, `ResponsesContainer`, `DetachedElement`). `ResponsesContainer` and `MagidRoot` reveal narrations one after
another (each waits for the previous one's `onComplete`, unless it has a `defer`); standalone images (`ImageElement`)
take their turn the same way. `OptionsModal` holds runtime prefs
(server URL, XML selection, toggles, volume); `ServerStatsDashboard` is an admin/debug view over
`server-stats`. `ToastContainer` renders the store's `toasts` queue (used for out-of-sync/error
notices, not routine narration). The Restart story button, the XML picker and Server Stats are shown only when `can(…)` allows
`reload-xml`, `set-xml` and `server-stats` **and** `mayUse(…)` allows the caller `restart`, `choose-story` and
`monitor` (everything until the server announces its categories; older servers don't).

The header (magid-ui-kit.md §13, §14; `menu.test.tsx`) is `expanded` or in `reading` mode (store `menu`, pref
`magid-menu`, a phone starts in reading mode): then only `MenuToggle` is left, in a portal on the host's root, and
problems (`addProblem`: the core's notices, a lost connection) are toasts with "Show menu". `useShortcuts` has M, O and
Esc; `typingTexts` of the instance holds the narrations being typed, which Esc skips first. A story that handles keys itself claims
the plain letters with the client variable `story-keyboard: claimed` (only Alt+M and Alt+O then work).
A choice's hotkeys (`<choice hotkey="w or up arrow">`, the server's `command-hotkeys`) are matched by `lib/hotkeys.ts`
(framework-free; magid-client-js has a copy) and picked by `CommandButton` while it is shown, in the capture phase, so
they come before M and O; Esc, Alt+M and Alt+O stay the client's. Options turns them off ("Story hotkeys",
`storyHotkeysEnabled`, or with all shortcuts); the store shows a toast at the first scene with hotkeys of each story.

The header's buttons follow the screen (`App.tsx`: `storyShown`, `lobbyShown`; `App.test.tsx`): Restart story and
Refresh only with a story on screen (a scene being fetched counts, so they don't blink between scenes); on the server
lobby neither, nor Connect, but Refresh list (`refreshXmlList`, where the player may choose a story) and End session
under the label Disconnect (with a bound server there is neither); on the welcome page Connect.

`DetachedElement` follows the same single-source-of-truth pattern as the core's `ELEMENT_PARSERS`:
`DETACHED_ELEMENT_RENDERERS` maps `element-type` → renderer (`input` → `InputElement`, `image` → `MagidImage`). Add new
detached element types there. The core hands each detached element to the narration whose text holds its anchor, else
to the menu; `by-anchor` elements are rendered at their anchor node (see below), `prepend`/`append` around the menu
description.

**Images** (`magid-app/src/components/MagidImage.tsx`): `MagidImage` draws an author's `<img>`, detached or standalone,
with the author's `class`/`css` on the image itself, `alt`, `width`/`height` (a bare number is pixels) and the
file-request-token for server files (added at render time; it can change). `ImageElement` wraps a standalone one.
`<show image="…">` is different: an image belonging to the narration, whose class and css stay on the narration.

### CSS handling

Two independent CSS mechanisms exist — don't confuse them:
- `magid-app/src/lib/cssUtils.ts` (`createStylesheetSync(target)` → `sync`/`clear`, one per instance) fetches
  server-hosted stylesheets (the core's `state.stylesheets`) as the server has them, and resolves their
  `url(magid:///…)` itself with the client's server address and the file-request-token (`resolveStylesheetAnchors`;
  not `cmd=resolve-magid-protocol`, where the server would use its own address, unreachable behind a proxy or a
  tunnel). Full app: `<link>` tags, with a blob URL when the sheet had anchors or the session header must be sent
  (since `<link href>` can't carry headers). Embedded:
  `<style>`s with the sheet scoped by the core's `scopeStylesheet` (see Mounting).
- The core's `parseMagidCss` turns inline per-element `css` strings into a `style` object (incl. `-mg-abs-x`/`-y`).
  `MenuScene` still applies `menu-css` raw via `style.cssText` and passes `-mg-window-width/height` to
  `host.setWindowSize`.

### Display text: typewriter, typing styles, HTML

`useTypewriter` (`magid-app/src/hooks/useTypewriter.ts`) plays the core's `typingSchedule` (the `DCSTP_` timeline and
typing config: classes `type-by-letter-…`, `type-by-word-…`, `animation-resets-…`), as magid-client-js does. `MenuScene` gates detached "append"
elements on `typingComplete` so they don't appear mid-typing.

Narration and menu descriptions go through the core's
`prepareDisplayText(raw, htmlPolicy, { baseUrl, fileRequestToken, anchors })` (memoized; re-parsed when those change;
`anchors` are the `text-anchor`s of the element's detached elements). The typewriter animates only the visible text,
`truncateHtml` cuts the tree by visible characters (tags and anchors are never typed out; an anchor is one character),
and `magid-app/src/lib/renderHtml.tsx` builds React elements from the tree (never `innerHTML`; `class` → `className`,
`style` → `parseMagidCss`; anchor nodes via its `renderAnchor` callback → `DetachedElement`). The last-letters/words effects apply to the
last text node only, the isolating ones to every text node. The HTML rules themselves (what's prose, what's removed, the
`<title>`/`<img>` processors) are documented in the core.

**Streamed texts** (the core's `streams.ts`, server `development-docs/STREAMING-DESIGN.md`): the instance's client runs
with `streams: true` (a server without streams ignores it). The core turns each `⟪stream:<id>⟫` placeholder into a
`stream` node (one character of the timeline); `renderHtml`'s `renderStream` callback renders it as `StreamText`, which
shows `streams[id].text` from the store as plain text and stays current (classes from the core's
`streamClassName`: `magid-stream`, `-warming-up` / `-receiving` / `-finished`, and the status once finished). The typewriter reaches the stream and moves on;
the stream is never typed out. `dispose()` closes the stream connection.

`renderWithBreaks` (`magid-app/src/lib/renderText.tsx`) renders the text with `TypingStyle` (`byLetter`, `byWord`, and
`…Isolating` variants) and keeps module-level reset bookkeeping, because it is a plain function and must not use hooks.

**Implied classes:** components use the `useImpliedClasses` hook over the core's `applyImpliedClasses` (vars
`implied-classes-of: pattern, …`; whole-class-string patterns `x`, `x*`, `*x`, `*x*`; no chaining). The hook re-derives
on `envVars` changes and never mutates `data`. Applied to narration, menu (`menu-class`, also on `<main>`), command
buttons (`command-class`) and input elements.

### Preferences

`magid-app/src/prefs/prefHelper.ts`: `createPrefs(prefix)` wraps `localStorage` (`get/set/getBoolean/getDouble`,
keyed by `PREF_KEYS`, every key prefixed with the instance's `storagePrefix`) and `createUrlHistory(prefs)` is a small
MRU list of previously used server addresses; components get them with `usePrefs()`/`useUrlHistory()`. This is the
only persistence mechanism in the app (besides in-memory Zustand state) — session id and file
request token are also persisted here so sessions survive a reload.

### Known intentional gaps

`menu-position` is accepted as a config var but only logged via `console.warn` and never acted
on — this mirrors the JFX reference client, where the handler is dead code (`if (true) return`).
Don't implement it without checking whether the JFX client's behavior has actually changed.

### Operator config vs. user options

`magid-app/src/config/clientConfig.ts` is a compiled-in, non-user-editable flag set for the operator/story
owner (e.g. whether to show the Connect and Restart story buttons,
`showConnectButton`/`showResetServerButton`; an embedding page overrides it per instance with
`MagidMountOptions.clientConfig`, read through `useClientConfig()`) — distinct from `OptionsModal`,
which holds end-user-adjustable runtime preferences.
