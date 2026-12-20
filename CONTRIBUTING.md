# Contributing to specstarter

Thanks for wanting to help. specstarter is small on purpose, so most contributions are one of three things: a new app type (or page, data item or stack), a better sentence in the generated prompt, or a fix to the site. All three are very welcome, and you don't need to be an expert to do any of them.

## Ground rules

These are what make specstarter trustworthy, so every change has to keep them:

- **No AI, no API, no account.** The prompt is built from templates and data in your browser. Nothing calls a model.
- **Nothing leaves the browser.** No analytics, no tracking, no fonts or scripts from a CDN, no network requests at all.
- **Zero runtime dependencies.** Vite, TypeScript, Vitest, Biome and jsdom are dev-only. If you think we need a library at runtime, open an issue first.
- **The output is deterministic.** The same answers always produce exactly the same prompt, byte for byte. Tests rely on it, and so do people diffing their specs.
- **Plain English.** Hints and prompt wording should make sense to a first-year student. British spelling, no em dashes, no hype words.

## Set up

You need [Node.js](https://nodejs.org/) 20.19 or newer (22 is what CI uses).

```bash
git clone https://github.com/abdullahafaq/specstarter.git
cd specstarter
npm install
npm run dev
```

Vite prints a local address (usually `http://localhost:5173`). Edits reload instantly.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server with hot reload. |
| `npm test` | Runs every test once with Vitest. |
| `npm run test:watch` | Re-runs tests as you save. |
| `npm run lint` | Checks formatting and lint rules with Biome. |
| `npm run format` | Fixes what Biome can fix on its own. |
| `npm run typecheck` | Type-checks the whole project with `tsc`. |
| `npm run build` | Type-checks, then builds the static site into `dist/`. |
| `npm run preview` | Serves the built `dist/` so you can check the real thing. |

Before you open a pull request, run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. CI runs exactly those four.

## Where things live

```text
src/
  main.ts          boots the app
  state.ts         the answers (SpecState), share links and saving to localStorage
  generator.ts     turns answers into the prompt and the AGENTS.md file (pure functions, no DOM)
  data/            app types, audiences, pages, data entities, stacks and the "not building" list
  ui/              the wizard steps, stepper, preview panel and buttons
  styles/          CSS
test/              Vitest tests for state, data and the generator
docs/              CUSTOMISING.md and PROMPT-DESIGN.md
```

The split matters: `generator.ts` and `src/data/` know nothing about the page, so they're easy to test and easy to change without breaking the UI.

## Common contributions

### Add an app type, page, data item or stack

This is the most useful thing you can do, and it's mostly editing data. [docs/CUSTOMISING.md](docs/CUSTOMISING.md) walks through each one with an example. The tests in `test/data.test.ts` check that every id you reference actually exists, so if you make a typo they'll tell you.

Not ready to write it yourself? Use the [Suggest an app type](https://github.com/abdullahafaq/specstarter/issues/new?template=suggest_app_type.yml) form.

### Change the prompt wording

Read [docs/PROMPT-DESIGN.md](docs/PROMPT-DESIGN.md) first. Every section is there to stop a specific way AI coding tools go wrong, so a change should say which failure it fixes better. In your pull request, paste a before and after of the generated prompt, and if you can, say which tool you tried it in and what changed in the result.

Update the generator tests so they cover the new wording.

### Fix or improve the UI

Keep it keyboard friendly (every control reachable with Tab, a visible focus ring, Enter and Space work on cards), keep labels on every input, and check both light and dark mode. If you add motion, respect `prefers-reduced-motion`.

## Pull requests

1. Fork the repo and create a branch from `main` (`git checkout -b add-habit-tracker`).
2. Make your change, with tests if behaviour changed.
3. Add a line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) if users would notice the change.
4. Run the four checks above.
5. Open the pull request and fill in the template.

Small pull requests get reviewed fastest. If you're planning something big, open an issue first so we can agree on the shape before you spend a weekend on it.

## Reporting bugs and security issues

Bugs go in [issues](https://github.com/abdullahafaq/specstarter/issues/new/choose). Security problems go through private reporting instead, see [SECURITY.md](SECURITY.md).

Everyone taking part agrees to the [code of conduct](CODE_OF_CONDUCT.md).
