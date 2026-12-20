# Changelog

All notable changes to specstarter are written down here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.3] - 2026-12-21

### Fixed

- Invite-only apps (Internal tool) call the sign-in page "Sign in" in the pages table and build plan, not "Sign up and sign in".
- Editing a custom page whose access level no longer exists shows the safe default (signed-in) instead of a blank select.
- On very narrow phones the header's GitHub link shows only its icon, so nothing is cut off.

## [0.2.2] - 2026-12-21

Fixes from a second audit of the app and the docs.

### Fixed

- **Download SPEC.md.** Coding targets now download the spec as `SPEC.md`, the name the spec, `AGENTS.md` and groundwork all expect. It used to save `spec.md` or `<project>-spec.md`, which breaks on case-sensitive systems. Lovable and Bolt specs never mention `SPEC.md`, so they keep `<project>-spec.md`.
- Switching the "Written for" target on the finish screen now updates "How to use it" straight away.
- A custom page saved as "Admins only" no longer turns public when you edit it after switching to one kind of user. It falls back to signed-in users, never everyone.
- A custom stack with no hosting no longer produces "deploy it to Your choice: suggest one and ask me." It now says "a host you suggest and I approve".
- Preset contradictions: Personal tool's Dashboard check no longer asks for sign-in when there are no accounts; the API app type no longer ticks "Public API and integrations" as out of scope; the Internal tool's sign-in page no longer says "I can sign up" when only an admin creates accounts.
- The AGENTS.md download is hidden for Lovable and Bolt, whose specs don't use it.
- The project name help no longer says it names the downloaded file.

### Added

- A "Written for" picker on the finish screen, for phones, where the one in the spec panel is hidden in a sheet.
- A one-line optional groundwork handoff on the finish screen for coding targets, and a howtovibe link in the footer.
- Optional `doneWhenNoAccounts` and `inviteOnly` wording on pages, and `inviteOnly` on app types.
- Tests for the download filename, every preset's consistency, and the finish screen (jsdom).

### Docs

- `docs/CUSTOMISING.md` now lists the required `doneWhen` field for pages.
- The README and `docs/PROMPT-DESIGN.md` describe the current Claude Code output: `AGENTS.md` plus a `CLAUDE.md` that starts with `@AGENTS.md`.

## [0.2.1] - 2026-12-21

Fixes from an audit of the generated spec and the docs.

### Fixed

- The T1 setup sentence read badly for every coding target. It now says to save the spec as `SPEC.md`, add a `TODO.md` and a short `AGENTS.md` that points to both and lists the commands.
- For Claude Code, T1 now adds a `CLAUDE.md` that starts with `@AGENTS.md`, so it imports the rules instead of copying them.
- The Deploy task now deploys v1 to the chosen host and checks the live URL, as well as finishing the README.
- The finish screen steps now match the target. Coding targets keep the `SPEC.md` and "Do T1" flow. Lovable and Bolt get steps that match their spec: paste it as the first message, then connect real data one page at a time.
- The walking skeleton for sites with no data store (such as a portfolio) is now one page deployed and loading at the live URL, with no record to save.
- The API app type now gets build tasks for API key auth, create/read/list/update/delete endpoints for each resource, and usage recording, each with a "Done when" check.
- The List view check no longer says "a new account", so it works for apps without accounts.
- The downloaded `AGENTS.md` keeps the original casing of out-of-scope items, and says "Only build what SPEC.md describes; ask before adding anything else." when none are listed.
- The Node requirement is now 22.12 or later in `package.json`, the README and CONTRIBUTING, which is what the test runner needs.
- The README now describes groundwork as an Agent Skills bundle that works in any agent, not a Claude Code plugin.

## [0.2.0] - 2026-12-21

