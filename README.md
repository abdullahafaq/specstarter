<p align="center">
  <img src="assets/logo.svg" alt="specstarter" width="420">
</p>

<h1 align="center">specstarter</h1>

<p align="center">
  <strong>Six clicks from a vague idea to a clean spec your AI can actually build.</strong><br>
  A small web app that turns "make me an app" into a proper build spec for Claude Code, Cursor, Lovable, Bolt or any AI tool.
</p>

<p align="center">
  <a href="https://abdullahafaq.github.io/specstarter/">Try it</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#what-the-prompt-looks-like">Example prompt</a> ·
  <a href="#privacy">Privacy</a> ·
  <a href="#run-it-locally">Run locally</a> ·
  <a href="docs/CUSTOMISING.md">Customising</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

<p align="center">
  <a href="https://github.com/abdullahafaq/specstarter/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/abdullahafaq/specstarter/ci.yml?branch=main&style=for-the-badge&label=CI&labelColor=0C1C16&logo=githubactions&logoColor=white"></a>
  <a href="https://github.com/abdullahafaq/specstarter/actions/workflows/deploy.yml"><img alt="Deploy" src="https://img.shields.io/github/actions/workflow/status/abdullahafaq/specstarter/deploy.yml?branch=main&style=for-the-badge&label=deploy&labelColor=0C1C16&logo=github&logoColor=white"></a>
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-53C48E?style=for-the-badge&labelColor=0C1C16"></a>
  <a href="#privacy"><img alt="No AI, no API key" src="https://img.shields.io/badge/no%20AI%20%C2%B7%20no%20API%20key-53C48E?style=for-the-badge&labelColor=0C1C16"></a>
</p>

---

