# Why the prompt looks the way it does

The generated prompt is the whole product. The wizard is just a friendly way to fill it in. This page explains each section: what it says, and the specific way AI coding tools go wrong without it.

If you want to change the wording, read this first. A good change makes one of these failure modes less likely. A change that only makes the prompt longer usually makes it worse.

## The short version

AI coding tools are very good at writing code and very bad at guessing what you meant. When you type "make me an app", the model has to invent the users, the pages, the data, the stack and the scope. It fills every gap with the most common answer it has seen, which is usually a bigger, more complicated app than you wanted. Then it keeps going until something breaks.

The prompt fixes that by doing three things:

1. **Deciding the what** (product, pages, data, stack) so the model doesn't have to guess.
2. **Deciding the what-not** (out of scope) so it doesn't overbuild.
3. **Deciding the how** (a numbered build plan, one task per session, plan first, stop for review) so it works like a careful engineer instead of a firehose.

The how follows the [howtovibe](https://howtovibe.iabd.dev/) course. Each task is one small loop with a "Done when" you can check: goal, context, constraints, done when. The spec is saved in the repo as `SPEC.md`, so every fresh session starts from it, and `TODO.md` carries what happened last time.

## Section by section

This is the order for Claude Code, Codex, Grok Build and Any AI. Lovable and Bolt skip the Build plan.

| # | Section | What it does | The failure it prevents |
|---|---|---|---|
| 1 | Role and goal | Says what you're building, asks the model to read the whole spec before writing code, and to ask instead of guessing when something is unclear. | The model starts coding from the first paragraph and never reads the rules at the bottom. |
| 2 | Product | A short summary, who it's for, and how accounts work. | The model invents a different audience (often "businesses" or "teams") and builds features for them. |
| 3 | Pages | A table of every page and who can see it, with "build these pages and no others". Each page's purpose lives once, in its Build plan task. (Lovable and Bolt have no Build plan, so their table keeps a Purpose column.) | Missing pages, surprise extra pages, and pages that anyone can open even though they should need a login. |
| 4 | Data model | Each thing the app stores, its fields, what it belongs to and who owns it. The model may suggest changes, but not add tables on its own. | Every page inventing its own slightly different shape for the same data, and records that aren't tied to a user. |
| 5 | Stack | The exact tools, or an instruction to pick the most boring option, explain it in three lines and wait for your OK. | A random mix of frameworks, a database you can't host for free, or three state libraries in one app. |
| 6 | Out of scope for v1 | A firm list of features not to build "even if it seems helpful". | The biggest one: overbuilding. Payments, admin panels, real-time chat and AI features added because they "might be useful". |
| 7 | How to work | The loop, in six lines: ask up to five questions first, list the files you'll touch and wait for an OK, make the smallest change, run lint, typecheck, tests and the app, summarise the diff and stop, keep `TODO.md`, and stop if the same error comes back twice. | The model dumping 40 files in one go that don't run, with no way to tell what's finished, or looping on the same bug for an hour. |
| 8 | Build plan | Numbered tasks (T1, T2 and so on), each one small enough for its own session and each with a one-line "Done when": project setup, a walking skeleton, one task per page in table order, a security pass, then deploy. It's built from your answers. | "Build the app" as one giant task. With a plan you say "do T4" and review one small diff at a time. |
| 9 | Non-negotiables | Basic security and quality rules, most important first, plus a few extra ones for your kind of app (a booking site gets "prevent double booking in the database", for example). Rules that don't fit your stack are left out: a site with no server isn't told to validate on the server. | Keys in frontend code, tables anyone can read, unchecked input, and pages that break on a phone. |
| 10 | Definition of done | A short checklist: every task done, checks pass, deployed, nothing out of scope built. Page checks, the access test and the README are tasks in the Build plan, so they aren't listed twice. | "Done" meaning whatever the model decides it means. |
| 11 | Tip | One closing line suggesting `npx vibepatrol` before you ship, and groundwork if you want the full kickoff. Both are optional. | Shipping a leaked key you never noticed. |

Sections with nothing in them are left out rather than printed empty, so a short spec stays short.

## Things you add yourself

People can add their own pages, data and "not now" items, and type their own stack. Each one carries a little detail so the AI doesn't have to invent it:

| You add | What you can say | How it shows up |
|---|---|---|
| A page | A name, what it does and who can see it (everyone, signed-in users, admins) | In the Pages table with the same "who can see it" wording as built-in pages. The Build plan task uses what it does, and its Done when reads "<what it does>, checked by clicking through it." With no description it says "Propose what goes here and ask me." |
| Data | A name and its fields, in your own words ("title, due date, done") | "Fields: ..." in the Data model, or "Fields: propose a minimal set and ask me". |
| A "not now" item | A name and an optional reason | "**Name**: reason" in Out of scope, or just the name as a sentence. |
| A stack | Your own tool for each of the five parts | The same table and the same "use exactly this stack" rule. An empty part says "Your choice: suggest one and ask me". |

Two switches let the AI help where you are unsure: "suggest pages I missed" and "suggest data I missed". They add one sentence to the questions step of How to work: "Also suggest up to 3 pages (and/or data types) I may have missed, one line each with why. Don't add them until I agree." The AI can propose, but nothing is added without your yes, so the "build these and no others" rule still holds. Lovable and Bolt get the same sentence in their question step.

Old saved choices and share links, where custom items were plain text, still load. Those items get empty details, and pages default to signed-in users (everyone when the app has no accounts).

## The reasoning behind the big decisions

### Why ask questions before coding

Models are trained to be helpful immediately, which means they answer even when they should ask. Letting the model ask up to five questions turns hidden guesses into a quick conversation. Five is a limit on purpose: with no limit, some tools ask twenty and you lose interest.

### Why a build plan, and why one task per session

Long sessions fill up with old code, old mistakes and old instructions, and the agent gets worse the longer you go. Short sessions stay sharp, but they start knowing nothing, which is why the spec is saved as `SPEC.md` and progress is kept in `TODO.md`. Numbered tasks with a "Done when" also give you a vocabulary: "do T4", "T4 isn't done, the empty state is missing". You review one small diff, commit, and start the next session.

### Why a walking skeleton first (T2)

A walking skeleton is the thinnest version of the app that runs from end to end: one page, real data, deployed somewhere. It sounds slower. It's much faster, because every later step adds to something that already works. Without it, beginners get a big pile of code that has never run, and when it fails nobody can tell which part is wrong.

### Why "do not build these, even if it seems helpful"

The polite version ("v1 doesn't need payments") gets ignored. Models read it as a suggestion and add payments anyway because they were trained on thousands of apps that have them. Plain, firm wording works better, and the "even if it seems helpful" part closes the obvious loophole.

### Why the non-negotiables are always there

You can switch off almost everything else, but not these. They're the mistakes that cost beginners real money or real data: an API key in the browser, a database table with no access rules, a form that trusts whatever it's sent. None of them are hard to get right on day one. All of them are painful to fix after launch.

### Why "boring" stacks

When you choose "Pick for me", the prompt asks the model to choose the most boring stack that fits and justify it. Boring means popular, well documented and free to start. That's what a beginner needs: when something breaks, there are a thousand answers online. Making the model justify it in three lines and wait for your OK stops it swapping tools halfway through.

### Why tables and checklists

Models follow structure better than prose. A table of pages is hard to "forget" a row of. A checklist for done can be ticked off out loud ("page 3 of 5 is done"). It's also easier for you to read and edit before you paste it in.

## Target tools

The same answers make a slightly different prompt for each tool. The content is the same; the framing changes to suit how each tool works.

| Target | What changes |
|---|---|
| Any AI | Neutral wording. T1 saves the spec as `SPEC.md` and adds a short `AGENTS.md` that points to it. |
| Claude Code | T1 saves the spec as `SPEC.md` and adds a short `AGENTS.md` that points to it and lists the commands, plus a `CLAUDE.md` that starts with `@AGENTS.md` so Claude Code imports it instead of copying it. Plan mode is suggested before each task. |
| Codex | Codex reads `AGENTS.md`, so T1 saves `SPEC.md` and a short `AGENTS.md` that points to it. It plans before code, like the others. |
| Grok Build | Formerly Cursor. The id stays `cursor` so saved state and share links keep working. It still reads `AGENTS.md` and `.cursor/rules/*.mdc`, so T1 saves `SPEC.md` and a short `AGENTS.md`, or a `.cursor/rules/spec.mdc` with `alwaysApply: true` that points to it. |
| Lovable and Bolt | Shorter and UI-first, because these tools build the interface first: up to 3 questions, every screen with placeholder data, then real data one page at a time. No Build plan and no `SPEC.md`. It also asks them to say so if part of the stack isn't something they can build. The data model, out-of-scope list and non-negotiables stay. |

There's also an **AGENTS.md** download button next to **Download SPEC.md** (not shown for Lovable and Bolt, which don't use it). It's a separate, short file (under 60 lines) for the root of your repo. `AGENTS.md` loads into every session and costs context each time, so it holds only standing rules, shaped like the table in the howtovibe AGENTS.md lesson:

