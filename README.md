<p align="center">
  <img src="assets/specstarter-logo.svg" alt="specstarter" width="420">
</p>

<p align="center">
  <strong>Turn a vague app idea into a build spec your AI coding tool can follow.</strong><br>
  A free, in-browser spec builder for Claude Code, Codex, Grok Build, Lovable, Bolt or any AI tool. No AI, no account, no server.
</p>

<p align="center">
  <a href="https://abdullahafaq.github.io/specstarter/">Open the app</a> ·
  <a href="#how-to-use-it">How to use it</a> ·
  <a href="#the-spec-format">Spec format</a> ·
  <a href="#privacy">Privacy</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="docs/CUSTOMISING.md">Customising</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

<p align="center">
  <a href="https://github.com/abdullahafaq/specstarter/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/abdullahafaq/specstarter/ci.yml?branch=main&style=for-the-badge&label=CI&labelColor=101A2E&logo=githubactions&logoColor=white"></a>
  <a href="https://github.com/abdullahafaq/specstarter/actions/workflows/deploy.yml"><img alt="Deploy" src="https://img.shields.io/github/actions/workflow/status/abdullahafaq/specstarter/deploy.yml?branch=main&style=for-the-badge&label=deploy&labelColor=101A2E&logo=github&logoColor=white"></a>
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-3B82F6?style=for-the-badge&labelColor=101A2E"></a>
  <a href="#privacy"><img alt="No AI, no API key" src="https://img.shields.io/badge/no%20AI%20%C2%B7%20no%20API%20key-3B82F6?style=for-the-badge&labelColor=101A2E"></a>
</p>

---

AI coding tools build what you describe. If you describe an app in one line, they guess the rest: who it is for, which pages exist, what gets stored, which stack to use and how big the first version should be. They tend to guess big.

specstarter asks six short questions, mostly by clicking, and writes a structured spec: what to build, what not to build yet, how the AI should work, and a build plan broken into small tasks that each end in a check you can run. You paste it into your AI tool, or save it in your repo, instead of a one-line wish.

