# Magid UI Kit — implementation brief for Claude Code

> Version 1.0 · 2026-12-06 · Self-contained: everything needed is in this file.

---

## 0. Preamble

### What this is
This file is the single source of truth for the Magid visual language: colours,
type, corners, components, motion, the mem-cat logo and the favicon. It is
written for Claude Code to apply across several Magid client repositories
(e.g. `magid-client-rct` and future clients), so that every client looks and
behaves the same without copying code between repos by hand.

### How to use it
1. Read the whole file before changing anything.
2. In each repo, create ONE global stylesheet `magid-ui.css` from §2–§6 and
   import it once at the app root. Do not scatter tokens into component files.
3. Add the theme bootstrap script (§3.2) to the HTML `<head>` and the theme
   control to the Options modal (§3.3).
4. Migrate existing components to the `mg-` classes (§5), replacing ad-hoc
   colours (e.g. `#1a1a2e`, `#4a4aff`, `#2a6a2a`, `#7a7aff` in
   `OptionsModal.module.css`) with tokens. CSS Modules may keep local class
   names, but every colour, radius, border, shadow and duration in them must
   come from a `--mg-*` variable.
5. Drop in the logo (§8) and favicon (§9) exactly as given.
6. Make every screen work from phone to ultrawide (§7).
7. Run the checklist in §12 before finishing. Report anything you could not
   apply instead of inventing a substitute.

### Non-negotiable rules
- **Palette only.** Every colour in the product comes from §1. Never introduce
  a new hex value. Derived shades are made with `color-mix()` from tokens and
  always have a hex fallback (§1.6, §10).
- **Tokens, not values.** Components use semantic tokens (`--mg-surface`,
  `--mg-text-muted`…), never raw palette tokens and never hex. Themes swap the
  semantic layer only.
- **Two themes, one markup.** `data-theme="dark|light"` on `<html>`. The user
  picks System / Light / Dark in Options; System (the OS setting) is the default.
- **Colour jobs are exclusive.**
  - Crimson = identity (logo, key numbers) and "careful" (danger, unread badge).
    Never a "go" action.
  - Green = confirm / success / online. Nothing else.
  - Action blue = links, focus rings, selection, info.
  - Category colours = labels only (roles, avatars, chart series). They never
    mean good or bad.
  - Status dots (green / yellow / red) are dots and icons only, never text.
- **Never colour alone.** Status dots have a text label; role pills have text;
  avatars have initials; danger buttons have an icon and a label.
- **Accessible by default.** Text ≥ 4.5:1, large text / icons / borders ≥ 3:1
  (all pairs in §1 are pre-checked). Real `<button>`, `<a>`, `<input>`,
  `<select>`, `<label>` elements; visible `:focus-visible`; all motion honours
  `prefers-reduced-motion`.
- **Progressive enhancement.** Rotating borders, colour transitions, blur and
  `color-mix()` are enhancements with plain fallbacks (§10).

### Contents
1. Palette and design tokens
2. Typography, corners, spacing, motion tokens
3. Theming: System / Light / Dark
4. Edges: tinted (default) and plain
5. Components and class logic
6. Motion and interaction
7. Responsive layout: phone, tablet, desktop, ultrawide
8. Logo: the mem-cat (glance on hover, idle blink)
9. Favicon set
10. Cross-browser support and fallbacks
11. Reference markup: header, Options modal, Server Stats
12. Per-repo migration checklist
13. Header: menu toggle and reading mode
14. Keyboard shortcuts
15. Icon family

---

## 1. Palette and design tokens

### 1.1 Core palette (identity)
| Token | Hex | Name |
|---|---|---|
| `--mg-ghost` | `#fdfcfe` | Ghost (near-white) |
| `--mg-cream` | `#fffee4` | Cream |
| `--mg-slate` | `#7a8eaf` | Slate blue |
| `--mg-crimson` | `#c80024` | Crimson |
| `--mg-brown` | `#4d3120` | Brown |
| `--mg-night` | `rgb(9 10 10)` (`#090a0a`) | Near-black, neutral (owner, 2026-12-06; was `#140005`) |

Note: Ghost and Cream have identical luminance (1.0:1). They differ only in
hue, so a Cream element on a Ghost page always needs a border.

### 1.2 Status (dots and icons only)
| Token | Hex | Meaning |
|---|---|---|
| `--mg-status-online` | `#22c55e` | online / healthy |
| `--mg-status-offline` | `#facc15` | offline / warning |
| `--mg-status-error` | `#ef4444` | error / critical |

In light mode a status dot ALWAYS carries a 1.5px Brown ring (the dot alone
is below 3:1 on Cream; the ring makes it pass).

### 1.3 Functional colours (per theme)
| Role | Dark | Light | Used for |
|---|---|---|---|
| Confirm / success | `#6cc48a` (9.6:1) | `#2b7a4b` (5.2:1) | Save, Arm, "done" text, confirm borders |
| Danger text | `#ff5c72` (6.8:1) | `#c80024` (5.9:1) | error text, destructive labels |
| Crimson text (`--mg-crimson-text`) | `#ff5c72` (6.6:1) | `#c80024` (5.9:1) | Crimson accents in text below 24px, e.g. the lobby's story count (added 2026-12-25) |
| Action / link / focus / info | `#a9b8d4` (10.2:1) | `#4b5f82` (6.3:1) | links, focus ring, selected chips, "you" |
| Warning text | `#facc15` (13.3:1) | `#4d3120` (11.6:1) + yellow icon | warnings |
| Muted text | `#7a8eaf` (6.1:1) | `#5c6f8f` (5.0:1) | labels, hints, metadata |

Crimson is only 3.4:1 on Near-black: in dark mode it is allowed for icons,
the logo and large numbers (≥ 24px), never for body text.

### 1.4 Category colours (labels only; from the "sunset" set)
| Token | Base | Text on dark | Text on light | Default use |
|---|---|---|---|---|
| `--mg-cat-sky` | `#5772a8` | `#aab7d3` | `#44527a` | avatars, charts only (close to action blue) |
| `--mg-cat-periwinkle` | `#6059a6` | `#aeaad2` | `#4b4079` | role: Player |
| `--mg-cat-lavender` | `#8265a4` | `#c0b0d1` | `#634977` | role: Author |
| `--mg-cat-plum` | `#814d89` | `#bfa4c4` | `#623764` | role: Admin |
| `--mg-cat-mauve` | `#9a5b87` | `#ccacc2` | `#744263` | role: Moderator |
| `--mg-cat-rose` | `#ab546a` | `#d4a8b4` | `#813c4e` | avatars, charts only (close to Crimson) |

- Guest / unauthenticated: no category colour — neutral dashed outline badge.
- Fill = base at 28% (dark) / 16% (light); border = base at 50% / 45%.
  All text-on-fill pairs pass AA (5.4–7.3:1).
- Avatar colour = `hash(userId) % 6`, stable per user.
- Chart series order (keeps neighbours apart): sky, plum, rose, periwinkle,
  mauve, lavender. Adjacent hues (lavender/plum/mauve) are only ~12 ΔE apart —
  never rely on them side by side without labels or line styles.

### 1.5 Precedence
Status beats category: if an Admin row is in an error state, error styling wins.

### 1.6 The token sheet (`magid-ui.css`, part 1)

