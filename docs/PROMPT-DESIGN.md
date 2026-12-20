# Why the prompt looks the way it does

The generated prompt is the whole product. The wizard is just a friendly way to fill it in. This page explains each section: what it says, and the specific way AI coding tools go wrong without it.

If you want to change the wording, read this first. A good change makes one of these failure modes less likely. A change that only makes the prompt longer usually makes it worse.

## The short version

AI coding tools are very good at writing code and very bad at guessing what you meant. When you type "make me an app", the model has to invent the users, the pages, the data, the stack and the scope. It fills every gap with the most common answer it has seen, which is usually a bigger, more complicated app than you wanted. Then it keeps going until something breaks.

The prompt fixes that by doing three things:

1. **Deciding the what** (product, pages, data, stack) so the model doesn't have to guess.
2. **Deciding the what-not** (out of scope) so it doesn't overbuild.
3. **Deciding the how** (ask first, plan first, small steps, basic safety) so it works like a careful engineer instead of a firehose.

## Section by section

| # | Section | What it does | The failure it prevents |
|---|---|---|---|
| 1 | Role and goal | Says what you're building, asks the model to read the whole spec before writing code, and to ask instead of guessing when something is unclear. | The model starts coding from the first paragraph and never reads the rules at the bottom. |
| 2 | Product | A short summary, who it's for, and how accounts work. | The model invents a different audience (often "businesses" or "teams") and builds features for them. |
| 3 | Pages | A table of every page, what it's for and who can see it, with "build these pages and no others". | Missing pages, surprise extra pages, and pages that anyone can open even though they should need a login. |
| 4 | Data model | Each thing the app stores, its fields, what it belongs to and who owns it. The model may suggest changes in its plan, but not add tables on its own. | Every page inventing its own slightly different shape for the same data, and records that aren't tied to a user. |
| 5 | Stack | The exact tools, or an instruction to pick the most boring option, explain it in three lines and wait for your OK. | A random mix of frameworks, a database you can't host for free, or three state libraries in one app. |
| 6 | Out of scope for v1 | A firm list of features not to build "even if it seems helpful". | The biggest one: overbuilding. Payments, admin panels, real-time chat and AI features added because they "might be useful". |
| 7 | How to work | Ask up to five questions first, propose a file structure and wait, build a walking skeleton, then one page at a time, keep a `TODO.md`, small commits, a README, tests for the core logic, and stop after the same error comes back twice. | The model dumping 40 files in one go that don't run, with no way to tell what's finished, or looping on the same bug for an hour. |
| 8 | Non-negotiables | Basic security and quality rules, plus a few extra ones for your kind of app (a booking site gets "prevent double booking in the database", for example). Rules that don't fit your stack are left out: a site with no server isn't told to validate on the server. | Keys in frontend code, tables anyone can read, unchecked input, and pages that break on a phone. |
| 9 | Definition of done | A checklist with one line per page, plus the basics (works on a phone, no secrets in the repo, tests pass, deployed, nothing out of scope was built). | "Done" meaning whatever the model decides it means. With a checklist, you both know when v1 is finished. |
| 10 | Tip | One closing line suggesting `npx vibepatrol` before you ship, and groundwork if you want the full kickoff. Both are optional. | Shipping a leaked key you never noticed. |

Sections with nothing in them are left out rather than printed empty, so a short spec stays short.

## The reasoning behind the big decisions

### Why ask questions before coding

Models are trained to be helpful immediately, which means they answer even when they should ask. Letting the model ask up to five questions turns hidden guesses into a quick conversation. Five is a limit on purpose: with no limit, some tools ask twenty and you lose interest.

### Why a walking skeleton first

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
| Any AI | Neutral wording that works in any chat or coding tool. |
| Claude Code | Asks it to plan before building: save the spec as `SPEC.md`, add a short `CLAUDE.md` that points to it, and write the plan to `PLAN.md` (or show it in plan mode first) before any code. |
| Cursor | Asks it to save the spec as a project rule (`.cursor/rules/spec.mdc` with `alwaysApply: true`), or as `AGENTS.md`, so every chat sees it. |
| Lovable and Bolt | Shorter and UI-first, because these tools build the interface first: up to 3 questions, every screen with placeholder data, then real data one page at a time. It also asks them to say so if part of the stack isn't something they can build. The data model, out-of-scope list and non-negotiables stay. |

There's also an **AGENTS.md** download button next to **Download .md**. It's the same content shaped as an `AGENTS.md` file for the root of your repo, written as standing instructions rather than a one-off message, so any agent that reads `AGENTS.md` picks it up on every task.

## Rules the generator follows

- **Deterministic.** The same answers always give the same prompt, in the same order.
- **No empty sections.** If you didn't pick any pages, there's no empty Pages table.
- **Your text is trimmed and made safe for tables**, so a `|` in a page name can't break the Markdown.
- **No filler.** Every line should change what the model does. If removing a line wouldn't change the result, it shouldn't be there.
