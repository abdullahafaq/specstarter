# Changelog

All notable changes to specstarter are written down here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/abdullahafaq/specstarter/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/abdullahafaq/specstarter/releases/tag/v0.1.0
