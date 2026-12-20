import type { PageOption } from "./types";

/**
 * Step 3: pages (or screens, or endpoints for an API). The order here is the order they appear in the
 * generated Pages table, and the order the AI is told to build them in, so keep it roughly
 * "first thing a visitor sees" to "last".
 *
 * `purpose` doubles as the definition-of-done check for the page, so it describes the outcome.
 */
export const PAGES: PageOption[] = [
  // Public entry points
  {
    id: "landing",
    label: "Home",
    purpose: "Explains what it does in one screen and points people to the main action.",
    access: "public",
    appliesTo: ["web-app", "marketplace", "social", "portfolio", "ai-app", "student-project"],
  },
  {
    id: "title-screen",
    label: "Title screen",
    purpose: "Shows the game's name, a Play button and a one-line goal.",
    access: "public",
    appliesTo: ["game"],
  },
  {
    id: "onboarding",
    label: "Onboarding",
    purpose: "A short first-run flow that explains the app and asks for only what it needs to be useful.",
    access: "public",
    appliesTo: ["web-app", "social", "ai-app", "mobile-app"],
  },
  {
    id: "sign-in",
    label: "Sign up and sign in",
    purpose: "Create an account, sign in, sign out and reset a forgotten password.",
    access: "public",
    appliesTo: ["web-app", "marketplace", "social", "internal-tool", "ai-app", "mobile-app"],
  },

  // The core of most apps
  {
    id: "dashboard",
    label: "Dashboard",
    purpose: "The first screen after opening or signing in: a summary of my stuff and the main action.",
    access: "signed-in",
    appliesTo: ["web-app", "internal-tool", "mobile-app", "personal-tool"],
  },
  {
    id: "tool",
    label: "Main tool",
    purpose: "The one screen where you do the main task and see the result.",
    access: "public",
    appliesTo: ["student-project", "personal-tool", "web-app"],
  },
  {
    id: "list",
    label: "List view",
    purpose: "Shows all items with sorting and simple filters, and a helpful empty state on first use.",
    access: "signed-in",
    appliesTo: ["web-app", "internal-tool", "mobile-app", "personal-tool", "student-project"],
  },
  {
    id: "detail",
    label: "Detail view",
    purpose: "Shows one item in full, with edit and delete (delete asks for confirmation).",
    access: "signed-in",
    appliesTo: ["web-app", "internal-tool", "mobile-app", "personal-tool", "student-project"],
  },
  {
    id: "create-edit",
    label: "Create and edit form",
    purpose: "Adds a new item or changes one, with validation and clear error messages next to each field.",
    access: "signed-in",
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
    appliesTo: ["marketplace"],
  },
  {
    id: "listing-detail",
    label: "Listing page",
    purpose: "Everything about one listing: photos, description, price, availability and reviews.",
    access: "public",
    appliesTo: ["marketplace"],
  },
  {
    id: "booking",
    label: "Booking flow",
    purpose: "Pick a time or quantity, review the details and confirm the booking.",
    access: "signed-in",
    appliesTo: ["marketplace"],
  },
  {
    id: "my-bookings",
    label: "My bookings",
    purpose: "A buyer's upcoming and past bookings, with cancel.",
    access: "signed-in",
    appliesTo: ["marketplace"],
  },
  {
    id: "seller-dashboard",
    label: "Seller dashboard",
    purpose: "A seller's listings and incoming bookings in one place, with accept and decline.",
    access: "signed-in",
    appliesTo: ["marketplace"],
  },

  // Social
  {
    id: "feed",
    label: "Feed",
    purpose: "The latest posts from people I follow, newest first, with paging.",
    access: "signed-in",
    appliesTo: ["social"],
  },
  {
    id: "post-detail",
    label: "Post page",
    purpose: "One post with its comments and a reply box.",
    access: "public",
    appliesTo: ["social"],
  },
  {
    id: "profile",
    label: "Profile",
    purpose: "A person's public page: name, bio, avatar and what they've posted or listed.",
    access: "public",
    appliesTo: ["social", "marketplace"],
  },

  // AI apps
  {
    id: "ai-chat",
    label: "Chat",
    purpose: "Type a message and watch the AI's reply stream in, with a stop button and retry.",
    access: "signed-in",
    appliesTo: ["ai-app"],
  },
  {
    id: "generator",
    label: "Generator",
    purpose: "A form for the input, a Generate button, and the result with copy and try again.",
    access: "signed-in",
    appliesTo: ["ai-app"],
  },
  {
    id: "history",
    label: "History",
    purpose: "Past conversations or results, newest first, with delete.",
    access: "signed-in",
    appliesTo: ["ai-app"],
  },

  // Internal tools and personal tools
  {
    id: "reports",
    label: "Reports",
    purpose: "Totals and simple charts for a chosen date range, with CSV export.",
    access: "signed-in",
    appliesTo: ["internal-tool", "personal-tool"],
  },
  {
    id: "admin-users",
    label: "User management",
    purpose: "Invite people, change their role and deactivate accounts.",
    access: "admin",
    appliesTo: ["internal-tool"],
  },
  {
    id: "admin",
    label: "Admin panel",
    purpose: "Lets the site owner review and remove content and users.",
    access: "admin",
    appliesTo: ["marketplace", "social", "web-app"],
  },

  // Portfolio and landing sites
  {
    id: "projects",
    label: "Projects",
    purpose: "A card for each piece of work with an image, a one-line summary and a link.",
    access: "public",
    appliesTo: ["portfolio"],
  },
  {
    id: "case-study",
    label: "Project page",
    purpose: "One project in depth: the problem, what was done and the result.",
    access: "public",
    appliesTo: ["portfolio"],
  },
  {
    id: "blog",
    label: "Blog",
    purpose: "Posts written in Markdown, newest first, each with its own page.",
    access: "public",
    appliesTo: ["portfolio"],
  },
  {
    id: "waitlist",
    label: "Waitlist sign-up",
    purpose:
      "Collects email addresses from people who want to hear about the launch, with a thank-you message.",
    access: "public",
    appliesTo: ["portfolio", "web-app", "ai-app"],
  },
  {
    id: "pricing",
    label: "Pricing",
    purpose: "Shows the plans and what each includes. Display only in v1.",
    access: "public",
    appliesTo: ["web-app", "ai-app"],
  },
  {
    id: "about",
    label: "About",
    purpose: "Who's behind it and why it exists.",
    access: "public",
    appliesTo: ["portfolio", "student-project", "web-app"],
  },
  {
    id: "contact",
    label: "Contact",
    purpose: "A short contact form that's protected from spam and confirms when a message is sent.",
    access: "public",
    appliesTo: ["portfolio", "marketplace", "web-app"],
  },

  // Browser extensions
  {
    id: "popup",
    label: "Popup",
    purpose: "The small window from the toolbar icon: the main action in one click.",
    access: "public",
    appliesTo: ["browser-extension"],
  },
  {
    id: "content-overlay",
    label: "In-page panel",
    purpose: "What the extension adds to the pages you visit (a button, highlight or side panel).",
    access: "public",
    appliesTo: ["browser-extension"],
  },
  {
    id: "options",
    label: "Options page",
    purpose: "The extension's settings, saved with the extension storage API.",
    access: "public",
    appliesTo: ["browser-extension"],
  },

  // APIs
  {
    id: "api-docs",
    label: "API docs",
    purpose: "Interactive docs for every endpoint, generated from the code (OpenAPI).",
    access: "public",
    appliesTo: ["api"],
  },
  {
    id: "health",
    label: "Health check",
    purpose: "GET /health returns 200 when the service and database are up, and 503 when they aren't.",
    access: "public",
    appliesTo: ["api"],
  },

  // Games
  {
    id: "game-screen",
    label: "Game screen",
    purpose: "The game itself, with the score on screen and a pause button.",
    access: "public",
    appliesTo: ["game"],
  },
  {
    id: "game-over",
    label: "Game over",
    purpose: "Shows the final score and best score, with Play again.",
    access: "public",
    appliesTo: ["game"],
  },
  {
    id: "how-to-play",
    label: "How to play",
    purpose: "The goal and the controls for both keyboard and touch.",
    access: "public",
    appliesTo: ["game"],
  },
  {
    id: "leaderboard",
    label: "Leaderboard",
    purpose: "The top scores, saved on this device in v1.",
    access: "public",
    appliesTo: ["game"],
  },

  // Housekeeping
  {
    id: "settings",
    label: "Settings",
    purpose: "Change name, email and password, and delete the account and its data.",
    access: "signed-in",
    appliesTo: ["web-app", "marketplace", "social", "internal-tool", "ai-app", "mobile-app"],
  },
  {
    id: "privacy-terms",
    label: "Privacy and terms",
    purpose: "A plain-language privacy policy and terms of use, linked from the footer.",
    access: "public",
    appliesTo: ["web-app", "marketplace", "social", "ai-app", "mobile-app"],
  },
  {
    id: "not-found",
    label: "Not found (404)",
    purpose: "A friendly page for broken links, with a way back home.",
    access: "public",
    appliesTo: ["web-app", "marketplace", "social", "portfolio", "ai-app", "student-project"],
  },
];
