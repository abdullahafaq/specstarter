import type { Option } from "./types";

/**
 * Step 6: what NOT to build in v1. AI tools love to add features nobody asked for. Each description is
 * phrased as a firm instruction, because it's copied straight into the "Out of scope" section.
 */
export const NOT_BUILD: Option[] = [
  {
    id: "payments",
    label: "Payments",
    description: "No checkout, subscriptions, invoices or Stripe. Payment happens outside the app in v1.",
  },
  {
    id: "accounts",
    label: "User accounts",
    description: "No sign-up or sign-in. Everything works without an account.",
  },
  {
    id: "social-login",
    label: "Social login",
    description: "Email and password only. No Google, GitHub or Apple sign-in.",
  },
  {
    id: "admin",
    label: "Admin dashboard",
    description: "No admin screens. Manage data through the database's own dashboard for now.",
  },
  {
    id: "teams",
    label: "Teams and organisations",
    description: "One person, one account. No workspaces, invites or shared billing.",
  },
  {
    id: "native-mobile",
    label: "Native mobile app",
    description: "Web only. A layout that works well on phones is enough.",
  },
  {
    id: "web-version",
    label: "Web version",
    description: "Phone app only. No website version of the app.",
  },
  {
    id: "realtime",
    label: "Real-time chat and live updates",
    description: "No direct messages, websockets or live cursors. Refreshing to see new data is fine.",
  },
  {
    id: "notifications",
    label: "Notifications",
    description:
      "No push notifications or automatic emails, apart from what sign-in needs (like password reset).",
  },
  {
    id: "email-marketing",
    label: "Email marketing",
    description: "No newsletters, drip campaigns or mailing-list tools.",
  },
  {
    id: "ai-features",
    label: "AI features",
    description: "No chatbots, AI summaries or smart suggestions.",
  },
  {
    id: "custom-models",
    label: "Training or fine-tuning models",
    description: "Use an existing hosted model through its API. No training, fine-tuning or self-hosting.",
  },
  {
    id: "dark-mode",
    label: "Dark mode",
    description: "One colour theme in v1.",
  },
  {
    id: "i18n",
    label: "Multiple languages",
    description: "English only. Don't set up translation files or a language switcher.",
  },
  {
    id: "analytics",
    label: "Analytics and tracking",
    description: "No analytics scripts, tracking pixels or cookie banners.",
  },
  {
    id: "offline",
    label: "Offline mode",
    description: "It's fine to need an internet connection. No offline sync or service-worker caching.",
  },
  {
    id: "file-uploads",
    label: "File uploads",
    description: "No uploading images or documents. Use links or plain text instead.",
  },
  {
    id: "search",
    label: "Full-text search",
    description: "Simple filters only. No search engine or search service.",
  },
  {
    id: "maps",
    label: "Maps and location",
    description: "Show addresses as text. No map embeds or GPS location.",
  },
  {
    id: "recommendations",
    label: "Recommendations",
    description: 'No "for you" feeds or ranking algorithms. Newest first is fine.',
  },
  {
    id: "public-api",
    label: "Public API and integrations",
    description: "No API for other developers, no webhooks and no third-party integrations.",
  },
  {
    id: "frontend",
    label: "Website or dashboard",
    description: "API only. No web interface beyond the generated API docs.",
  },
  {
    id: "cms",
    label: "Content management system",
    description: "Content lives in files in the repo. No CMS and no editing screens.",
  },
  {
    id: "sync",
    label: "Sync across devices",
    description: "Data stays on this device. No cloud sync and no backend.",
  },
  {
    id: "other-browsers",
    label: "Firefox and Safari versions",
    description: "Chrome and other Chromium browsers only in v1.",
  },
  {
    id: "multiplayer",
    label: "Multiplayer",
    description: "Single player only. No online play.",
  },
  {
    id: "online-leaderboard",
    label: "Online leaderboard",
    description: "Scores stay on the device. No server for high scores.",
  },
  {
    id: "audio",
    label: "Sound and music",
    description: "Silent in v1. No sound effects or music.",
  },
  {
    id: "level-editor",
    label: "Level editor",
    description: "Levels are written in code or data files. No in-game editor.",
  },
  {
    id: "gamification",
    label: "Badges, streaks and points",
    description: "No achievements, streaks, points or rewards.",
  },
];