A redesign of the app and a rewrite of the spec to follow the [howtovibe](https://abdullahafaq.github.io/howtovibe/) course.

### Changed

- New layout: a step list that summarises your answers, a question panel, and a live spec document with a Document and Markdown toggle. The finish screen, "Your spec is ready", has copy, downloads and how to use the spec.
- The last step is now called **Not now** (it was "Not building").
- The spec follows the course. **How to work** is a loop: ask up to 5 questions, list the files you will touch and wait for an OK, make the smallest change, run the checks, review the diff and stop, keep `TODO.md`, and stop if the same error comes back twice. One task per session.
- New **Build plan** section (not for Lovable and Bolt): numbered tasks, each small enough for its own session with a checkable "Done when". It runs project setup (T1), a walking skeleton (T2), one task per page, a security pass with `npx vibepatrol`, and deploy.
- Coding-agent targets save the spec as `SPEC.md` in the repo, with a short `CLAUDE.md` or `AGENTS.md` pointing to it. `PLAN.md` is gone: the Build plan replaces it.
- The Pages table shows only who can see each page for those targets, and the Definition of done no longer repeats the Build plan.
- **Download AGENTS.md** is now a short standing-rules file (under 60 lines). Pages, data and the build plan stay in `SPEC.md`.
- Cursor is now labelled **Grok Build**. Its id is still `cursor`, so saved choices and share links keep working.
- Stacks have a `commands` field with default run, lint, typecheck, test and build commands.

### Added

- Add your own pages (what each does and who can see it), data (what each stores) and not-now items (with a note). They feed the Pages table, Build plan, Data model and Out of scope.
- "Ask the AI to suggest what I'm missing" for pages and data, and "Show all" for the full catalogue.
- Stack options: "Pick for me", "Choose my own" (a tool for each of the five parts) and preset stacks.
- A **Codex** target that saves `SPEC.md` and a short `AGENTS.md`, and plans before code.
- More pages (search results, checkout summary, notifications inbox, team and invites, help and FAQ) and data (message, notification, team or workspace, invite, payment record placeholder).
- `allOptions` in `src/data` and editing helpers in `src/state.ts` (`addCustomPage`, `addCustomEntity`, `addCustomNote`, `setCustomStackPart` and their `remove` counterparts).
- Share links are now version 2. Version 1 links and old saved state still load.

## [0.1.0] - 2026-12-20

The first release.

### Added

- A six-step wizard (What, Who, Pages, Data, Stack, Not building), mostly clicks, with a one-line hint on every step explaining why it matters.
- 12 app types. Picking one pre-ticks suggested pages, data, a stack and a "not building" list, all of which you can change.
- "Add your own" boxes for pages, data and the "not building" list, plus an optional one-sentence idea and project name.
- A live preview of the generated spec prompt: product, pages, data model, stack, out of scope for v1, how to work, non-negotiables and a definition-of-done checklist. Empty sections are left out.
- Target tools: Any AI, Claude Code, Cursor, Lovable and Bolt, each with small wording changes to suit how the tool works.
- Copy spec, Download .md, Download AGENTS.md, Share link and Start over (with undo).
- Answers saved in `localStorage` and in the address after the `#`, so a refresh keeps your work and the address is your share link. A share link wins over saved answers when the page loads.
- Light and dark themes that follow your system setting, with a toggle.
- Keyboard and screen reader support, visible focus, reduced motion support and a layout that works on phones.
- Docs: [CUSTOMISING.md](docs/CUSTOMISING.md) for adding app types, pages, data and stacks, and [PROMPT-DESIGN.md](docs/PROMPT-DESIGN.md) for why the prompt is built the way it is.
- CI (lint, typecheck, test and build) and automatic deploys to GitHub Pages.

[0.2.3]: https://github.com/abdullahafaq/specstarter/compare/v0.2.2...v0.2.3
[0.2.2]: https://github.com/abdullahafaq/specstarter/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/abdullahafaq/specstarter/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/abdullahafaq/specstarter/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/abdullahafaq/specstarter/releases/tag/v0.1.0
