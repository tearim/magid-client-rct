# Magid React Client

Web-ready React client for the Magid server.

This project mirrors an earlier JavaFX desktop client and is designed to make Magid easier to deploy, access, and evolve without requiring a desktop app installation.

> Status: this client is currently a prototype.
>
> The Magid server is not yet publicly available, so production deployment/running is not a primary focus yet.

## What's new in 0.3.0

A major design overhaul, bugfixes and new features (on `@magiden/client-core` 0.9.5):

- **The Magid UI kit** (`magid-app/src/ui/magid-ui.css`, brief in [`magid-ui-kit.md`](magid-ui-kit.md)): light, dark
  and system themes (Options), the mem-cat logo, self-hosted fonts (also in embedded instances), icons and a web
  manifest. A story's own CSS still wins over the client's defaults.
- **Two lobbies:** the client lobby (welcome page) lists the servers you connected to before, the latest first and then
  all by name; "add" connects to a new one, Info shows its address and the stories last played. Connect lands in the
  server lobby, which lists its stories (the default one, the last five played there, all of them), each with
  ▶ Begin. Options: Arm (set the story in the current session) and ▶ Begin (connect if needed, set it, start it).
- **The header:** Restart story (was "Reset server"); Connect reads Refresh while there is a session.
  Since 0.3.0 the header offers only what does something on the screen it is on: Restart story and Refresh with a
  story on screen; on the server lobby Refresh list (loads the server's stories again) and Disconnect (End session
  under the name it has there); on the welcome page Connect.
- **An ended session stays ended:** after End session the client connects again only when you ask it to.
- **Shared links** may name the server, a story to begin at once, the menus and the theme; see "Sharing a story".
- **Reading mode:** the header collapses to one button over the story (`M`, or the toggle at its right edge); phones
  start that way. `O` opens the Options; a checkbox there switches the shortcuts off.
- **Fixes:** server errors show the server's own message instead of "Cannot synchronize"; readable Server Stats
  for limits the server withholds; dialogs keep keyboard focus; tests run from any spelling of the Windows drive.

## What this repository contains

- **`magid-app/`** — the actual React + TypeScript application (Vite-based)

> Note: this client was initially generated with Claude under close human supervision, with parts hand-crafted and refined.

## What is Magid?

Magid is a declarative storytelling engine centered on XML/Markdown-authored stories.

<img width="80%" alt="Magid screenshot that shows how XML becomes client response" src="https://github.com/user-attachments/assets/b6b5f35e-a9f7-4c0c-9395-05a06d1f91a8" />


At runtime, the server exposes an HTTP API and returns JSON responses that describe what the client should render:

- narration/text blocks
- interactive menu choices and standalone commands
- visual transitions
- dynamic theming/CSS configuration
- background music references

This React client is the web counterpart of the JavaFX client and follows the same server contract.

## Architecture summary (current prototype)

### Component flow (`magid-app/src/components`)

- `App.tsx` is the shell: header, status feedback, the startup, and which screen shows: `WelcomePage` (the client
  lobby: servers), `ServerLobbyPage` (the server lobby: stories) or `MagidRoot` (the story).
- `ServerStatsDashboard.tsx` shows the server's statistics (for moderators and admins).
- `MagidRoot.tsx` is the central dispatcher that maps parsed protocol elements to concrete UI components.
- `ResponsesContainer.tsx` preserves server response order and handles blocking visual transitions before unlocking later elements.
- `MenuScene.tsx`, `NarrationText.tsx`, `CommandButton.tsx`, and `VisualFade.tsx` are focused renderers for protocol element types.
- `OptionsModal.tsx` manages runtime client preferences (server URL, theme, story selection with Arm and ▶ Begin,
  toggles, volume).

### UI kit and embedding (`magid-app/src/ui`, `magid-app/src/embed`)

- `magid-ui.css` holds the kit's tokens and components (`mg-` classes); `theme.ts` applies and follows the theme,
  `fonts.ts` declares the fonts on the page, `useDialogFocus` keeps keyboard focus in a dialog.
- `mountMagid` mounts the app or an embedded story into any element (see "Embedding Magid in a page").

### Hooks (`magid-app/src/hooks`)

- `useMagidCommand` exposes a stable command callback that routes user actions into store-driven server requests.
- `useTypewriter` implements timeline-aware progressive text rendering (`DCSTP_...`) with cleanup-safe timers.
- `useAudio` attaches/cleans looping background audio per scene; the volume follows without restarting the track.

