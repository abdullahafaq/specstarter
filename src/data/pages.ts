import type { PageOption } from "./types";

/**
 * Step 3: pages (or screens, or endpoints for an API). The order here is the order they appear in the
 * generated Pages table, and the order the AI is told to build them in, so keep it roughly
 * "first thing a visitor sees" to "last".
 *
 * `doneWhen` is one observable check a beginner can verify by clicking; it becomes the task's "Done when".
 * `purpose` doubles as the definition-of-done check for the page, so it describes the outcome.
 */
export const PAGES: PageOption[] = [
  // Public entry points
  {
    id: "landing",
    label: "Home",
    purpose: "Explains what it does in one screen and points people to the main action.",
    access: "public",
    doneWhen: "the main button leads to the next step, and the page reads well on a phone",
    appliesTo: ["web-app", "marketplace", "social", "portfolio", "ai-app", "student-project"],
  },
  {
    id: "title-screen",
    label: "Title screen",
    purpose: "Shows the game's name, a Play button and a one-line goal.",
    access: "public",
    doneWhen: "pressing Play starts the game",
    appliesTo: ["game"],
  },
  {
    id: "onboarding",
    label: "Onboarding",
    purpose: "A short first-run flow that explains the app and asks for only what it needs to be useful.",
    access: "public",
    doneWhen: "a new user finishes the steps once and lands in the app without seeing them again",
    appliesTo: ["web-app", "social", "ai-app", "mobile-app"],
  },
  {
    id: "sign-in",
    label: "Sign up and sign in",
    purpose: "Create an account, sign in, sign out and reset a forgotten password.",
    access: "public",
    doneWhen: "I can sign up, sign out, sign in again, and a wrong password shows an error",
    inviteOnly: {
      label: "Sign in",
      purpose: "Sign in with an account an admin created, sign out and reset a forgotten password.",
      doneWhen: "I can sign in with an account an admin made, sign out, and a wrong password shows an error",
    },
    appliesTo: ["web-app", "marketplace", "social", "internal-tool", "ai-app", "mobile-app"],
  },

  // The core of most apps
  {
    id: "dashboard",
    label: "Dashboard",
    purpose: "The first screen after opening or signing in: a summary of my stuff and the main action.",
    access: "signed-in",
    doneWhen: "a signed-out visitor is sent to sign in, and a signed-in user sees only their own summary",
    doneWhenNoAccounts:
      "it shows a summary of what I've saved, and with nothing saved yet it shows an empty state",
    appliesTo: ["web-app", "internal-tool", "mobile-app", "personal-tool"],
  },
  {
    id: "tool",
    label: "Main tool",
    purpose: "The one screen where you do the main task and see the result.",
    access: "public",
    doneWhen: "I can do the main task and see the result, and bad input shows a clear message",
    appliesTo: ["student-project", "personal-tool", "web-app"],
  },
  {
    id: "list",
    label: "List view",
    purpose: "Shows all items with sorting and simple filters, and a helpful empty state on first use.",
    access: "signed-in",
    doneWhen: "items sort and filter correctly, and with no items yet, it shows the empty state",
    appliesTo: ["web-app", "internal-tool", "mobile-app", "personal-tool", "student-project"],
  },
  {
    id: "detail",
    label: "Detail view",
    purpose: "Shows one item in full, with edit and delete (delete asks for confirmation).",
    access: "signed-in",
    doneWhen: "I can open an item, edit it, and delete it only after confirming",
    appliesTo: ["web-app", "internal-tool", "mobile-app", "personal-tool", "student-project"],
  },
  {
    id: "create-edit",
    label: "Create and edit form",
    purpose: "Adds a new item or changes one, with validation and clear error messages next to each field.",
    access: "signed-in",
    doneWhen: "saving a valid form works, and an empty required field shows an error next to it",
    appliesTo: [
      "web-app",
      "marketplace",
      "social",
      "internal-tool",
      "mobile-app",
      "personal-tool",
      "student-project",
    ],
  },

  // Marketplace and booking
  {
    id: "browse",
    label: "Browse listings",
    purpose: "Lets visitors look through listings with simple filters (category, price, date).",
    access: "public",
    doneWhen: "a filter narrows the results, and a search with no matches shows an empty state",
    appliesTo: ["marketplace"],
  },
  {
    id: "listing-detail",
    label: "Listing page",
    purpose: "Everything about one listing: photos, description, price, availability and reviews.",
    access: "public",
    doneWhen: "a made-up listing id shows a not found message, and a real one shows every detail",
    appliesTo: ["marketplace"],
  },
  {
    id: "booking",
    label: "Booking flow",
    purpose: "Pick a time or quantity, review the details and confirm the booking.",
    access: "signed-in",
    doneWhen:
      "booking the last free slot twice shows an error the second time, and the booking appears in My bookings",
    appliesTo: ["marketplace"],
  },
  {
    id: "my-bookings",
    label: "My bookings",
    purpose: "A buyer's upcoming and past bookings, with cancel.",
    access: "signed-in",
    doneWhen: "I see only my own bookings, and cancelling one updates the list",
    appliesTo: ["marketplace"],
  },
  {
    id: "seller-dashboard",
    label: "Seller dashboard",
    purpose: "A seller's listings and incoming bookings in one place, with accept and decline.",
    access: "signed-in",
    doneWhen: "a seller sees only their own listings, and accepting a booking changes its status",
    appliesTo: ["marketplace"],
  },

  // Social
  {
    id: "feed",
    label: "Feed",
    purpose: "The latest posts from people I follow, newest first, with paging.",
    access: "signed-in",
    doneWhen: "new posts appear first, and loading more shows the next page",
    appliesTo: ["social"],
  },
  {
    id: "post-detail",
    label: "Post page",
    purpose: "One post with its comments and a reply box.",
    access: "public",
    doneWhen: "a post shows its comments, and a signed-out visitor is asked to sign in to reply",
    appliesTo: ["social"],
  },
  {
    id: "profile",
    label: "Profile",
    purpose: "A person's public page: name, bio, avatar and what they've posted or listed.",
    access: "public",
    doneWhen: "anyone can open it, and it shows no private details like email",
    appliesTo: ["social", "marketplace"],
  },

  // AI apps
  {
    id: "ai-chat",
    label: "Chat",
    purpose: "Type a message and watch the AI's reply stream in, with a stop button and retry.",
    access: "signed-in",
    doneWhen: "the reply streams in, Stop halts it, and a failed request offers Retry",
    appliesTo: ["ai-app"],
  },
  {
    id: "generator",
    label: "Generator",
    purpose: "A form for the input, a Generate button, and the result with copy and try again.",
    access: "signed-in",
    doneWhen: "submitting the form shows a result I can copy, and an error offers Try again",
    appliesTo: ["ai-app"],
  },
  {
    id: "history",
    label: "History",
    purpose: "Past conversations or results, newest first, with delete.",
    access: "signed-in",
    doneWhen: "past results appear newest first, and deleting one removes it after a refresh",
    appliesTo: ["ai-app"],
  },

  // Internal tools and personal tools
  {
    id: "reports",
    label: "Reports",
    purpose: "Totals and simple charts for a chosen date range, with CSV export.",
    access: "signed-in",
    doneWhen: "changing the date range changes the totals, and the CSV file opens with the same numbers",
    appliesTo: ["internal-tool", "personal-tool"],
  },
  {
    id: "admin-users",
    label: "User management",
    purpose: "Invite people, change their role and deactivate accounts.",
    access: "admin",
    doneWhen: "changing a role takes effect, and a non-admin who opens the page is turned away",
    appliesTo: ["internal-tool"],
  },
  {
    id: "admin",
    label: "Admin panel",
    purpose: "Lets the site owner review and remove content and users.",
    access: "admin",
    doneWhen: "an admin can remove an item, and a non-admin who opens the page is turned away",
    appliesTo: ["marketplace", "social", "web-app"],
  },

  // Portfolio and landing sites
  {
    id: "projects",
    label: "Projects",
    purpose: "A card for each piece of work with an image, a one-line summary and a link.",
    access: "public",
    doneWhen: "each card opens its project, and the page works on a phone",
    appliesTo: ["portfolio"],
  },
  {
    id: "case-study",
    label: "Project page",
    purpose: "One project in depth: the problem, what was done and the result.",
    access: "public",
    doneWhen: "it shows the problem, what was done and the result, and links back to all projects",
    appliesTo: ["portfolio"],
  },
  {
    id: "blog",
    label: "Blog",
    purpose: "Posts written in Markdown, newest first, each with its own page.",
    access: "public",
    doneWhen: "a Markdown post shows as a page, and the newest post is first",
    appliesTo: ["portfolio"],
  },
  {
    id: "waitlist",
    label: "Waitlist sign-up",
    purpose:
      "Collects email addresses from people who want to hear about the launch, with a thank-you message.",
    access: "public",
    doneWhen: "a valid email shows the thank-you message, and an invalid one shows an error",
    appliesTo: ["portfolio", "web-app", "ai-app"],
  },
  {
    id: "pricing",
    label: "Pricing",
    purpose: "Shows the plans and what each includes. Display only in v1.",
    access: "public",
    doneWhen: "every plan and its features are listed, and no button takes payment",
    appliesTo: ["web-app", "ai-app"],
  },
  {
    id: "about",
    label: "About",
    purpose: "Who's behind it and why it exists.",
    access: "public",
    doneWhen: "it says who is behind the project and why, in a few short paragraphs",
    appliesTo: ["portfolio", "student-project", "web-app"],
  },
  {
    id: "contact",
    label: "Contact",
    purpose: "A short contact form that's protected from spam and confirms when a message is sent.",
    access: "public",
    doneWhen: "a valid message shows a confirmation, and an empty one shows an error",
    appliesTo: ["portfolio", "marketplace", "web-app"],
  },

  // Browser extensions
  {
    id: "popup",
    label: "Popup",
    purpose: "The small window from the toolbar icon: the main action in one click.",
    access: "public",
    doneWhen: "clicking the toolbar icon opens it, and the main action works in one click",
    appliesTo: ["browser-extension"],
  },
  {
    id: "content-overlay",
    label: "In-page panel",
    purpose: "What the extension adds to the pages you visit (a button, highlight or side panel).",
    access: "public",
    doneWhen: "visiting a matching page shows the addition, and other pages stay unchanged",
    appliesTo: ["browser-extension"],
  },
  {
    id: "options",
    label: "Options page",
    purpose: "The extension's settings, saved with the extension storage API.",
    access: "public",
    doneWhen: "a changed setting is still there after closing and reopening the browser",
    appliesTo: ["browser-extension"],
  },

  // APIs
  {
    id: "api-docs",
    label: "API docs",
    purpose: "Interactive docs for every endpoint, generated from the code (OpenAPI).",
    access: "public",
    doneWhen: "the docs page lists every endpoint, and Try it out works on at least one",
    appliesTo: ["api"],
  },
  {
    id: "health",
    label: "Health check",
    purpose: "GET /health returns 200 when the service and database are up, and 503 when they aren't.",
    access: "public",
    doneWhen: "the health check returns 200 when running, and 503 when the database is off",
    appliesTo: ["api"],
  },

  // Games
  {
    id: "game-screen",
    label: "Game screen",
    purpose: "The game itself, with the score on screen and a pause button.",
    access: "public",
    doneWhen: "the score goes up as I play, and pause stops the game",
    appliesTo: ["game"],
  },
  {
    id: "game-over",
    label: "Game over",
    purpose: "Shows the final score and best score, with Play again.",
    access: "public",
    doneWhen: "it shows my score and best score, and Play again starts a new round",
    appliesTo: ["game"],
  },
  {
    id: "how-to-play",
    label: "How to play",
    purpose: "The goal and the controls for both keyboard and touch.",
    access: "public",
    doneWhen: "it explains the goal, and the keyboard and touch controls",
    appliesTo: ["game"],
  },
  {
    id: "leaderboard",
    label: "Leaderboard",
    purpose: "The top scores, saved on this device in v1.",
    access: "public",
    doneWhen: "a new high score appears in the list after a refresh",
    appliesTo: ["game"],
  },

  {
    id: "search-results",
    label: "Search results",
    purpose: "Shows what matches a search, with a clear message when nothing does.",
    access: "public",
    doneWhen: "a search finds matching items, and a search with no matches shows a helpful empty state",
    appliesTo: ["web-app", "marketplace", "social", "internal-tool", "ai-app", "mobile-app"],
  },
  {
    id: "checkout",
    label: "Checkout summary",
    purpose: "Shows what is being bought, the total and a confirm button, before any payment happens.",
    access: "signed-in",
    doneWhen: "the total matches the items, and confirming shows a clear success or error message",
    appliesTo: ["marketplace", "web-app"],
  },
  {
    id: "notifications",
    label: "Notifications inbox",
    purpose: "A list of things that happened (new comment, booking update), with unread marking.",
    access: "signed-in",
    doneWhen: "a new event appears as unread, and opening it marks it as read",
    appliesTo: ["web-app", "marketplace", "social", "internal-tool", "mobile-app"],
  },
  {
    id: "team",
    label: "Team and invites",
    purpose: "See who is on the team, invite people by email and remove them.",
    access: "admin",
    doneWhen: "an invited person can join, and a removed person loses access straight away",
    appliesTo: ["web-app", "internal-tool"],
  },
  {
    id: "help-faq",
    label: "Help and FAQ",
    purpose: "Short answers to the questions people ask most, and a way to reach a human.",
    access: "public",
    doneWhen: "each answer opens and closes, and the contact link works",
    appliesTo: ["web-app", "marketplace", "social", "ai-app", "mobile-app", "portfolio"],
  },

  // Housekeeping
  {
    id: "settings",
    label: "Settings",
    purpose: "Change name, email and password, and delete the account and its data.",
    access: "signed-in",
    doneWhen: "a changed name is still there after a refresh, and deleting the account asks me to confirm",
    appliesTo: ["web-app", "marketplace", "social", "internal-tool", "ai-app", "mobile-app"],
  },
  {
    id: "privacy-terms",
    label: "Privacy and terms",
    purpose: "A plain-language privacy policy and terms of use, linked from the footer.",
    access: "public",
    doneWhen: "both pages open from the footer on every page",
    appliesTo: ["web-app", "marketplace", "social", "ai-app", "mobile-app"],
  },
  {
    id: "not-found",
    label: "Not found (404)",
    purpose: "A friendly page for broken links, with a way back home.",
    access: "public",
    doneWhen: "a made-up URL shows this page with a link home",
    appliesTo: ["web-app", "marketplace", "social", "portfolio", "ai-app", "student-project"],
  },
];
