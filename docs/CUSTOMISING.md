# Customising specstarter

Everything you can pick in the wizard (app types, audiences, pages, data, stacks and the "not now" list) is plain data in `src/data/`. You don't need to touch the UI or the generator to add an option. Add one object to an array, run the tests, and it shows up in the wizard and in the prompt.

This guide covers the common cases. If something here doesn't match the code, the code wins, and I'd be grateful for an issue.

## How the data fits together

| File | Exports | Used on step |
|---|---|---|
| `src/data/appTypes.ts` | `APP_TYPES` | 1. What are you building? |
| `src/data/audiences.ts` | `AUDIENCES`, `ACCOUNT_MODES` | 2. Who uses it? |
| `src/data/pages.ts` | `PAGES` | 3. Pages |
| `src/data/entities.ts` | `ENTITIES` | 4. Data |
| `src/data/stacks.ts` | `STACKS` | 5. Stack |
| `src/data/notBuild.ts` | `NOT_BUILD` | 6. Not now |
| `src/data/types.ts` | The TypeScript shapes for all of the above | |
| `src/data/index.ts` | Re-exports everything, plus lookups like `getPage(id)` | |

The app type is the hub. When someone picks one on step 1, its `suggestedPages`, `suggestedEntities`, `recommendedStack`, `suggestedNotBuild` and `accountMode` are pre-filled in the later steps. They can change any of it.

Pages and entities have an `appliesTo` field. It's either a list of app type ids or `"all"`. Steps 3 and 4 only show options that apply to the chosen app type, plus anything already ticked, so a ticked item never vanishes.

> [!WARNING]
> **Never rename or remove an id that has shipped.** Ids are stored in people's browsers and in share links. When a saved answer mentions an id that no longer exists, it's quietly dropped, so their tick just disappears. Change the `label` as much as you like, but leave the `id` alone.

Ids are short, lower-case and kebab-case: `habit-tracker`, `my-bookings`.

## Add an app type

Open `src/data/appTypes.ts` and add an object to `APP_TYPES`. The order of the array is the order of the cards on step 1.

```ts
{
  id: "habit-tracker",
  label: "Habit tracker",
  icon: "app-window",
  blurb: "Log a few habits every day and see your streaks.",
  examples: ["Daily reading log", "Gym check-ins", "Water and sleep tracker"],
  noun: "a habit tracker",
  platform: "web",
  accountMode: "single",
  suggestedPages: ["landing", "sign-in", "dashboard", "list", "create-edit", "settings", "not-found"],
  suggestedEntities: ["profile", "item", "entry"],
  suggestedNotBuild: ["payments", "teams", "social-login", "notifications", "ai-features"],
  recommendedStack: "nextjs-supabase",
  testFocus: "streak calculations, the daily reset and who can see which habits",
  extraRules: [
    "Store dates in UTC and convert to the user's time zone only for display, so streaks don't break at midnight.",
  ],
},
```

What each field does:

| Field | What it's for |
|---|---|
| `id` | Stable id. Used in share links. |
| `label` | The card title. |
| `icon` | One of the names in the `IconName` type in `src/data/types.ts`. To add a brand new icon, add the name there and draw it in `src/ui/icons.ts`. |
| `blurb` | One line under the title. |
| `examples` | Two or three real examples, so people recognise their idea. |
| `noun` | How the prompt names it, with the article: it finishes "You're helping me build ...". |
| `platform` | `"web"`, `"mobile"`, `"extension"` or `"api"`. Decides which quality rules apply (an API has no forms to label, for example). |
| `accountMode` | The account model that usually fits: `"none"`, `"single"` or `"roles"`. |
| `suggestedPages` | Page ids ticked by default on step 3. |
| `suggestedEntities` | Entity ids ticked by default on step 4. |
| `suggestedNotBuild` | "Not now" ids ticked by default on step 6. |
| `recommendedStack` | The stack id selected by default on step 5. |
| `testFocus` | Finishes the sentence "the tests cover ..." in the definition of done. Name the logic that's easiest to get wrong. |
| `inviteOnly` | Optional. `true` when an admin creates every account, so the sign-in page is worded without public sign-up. |
| `extraRules` | Non-negotiables that only make sense for this kind of app. Write them as firm instructions. Can be empty. |