| Section | What it holds |
|---|---|
| Read first | `SPEC.md` (pages, data model, build plan) and `TODO.md`. |
| Stack | One paragraph: the chosen stack, and "don't add others without asking". |
| Commands | Defaults for the stack (run, lint, typecheck, test, build), marked "update these if they differ". For "Choose my own" they are generic defaults, marked "update these to match your stack". |
| How to work | The loop, in five bullets. |
| Rules | The five most important non-negotiables for this app. |
| Scope | Build only the current task, and the out-of-scope list on one line. |
| Done when | Checks pass, the app runs, `TODO.md` is updated. |
| When unsure | Ask. |

Pages, data and the build plan stay in `SPEC.md`. The tip line is left out unless you ask for it.

## Rules the generator follows

- **Plain words.** No em or en dashes, no emoji, no hype, in the generated text and in these docs.
- **Say it once.** A fact lives in one place: page purposes in the Build plan, the loading, empty and error states rule in the Build plan, the access test in the security pass.
- **Deterministic.** The same answers always give the same prompt, in the same order.
- **No empty sections.** If you didn't pick any pages, there's no empty Pages table.
- **Your text is trimmed and made safe for tables**, so a `|` in a page name can't break the Markdown.
- **No filler.** Every line should change what the model does. If removing a line wouldn't change the result, it shouldn't be there.