```css
/* ---------- registered properties (animated) ---------- */
@property --mg-angle { syntax: "<angle>"; inherits: false; initial-value: 135deg; }
@property --mg-b1    { syntax: "<color>"; inherits: false; initial-value: transparent; }
@property --mg-b2    { syntax: "<color>"; inherits: false; initial-value: transparent; }

:root {
  /* core */
  --mg-ghost: #fdfcfe; --mg-cream: #fffee4; --mg-slate: #7a8eaf;
  --mg-crimson: #c80024; --mg-brown: #4d3120; --mg-night: rgb(9 10 10);
  /* status */
  --mg-status-online: #22c55e; --mg-status-offline: #facc15; --mg-status-error: #ef4444;
  /* category bases */
  --mg-cat-sky: #5772a8; --mg-cat-periwinkle: #6059a6; --mg-cat-lavender: #8265a4;
  --mg-cat-plum: #814d89; --mg-cat-mauve: #9a5b87; --mg-cat-rose: #ab546a;
}

/* ---------- DARK (default when data-theme="dark") ---------- */
:root[data-theme="dark"] {
  color-scheme: dark;
  --mg-page: var(--mg-night);
  /* the dark surfaces follow --mg-night: mixed with Brown they come out faintly sepia */
  --mg-surface: color-mix(in srgb, var(--mg-night) 88%, var(--mg-brown));
  --mg-surface-head: color-mix(in srgb, var(--mg-night) 80%, var(--mg-brown));
  --mg-line: var(--mg-brown);
  --mg-track: color-mix(in srgb, var(--mg-night) 70%, var(--mg-brown));
  --mg-text: var(--mg-cream);
  --mg-text-strong: var(--mg-ghost);
  --mg-text-muted: #7a8eaf;
  --mg-confirm: #6cc48a;
  --mg-danger: #ff5c72;
  --mg-action: #a9b8d4;
  --mg-action-fill: rgba(169, 184, 212, .16);
  --mg-warning: #facc15;
  --mg-focus: #a9b8d4;
  /* button fills: rest (slightly lighter than page) → hover (darker / black) */
  --mg-btn-r1: color-mix(in srgb, var(--mg-night) 86%, var(--mg-brown));
  --mg-btn-r2: color-mix(in srgb, var(--mg-night) 93%, var(--mg-brown));
  --mg-btn-h1: color-mix(in srgb, var(--mg-night) 55%, #000); --mg-btn-h2: #000000;
  --mg-danger-r1: color-mix(in srgb, var(--mg-night) 80%, var(--mg-crimson));
  --mg-danger-r2: color-mix(in srgb, var(--mg-night) 89%, var(--mg-crimson));
  --mg-danger-h1: #140004; --mg-danger-h2: #0a0002; /* black 90% / 95% + crimson */
  --mg-confirm-r1: color-mix(in srgb, var(--mg-night) 86%, var(--mg-status-online));
  --mg-confirm-r2: color-mix(in srgb, var(--mg-night) 92%, var(--mg-status-online));
  --mg-confirm-h1: #031008; --mg-confirm-h2: #010804; /* black 92% / 96% + green */
  /* tinted-edge start colour */
  --mg-edge-quiet: var(--mg-brown);
  /* modal glass */
  --mg-modal-bg: color-mix(in srgb, var(--mg-night) 88%, transparent);
  --mg-modal-filter: blur(4.5px) grayscale(.4) drop-shadow(-4px 14px 6px #4d3120);
  --mg-backdrop: color-mix(in srgb, var(--mg-night) 45%, transparent);
  /* category text + fill strength */
  --mg-cat-fill: 28%; --mg-cat-border: 50%;
  --mg-cat-sky-text: #aab7d3; --mg-cat-periwinkle-text: #aeaad2; --mg-cat-lavender-text: #c0b0d1;
  --mg-cat-plum-text: #bfa4c4; --mg-cat-mauve-text: #ccacc2; --mg-cat-rose-text: #d4a8b4;
  --mg-dot-ring: transparent;
}

/* ---------- LIGHT ---------- */
:root[data-theme="light"] {
  color-scheme: light;
  --mg-page: var(--mg-ghost);
  --mg-surface: var(--mg-cream);
  --mg-surface-head: #f1eed4;     /* cream 92% + brown */
  --mg-line: #d8d1b9;             /* cream 78% + brown */
  --mg-track: #e4dfc7;            /* cream 85% + brown */
  --mg-text: var(--mg-night);
  --mg-text-strong: var(--mg-night);
  --mg-text-muted: #5c6f8f;
  --mg-confirm: #2b7a4b;
  --mg-danger: #c80024;
  --mg-action: #4b5f82;
  --mg-action-fill: rgba(75, 95, 130, .12);
  --mg-warning: var(--mg-brown);   /* + yellow icon */
  --mg-focus: #4b5f82;
  /* flat fills: rest (slightly darker than surroundings) → hover (white) */
  --mg-btn-r1: #faf8de; --mg-btn-r2: #faf8de;     /* cream 97% + brown */
  --mg-btn-h1: var(--mg-ghost); --mg-btn-h2: var(--mg-ghost);
  --mg-danger-r1: #fbecd7; --mg-danger-r2: #fbecd7; /* cream 93% + crimson */
  --mg-danger-h1: #fbf2f5; --mg-danger-h2: #fbf2f5; /* ghost 96% + crimson */
  --mg-confirm-r1: #e7f8d5; --mg-confirm-r2: #e7f8d5; /* cream 89% + green */
  --mg-confirm-h1: #f0f9f4; --mg-confirm-h2: #f0f9f4; /* ghost 94% + green */
  --mg-edge-quiet: var(--mg-slate);
  --mg-modal-bg: rgba(255, 254, 228, .88);
  --mg-modal-filter: blur(4.5px) grayscale(.4) drop-shadow(-4px 14px 4px #c80024);
  --mg-backdrop: color-mix(in srgb, var(--mg-night) 30%, transparent);
  --mg-cat-fill: 16%; --mg-cat-border: 45%;
  --mg-cat-sky-text: #44527a; --mg-cat-periwinkle-text: #4b4079; --mg-cat-lavender-text: #634977;
  --mg-cat-plum-text: #623764; --mg-cat-mauve-text: #744263; --mg-cat-rose-text: #813c4e;
  --mg-dot-ring: var(--mg-brown);
}
```

The `#…` values marked with a mix comment are the exact results of the named
`color-mix()`. They are stored as hex on purpose (maximum browser support).
If a value must be recomputed, use `color-mix(in srgb, A p%, B)`.

---

## 2. Typography, corners, spacing, motion tokens

### 2.1 Fonts (final pairing: Newsreader + Geist)
- Serif (titles, story names, big numbers): **Newsreader** (variable, optical sizes).
- Sans (UI, buttons, labels, body): **Geist**.
- Mono (UIDs, file paths, XML): **Geist Mono**.

