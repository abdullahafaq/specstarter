# Security policy

specstarter runs entirely in your browser and promises that nothing you type leaves it. If you find a way to break that promise, or to make the site do something it shouldn't, I want to know.

## Reporting a vulnerability

**Please don't open a public issue.** Report it privately through GitHub:

1. Go to the [Security tab](https://github.com/abdullahafaq/specstarter/security) of this repo.
2. Click **Report a vulnerability**.
3. Describe the problem, how to reproduce it and what impact you think it has.

Or open the form directly: [report a vulnerability](https://github.com/abdullahafaq/specstarter/security/advisories/new).

I'll acknowledge your report within a few days, keep you updated while I work on a fix, and credit you in the release notes if you'd like.

## What counts

Things I want to hear about privately:

- A crafted **share link** (the `#...` part of the address) that runs script, changes the page in ways the app didn't intend, or crashes it for whoever opens it.
- Text typed into any field that ends up treated as HTML rather than plain text.
- The site making any network request with your answers in it, or loading anything from a third-party server (fonts, scripts, analytics).
- Anything in the deployed build that shouldn't be there.

Things that are better as a normal [issue](https://github.com/abdullahafaq/specstarter/issues/new/choose):

- The generated prompt giving weak security advice. That's a prompt improvement, and I'd love the report, but it isn't a vulnerability in this site.

## Supported versions

| Version | Supported |
|---|---|
| 0.1.x | Yes |

Only the latest version gets fixes. The live site at [abdullahafaq.github.io/specstarter](https://abdullahafaq.github.io/specstarter/) always runs the latest `main`.

## A note on share links

A share link holds your answers in the part of the address after the `#`. Browsers never send that part to a server, so GitHub Pages doesn't see it. But anyone you send the link to can read your answers, so don't put anything private in your project description if you plan to share it.