Suggestions should be the **sensible default, not the maximum**. A beginner who keeps every tick should still end up with a v1 they can finish.

If your app type needs pages or entities that don't exist yet, add those too (below), and add your new app type's id to their `appliesTo`. Also check the existing pages and entities that should apply to it, like `"not-found"` or `"item"`, and add your id to their `appliesTo` lists, otherwise they won't show on steps 3 and 4.

## Add a page

Open `src/data/pages.ts` and add an object to `PAGES`. The order of the array is the order pages appear in the prompt's Pages table, and the order the AI is told to build them in, so put it roughly where a visitor would meet it.

```ts
{
  id: "streaks",
  label: "Streaks",
  purpose: "Shows the current and longest streak for each habit, and the last 30 days at a glance.",
  access: "signed-in",
  doneWhen: "completing a habit three days running shows a streak of 3, and a missed day resets it",
  appliesTo: ["habit-tracker"],
},
```

| Field | What it's for |
|---|---|
| `purpose` | What the page is for. It's also used as the page's line in the "Definition of done" checklist, so write it as an outcome ("Shows ...", "Lets people ..."). |
| `access` | `"public"`, `"signed-in"` or `"admin"`. Turned into words like "Everyone" or "Signed-in users" depending on the account model. |
| `doneWhen` | Required. One short check you can verify by clicking, written to follow "Done when:" (under about 20 words). It becomes the "Done when" of the page's build task. |
| `doneWhenNoAccounts` | Optional. Replaces `doneWhen` when the app has no accounts. Add it when the check mentions signing in or "my own" data. |
| `inviteOnly` | Optional `{ purpose, doneWhen }` that replaces both for app types marked `inviteOnly: true`, where an admin creates every account. Add it when the page talks about signing up. |
| `appliesTo` | App type ids, or `"all"`. |

## Add a data entity

Open `src/data/entities.ts` and add an object to `ENTITIES`.

```ts
{
  id: "check-in",
  label: "Check-in",
  fields: ["date", "note (optional)"],
  ownedByUser: true,
  belongsTo: ["item"],
  note: "One check-in per habit per day. Enforce it with a unique constraint.",
  appliesTo: ["habit-tracker"],
},
```

| Field | What it's for |
|---|---|
| `fields` | Columns beyond `id`, `created_at` and `updated_at`, which every table gets anyway. Put hints in brackets: `"status (active, done, archived)"`, `"bio (optional)"`. |
| `ownedByUser` | `true` when each row belongs to the person who created it. The prompt adds an `owner_id` and tells the AI that only the owner can read or change it. Ignored when the app has no accounts. |
| `belongsTo` | Ids of entities this one points to. The prompt only mentions the link when both entities are ticked. |
| `note` | Optional. One extra rule or hint for this entity. |
| `appliesTo` | App type ids, or `"all"`. |

## Add a stack

Open `src/data/stacks.ts` and add an object to `STACKS`. Keep it boring: popular, well documented and free to start. If a beginner can't find a tutorial for it in five minutes, it probably doesn't belong.

```ts
{
  id: "sveltekit-supabase",
  label: "SvelteKit + Supabase",
  summary: "A full-stack web app with less boilerplate than React, with sign-in and a database included.",
  parts: {
    frontend: "SvelteKit with TypeScript",
    backend: "SvelteKit server routes and form actions",
    database: "Supabase (Postgres)",
    auth: "Supabase Auth (email and password)",
    hosting: "Vercel or Netlify",
  },
  goodFor: "Web apps with accounts and dashboards, if you like Svelte.",
  notFor: "Apps that must run without an internet connection.",
  beginnerFriendly: true,
  hasBackend: true,
  hasDatabase: true,
  commands: { run: "npm run dev", lint: "npm run lint", typecheck: "npm run typecheck", test: "npm test", build: "npm run build" },
  accessControl: "Turn on Row Level Security for every table, with policies so people can only read and change their own rows.",
},
```