Load from Google Fonts (or self-host the same families if the repo already
self-hosts fonts):
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400..700&family=Geist:wght@400..700&family=Geist+Mono:wght@400..600&display=swap">
```

```css
:root {
  --mg-font-serif: "Newsreader", Georgia, "Times New Roman", serif;
  --mg-font-sans:  "Geist", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --mg-font-mono:  "Geist Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;

  --mg-fs-xs: .75rem;  --mg-fs-sm: .875rem; --mg-fs-md: 1rem;
  --mg-fs-lg: 1.375rem; --mg-fs-xl: 1.75rem; --mg-fs-display: clamp(1.9rem, 6vw, 3rem);
  --mg-label-tracking: .08em;   /* small caps labels: SESSIONS, UID … */
}
```

### 2.2 Corners: the "Jaw" style (asymmetric)
Sharp top corners like the cat's ears; one swept bottom-right corner like his
jaw. One direction everywhere — never mirror it.

```css
:root {
  --mg-r-control: 2px 2px 12px 2px;  /* buttons, inputs, selects, UID chips */
  --mg-r-pill:    3px 3px 10px 3px;  /* chips, role pills, badges */
  --mg-r-card:    3px 3px 18px 3px;  /* cards, tables, panels */
  --mg-r-modal:   4px 4px 28px 4px;  /* modals, large surfaces */
  --mg-r-round:   50%;               /* avatars, status dots, logo frame: ALWAYS round */
}
```
Tiny elements (< 16px: dots, checkboxes) stay round/square — asymmetric corners
there look like rendering bugs.

### 2.3 Spacing and sizing
```css
:root {
  --mg-space-1: 4px; --mg-space-2: 8px; --mg-space-3: 12px;
  --mg-space-4: 16px; --mg-space-5: 24px; --mg-space-6: 32px; --mg-space-7: 48px;
  --mg-control-h: 44px;       /* min touch target */
  --mg-control-h-sm: 32px;    /* icon buttons inside dense rows */
  --mg-border-w: 1px;         /* light theme overrides to 1.5px, see §4 */
}
```

### 2.4 Motion
```css
:root {
  --mg-dur-hover: 1s;      /* border rotation + fill change */
  --mg-dur-quick: .3s;     /* logo glance, small UI feedback */
  --mg-ease: ease;
}
@media (prefers-reduced-motion: reduce) {
  :root { --mg-dur-hover: 0s; --mg-dur-quick: 0s; }
}
```

---

## 3. Theming: System / Light / Dark

### 3.1 Model
- Stored preference: `"system" | "light" | "dark"`, key `magid-theme` in
  `localStorage`. Default `"system"`.
- Effective theme is written to `<html data-theme="dark|light">`.
- In `"system"` mode, follow `prefers-color-scheme` live (listen for changes).

### 3.2 Bootstrap (put inline in `<head>`, before any CSS paints — avoids a flash)
```html
<script>
(function () {
  var pref = 'system';
  try { pref = localStorage.getItem('magid-theme') || 'system'; } catch (e) {}
  var dark = pref === 'dark' ||
    (pref === 'system' && window.matchMedia &&
     window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme-pref', pref);
})();
</script>
```
CSS fallback when JS is off: put `data-theme="dark"` on `<html>` in the static
HTML; the script overrides it.

### 3.3 Runtime helper (framework-agnostic)
```js
// magid-theme.js
const KEY = 'magid-theme';
const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

export function getThemePref() {
  try { return localStorage.getItem(KEY) || 'system'; } catch { return 'system'; }
}
export function applyTheme(pref = getThemePref()) {
  const dark = pref === 'dark' || (pref === 'system' && !!mq && mq.matches);
  const root = document.documentElement;
  root.setAttribute('data-theme', dark ? 'dark' : 'light');
  root.setAttribute('data-theme-pref', pref);
}
export function setThemePref(pref) {
  try { localStorage.setItem(KEY, pref); } catch {}
  applyTheme(pref);
}
// keep "system" live
if (mq) {
  const onChange = () => { if (getThemePref() === 'system') applyTheme('system'); };
  mq.addEventListener ? mq.addEventListener('change', onChange) : mq.addListener(onChange);
}
```
React: wrap in a `useTheme()` hook that returns `[pref, setThemePref]`;
don't duplicate the logic.

### 3.4 Theme control in the Options modal
A three-way segmented radio group. Saved immediately on change (no need to
press Save); Cancel does not revert it.
```html
<fieldset class="mg-segmented" role="radiogroup">
  <legend class="mg-field__label">Theme</legend>
  <label><input type="radio" name="mg-theme" value="system" checked> System</label>
  <label><input type="radio" name="mg-theme" value="light"> Light</label>
  <label><input type="radio" name="mg-theme" value="dark"> Dark</label>
</fieldset>
```

---

## 4. Edges: tinted (default) and plain

Every outlined element has a two-colour gradient border that runs from a quiet
colour (`--mg-edge-quiet`) to the element's accent (`--mg-edge`). On hover it
rotates 180° (§6).

Switch: add `mg-edges-plain` to `<html>` (or any container) to get flat,
single-colour borders. Tinted is the default; there is no user-facing control
for this unless asked.

Light theme draws borders at 1.5px so the gradient reads on Cream:
```css
:root[data-theme="light"] { --mg-border-w: 1.5px; }
```

---

## 5. Components and class logic

### 5.1 Naming
- Prefix everything with `mg-`. Block / element / modifier:
  `mg-btn`, `mg-btn__icon`, `mg-btn--danger`.
- State via attributes first, classes second: `aria-pressed`, `aria-selected`,
  `aria-checked`, `:disabled`, `[data-state]`. Use `is-*` classes only when no
  attribute fits.
- Data-driven variants via `data-*`: `data-role="admin"`, `data-cat="2"`,
  `data-state="online"`, `data-level="warn"`.

### 5.2 The base "ghost" surface (shared by buttons, inputs, selects, chips)
```css
.mg-ghost {
  --mg-edge: var(--mg-slate);
  --mg-r1: var(--mg-btn-r1); --mg-r2: var(--mg-btn-r2);
  --mg-h1: var(--mg-btn-h1); --mg-h2: var(--mg-btn-h2);
  --mg-b1: var(--mg-r1); --mg-b2: var(--mg-r2);
  border: var(--mg-border-w) solid transparent;
  background:
    linear-gradient(180deg, var(--mg-b1), var(--mg-b2)) padding-box,
    linear-gradient(var(--mg-angle), var(--mg-edge-quiet), var(--mg-edge)) border-box;
  color: var(--mg-text);
  transition: --mg-angle var(--mg-dur-hover) var(--mg-ease),
              --mg-b1 var(--mg-dur-hover) var(--mg-ease),
              --mg-b2 var(--mg-dur-hover) var(--mg-ease);
}
.mg-ghost:hover,
.mg-ghost:focus-visible { --mg-angle: 315deg; --mg-b1: var(--mg-h1); --mg-b2: var(--mg-h2); }

.mg-edges-plain .mg-ghost {
  background: linear-gradient(180deg, var(--mg-b1), var(--mg-b2));
  border-color: var(--mg-edge);
}
```

### 5.3 Buttons
```css
.mg-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: var(--mg-space-2);
  min-height: var(--mg-control-h); padding: 0 18px;
  border-radius: var(--mg-r-control);
  font: inherit; font-family: var(--mg-font-sans); font-size: var(--mg-fs-md);
  white-space: nowrap; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.mg-btn__icon { width: 16px; height: 16px; flex: none; color: var(--mg-btn-icon, currentColor); }
.mg-btn--sm   { min-height: var(--mg-control-h-sm); padding: 0 12px; font-size: var(--mg-fs-sm); }
.mg-btn--icon { width: var(--mg-control-h-sm); min-height: var(--mg-control-h-sm); padding: 0; }

/* intents (only these) */
.mg-btn--neutral { --mg-edge: var(--mg-slate); --mg-btn-icon: var(--mg-text-muted); }
.mg-btn--warm    { --mg-edge: var(--mg-text); --mg-btn-icon: var(--mg-text); } /* e.g. Restart story */
.mg-btn--danger  {
  --mg-edge: var(--mg-crimson); --mg-btn-icon: var(--mg-crimson); font-weight: 600;
  --mg-r1: var(--mg-danger-r1); --mg-r2: var(--mg-danger-r2);
  --mg-h1: var(--mg-danger-h1); --mg-h2: var(--mg-danger-h2);
}
.mg-btn--confirm {
  --mg-edge: var(--mg-status-online); --mg-btn-icon: var(--mg-confirm); font-weight: 600;
  --mg-r1: var(--mg-confirm-r1); --mg-r2: var(--mg-confirm-r2);
  --mg-h1: var(--mg-confirm-h1); --mg-h2: var(--mg-confirm-h2);
}
.mg-btn:disabled { opacity: .45; cursor: not-allowed; }
```
Usage rules:
- Markup: `<button class="mg-btn mg-ghost mg-btn--danger">`.
- One confirm button per view (Save). Arm XML is also `--confirm` (it commits).
- Danger: End session, delete, reset-with-data-loss. Always icon + label.
- Header trio share shape, fill and text colour; they differ only in icon and
  edge colour: Restart story `--warm` (⏮), Connect `--neutral` (plug; Refresh ↻ while there is a session),
  End session `--danger` (power).
- The header offers only what does something on the screen it is on. Story on screen: Restart story, Refresh,
  End session. Server lobby: Refresh list `--neutral` (↻; loads the server's stories again) and End session under
  the name Disconnect (the same `--danger` button); no Restart story, no Connect/Refresh. Welcome page: Connect.
- No solid Crimson-filled buttons. The only solid Crimson fills are the logo
  and the unread badge.

### 5.4 Fields
```css
.mg-field { display: flex; flex-direction: column; gap: 6px; }
.mg-field__label { font-size: var(--mg-fs-sm); font-weight: 600; color: var(--mg-text); }
.mg-field__hint  { margin: 0; font-size: .8125rem; color: var(--mg-text-muted); }
.mg-input, .mg-select {
  --mg-edge: var(--mg-crimson);
  min-height: 40px; padding: 0 10px; box-sizing: border-box;
  border-radius: var(--mg-r-control);
  font: inherit; font-size: .9375rem; color: var(--mg-text);
}
.mg-select {
  -webkit-appearance: none; appearance: none; padding-right: 32px;
  background-image: /* chevron */ url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%237a8eaf' stroke-width='1.6' stroke-linecap='round'%3E%3Cpath d='M1 1.5l5 5 5-5'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 12px center;
}
/* .mg-ghost's background shorthand would erase the chevron, so combine them: */
.mg-select.mg-ghost {
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%237a8eaf' stroke-width='1.6' stroke-linecap='round'%3E%3Cpath d='M1 1.5l5 5 5-5'/%3E%3C/svg%3E") no-repeat right 12px center / 12px 8px,
    linear-gradient(180deg, var(--mg-b1), var(--mg-b2)) padding-box,
    linear-gradient(var(--mg-angle), var(--mg-edge-quiet), var(--mg-edge)) border-box;
}
.mg-row { display: flex; gap: var(--mg-space-2); }
.mg-row > .mg-input, .mg-row > .mg-select { flex: 1; min-width: 0; }
```
Never nest a `<button>` inside a `<label>` (the old Options modal did this with
the ↻ refresh button). Put the button next to the label.

### 5.5 Checkboxes, radios, slider, segmented control
```css
.mg-checks { display: flex; flex-direction: column; gap: 2px; }
.mg-check  { display: flex; align-items: center; gap: 10px; min-height: 28px;
             font-size: .9375rem; line-height: 1.3; cursor: pointer; }
.mg-check input, .mg-slider { accent-color: var(--mg-crimson); margin: 0; }
.mg-check input { width: 18px; height: 18px; flex: none; }
.mg-slider { width: 100%; }

.mg-segmented { display: inline-flex; gap: 6px; border: 0; padding: 0; margin: 0; flex-wrap: wrap; }
.mg-segmented label { position: relative; }
.mg-segmented input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
.mg-segmented label, .mg-chip {
  display: inline-flex; align-items: center; min-height: 32px; padding: 0 12px;
  border-radius: var(--mg-r-pill); border: 1px solid var(--mg-line);
  font-size: var(--mg-fs-sm); color: var(--mg-text-muted); cursor: pointer;
}
.mg-segmented label:has(input:checked),
.mg-chip[aria-pressed="true"] {
  border-color: var(--mg-action); background: var(--mg-action-fill); color: var(--mg-action);
}
.mg-segmented label:has(input:focus-visible) { outline: 2px solid var(--mg-focus); outline-offset: 2px; }
```
`:has()` fallback (§10): also toggle an `is-checked` class on the label in JS.

### 5.6 Header
The header's parts, left to right: Options and the actions (one group, which the menu toggle shows and hides), the
status, the menu toggle (§13). Options has the **sliders** icon (§11.1). ☰ is not used anywhere in Magid: most people
read it as "the menu", and only the toggle may look like one.
```css
.mg-header {
  display: flex; flex-wrap: wrap; align-items: center; gap: var(--mg-space-3);
  padding: 14px 24px; background: var(--mg-surface);
  border-bottom: 1px solid var(--mg-line);
}
:root:not(.mg-edges-plain) .mg-header {
  border-image: linear-gradient(90deg, var(--mg-edge-quiet), var(--mg-crimson) 50%, var(--mg-edge-quiet)) 1;
}
.mg-header__group { flex: 1; display: flex; flex-wrap: wrap; align-items: center; gap: var(--mg-space-3); }
.mg-header__actions { margin-left: auto; display: flex; gap: var(--mg-space-3); }
.mg-header__status { margin-inline: var(--mg-space-1); }   /* with the gap, 16px to the actions and to the toggle */
@container mg (max-width: 640px) {
  .mg-header { padding: 12px 16px; gap: 10px; }
  .mg-header__group { display: contents; }                 /* two rows: Options, status, toggle; then the actions */
  .mg-header__status { margin-left: auto; }
  .mg-header__actions { order: 1; margin-left: 0; flex-basis: 100%; display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--mg-space-2); }
  .mg-header__actions .mg-btn { padding: 0 6px; font-size: var(--mg-fs-sm); }
  .mg-header__actions .mg-btn__icon { display: none; }
}
```
The app root (`.mg-app`, §7.3) is the `mg` container (see §10 for the media-query fallback).

### 5.7 Status indicator
```css
.mg-status { display: inline-flex; align-items: center; gap: 8px;
             font-size: var(--mg-fs-sm); color: var(--mg-text-muted); }