### API layer (`magid-app/src/api`)

- All story communication goes through `@magiden/client-core`'s `MagidClient` (see the store); the core also resolves
  `magid://` anchors and recovers lost sessions.
- `magidClient.ts` keeps the client's `client-type` (`react`) and the Server Stats request.

### Lib layer (`magid-app/src/lib`)

- Response parsing and timeline markers live in `@magiden/client-core` (`ELEMENT_PARSERS`, `parseTextSegments`).
- `cssUtils.ts` injects/clears server-provided stylesheets of one Magid instance (scoped to it when embedded).
- `renderText.tsx` handles line-break-preserving text rendering helpers.

### State management (`magid-app/src/store`)

This project uses **Zustand** (`magidStore.ts`): each mounted Magid gets its own store (over its own core client) for connection status, parsed elements, config/env vars, CSS state, and command loading/error flow, reached through a React context.

Zustand was selected because it fits the app's protocol-driven architecture:

- lightweight API with minimal boilerplate (faster to evolve during prototype work),
- easy React integration via selectors/hooks without Redux-style ceremony,
- simple colocated actions for async command flow (`sendCommand`) and immediate side-effects (config/CSS/app vars),
- enough structure for global cross-component state, while keeping components and utility modules small.

## Magid protocol (quick overview)

- Requests are sent to a base URL using `?cmd=...` for server commands (for example `server-status`, `list-xmls`,
  `reload-xml`, `set-xml`); a reply to the story (a menu choice) goes out as `?cmd=story-reply&reply=...`.
- Responses are JSON objects containing protocol keys such as `menu`, `narration`/`text`, `command`, `visual`, `config`, or a `responses` array.
- `magid://` anchors in response strings are resolved to the configured base server URL.
- Text can include `DCSTP_` timeline markers to trigger typewriter-style progressive rendering.

For deeper protocol and architecture details, see `CLAUDE.md` and `@magiden/client-core`'s `src/protocol.ts`.

## Requirements

- **Node.js** `20.19+` or `22.12+` (Node 22 LTS recommended)
- **npm** `10+`

## Installation

### 1) Install/upgrade Node.js

#### Windows

```powershell
winget install OpenJS.NodeJS.LTS
```

#### macOS (Homebrew)

```bash
brew install node@22
```

If needed, link it:

```bash
brew link --overwrite --force node@22
```

#### Linux

Use your distro package manager, or install via NVM (recommended for consistent Node versions).

NVM (Ubuntu/Debian/Fedora/Arch and others):

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
nvm install 22
nvm use 22
```

Then reopen your terminal so PATH updates are applied.

Verify:

```powershell
node --version   # should be v22.x.x or v20.19+
npm --version
```

### 2) PowerShell execution policy (Windows only, if needed)

If you get `running scripts is disabled on this system` while running npm scripts:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### 3) Install dependencies

```powershell
cd magid-app
npm install
```

## Run in development

```powershell
cd magid-app
npm run dev
```

Default local URL: `http://localhost:5173`

The dev server proxies `/magid` to a Magid server on `http://localhost:8090`; a link can name it (`?server=/magid`),
e.g. through a tunnel.

### Sharing a story: the link

```
https://host/?server=/magid&story=aliasworld/alias-world.xml&menus=none&theme=dark
```