| Field | What it's for |
|---|---|
| `parts` | The five lines of the Stack section: frontend, backend, database, auth and hosting. Be exact (name the framework, the language and the host). |
| `goodFor` / `notFor` | Shown on the card, so people can choose. |
| `beginnerFriendly` | Whether it suits someone on their first project. |
| `hasBackend` | `true` when there's server code you write or control. Turns on the "validate input on the server" rule. |
| `hasDatabase` | `true` when there's a real database (not files or browser storage). Turns on the "never build SQL by joining strings" rule. |
| `commands` | Default commands for `run`, `lint`, `typecheck`, `test` and `build`. They go into the Commands table of the downloaded `AGENTS.md`, marked "update these if they differ". Leave one out if the stack has no such step. Use `{}` only for `pick-for-me`. |
| `accessControl` | How per-user access is enforced on this stack, in one firm sentence. It goes into the non-negotiables whenever the app has accounts and stores data. |

The `pick-for-me` stack is special: instead of a table of parts, the generator tells the AI to choose the most boring option that fits, justify it in three lines and wait for approval. If an app type is picked, it also names that app type's `recommendedStack` as a sensible default. Don't remove it.

## Add a "not now" item or an audience

Both use the simple `Option` shape: `id`, `label` and `description`.

For `NOT_BUILD` in `src/data/notBuild.ts`, the `description` is copied straight into the "Out of scope for v1" section, so write it as a firm instruction:

```ts
{
  id: "leaderboards",
  label: "Leaderboards",
  description: "No public rankings or scores. Each person only sees their own progress.",
},
```

For `AUDIENCES` in `src/data/audiences.ts`, the `description` should say what that group means for the design, because that's the part an AI tool can act on ("Mostly on phones, short on time and money").

## Check your change

```bash
npm test
npm run dev
```

`npm test` includes tests for the data files. Then open the dev server, pick your new app type, click through all six steps and read the prompt on the right. If you wouldn't be happy pasting it into an AI tool yourself, keep editing.

When you're happy, open a pull request. Including a copy of the generated prompt in the description makes it much quicker to review.

The `custom` stack ("Choose my own", id `CUSTOM_STACK_ID`) is also special: its `parts` are placeholders. The generator replaces them with the five tools the user typed (an empty part becomes "Your choice: suggest one and ask me"), and its `commands` are generic defaults the user is told to update. Don't remove it.

## Show every page or data type, not just the suggested ones

`optionsFor(PAGES, appTypeId, selected)` only returns the options that apply to the picked app type, plus anything already ticked. To list everything, use `allOptions(PAGES)` or `allOptions(ENTITIES)` from `src/data` (catalogue order, all app types). `appliesTo` still tells you which ones are suggested for the current app type.

## Things people add themselves

The wizard state keeps these next to the catalogue ids. They are validated and capped in `src/state.ts` (`LIMITS.customItem` for names, `LIMITS.customDetail` for descriptions, fields, notes and custom stack parts, `LIMITS.customItems` for how many):

| State field | Shape |
|---|---|
| `customPages` | `{ name, does, access }`, with access one of `everyone`, `signed-in`, `admin` |
| `customEntities` | `{ name, fields }`, where fields is free text |
| `customNotBuild` | `{ name, note }` |
| `customStack` | `{ frontend, backend, database, auth, hosting }`, used when `stack` is `custom` |
| `suggestPages`, `suggestData` | Booleans: ask the AI to suggest what was missed |

Helpers: `addCustomPage`, `removeCustomPage`, `addCustomEntity`, `removeCustomEntity`, `addCustomNote`, `removeCustomNote` and `setCustomStackPart`. They return a new state and ignore empty or duplicate names. Share links are version 2; version 1 links (custom items as plain strings) still decode, and the saved-state key is unchanged.