The spec follows the method taught in the free [howtovibe](https://howtovibe.iabd.dev/) course.

## Screenshot

![specstarter: the step list on the left, the question in the middle and the live spec on the right](assets/screenshot.jpg)

The step list summarises your answers, the middle panel asks one question at a time, and the spec on the right updates as you go. Switch it between a readable document and raw Markdown.

## What you get

- **Six steps.** What, Who, Pages, Data, Stack and Not now. The app type you pick on step 1 pre-fills sensible defaults for the rest.
- **Your own options everywhere.** Pages, data and the not-now list let you add your own items with a description, and show the full catalogue on request.
- **Help when you are unsure.** Ask the AI to suggest pages or data you missed, or have the stack picked for you, or choose each of the five stack parts yourself.
- **A live spec** next to the questions, readable as a document or as raw Markdown.
- **A build plan,** not just a description: one task per page, each with a checkable "Done when".
- **Downloads.** The full spec as `SPEC.md` (Lovable and Bolt get `<project>-spec.md`), plus a short `AGENTS.md` (under 60 lines) of standing rules for your repo.
- **Share links.** Your answers are encoded in the address after the `#`.

## How to use it

1. Open **[abdullahafaq.github.io/specstarter](https://abdullahafaq.github.io/specstarter/)**.
2. Answer the six steps. The spec updates as you go, and your answers are saved if you refresh.
3. Choose the tool you are using (see [targets](#targets)).
4. On the last screen, "Your spec is ready", copy the spec or download it.
5. Paste it as your first message, or save the download as `SPEC.md` in your repo. If you downloaded `AGENTS.md`, put that at the repo root too.
6. Ask your AI to do one task at a time, starting with T1, and review each change before moving on.

| Step | What you answer |
| --- | --- |
| **What** | Project name, a one-sentence idea and the kind of app (12 types, such as web app, marketplace or booking, AI app, browser extension and student project). |
| **Who** | The audience, and whether people need accounts (none, one kind of user, or several roles). |
| **Pages** | Which pages exist. Add your own with what each does and who can see it. |
| **Data** | What the app needs to remember. Add your own with what each stores. |
| **Stack** | A preset stack, "Pick for me", or "Choose my own" for each of the five parts. |
| **Not now** | What to leave out of the first version, with an optional note on each item. |

## The spec format

The generated spec has these sections: Product, Pages, Data model, Stack, Out of scope for v1, How to work, Build plan, Non-negotiables and Definition of done. Empty sections are left out.

- **How to work** sets a repeatable loop: plan, make the smallest change, run the checks, review the diff, commit. One task per session, with `TODO.md` carrying state between sessions.
- **Build plan** runs project setup (T1), a walking skeleton (T2), one task per page, a security pass with `npx vibepatrol`, and deploy. Every task has a checkable "Done when". Lovable and Bolt get a shorter, UI-first version without it.
- **Output is deterministic.** The same answers always produce the same spec.

[docs/PROMPT-DESIGN.md](docs/PROMPT-DESIGN.md) explains why each section exists and which failure it prevents.

## Targets

The content stays the same. The framing changes to suit each tool.

| Target | What changes |
| --- | --- |
| **Any AI** | Neutral wording that works in any chat or coding tool. |
| **Claude Code** | T1 saves the spec as `SPEC.md` and adds a short `AGENTS.md` plus a `CLAUDE.md` that starts with `@AGENTS.md`. Plan mode before each task. |
| **Codex** | T1 saves `SPEC.md` and a short `AGENTS.md` that points to it. Plans before code. |
| **Grok Build** | Formerly Cursor. T1 saves `SPEC.md` and a short `AGENTS.md`, or a `.cursor/rules/spec.mdc` rule, that points to it. |
| **Lovable** | Shorter and UI-first: screens with placeholder data, then real data page by page. No build plan. |
| **Bolt** | The same as Lovable. |

## Privacy

> [!NOTE]
> Nothing you type leaves your browser.

- specstarter is a static site. There is no server, no AI model, no analytics and no network request with your answers in it.
- Your answers live in two places on your side: `localStorage` (so a refresh keeps your work) and the part of the address after the `#` (your share link). Browsers do not send the `#` part to a server.
- **Start over** clears the saved answers.
- Anyone you send a share link to can read your answers, so keep private details out of your description if you plan to share it. See [SECURITY.md](SECURITY.md).

## Run locally

You need [Node.js](https://nodejs.org) 22.12 or later.

```bash
git clone https://github.com/abdullahafaq/specstarter.git
cd specstarter
npm ci
npm run dev
```

Vite prints a local address, usually `http://localhost:5173`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server with hot reload. |
| `npm test` | Runs the tests once with Vitest. |
| `npm run lint` | Checks formatting and lint rules with Biome. |
| `npm run typecheck` | Type-checks the project with `tsc`. |
| `npm run build` | Type-checks, then builds the static site into `dist/`. |
| `npm run preview` | Serves the built `dist/` locally. |

The build uses relative paths, so `dist/` works on GitHub Pages, any static host or a sub-folder. To host your own copy, fork the repo and set **Settings > Pages > Source** to **GitHub Actions**.

## Project structure

```text
src/
  main.ts          boots the app
  state.ts         answers, share links and localStorage
  generator.ts     turns answers into the spec and AGENTS.md (pure functions)
  data/            app types, audiences, pages, data entities, stacks, not-now items
  ui/              steps, app shell, document preview, downloads
  styles/          CSS
test/              Vitest tests for state, data and the generator
docs/              CUSTOMISING.md and PROMPT-DESIGN.md
```

Every option in the app is plain data in `src/data/`. [docs/CUSTOMISING.md](docs/CUSTOMISING.md) shows how to add an app type, page, data type or stack.

## Contributing

Contributions are welcome, and many need no UI work: a new app type, a clearer sentence in the spec or a fix. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get set up, or [suggest an app type](https://github.com/abdullahafaq/specstarter/issues/new/choose). Report security problems privately as described in [SECURITY.md](SECURITY.md). Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).

## Related tools

| Project | What it is |
| --- | --- |
| [howtovibe](https://howtovibe.iabd.dev/) | The free course on building with AI the proper way. The spec format comes from it. |
| [groundwork](https://github.com/abdullahafaq/groundwork) | A fuller kickoff as an Agent Skills bundle that works in any agent (Claude Code, Codex, Grok Build, Copilot, Antigravity, Gemini, or `npx skills add abdullahafaq/groundwork`): PRD, architecture, threat model, roadmap and a set-up repo. |
| [vibepatrol](https://github.com/abdullahafaq/vibepatrol) | A safety scan for AI-built apps. Run `npx vibepatrol` before you ship. |

## Licence

[MIT](LICENSE) © 2026 Abdullah Afaq
