import type { AccountModeId, Option } from "./types";

/**
 * Step 2: who uses it? Each description says what that group means for the design, because that's
 * the part an AI tool can actually act on.
 */
export const AUDIENCES: Option[] = [
  {
    id: "just-me",
    label: "Just me",
    description: "It only has to work for me, on my own devices.",
  },
  {
    id: "friends-family",
    label: "Friends and family",
    description: "A small group with mixed tech skills, so everything must be obvious.",
  },
  {
    id: "students",
    label: "Students",
    description: "Mostly on phones, short on time and money, and used to free tools.",
  },
  {
    id: "teachers",
    label: "Teachers and lecturers",
    description: "Busy, often on a laptop at work. Clear and printable beats clever.",
  },
  {
    id: "small-business",
    label: "Small business owners",
    description: "Not technical and using it between other jobs, so speed and simplicity matter most.",
  },
  {
    id: "team",
    label: "My team or coworkers",
    description: "A known group of people who share the same data.",
  },
  {
    id: "customers",
    label: "Customers or clients",
    description: "People who pay for something and expect it to feel trustworthy and polished.",
  },
  {
    id: "community",
    label: "A club or community",
    description: "Members with different roles and very different tech skills.",
  },
  {
    id: "creators",
    label: "Creators and freelancers",
    description: "They show their work and manage clients, and care how things look.",
  },
  {
    id: "developers",
    label: "Developers",
    description: "Comfortable with docs and APIs. They want clear errors and working examples.",
  },
  {
    id: "players",
    label: "Players",
    description: "They want it to load fast, feel responsive and be fun within seconds.",
  },
  {
    id: "public",
    label: "The general public",
    description: "Anyone, on any device. Assume nobody reads instructions.",
  },
];

/** Step 2: the account model. Exactly one is chosen. */
export const ACCOUNT_MODES: (Option & { id: AccountModeId })[] = [
  {
    id: "none",
    label: "No accounts",
    description: "Anyone can use it without signing up. Don't add sign-in.",
  },
  {
    id: "single",
    label: "One kind of user",
    description:
      "People sign up and sign in. Everyone has the same kind of account and only sees their own data, unless a page is public.",
  },
  {
    id: "roles",
    label: "Several roles",
    description:
      "Different kinds of users (for example admin and member, or buyer and seller). Define each role and what it can do before you build, and enforce roles on the server, not just by hiding buttons.",
  },
];