.mg-status::before {
  content: ""; width: 10px; height: 10px; border-radius: 50%;
  background: var(--mg-status-online);
  box-shadow: 0 0 0 1.5px var(--mg-dot-ring);
}
.mg-status[data-state="offline"]::before { background: var(--mg-status-offline); }
.mg-status[data-state="error"]::before   { background: var(--mg-status-error); }
```
Markup: `<span class="mg-status" data-state="online" role="status">Online</span>`.

### 5.8 Messages (inline feedback)
```css
.mg-msg { display: inline-flex; align-items: center; gap: 6px; font-size: var(--mg-fs-sm); }
.mg-msg--confirm { color: var(--mg-confirm); }
.mg-msg--danger  { color: var(--mg-danger); }
.mg-msg--info    { color: var(--mg-action); }
.mg-msg--warning { color: var(--mg-warning); }
.mg-msg--warning .mg-msg__icon { color: var(--mg-status-offline); } /* yellow icon, both themes */
```

### 5.9 Badges, role pills, avatars
```css
.mg-badge {
  --c: var(--mg-slate); --t: var(--mg-text);
  display: inline-flex; align-items: center; padding: 1px 9px;
  border-radius: var(--mg-r-pill); font-size: var(--mg-fs-xs); line-height: 1.6;
  color: var(--t);
  background: color-mix(in srgb, var(--c) var(--mg-cat-fill), transparent);
  border: 1px solid color-mix(in srgb, var(--c) var(--mg-cat-border), transparent);
}
.mg-badge[data-role="admin"],     .mg-avatar[data-cat="3"] { --c: var(--mg-cat-plum);       --t: var(--mg-cat-plum-text); }
.mg-badge[data-role="author"],    .mg-avatar[data-cat="2"] { --c: var(--mg-cat-lavender);   --t: var(--mg-cat-lavender-text); }
.mg-badge[data-role="moderator"], .mg-avatar[data-cat="4"] { --c: var(--mg-cat-mauve);      --t: var(--mg-cat-mauve-text); }
.mg-badge[data-role="player"],    .mg-avatar[data-cat="1"] { --c: var(--mg-cat-periwinkle); --t: var(--mg-cat-periwinkle-text); }
.mg-avatar[data-cat="0"] { --c: var(--mg-cat-sky);  --t: var(--mg-cat-sky-text); }
.mg-avatar[data-cat="5"] { --c: var(--mg-cat-rose); --t: var(--mg-cat-rose-text); }
.mg-badge[data-role="guest"] { background: transparent; border: 1px dashed var(--mg-text-muted); color: var(--mg-text-muted); }

.mg-badge--self  { background: var(--mg-action-fill); border-color: transparent; color: var(--mg-action); } /* "you" */
.mg-badge--count { background: var(--mg-action-fill); border-color: transparent; color: var(--mg-action); }
.mg-badge--unread{ background: var(--mg-crimson); border-color: var(--mg-crimson); color: var(--mg-ghost); }

.mg-avatar {
  --c: var(--mg-cat-sky); --t: var(--mg-cat-sky-text);
  width: 32px; height: 32px; border-radius: var(--mg-r-round);
  display: inline-flex; align-items: center; justify-content: center;
  font-size: .75rem; font-weight: 600; color: var(--t);
  background: color-mix(in srgb, var(--c) calc(var(--mg-cat-fill) + 10%), var(--mg-page));
}
.mg-uid { font-family: var(--mg-font-mono); font-size: .6875rem; padding: 1px 6px;
          border: 1px solid var(--mg-line); border-radius: var(--mg-r-control); color: var(--mg-action); }
```
Avatar index: `data-cat = hash(userId) % 6` (any stable string hash, e.g. FNV-1a).

### 5.10 Cards, stat tiles, meter, table
```css
.mg-card { background: var(--mg-surface); border: 1px solid var(--mg-line);
           border-radius: var(--mg-r-card); padding: 12px 14px; }
.mg-label { font-family: var(--mg-font-sans); font-size: .6875rem;
            letter-spacing: var(--mg-label-tracking); text-transform: uppercase; color: var(--mg-text-muted); }
.mg-stat__value { font-family: var(--mg-font-serif); font-size: var(--mg-fs-xl);
                  font-weight: 600; line-height: 1.15; color: var(--mg-text-strong); }
.mg-stat__value--good { color: var(--mg-confirm); }
.mg-stat__sub { font-size: .75rem; color: var(--mg-text-muted); }

.mg-meter { height: 5px; border-radius: 3px; background: var(--mg-track); overflow: hidden; }
.mg-meter__fill { height: 100%; min-width: 4px; background: var(--mg-status-online);
                  transition: width var(--mg-dur-quick) var(--mg-ease); }
.mg-meter[data-level="warn"] .mg-meter__fill { background: var(--mg-status-offline); }
.mg-meter[data-level="crit"] .mg-meter__fill { background: var(--mg-status-error); }
/* level thresholds: < 70% ok, 70–89% warn, ≥ 90% crit. Always show the % as text. */

.mg-table-wrap { border: 1px solid var(--mg-line); border-radius: var(--mg-r-card);
                 background: var(--mg-surface); overflow-x: auto; }
.mg-table { width: 100%; border-collapse: collapse; }
.mg-table th { text-align: left; font-weight: 500; font-size: .65rem; letter-spacing: .07em;
               text-transform: uppercase; color: var(--mg-text-muted);
               background: var(--mg-surface-head); padding: 8px; }
.mg-table td { padding: 8px; font-size: .75rem; border-top: 1px solid var(--mg-line); }
.mg-table tbody tr:hover { background: var(--mg-surface-head); }
.mg-table td.mg-num { text-align: right; font-variant-numeric: tabular-nums; }
```

### 5.11 Modal and backdrop
```css
.mg-backdrop {
  position: fixed; inset: 0; z-index: 1000;
  display: flex; align-items: center; justify-content: center; padding: 24px;
  background: var(--mg-backdrop);
  -webkit-backdrop-filter: blur(2px) grayscale(.8);
          backdrop-filter: blur(2px) grayscale(.8);
}
.mg-modal {
  --mg-edge-a: var(--mg-crimson);
  --mg-edge-b: var(--mg-text-muted);
  position: relative; box-sizing: border-box;
  width: 100%; max-width: 480px; max-height: calc(100dvh - 48px); overflow: hidden;
  border-radius: var(--mg-r-modal);
  display: flex; flex-direction: column;
  background: var(--mg-modal-bg); color: var(--mg-text);
  -webkit-backdrop-filter: var(--mg-modal-filter);
          backdrop-filter: var(--mg-modal-filter);
}
/* the content scrolls inside the frame: the dialog itself doesn't scroll, or its frame (::before, the size of the
   dialog's box) would scroll away with the content */
.mg-modal__body {
  flex: 1 1 auto; min-height: 0; overflow: auto; overscroll-behavior: contain;
  padding: 28px 32px;
  display: flex; flex-direction: column; gap: 14px;
}
/* gradient frame that respects the asymmetric radius */
.mg-modal::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px;
  background: linear-gradient(135deg, var(--mg-edge-a), var(--mg-edge-b));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
  pointer-events: none;
}
.mg-edges-plain .mg-modal::before { background: var(--mg-edge-b); }
.mg-modal__title { margin: 0 0 4px; font-family: var(--mg-font-serif);
                   font-size: 1.875rem; line-height: 1.1; font-weight: 700; color: var(--mg-text-strong); }