| Parameter | Values | |
|---|---|---|
| `server` | an address, absolute or relative to the page | the server; it replaces the saved one. `magidServer`, its earlier name, works too |
| `story` | a story's id, as the server lists it | begins at once, without the lobby. A session that already plays it goes on; reloading the page never begins it again |
| `menus` | `none`, `minimize`, `full`, `always` | the story alone; the header collapsed to its toggle; shown; shown without a toggle. Without it, as the player left it |
| `theme` | `light`, `dark`, `default` (the system's) | for this visit; the player's saved theme stays |

A link only asks. `config.json` (below) comes first: a bound server ignores `server`, a closed pool takes only its own,
and the same goes for stories; `story-only` controls ignore `menus`. Then the server: a story it doesn't list, or a
choice it doesn't allow, gets a notice, and the player is where they would be without the link.

## Build for production

```powershell
cd magid-app
npm run build
```

Build output is generated in `magid-app/dist/`.

### Runtime configuration: `config.json`

A `config.json` beside `index.html` decides, when the app starts, which servers and stories the player may reach
(Magid's `development-docs/PACKAGING-PLAN.md`, decision D1). One build serves every setup; Magid's packaging tool
writes the file. Without it, the app is as before: the player chooses servers and stories.

```json
{
  "client-servers-freedom": "bound",
  "client-server": "/magid",
  "client-story-freedom": "bound",
  "client-story": "versicherung-story/integria-versicherung.xml"
}
```

- `client-servers-freedom` and `client-story-freedom`: `open` (the default), `closed` or `bound`. A bound story needs
  a bound server.
- `client-server`: with bound servers, the one server, absolute or relative to the page (`/magid` behind a reverse
  proxy); with open servers, the one to start on while the player has none saved. `client-servers`: with closed servers, the pool, a list of such addresses.
- `client-story`: with a bound story, optional; without it the server's default story plays. `client-stories`: with
  closed stories, the list of the stories the player may begin (ids as the server's story list names them).
- `client-controls`: `full` (the default) or `story-only`: the story without header, lobby or Options, whatever the
  freedoms. With closed stories it begins the first of them.
- **Servers.** Closed: the welcome page lists the pool and nothing else, the Options have no server address, and a
  link's `?server=` is followed only to a server of the pool. Bound: the same with one server, and the client connects
  by itself and offers no Disconnect.
- **Stories.** Closed: the server lobby and the Options offer only the pool's stories that the server lists, and no
  "Default story" (it may be another; where the server doesn't let the player choose, it is all there is). Bound (on a bound server): only the story is shown, with no welcome page, lobby,
  header, End session or Options.
- **A new session** opens on the server lobby where the server lets the player choose a story, and goes straight into the
  story where it doesn't.
- The client enforces this in its store (`setBaseUrl`, `selectStory`, `beginStory` refuse what the freedoms don't
  allow), whatever a link or a saved setting says; the screens leave out what would be refused. The server enforces
  its own story freedom on its side.
- A configuration the client can't follow (a bound story on a server that isn't bound, a missing or empty pool, a
  bound server without an address, invalid JSON) shows an error instead of the app. An HTML page in place of the file
  (a server's single-page fallback) counts as no file.
- Not built yet: "Play again" at a story's end (it waits for the server to say a story has ended, PACKAGING-PLAN D17).

## Embedding Magid in a page

Magid can also live inside one element of a page that isn't its own, without an iframe:

```powershell
npm run build:embed   # → magid-app/dist-embed/magid-embed.js + magid-embed.css (deploy both side by side)
```

```html
<section id="story" style="height: 600px"></section>
<script type="module">
  import { mountMagid } from './magid-embed.js';
  const magid = mountMagid(document.getElementById('story'), {
    baseUrl: 'https://stories.example.org',
    story: 'oasis/oasis.xml',        // loaded for a new session; a returning player resumes their session
  });
  // magid.unmount();
</script>
```

By default the story renders into a shadow root of the element, so the page's CSS and the story's CSS don't affect
each other, and only the story is shown (no header, Options or lobby). Options: `chrome: 'full'`, `isolation: 'none'`
(CSS in the page's `<head>`, scoped to the element), `fullscreen: 'element'`, `storagePrefix`, `clientConfig`.
The page's origin must be in the server's `magid.server.allowed-cors-origins`. An `<iframe>` of the full app is the
zero-effort alternative. Try it in dev at `http://localhost:5173/examples/embed.html`; design and decisions are in
[`EMBEDDING-PLAN.md`](EMBEDDING-PLAN.md).

## Available scripts (inside `magid-app`)

| Command | Description |
|---|---|
| `npm run dev` | Start the development server with HMR |
| `npm run build` | Type-check and build for production |
| `npm run build:embed` | Build the embeddable Magid (`dist-embed/`) |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run test` | Run tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run icons` | Render the PNG/ICO icons and the web manifest from the logo |

`npm test` passes arguments on to Vitest: `npm test -- OptionsModal.test.tsx`.

## Troubleshooting

### `Cannot find native binding` / rolldown error

This usually means `node_modules` was installed on a different machine or Node version.

Reinstall from the repository root (`magid-app` is an npm workspace; its lockfile, `package-lock.json`, is in the
root and lists the native packages for Windows, macOS and Linux, so keep it):

```sh
rm -rf node_modules magid-app/node_modules   # PowerShell: Remove-Item -Recurse -Force node_modules, magid-app/node_modules
npm ci
```