> [!TIP]
> New to building with AI? specstarter is one step of **[howtovibe](https://abdullahafaq.github.io/howtovibe/)**, a free course on vibe coding the proper way: plan, structure, prompt, secure and ship like an engineer.

You answer six short questions, mostly by clicking. specstarter writes a structured spec prompt: what the app does, who it's for, its pages, its data, its stack, what not to build yet, how the AI should work and the safety basics it must never skip. You paste that into your AI tool instead of a one-line wish.

It's all templates. There's no AI inside, no API key, no account and no server. Everything happens in your browser.

<p align="center">
  <img src="assets/preview.svg" alt="The specstarter app: a six-step wizard on the left (What, Who, Pages, Data, Stack, Not building) and a live preview of the generated spec on the right, with buttons to copy it, download it, download AGENTS.md and share a link" width="860">
</p>

## Why I built this

I kept watching beginners open Claude, Cursor, Lovable or Bolt and type "make me an app for booking tutors". The AI then has to guess everything: who uses it, which pages exist, what gets stored, which stack, and how big v1 is. It guesses big. You get payments nobody asked for, an admin panel, three frameworks, an API key in the frontend and a project that falls over at about 70%.

None of that is the AI being bad at code. It's being handed a vague brief. Professional engineers don't start with "make me an app", they start with a short spec. Most beginners don't know what goes in one, and writing it from scratch is a chore.

So I built the two-minute version. You click through six steps, every step has sensible defaults for your kind of app, and you get a spec that tells the AI what to build, what not to build and how to work. If you want the full professional kickoff (PRD, architecture, threat model, roadmap), that's what [groundwork](https://github.com/abdullahafaq/groundwork) is for.

## Try it

Open **[abdullahafaq.github.io/specstarter](https://abdullahafaq.github.io/specstarter/)**. Nothing to install and nothing to sign up for.

1. Click through the six steps. The spec on the right updates as you go.
2. Pick the tool you're using above the preview.
3. Copy the spec and paste it as your first message, or download it as a `.md` file.

Your answers are saved as you go, so a refresh picks up where you left off.

## How it works

Picking an app type on step 1 pre-fills the later steps with sensible suggestions. You can untick anything, and the pages, data and "not building" lists each have an "add your own" box.

| # | Step | What you answer | Why it matters |
| --- | --- | --- | --- |
| 1 | **What** | What are you building? Pick one of 12 app types (web app, marketplace or booking, AI app, browser extension, student project and more), plus an optional one-sentence description. | The type sets sensible defaults for every later step. You can change any of them. |
| 2 | **Who** | Who is it for, and do people need accounts (none, one kind of user, or several roles)? | Saying who it's for stops the AI building for everyone and pleasing no one. |
| 3 | **Pages** | Which pages does it need? Suggested pages come pre-ticked. | A page list is the quickest way to stop the AI inventing screens you never asked for. |
| 4 | **Data** | What does it need to remember? Suggested data comes pre-ticked, with fields. | Naming your data up front means the AI designs the database once, not five times. |
| 5 | **Stack** | What should it be built with? Pick a stack, or "Pick for me". | Pick one you've heard of, or let the AI choose something boring. Boring is good. |
| 6 | **Not building** | What are you not building yet? Plus an optional project name. | AIs overbuild. Telling it what not to build saves you hours. |

Then use the buttons under the preview:

| Button | What it does |
| --- | --- |
| **Copy spec** | Copies the spec to your clipboard, ready to paste. |
| **Download .md** | Saves the spec as a Markdown file named after your project. |
| **Download AGENTS.md** | Saves the same content shaped as an `AGENTS.md` file for the root of your repo, so agents that read it follow the plan on every task. |
| **Share link** | Copies a link with your answers in it. |
| **Start over** | Clears everything (with an undo, in case you didn't mean it). |

## Which tools it writes for

Choose a target above the preview. The content stays the same, only the framing changes to suit how each tool works.

| Target | What changes |
| --- | --- |
| **Any AI** | Neutral wording that works in any chat or coding tool. |
| **Claude Code** | Asks it to save the spec as `SPEC.md`, add a short `CLAUDE.md` that points to it, and write a plan to `PLAN.md` (or show it in plan mode) before any code. |
| **Cursor** | Asks Cursor to save the spec as a project rule (`.cursor/rules/spec.mdc` with `alwaysApply: true`) so every chat can see it. |
| **Lovable** | Shorter and UI-first: screens with placeholder data, then real data page by page. |
| **Bolt** | Same as Lovable: shorter and UI-first. |

## What the prompt looks like

Here's a cut-down excerpt for a tutor booking site: app type "Marketplace or booking", the idea "tutor booking for students on my campus", students as the audience and every suggestion left as it was. The full spec also has a pages table, a data model with fields and ownership, the stack, non-negotiables and a definition-of-done checklist.

```markdown
# TutorSlot: build spec

You're helping me build TutorSlot, a marketplace and booking site. Read the whole spec before you
write any code. If something is unclear or contradicts itself, ask me instead of guessing.

## Out of scope for v1

Do not build these, even if it seems helpful. If you think v1 can't work without one, stop and ask me.

- **Payments**: No checkout, subscriptions, invoices or Stripe. Payment happens outside the app in v1.
- **Admin dashboard**: No admin screens. Manage data through the database's own dashboard for now.
- **Real-time chat and live updates**: No direct messages, websockets or live cursors. Refreshing to see new data is fine.

## How to work

1. Ask me up to 5 clarifying questions before you start. Only ask about things that would change
   what you build, then wait for my answers.
2. Propose a file and folder structure and a short build plan, then wait for my OK.
3. Build a walking skeleton first: the thinnest version that works end to end (sign up, sign in,
   save one record and read it back), deployed to Vercel. Show me the live URL before adding features.
4. Then build one page at a time, in the order of the Pages table. After each one, tell me how to
   check it works, then stop and wait.

## Non-negotiables

- Calculate prices, totals and availability on the server. Never trust a price or time slot sent from the browser.
- Prevent double booking in the database (a unique constraint or a transaction), not just with a check in the UI.
```

Every section is there to stop a specific way AI tools go wrong. [docs/PROMPT-DESIGN.md](docs/PROMPT-DESIGN.md) explains each one.

## Privacy

> [!NOTE]
> Nothing you type leaves your browser.

- **No requests to other sites.** No analytics, no tracking, no fonts or scripts from a CDN, and nothing calls an AI model. Once the page has loaded it doesn't need the network at all.
- **Your answers live in two places, both on your side:** `localStorage` in your browser (so a refresh doesn't lose your work), and the part of the address after the `#` (so the address itself is your share link). Browsers never send the `#` part to a server, so GitHub Pages doesn't see it.
- **Start over** wipes the saved answers.

One thing to keep in mind: anyone you send a share link to can read your answers, so leave anything private out of your description if you plan to share it. More in [SECURITY.md](SECURITY.md).

## Run it locally

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/abdullahafaq/specstarter.git
cd specstarter
npm install
npm run dev
```

Vite prints a local address (usually `http://localhost:5173`).

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server with hot reload. |
| `npm test` | Runs the tests once with Vitest. |
| `npm run lint` | Checks formatting and lint rules with Biome. |
| `npm run typecheck` | Type-checks the project with `tsc`. |
| `npm run build` | Type-checks, then builds the static site into `dist/`. |
| `npm run preview` | Serves the built `dist/` so you can check the real thing. |

The build uses relative paths, so `dist/` works on GitHub Pages, any static host or a sub-folder.

> [!TIP]
> To host your own copy, fork the repo and set **Settings > Pages > Build and deployment > Source** to **GitHub Actions**. The deploy workflow publishes every push to `main`.

## Customise it

Every option in the wizard (app types, audiences, pages, data, stacks and the "not building" list) is plain data in [`src/data/`](src/data/). Adding an app type or a page is one object in an array, with no UI or generator changes.

| Doc | What it covers |
| --- | --- |
| [docs/CUSTOMISING.md](docs/CUSTOMISING.md) | How the data files fit together, and how to add an app type, page, data entity, stack or "not building" item. |
| [docs/PROMPT-DESIGN.md](docs/PROMPT-DESIGN.md) | Why the prompt is structured the way it is: each section and the failure it prevents. |

## Related projects

specstarter is one of three small tools I've built for people starting out with AI coding.

| Project | What it is |
| --- | --- |
| [groundwork](https://github.com/abdullahafaq/groundwork) | The full professional kickoff as a Claude Code plugin: PRD, design, architecture, threat model, infra plan, roadmap and a properly set-up repo. specstarter is the two-minute version. |
| [vibepatrol](https://github.com/abdullahafaq/vibepatrol) | A safety scan for AI-built apps. Run `npx vibepatrol` before you ship to catch leaked keys and missing access rules. |

## Contributing

Contributions are very welcome, and most of them don't need any UI work: a new app type, a better sentence in the prompt or a fix to the site. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get set up, or [suggest an app type](https://github.com/abdullahafaq/specstarter/issues/new/choose) if you'd rather I add it.

Found a security problem? Please report it privately as described in [SECURITY.md](SECURITY.md). Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).

## Licence

[MIT](LICENSE) © 2026 Abdullah Afaq