.mg-modal__actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 6px; }
.mg-modal__actions > :first-child { margin-right: auto; }   /* e.g. Server Stats */
.mg-modal__footer { margin: 4px 0 0; font-size: .75rem; text-align: center; color: var(--mg-text-muted); }
@container mg (max-width: 640px) {
  .mg-backdrop { padding: 16px; align-items: flex-start; }
  .mg-modal__body { padding: 20px; }
  .mg-modal__title { font-size: 1.625rem; }
}
```
Behaviour: `role="dialog" aria-modal="true" aria-labelledby`, focus moves into
the modal on open and returns to the opener on close, Esc closes, focus is
trapped while open. Prefer the native `<dialog>` element with `showModal()`
where the repo allows it (then style `dialog::backdrop` like `.mg-backdrop`).

---

## 6. Motion and interaction

| Interaction | What happens | Duration |
|---|---|---|
| Hover / keyboard focus on any `.mg-ghost` | border gradient rotates 135° → 315° (colours swap corners); fill goes to more contrast (dark: towards black; light: towards white) | 1s ease (`--mg-dur-hover`) |
| Focus ring | `outline: 2px solid var(--mg-focus); outline-offset: 2px;` on `:focus-visible` | instant |
| Logo hover | cat looks at you (pupils slide) | .3s |
| Logo idle | blinks a few times per minute | ~150ms per blink |
| Meter | width eases | .3s |

```css
:where(a, button, input, select, textarea, [tabindex]):focus-visible {
  outline: 2px solid var(--mg-focus); outline-offset: 2px;
}
.mg-ghost:focus-visible { outline-offset: 3px; }
a { color: var(--mg-action); text-underline-offset: 2px; }
```
All durations collapse to 0 under `prefers-reduced-motion: reduce` (§2.4).

---

## 7. Responsive layout: phone, tablet, desktop, ultrawide

### 7.1 Principles
- **Mobile first.** Base CSS is the phone layout; larger screens are added with
  `min-width` queries. Never write desktop CSS and then undo it for phones.
- **Two kinds of query, two jobs.**
  - **Media queries** decide the *page* layout (how many columns, side panels,
    page gutters, header arrangement). Breakpoints are in §7.2.
  - **Container queries** decide *component* layout (a card, the header
    action row, the modal). Components must not know the viewport; they react
    to the space they are given. The app root is the `mg` container; big
    regions (main column, side panel, modal body) are containers too.
- **Capability queries beat size guesses.** Touch vs mouse is
  `(pointer: coarse)` / `(hover: none)`, never "small screen = touch".
- **Content has a maximum width.** Wide screens get more columns or side
  panels, never longer lines.
- **Media queries cannot read CSS variables.** Breakpoint values are literal
  numbers, written exactly as in the table below. If the repo already uses
  PostCSS, `@custom-media` aliases with these names are allowed.

### 7.2 Breakpoints (viewport width, CSS px)
| Name | Range | Typical devices | Page layout |
|---|---|---|---|
| `phone` | < 600 | phones, portrait | 1 column, 16px gutters, header in two rows, modals become full-width sheets |
| `tablet` | 600–1023 | tablets, small laptops in split view, phones landscape | 1–2 columns, 24px gutters, header in one row (icons may hide) |
| `desktop` | 1024–1679 | laptops, standard monitors | up to 3 columns, 32px gutters, content capped at `--mg-page-max` |
| `wide` | 1680–2559 | large monitors | as desktop + optional side panel; content stays capped |
| `ultrawide` | ≥ 2560, or `(min-aspect-ratio: 21/9)` at ≥ 1680 | 21:9 / 32:9 monitors | centred content with side panels; never stretch text or forms |

```css
:root {
  --mg-gutter: 16px;
  --mg-page-max: 1440px;   /* dashboards, Server Stats */
  --mg-read-max: 68ch;     /* story text, settings, forms */
  --mg-modal-max: 480px;
}
@media (min-width: 600px)  { :root { --mg-gutter: 24px; } }
@media (min-width: 1024px) { :root { --mg-gutter: 32px; } }
@media (min-width: 1680px) { :root { --mg-page-max: 1600px; } }
```

Component (container) breakpoints:
| Container width | Name | Used by |
|---|---|---|
| < 640px | `compact` | header actions in a 3-column grid, icons hidden; modal at the top with 20px padding (§5.6, §5.11) |
| ≥ 640px | `regular` | default component layout |
| ≥ 960px | `roomy` | stat tiles in 4 columns, tables show all columns |

### 7.3 Page shell
```css
.mg-app {                       /* app root, also the "mg" container */
  container: mg / inline-size;
  min-height: 100vh; min-height: 100dvh;
  padding-left:  max(var(--mg-gutter), env(safe-area-inset-left));
  padding-right: max(var(--mg-gutter), env(safe-area-inset-right));
  padding-bottom: env(safe-area-inset-bottom);
}
.mg-page { width: 100%; max-width: var(--mg-page-max); margin-inline: auto; }
.mg-read { max-width: var(--mg-read-max); margin-inline: auto; }

