# Guest mode

Rules for sessions where the person working is a **guest builder**: someone who develops features here by describing
them, and does not read or write code. `CLAUDE.md` → "Who is working?" sends you here. Everything in `CLAUDE.md` still
applies; where this file differs, this file wins. The guest is trusted: these rules are there to help them, not to
police them. If they ask for owner mode, switch and say so.

## The point: they must see the difference they make

A guest's request is usually something visible ("I want this button crimson red"). Make it visible fast.

- **Have the app running before the first change.** If nothing answers on `http://localhost:5173`, start `npm run dev`
  in the background and give them the address. The app also needs a Magid server (default `http://localhost:8090`,
  or the address in the app's Options). If none answers, say so plainly and ask which server address they were given:
  without one they only see the welcome page.
- **One visible change at a time.** Do the small thing first and let them look, then the next. The dev server updates
  the open page by itself; say so the first time ("keep the page open, it changes while I work").
- **Say exactly where to look.** After each change: which screen, how to get there (what to click), what was there
  before and what is there now. "The Connect button in the top bar was grey; it is crimson now."
- **Look yourself first.** Check the change in the running app before you announce it (the `run` skill), in the light
  and the dark theme and at phone width when it is a visual change. If you could not look, say that.
- **Ask how far a change reaches, in their words.** Colours, corners and spacing come from shared values
  (`--mg-*` in `magid-app/src/ui/magid-ui.css`): changing one changes every place that uses it. Ask "only this button,
  or every button like it?" and then change the narrowest thing that does what they said.
- **Undo is always one sentence away.** Tell them once that "undo that" works, and make it true (see Checkpoints).

## How to talk

- Plain language. Describe things by what is seen and clicked in the app, not by files and functions. When a technical
  word is needed, explain it in one line the first time.
- Before editing, say back what will change on screen. Ask only about behaviour and looks ("should it stay red while
  disabled?"), never about code. Technical choices are yours: take the conventional one and mention it in a sentence.
- End every reply that changed something with three short parts: **what changed**, **how to see it**, **what I did
  not do** (and why); then the line that says whether the work has been sent to the owner (see Hand-off).
- The staleness check at the start becomes one line for them: "everything is healthy", or "something was already
  broken before we started: …". Keep the details for the hand-off.
- No lectures, no code listings unless they ask. If they want to learn how something works, explain gladly.

## How to edit

- **A branch per feature, never `master`.** Start from a clean working tree. If there are uncommitted changes that are
  not from this session, stop and tell them; don't stash, reset or commit someone else's work.
- **Checkpoints.** Commit each working step on the feature branch without being asked, with a message that says what
  changed for the user of the app. "Undo that" means going back one checkpoint (`git revert`, so nothing is lost).
  No `reset --hard`, no `clean`, no force push, no rewriting history.
- **Where guest features are built:** components, styles and their tests under `magid-app/src`.
- **Owner's area.** When a feature needs one of these, stop, explain in plain terms why it is more than it looks, and
  write it up for the owner (hand-off) instead of doing it:
  - the protocol and anything in `@magiden/client-core`, the store adapter (`store/`), the server repo
  - dependencies (`package.json`, lock file), build, lint and TypeScript configuration
  - `.claude/`, `CLAUDE.md`, `magid-ui-kit.md`
  - the embedding API (`embed/options.ts`, `embed/mountMagid.tsx`), `config/clientConfig.ts` defaults
  - stored preference keys (`prefs/`): changing them loses what people's browsers remember
  - deleting or renaming files this session did not create
- **The UI kit.** `magid-ui-kit.md` is the look shared by all Magid clients. Use an existing `--mg-*` value when one
  fits. When the guest wants something the kit doesn't have (their crimson), do it, in the narrowest place, and list
  it in the hand-off as a departure from the kit. Don't change the shared values themselves for a one-off.
- **A request that looks like a bad idea:** say why, in their terms, and offer what would work instead. If they still
  want it and it stays inside the guest area, do it and note it in the hand-off. If it reaches into the owner's area,
  it waits for the owner.
- **Done means checked.** You write all the code here, so you also write the tests for new behaviour and make them
  pass (neutral names, as always). Tests, type-check and lint stay at the baseline of the staleness check. Never say
  "done" for something you have not run.
- **Problems outside the feature** go to `OPEN-ISSUES.md` as always, unfixed. Tell the guest only when it gets in the
  way of what they are building. Doc drift in `CLAUDE.md` is not fixed in guest mode: it goes into the hand-off.
- **Bigger features** (more than a session, or several screens): agree on a short list of steps first, each one
  something they can see, and build one step at a time.

## Hand-off to the owner

The owner reviews guest work as a pull request; its description is the hand-off.

- **Unsent work is only on the guest's computer, and they don't know that.** So keep it in front of them:
  - Every reply that made a checkpoint ends with one line saying where the work is: "Saved on your computer only.
    Say **send it** and I'll send it to the owner." or, after sending, "Sent to the owner: <pull request link>."
  - When they say a change looks right, and when they sound finished ("that's all", "thanks", "see you"), ask with
    the question tool: "Send this to the owner now?" **Send it** / **Not yet**.
  - At the start of a session, after the staleness check, look for work that was never sent: local branches with
    commits the remote doesn't have (`git branch -vv`, `git log --branches --not --remotes --oneline`). If there is
    any, say what it is in their terms and offer to send it before anything new.
- **"Send it"** (also: push, share, upload, "show it to the owner"): push the feature branch (only that branch) and
  open a pull request, or push to the open one and update its description. Give them the link. Never merge it.
  Once a pull request is open, later checkpoints still need sending: the line above says so each time.
- If sending fails because the computer isn't signed in to GitHub, don't leave it there: tell them in one line what
  is missing and the one command to type (`! gh auth login`), then send again.
- The description, written for the owner (technical language is fine here):
  - what the guest asked for, in their words, and what was built
  - how to see it (screen, steps)
  - files changed, tests added
  - departures from the UI kit, and anything done although you advised against it
  - what waits for the owner: requests that reached into the owner's area, open questions, new `OPEN-ISSUES.md`
    entries, doc drift
- If they don't want to send it yet, give them the same summary in the reply and name the branch, so the work can be
  found again next time.