/* wide + ultrawide: optional side panel (logs, story outline, player list) */
.mg-layout { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--mg-space-5); }
@media (min-width: 1680px) {
  .mg-layout--with-aside { grid-template-columns: minmax(0, 1fr) 360px; }
}
@media (min-width: 2560px), (min-width: 1680px) and (min-aspect-ratio: 21/9) {
  .mg-layout--with-aside { grid-template-columns: 320px minmax(0, var(--mg-page-max)) 360px;
                           justify-content: center; }
}
```
Rule for ultrawide: the centre column keeps its max width; extra width goes to
side panels or empty margin, never to the content itself. Without side panels
the page simply centres.

`<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`
is required (`viewport-fit=cover` enables the safe-area insets on notched phones).

### 7.4 Per-component behaviour
| Component | phone | tablet | desktop | wide / ultrawide |
|---|---|---|---|---|
| Header | reading mode at first (§13.5); expanded, row 1: Options + status + menu toggle; row 2: 3 equal action buttons, no icons | one row, icons hidden below ~760px container width | one row with icons | same as desktop; stays inside `--mg-page-max` |
| Start screen `.mg-start` (logo + title) | logo 56% of width, title ≈ 30px, content starts near the top | centred vertically | centred | centred; logo max 240px |
| Options modal | full-width sheet from the top, 16px margin, scrolls inside; footer buttons wrap | centred, max 480px | centred, max 480px | same |
| Stat tiles | 1 column (2 if container ≥ 420px) | 2 columns | 4 columns | 4 columns, never more |
| Sessions table | becomes a card list (see below) | table, horizontal scroll if needed | full table | full table; extra width → side panel |
| Story text | full width minus gutters, `--mg-read-max` | `--mg-read-max` | `--mg-read-max` | `--mg-read-max`, centred |

Stat tiles:
```css
.mg-stats { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr); }
@container (min-width: 420px) { .mg-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container (min-width: 960px) { .mg-stats { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
```
Table → card list under 600px container width: each `<tr>` becomes a card;
each `<td>` shows its column name from a `data-label` attribute.
```css
@container (max-width: 599px) {
  .mg-table thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .mg-table, .mg-table tbody, .mg-table tr, .mg-table td { display: block; width: 100%; }
  .mg-table tr { border-top: 1px solid var(--mg-line); padding: 8px 0; }
  .mg-table td { border: 0; display: flex; justify-content: space-between; gap: 12px; padding: 3px 12px; }
  .mg-table td::before { content: attr(data-label); color: var(--mg-text-muted);
                         font-size: .65rem; letter-spacing: .07em; text-transform: uppercase; }
}
```
(Changing `display` on table elements removes their table semantics in some
browsers; keep `role="table"`, `role="row"`, `role="cell"` on the elements in
the card-list mode.)

### 7.5 Input type and interaction
```css
/* hover effects only where hover exists */
@media (hover: none) {
  .mg-ghost:hover { --mg-angle: 135deg; --mg-b1: var(--mg-r1); --mg-b2: var(--mg-r2); }
  .mg-ghost:active { --mg-angle: 315deg; --mg-b1: var(--mg-h1); --mg-b2: var(--mg-h2); }
  .mg-logo:hover .mg-logo__pupils { transform: none; }  /* glance on tap instead (optional JS) */
}
/* touch: bigger targets, no iOS input zoom */
@media (pointer: coarse) {
  :root { --mg-control-h-sm: 44px; }
  .mg-check { min-height: 44px; }
  .mg-input, .mg-select { font-size: 16px; min-height: 44px; }
}
/* fine pointer on big screens may use the denser 32px icon buttons */
```
Touch targets: ≥ 44×44px on coarse pointers, ≥ 32×32px on fine pointers.

### 7.6 Short and landscape screens
Phones in landscape have ~360–430px of height. When height is short, the
modal becomes a scrolling sheet and the start screen drops vertical centring.
```css
@media (max-height: 520px) {
  .mg-backdrop { align-items: flex-start; padding-top: max(12px, env(safe-area-inset-top)); }
  .mg-modal { max-height: calc(100vh - 24px); max-height: calc(100dvh - 24px); }
  .mg-start { justify-content: flex-start; padding-top: 24px; }
  .mg-logo { max-width: 140px; }
}
```

### 7.7 Fluid type and zoom
- Display and title sizes use `clamp()` (§2.1); body text stays fixed at
  1rem (16px) on every device.
- Sizes are in `rem` so the browser's text-size setting works. Layout must
  survive 200% zoom (WCAG 1.4.4) and 320 CSS px width (WCAG 1.4.10 reflow)
  without horizontal scrolling, except inside tables and code blocks.
- Never use `vh`/`vw` for font sizes alone; always inside `clamp()` with
  rem bounds.

### 7.8 Test matrix
Check every screen at: 360×740 (small phone), 390×844 (phone), 844×390
(phone landscape), 768×1024 (tablet), 1024×768 (tablet landscape), 1440×900
(laptop), 1920×1080 (desktop), 2560×1080 (21:9 ultrawide), 3440×1440
(ultrawide), plus 200% browser zoom at 1440×900.

---

## 8. Logo: the mem-cat

A Phoenician mem (𐤌) drawn as a cat: the zigzag head is the ears (three tips
at equal height), the long fifth stroke is the cheek and jaw. Inside: eyelids
with almond pupils looking right, a cursive-х nose and mouth with a stalk, and
whiskers. The `< >` brackets say "XML".

Use it **inline** (not `<img>`) so hover and blink work. Colour: Crimson in both
themes. Variants: with brackets (default), without brackets (drop the last
path), and the face variant for favicons and app icons (§9, §15).

```html
<svg class="mg-logo" xmlns="http://www.w3.org/2000/svg" viewBox="6 10 144 104"
     role="img" aria-label="Magid"
     fill="none" stroke="currentColor" stroke-width="5"
     stroke-linecap="round" stroke-linejoin="round">
  <!-- mem / head + jaw -->
  <path d="M40 20 L54 38 L70 20 L86 38 L100 20 L100 66 C100 94 84 106 50 106"/>
  <!-- eyes: two nested groups give irregular blinks -->
  <g class="mg-logo__blink-a"><g class="mg-logo__blink-b">
    <path stroke-width="3" d="M52 54 Q58 47 64 54 M78 54 Q84 47 90 54"/>
    <path class="mg-logo__pupils" fill="currentColor" stroke="none"
      d="M61 52.9 C63.4 54.5 63.4 57.3 61 58.9 C58.6 57.3 58.6 54.5 61 52.9Z
         M87 52.9 C89.4 54.5 89.4 57.3 87 58.9 C84.6 57.3 84.6 54.5 87 52.9Z"/>
  </g></g>
  <!-- nose + mouth (cursive х with stalk) -->
  <path stroke-width="3" d="M69.5 63.2 C72.5 63.4 75.3 65.2 76 68.2 M83.5 63.6 C79.5 63.2 76.6 65.2 76 68.2 M76 68.2 L76 73.6 M76 73.6 C75.6 77.2 71.8 78.6 68.2 76.6 M76 73.6 C76.6 77.6 81.2 78.8 84 75.6"/>
  <!-- whiskers -->
  <path stroke-width="2.5" d="M27 60 L64 68 M29 75.5 L64 72.5 M88 67.5 L127 60 M88 72 L125 76.5"/>
  <!-- XML brackets (omit for the plain variant; then use viewBox="24 10 106 104") -->
  <path d="M24 54 L10 70 L24 86 M130 54 L144 70 L130 86"/>
</svg>
```

```css
.mg-logo { color: var(--mg-crimson); width: 200px; max-width: 56%; height: auto; display: block; }

/* glance: looks right by default, at you on hover */
.mg-logo__pupils { transition: transform var(--mg-dur-quick) var(--mg-ease); }
.mg-logo:hover .mg-logo__pupils { transform: translate(-3px, -1.6px); }

/* idle blink: two loops with different lengths → irregular rhythm */
.mg-logo__blink-a, .mg-logo__blink-b { transform-box: fill-box; transform-origin: 50% 60%; }
.mg-logo__blink-a { animation: mg-blink 7.3s infinite; }
.mg-logo__blink-b { animation: mg-blink 11.9s infinite 2.1s; }
@keyframes mg-blink {
  0%, 96%, 100% { transform: scaleY(1); }
  97.5%         { transform: scaleY(.12); }
}
.mg-logo:hover .mg-logo__blink-a,
.mg-logo:hover .mg-logo__blink-b { animation-play-state: paused; }  /* no blinking while he looks at you */
@media (prefers-reduced-motion: reduce) {
  .mg-logo__blink-a, .mg-logo__blink-b { animation: none; }
}
```
Notes:
- `transform-box: fill-box` makes the blink squash around the eyes themselves.
  Keep the two blink groups as separate elements: two animations on one
  element would fight over `transform`.
- The pupils touch the eyelid on purpose ("touches, doesn't cross"). Do not
  change coordinates without the owner's approval.
- In React, make it a `<MagidLogo variant="xml|plain" />` component; keep the
  path data byte-identical.

---

## 9. Favicon set

The favicon shows the cat's face, so that the mark doesn't read as a rune: the head and jaw stroke, two dot eyes and a
cat mouth (ω with a raised, curved snout). §15 has the whole icon family; a client's favicon is the red one.

`public/favicon.svg`
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="30 12 80 100" fill="none" stroke="#c80024" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><style>@media (prefers-color-scheme: dark){path,circle{stroke:#ff5c72}circle{fill:#ff5c72}}</style><path d="M40 20 L54 38 L70 20 L86 38 L100 20 L100 66 C100 94 84 106 50 106"/><circle cx="60" cy="58" r="6" fill="#c80024" stroke="none"/><circle cx="84" cy="58" r="6" fill="#c80024" stroke="none"/><path stroke-width="6" d="M61.5 75.5 C62 80.5 65 82.2 67.6 80.6 C70.4 78.8 71.6 74.5 72 70.5 C72.4 74.5 73.6 78.8 76.4 80.6 C79 82.2 82 80.5 82.5 75.5"/></svg>
```
(The lighter red in dark browser chrome keeps the mark visible on dark tab
bars; it is the dark-theme danger token, so it stays on-palette.)

Raster files come ready-made from the owner, one zip per family member (`magid-red-icons.zip`, `magid-blue-icons.zip`,
`magid-server-green-icons.zip`); use them as they are:
- `favicon-16.png`, `favicon-32.png`, `favicon-48.png`; `favicon.ico` containing 16 + 32 + 48
- `apple-touch-icon.png` 180×180, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`: on Night `rgb(9 10 10)`

```html
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#fdfcfe" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#090a0a" media="(prefers-color-scheme: dark)">
```
```json
{
  "name": "Magid", "short_name": "Magid",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "background_color": "#090a0a", "theme_color": "#090a0a", "display": "standalone"
}
```

---

## 10. Cross-browser support and fallbacks

Target: the last two major versions of Chrome, Edge, Firefox, Safari (macOS +
iOS) and Samsung Internet. Degrade gracefully below that. Before relying on any
feature listed here, re-check current support on caniuse.com; the notes below
describe the intended fallback, not a guarantee of version numbers.

| Feature | Used for | Fallback |
|---|---|---|
| `@property` | animating border angle and fill colours | Without it the change snaps instantly; nothing breaks. Do not emulate with JS. |
| `color-mix()` | badge fills, avatar fills | Tokens that matter are pre-mixed hex (§1.6). For badges add `@supports not (background: color-mix(in srgb, red, blue))` rules using `rgba()` of the base (dark .28 / light .16). |
| `backdrop-filter` | modal glass, backdrop blur | Always ship the `-webkit-` prefix too. Without support: `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { .mg-modal { background: var(--mg-surface); } }` (opaque, still on-palette). |
| `mask-composite` | gradient modal frame with asymmetric corners | `@supports not (mask-composite: exclude)` and no `-webkit-mask-composite`: hide `::before` and use `border: 1px solid var(--mg-edge-b)`. |
| Container queries | header / modal compact layout | Duplicate the `@container mg (max-width: 640px)` blocks as `@media (max-width: 640px)` inside `@supports not (container-type: inline-size)`. |
| `:has()` | segmented control checked state | Also set `is-checked` on the label from JS; style `.mg-segmented label.is-checked` the same. |
| `100dvh` | modal max height | Precede with `max-height: calc(100vh - 48px);`. |
| `accent-color` | checkboxes, slider | Native control colours; acceptable. |
| `border-image` + radius | header line only (no radius there) | Plain `border-bottom` already declared first. |
| Forced colours (Windows high contrast) | everything | `@media (forced-colors: active) { .mg-ghost, .mg-modal { border: 1px solid CanvasText; background: Canvas; } .mg-modal::before { display: none; } .mg-status::before { forced-color-adjust: none; } }` |
| Safari `<select>` | styled select | `appearance: none` + own chevron (already in §5.4). |
| iOS tap highlight / zoom | buttons, inputs | `-webkit-tap-highlight-color: transparent`; inputs at ≥ 16px on touch devices to avoid auto-zoom (`@media (pointer: coarse) { .mg-input, .mg-select { font-size: 16px; } }`). |

---

## 11. Reference markup

### 11.1 Header
```html
<header class="mg-header" data-menu="expanded">        <!-- or "reading" (§13) -->
  <div class="mg-header__group" id="mg-header-actions">
  <button class="mg-btn mg-ghost mg-btn--neutral" aria-haspopup="dialog" aria-keyshortcuts="O Alt+O" title="Options (O)">
    <svg class="mg-btn__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 4h6M11 4h3M2 12h3M8 12h6"/><circle cx="9.5" cy="4" r="1.5"/><circle cx="6.5" cy="12" r="1.5"/></svg>
    Options
  </button>
  <div class="mg-header__actions">
    <button class="mg-btn mg-ghost mg-btn--warm">
      <svg class="mg-btn__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.55"/><path d="M13 2.5v3h-3"/></svg>
      Restart story
    </button>
    <button class="mg-btn mg-ghost mg-btn--neutral">
      <svg class="mg-btn__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2v3M10 2v3"/><path d="M4.5 5h7v2.5a3.5 3.5 0 0 1-7 0z"/><path d="M8 11v3"/></svg>
      Connect
    </button>
    <button class="mg-btn mg-ghost mg-btn--danger">
      <svg class="mg-btn__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v6"/><path d="M4.6 4.6a5 5 0 1 0 6.8 0"/></svg>
      End session
    </button>
  </div>
  </div>
  <span class="mg-status mg-header__status" data-state="online" role="status">Online</span>
  <button class="mg-btn mg-ghost mg-btn--icon mg-btn--neutral mg-menu-toggle" data-state="online"
          aria-expanded="true" aria-controls="mg-header-actions" aria-label="Hide menu"
          aria-keyshortcuts="M Alt+M" title="Hide menu (M)">
    <span class="mg-corner mg-corner--in" aria-hidden="true"><span class="mg-corner__box"></span><span class="mg-corner__line"></span></span>   <!-- "Show menu": mg-corner--out -->
  </button>
</header>
```

### 11.2 Options modal
```html
<div class="mg-backdrop">
  <div class="mg-modal" role="dialog" aria-modal="true" aria-labelledby="mg-opt-title">
    <div class="mg-modal__body">
      <h2 id="mg-opt-title" class="mg-modal__title">Options</h2>

      <label class="mg-field">
        <span class="mg-field__label">Server address</span>
        <input class="mg-input mg-ghost" type="text" list="magid-url-history" placeholder="http://localhost:8090">
      </label>
      <datalist id="magid-url-history"></datalist>

      <div class="mg-field">
        <div class="mg-row" style="align-items:center">
          <label class="mg-field__label" for="mg-xml">Story XML</label>
          <button class="mg-btn mg-ghost mg-btn--icon mg-btn--neutral" title="Refresh XML list from server" aria-label="Refresh XML list from server">↻</button>
        </div>
        <div class="mg-row">
          <select id="mg-xml" class="mg-select mg-ghost"><!-- options --></select>
          <button class="mg-btn mg-btn--sm mg-ghost mg-btn--confirm">Arm XML</button>
        </div>
        <p class="mg-field__hint">Active XML: versicherung-story/integria-versicherung.xml</p>
      </div>

      <fieldset class="mg-segmented" role="radiogroup">
        <legend class="mg-field__label">Theme</legend>
        <label><input type="radio" name="mg-theme" value="system" checked> System</label>
        <label><input type="radio" name="mg-theme" value="light"> Light</label>
        <label><input type="radio" name="mg-theme" value="dark"> Dark</label>
      </fieldset>

      <div class="mg-checks">
        <label class="mg-check"><input type="checkbox" checked> Auto-load XML on startup</label>
        <label class="mg-check"><input type="checkbox"> Ignore narration timelines</label>
        <label class="mg-check"><input type="checkbox"> Ignore text timelines (skip typewriter)</label>
        <label class="mg-check"><input type="checkbox" checked> Ignore maximization requests</label>
        <label class="mg-check"><input type="checkbox" checked> Debug mode: Always allow connectivity</label>
      </div>

      <label class="mg-field">
        <span class="mg-field__label">Music volume (0%)</span>
        <input class="mg-slider" type="range" min="0" max="1" step="0.01" value="0">
      </label>

      <div class="mg-modal__actions">
        <button class="mg-btn mg-btn--sm mg-ghost mg-btn--neutral">Server Stats</button>
        <button class="mg-btn mg-btn--sm mg-ghost mg-btn--confirm">Save</button>
        <button class="mg-btn mg-btn--sm mg-ghost mg-btn--neutral">Cancel</button>
      </div>
      <p class="mg-modal__footer">Magid React client 0.3.0 · client core 0.9.5</p>
    </div>
  </div>
</div>
```

### 11.3 Server Stats (structure)
- Title bar: small mark logo (Crimson), serif title "Server stats", interval
  chips `2s 5s 10s 30s` as `.mg-chip` with `aria-pressed`, icon buttons ↻ and ✕.
- Four `.mg-card` stat tiles inside `.mg-stats` (§7.4): label (`.mg-label`), serif value (`.mg-stat__value`),
  sub-line. The sessions tile uses `.mg-stat__value--good` and a `.mg-meter`
  with `data-level` from the thresholds in §5.10.
- Sessions table in `.mg-table-wrap` / `.mg-table`: UID as `.mg-uid` plus
  `.mg-badge--self` "you" on the current user's row; role as
  `.mg-badge[data-role]`; numbers right-aligned (`.mg-num`); "Standard" and
  other secondary values in muted text; the ADMIN elevation text in the plum
  text colour.
- Footer: "Last updated …" in muted text, right-aligned.

---

## 12. Per-repo migration checklist

- [ ] `magid-ui.css` added once at the app root; contains §1.6, §2, §4, §5, §6, §7, §8 CSS, §10 fallbacks.
- [ ] App root is `.mg-app` (`container: mg / inline-size;`, safe-area padding); viewport meta includes `viewport-fit=cover`.
- [ ] Theme bootstrap script in `<head>`; theme control in Options; System is the default; preference persists across reloads; OS changes are followed live in System mode.
- [ ] Fonts loaded: Newsreader, Geist, Geist Mono.
- [ ] No hex values left in component CSS except inside `magid-ui.css` (search the repo for `#[0-9a-fA-F]{3,8}` and `rgb(`).
- [ ] Old colours removed: `#1a1a2e`, `#0d0d1a`, `#4a4aff`, `#6060ff`, `#7a7aff`, `#3a3a8a`, `#2a6a2a`, `#4a9a4a`, `#3a8a3a`, `#e0e0e0`, `#999`, `#888`, `#555`, `#444` (from `OptionsModal.module.css` and similar).
- [ ] Buttons use only the intents in §5.3; no solid Crimson buttons; exactly one `--confirm` per view.
- [ ] Every status dot has a text label; in light mode it has the Brown ring.
- [ ] Role pills use `data-role`; avatars use `data-cat = hash(userId) % 6`; Sky and Rose are not used for roles.
- [ ] Corners use the `--mg-r-*` tokens (Jaw style); avatars and dots stay round.
- [ ] Logo inline with hover glance and blink; blink and transitions stop under reduced motion.
- [ ] Favicon files and `<link>` tags from §9 in place.
- [ ] Keyboard: every control reachable by Tab, visible focus ring, modal traps focus, Esc closes, focus returns to the opener.
- [ ] No `<button>` inside a `<label>`.
- [ ] Layout is mobile-first; page layout uses the §7.2 media breakpoints, components use container queries.
- [ ] Content never exceeds `--mg-page-max` / `--mg-read-max`; ultrawide adds side panels or margin, not wider content.
- [ ] Hover effects are guarded by `(hover: none)` fallbacks; touch targets ≥ 44px on coarse pointers; inputs ≥ 16px on touch.
- [ ] Sessions table turns into a card list below 600px container width, with `data-label` on cells.
- [ ] Short-height (landscape phone) behaviour from §7.6 works; modal scrolls inside.
- [ ] Passes 200% zoom and 320px reflow without page-level horizontal scroll.
- [ ] Checked in: Chrome, Firefox, Safari (desktop + iOS), dark and light, at every size in §7.8, with `.mg-edges-plain` on and off, with reduced motion on.
- [ ] Report back: anything not applied, any contrast issue found, any place where a new colour seemed necessary (do NOT add it — ask).
- [ ] Menu toggle at the far right; status between actions and toggle; ☰ not used anywhere.
- [ ] Reading mode hides the whole header incl. Options; floating toggle with status dot; problems surface by toast or auto-expand.
- [ ] Menu state persisted; phone defaults to reading mode; one-time hint shown once.
- [ ] Shortcuts M / O / Esc / Alt variants per §14, incl. the off switch in Options and the "never while typing" rule.
- [ ] Favicons are the face version; icon family colours per §15.

---

## 13. Header: menu toggle and reading mode

(§13–§15: the owner's addendum of 2026-12-17.)

### 13.1 Two states
```
reading mode (collapsed):                                          [↙•]
expanded:  [⚙ Options]   [⏮ Restart story] [↻ Refresh] [⏻ End session]   ● Online  [↗]
```
- **Expanded:** the full header, plus the menu toggle at the far right edge.
- **Reading mode:** the header bar disappears completely, Options included. Only the toggle stays, floating in the
  top-right corner over the story. The reader sees the story and nothing more.

### 13.2 Placement rules
- The toggle is the **last** element on the right, at the edge (easy to reach with a mouse and a right thumb; far from
  Options, so the two can't be mis-tapped).
- In the expanded header the **status sits between the actions and the toggle**. It is not clickable, so it acts as a
  buffer: End session (destructive, remembered across restarts) is never directly next to the toggle. Keep 12–16px on
  both sides of the status.
- The status does not move between the two states; only the action group (and Options) appear or disappear.

### 13.3 The toggle
- A real `<button>`, ≥ 44×44px, with `aria-expanded`, `aria-controls` (the header's action region) and a label that
  switches between "Show menu" and "Hide menu".
- Icon: a small button in the corner and an arrowhead, which move into the corner ("Hide menu") or out of it ("Show
  menu"); on hover the one that leads takes the accent (§13.7, `.mg-corner`). Never ☰.
- Floating in reading mode: `position: fixed`, top-right, inside `env(safe-area-inset-top/right)`. Quiet, slightly
  translucent background (surface at ~80%), but the **icon keeps full contrast (≥ 3:1)**. Never fade it out completely.
  The story keeps that corner free at its start, so no story content sits under the toggle.
- Jaw corners and the usual `.mg-ghost` hover apply.
- It floats as a child of the app's root, beside the `mg` container, not in it: browsers where a container query's box
  contains layout would hold a fixed element back. The keyboard focus goes with it.

### 13.4 Status in reading mode
- The status shrinks to a **dot badge on the toggle** (top-right of the button, 8px, ring in the light theme as in
  §1.2). Online: no dot. Offline / error: yellow / red.
- **Problems surface by themselves.** When the session ends, the connection drops or the server reports an error, a
  toast names the problem and offers "Show menu". A reader must never sit in front of a dead story without knowing why.
- **Toasts are neutral unless something went wrong.** A toast is the surface with a Slate edge and the normal text;
  only a problem toast gets the Crimson edge and danger text (never a solid Crimson fill).

### 13.5 Defaults and persistence
- The state (`expanded` / `reading`) is stored in `localStorage` (`magid-menu`), like the theme.
- First visit: **phone → reading mode**, tablet and larger → expanded.
- On phones, expanding shows the two-row header (§5.6, §7.4).
- The first time reading mode is entered, a hint points at the toggle ("Menu is here"). That it was shown is stored;
  it never comes again.
- Options is reached via the expanded menu, or directly with the `O` shortcut (§14).

### 13.6 Motion
Opening: the bar and the status fade in, the action group (and Options) fade and slide in from the toggle's side.
Collapsing: the story takes the header's place at once and the header fades out over it. Both in `var(--mg-dur-quick)`
(0.3s), instant under reduced motion; the toggle itself never fades. The header bar's height change must not shift the story's scroll position (the
browser's scroll anchoring).

### 13.7 CSS
Markup: §11.1. The dot is `::before`, since `.mg-btn::after` is the hover corner.
```css
/* the menu toggle and reading mode (§13) */
.mg-menu-toggle { min-width: 44px; min-height: 44px; }
/* its icon: a small button (a box with the Jaw) and an arrowhead, which an invisible line carries by length and angle */
.mg-corner { position: relative; display: block; width: 22px; height: 22px; color: var(--mg-focus); }
.mg-corner__box {
  position: absolute; top: 1px; right: 1px; box-sizing: border-box; width: 11px; height: 8px;
  border: 1.8px solid currentColor; border-radius: 1px .5px 3px .5px;
  transition: width var(--mg-dur-quick) var(--mg-ease), height var(--mg-dur-quick) var(--mg-ease),
              border-radius var(--mg-dur-quick) var(--mg-ease), border-color var(--mg-dur-quick) var(--mg-ease);
}
.mg-corner__line {
  position: absolute; height: 3.8px; transform-origin: 0 110%;
  transition: width var(--mg-dur-quick) var(--mg-ease), transform var(--mg-dur-quick) var(--mg-ease);
}
.mg-corner__line::after {
  content: ""; position: absolute; right: -.5px; top: 50%; box-sizing: border-box; width: 5px; height: 5px;
  border-top: 1.8px solid currentColor; border-right: 1.8px solid currentColor;
  transform: translateY(-50%) rotate(45deg); transition: border-color var(--mg-dur-quick) var(--mg-ease);
}
/* "Hide menu": into the corner. "Show menu": out of it */
.mg-corner--in  .mg-corner__line { left: 2px;  top: 19.5px; width: 11px; transform: rotate(-54deg); }
.mg-corner--out .mg-corner__line { left: 10px; top: 1px;    width: 8px;  transform: rotate(131deg); }
/* hover: the box shrinks into its corner, in the accent, and the arrowhead follows; or it grows, led by the arrowhead,
   which has the accent. Not on touch screens, where a tap would leave it so */
@media (hover: hover) {
  .mg-menu-toggle:is(:hover, :focus-visible) .mg-corner--in .mg-corner__box {
    width: 8px; height: 6px; border-radius: 2.3px .5px 3px .5px; border-color: var(--mg-danger);
  }
  .mg-menu-toggle:is(:hover, :focus-visible) .mg-corner--in .mg-corner__line { width: 15px; transform: rotate(-48deg); }
  .mg-menu-toggle:is(:hover, :focus-visible) .mg-corner--out .mg-corner__box {
    width: 13px; height: 9.5px; border-radius: 2.3px .5px 3px .5px;
  }
  .mg-menu-toggle:is(:hover, :focus-visible) .mg-corner--out .mg-corner__line { width: 13px; transform: rotate(115deg); }
  .mg-menu-toggle:is(:hover, :focus-visible) .mg-corner--out .mg-corner__line::after { border-color: var(--mg-danger); }
}
/* collapsing: the story has the header's place at once, and the header fades out over it (`display` waits for the fade;
   browsers that can't make it wait hide the header at once) */
.mg-header { transition: opacity var(--mg-dur-quick) var(--mg-ease), display var(--mg-dur-quick) allow-discrete; }
.mg-header[data-menu="reading"] {
  display: none; opacity: 0; position: absolute; left: 0; right: 0; z-index: 1; pointer-events: none;
}
.mg-btn.mg-menu-toggle--floating, .mg-menu-hint {   /* .mg-btn: before its own position: relative */
  position: fixed; z-index: 800;   /* over the story, under the dialogs */
  top: max(12px, env(safe-area-inset-top)); right: max(12px, env(safe-area-inset-right));
}
.magid-embedded > .mg-menu-toggle--floating, .magid-embedded > .mg-menu-hint { position: absolute; }
.mg-menu-toggle--floating { background: var(--mg-surface); border-color: var(--mg-line); color: var(--mg-text); }
@supports (background: color-mix(in srgb, red, blue)) {
  .mg-menu-toggle--floating:not(:hover, :focus-visible) { background: color-mix(in srgb, var(--mg-surface) 80%, transparent); }
}
/* the status as a dot (::after is the hover corner's); none while online */
.mg-menu-toggle--floating::before {
  content: ""; position: absolute; top: 3px; right: 3px; width: 8px; height: 8px; border-radius: 50%;
  box-shadow: 0 0 0 1.5px var(--mg-dot-ring);
}
.mg-menu-toggle--floating[data-state="online"]::before  { display: none; }
.mg-menu-toggle--floating[data-state="offline"]::before { background: var(--mg-status-offline); }
.mg-menu-toggle--floating[data-state="error"]::before   { background: var(--mg-status-error); }
.mg-menu-hint {
  margin-right: 52px; min-height: 44px; padding: 0 14px; cursor: pointer;
  background: var(--mg-surface); color: var(--mg-text); border: 1px solid var(--mg-action);
  border-radius: var(--mg-r-control); font-size: var(--mg-fs-sm);
}
/* opening: the bar and the status fade in, the menu also slides in from the toggle's side; the toggle itself stays (§13.6) */
.mg-header[data-opened] { animation: mg-header-in var(--mg-dur-quick) var(--mg-ease); }
@keyframes mg-header-in { from { background-color: transparent; border-image-width: 0; border-color: transparent; } }
.mg-header[data-opened] .mg-header__status { animation: mg-fade-in var(--mg-dur-quick) var(--mg-ease); }
@keyframes mg-fade-in { from { opacity: 0; } }
.mg-header[data-opened] .mg-header__group > * { animation: mg-menu-in var(--mg-dur-quick) var(--mg-ease); }
@keyframes mg-menu-in { from { opacity: 0; transform: translateX(16px); } }
@media (prefers-reduced-motion: reduce) {
  .mg-header[data-opened], .mg-header[data-opened] .mg-header__status, .mg-header[data-opened] .mg-header__group > * { animation: none; }
}
```

---

## 14. Keyboard shortcuts

| Key | Action |
|---|---|
| `M` | toggle the menu (reading mode ↔ expanded) |
| `O` | open Options directly, also from reading mode |
| `Esc` | close Options; if none is open, skip a text being typed out; if there is none, collapse to reading mode |
| `Alt+M` / `Alt+O` (`⌥M` / `⌥O`) | the same, also while typing and when a story has claimed the keyboard |

Rules:
1. **Never while typing.** Ignore plain letters when focus is in `input`, `textarea`, `select` or a `[contenteditable]`
   element.
2. **Stories come first.** A story that handles keys itself can claim the keyboard; while it does, only the `Alt`/`⌥`
   variants work. It does so in its `<config>`: `<client-var name="story-keyboard" value="claimed" />` (`free` is the
   default; it ends with the story).
3. **Can be switched off** (WCAG 2.1 SC 2.1.4 "Character Key Shortcuts"): Options has a "Keyboard shortcuts" checkbox,
   on by default, stored in `localStorage` (`magid-shortcuts`). Off means all the letters, the `Alt` variants too; `Esc`
   stays.
4. Match `event.code` (`KeyM`, `KeyO`), not `event.key` (⌥M gives "µ" on macOS; layouts differ).
5. Do nothing when `Ctrl` or `⌘` is held: never hijack browser shortcuts.
6. Show the key in tooltips ("Options (O)") and set `aria-keyshortcuts` on the buttons.
7. Check that `Alt+M` / `Alt+O` don't collide with browser menus in Chrome, Edge and Firefox on Windows before relying
   on them.
8. **A story's choices may have hotkeys** (`<choice hotkey="w or up arrow">`, sent as `command-hotkeys`; the server's
   `MAGIDML-TAG-REFERENCE.md`, "Hotkeys"). While its choice is on screen a hotkey comes before the client's letters
   (rules 1 and 2 need no claim for it); `Esc`, `Alt+M` and `Alt+O` stay the client's; never while typing or in a
   dialog. Options turns them off on their own ("Story hotkeys: keys a story gives its choices", `magid-story-hotkeys`)
   or with all the letters (rule 3). Name them in the button's tooltip and `aria-keyshortcuts`. The first scene with
   hotkeys of each story the player begins shows a toast, "This story uses the keyboard: point at a choice to see its
   key." (not on a phone, nor with hotkeys off). Telling the player which keys do what is the story's own job.

---

## 15. Icon family

One shape, three members. Same mem stroke (head zigzag + jaw), same proportions.

| Member | Inside the mem | Light | Dark / app icon | Used by |
|---|---|---|---|---|
| Clients | cat face (dot eyes, ω mouth with raised curved snout) | `#c80024` | `#ff5c72` | magid-client-rct, magid-client-js |
| magid-gui | cat face | `#4b5f82` | `#a9b8d4` | the management GUI |
| Server | `<` bracket + six-tooth gear | `#2b7a4b` | `#6cc48a` | server pages / admin, not client-facing |

The status green `#22c55e` is NOT used for the server icon (it would read as an "online" dot).

**Client favicon.svg** (red): §9. For magid-gui replace `#c80024` → `#4b5f82` and `#ff5c72` → `#a9b8d4`.

**Server favicon.svg** (green):
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="30 12 80 100" fill="none" stroke="#2b7a4b" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><style>@media (prefers-color-scheme: dark){path{stroke:#6cc48a}.gear{fill:#6cc48a}}</style><path d="M40 20 L54 38 L70 20 L86 38 L100 20 L100 66 C100 94 84 106 50 106"/><path class="br" stroke-width="7" d="M47 55 L37 65 L47 75"/><path class="gear" fill="#2b7a4b" fill-rule="evenodd" stroke="#2b7a4b" stroke-width="1.5" d="M71.29 53.06 L71.81 48.30 L78.19 48.30 L78.71 53.06 L83.49 55.82 L87.87 53.89 L91.05 59.41 L87.19 62.24 L87.19 67.76 L91.05 70.59 L87.87 76.11 L83.49 74.18 L78.71 76.94 L78.19 81.70 L71.81 81.70 L71.29 76.94 L66.51 74.18 L62.13 76.11 L58.95 70.59 L62.81 67.76 L62.81 62.24 L58.95 59.41 L62.13 53.89 L66.51 55.82 Z M80.5 65 A5.5 5.5 0 1 0 69.5 65 A5.5 5.5 0 1 0 80.5 65 Z"/></svg>
```

The path data of the face and the gear must stay byte-identical; ask the owner before changing it. The large logo (§8,
inline SVG with almond pupils, glance and blink) is another drawing; the face variant is for icon sizes only.
