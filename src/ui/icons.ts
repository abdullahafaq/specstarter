/**
 * Simple line icons, drawn on a 24 by 24 grid with a 1.75 stroke.
 * They are built as real SVG elements (no innerHTML) and inherit `currentColor`.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

type Shape = [tag: "path" | "circle" | "rect" | "line" | "polyline", attrs: Record<string, string | number>];

const p = (d: string): Shape => ["path", { d }];
const circle = (cx: number, cy: number, r: number): Shape => ["circle", { cx, cy, r }];
const rect = (x: number, y: number, width: number, height: number, rx = 2): Shape => [
  "rect",
  { x, y, width, height, rx },
];

const ICONS = {
  // Interface
  copy: [rect(8, 8, 12, 12, 2.5), p("M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2")],
  check: [p("M5 12.5l4.5 4.5L19 7.5")],
  download: [p("M12 4v11"), p("M7.5 10.5L12 15l4.5-4.5"), p("M5 19.5h14")],
  file: [p("M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"), p("M14 3.5v5h5")],
  fileText: [
    p("M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"),
    p("M14 3.5v5h5"),
    p("M8.5 13h7"),
    p("M8.5 16.5h5"),
  ],
  link: [
    p("M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"),
    p("M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"),
  ],
  reset: [p("M4.5 12a7.5 7.5 0 1 0 2.2-5.3"), p("M4.5 4.5v4h4")],
  sun: [
    circle(12, 12, 4),
    p("M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"),
  ],
  moon: [p("M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z")],
  github: [
    p(
      "M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21",
    ),
  ],
  arrowLeft: [p("M19 12H5"), p("M11 6l-6 6 6 6")],
  arrowRight: [p("M5 12h14"), p("M13 6l6 6-6 6")],
  plus: [p("M12 5v14"), p("M5 12h14")],
  x: [p("M6 6l12 12"), p("M18 6L6 18")],
  eye: [p("M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"), circle(12, 12, 2.75)],
  info: [circle(12, 12, 9), p("M12 11v5.5"), p("M12 7.5v.01")],
  chevronUp: [p("M6 15l6-6 6 6")],
  chevronDown: [p("M6 9l6 6 6-6")],

  // App types and general fallbacks
  app: [rect(3.5, 4.5, 17, 15, 2.5), p("M3.5 9h17"), p("M7 6.75h.01M9.5 6.75h.01")],
  store: [
    p("M4 9.5l1.5-5h13l1.5 5"),
    p("M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"),
    p("M5.5 11.5V20h13v-8.5"),
    p("M10 20v-4.5h4V20"),
  ],
  calendar: [rect(3.5, 5, 17, 15, 2.5), p("M3.5 10h17"), p("M8 3v4M16 3v4")],
  users: [
    circle(9, 8.5, 3.25),
    p("M3 19.5c.6-3.2 3-5 6-5s5.4 1.8 6 5"),
    p("M15.5 5.5a3.2 3.2 0 0 1 0 6"),
    p("M17.5 14.7c1.9.6 3.1 2.2 3.5 4.8"),
  ],
  layout: [rect(3.5, 4, 17, 16, 2.5), p("M3.5 9.5h17"), p("M9.5 9.5V20")],
  gauge: [p("M4.5 17.5a8.5 8.5 0 1 1 15 0"), p("M12 13.5l4-4.5"), circle(12, 14, 1.25)],
  sparkle: [
    p(
      "M12 3.5l1.9 5.1a2 2 0 0 0 1.5 1.5l5.1 1.9-5.1 1.9a2 2 0 0 0-1.5 1.5L12 20.5l-1.9-5.1a2 2 0 0 0-1.5-1.5L3.5 12l5.1-1.9a2 2 0 0 0 1.5-1.5z",
    ),
  ],
  puzzle: [
    p(
      "M9.5 4.5a2 2 0 0 1 4 0V6H18a1 1 0 0 1 1 1v4.5h-1.5a2 2 0 0 0 0 4H19V19a1 1 0 0 1-1 1h-4.5v-1.5a2 2 0 0 0-4 0V20H6a1 1 0 0 1-1-1v-4.5h1.5a2 2 0 0 0 0-4H5V7a1 1 0 0 1 1-1h3.5z",
    ),
  ],
  phone: [rect(6.5, 2.5, 11, 19, 2.5), p("M11 18h2")],
  server: [rect(3.5, 4, 17, 7, 2), rect(3.5, 13, 17, 7, 2), p("M7.5 7.5h.01M7.5 16.5h.01")],
  gamepad: [
    p(
      "M7 7.5h10a4.5 4.5 0 0 1 4.4 5.5l-.8 3.6a2.5 2.5 0 0 1-4.4 1L14.5 15.5h-5L7.8 17.6a2.5 2.5 0 0 1-4.4-1L2.6 13A4.5 4.5 0 0 1 7 7.5z",
    ),
    p("M7.5 10.5v3M6 12h3"),
    p("M15.5 11h.01M17.5 13h.01"),
  ],
  book: [
    p("M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15.5H5.5A1.5 1.5 0 0 0 4 21z"),
    p("M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15.5h5.5A1.5 1.5 0 0 1 20 21z"),
  ],
  graduation: [
    p("M2.5 9.5L12 5l9.5 4.5L12 14z"),
    p("M6.5 11.5v4.5c1.5 1.5 3.5 2.2 5.5 2.2s4-.7 5.5-2.2v-4.5"),
    p("M21.5 9.5v5"),
  ],
  globe: [
    circle(12, 12, 8.5),
    p("M3.5 12h17"),
    p("M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.2-3.5-8.5S9.6 5.9 12 3.5z"),
  ],
  chat: [p("M20 15a2 2 0 0 1-2 2H8l-4 3.5V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z")],
  code: [p("M8.5 8L4.5 12l4 4"), p("M15.5 8l4 4-4 4"), p("M13.5 5.5l-3 13")],
  layers: [p("M12 3.5l8.5 4.5L12 12.5 3.5 8z"), p("M3.5 12L12 16.5 20.5 12"), p("M3.5 16L12 20.5 20.5 16")],
  wand: [p("M4.5 19.5l11-11"), p("M14 7l3 3"), p("M18 3.5v3M16.5 5h3M20 9.5v2M19 10.5h2")],
  box: [p("M12 3.5l8 4.5v8L12 20.5 4 16V8z"), p("M4 8l8 4.5L20 8"), p("M12 12.5v8")],
  idCard: [
    rect(3, 5, 18, 14, 2.5),
    circle(8.5, 11, 2),
    p("M5.5 16c.5-1.4 1.6-2.2 3-2.2s2.5.8 3 2.2"),
    p("M14 10h4M14 13.5h3"),
  ],
  table: [rect(3.5, 4.5, 17, 15, 2.5), p("M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10")],
  wrench: [
    p("M15 3.8a5 5 0 0 0-5.6 6.6L3.5 16.3a2.1 2.1 0 0 0 3 3l5.9-5.9a5 5 0 0 0 6.6-5.6l-3 3-2.8-.6-.6-2.8z"),
  ],
} satisfies Record<string, Shape[]>;

export type IconName = keyof typeof ICONS;

/**
 * Data files name icons with plain words. This maps the common synonyms onto the
 * drawings above, so a new app type can use "shop" or "store" and still get one.
 */
const ALIASES: Record<string, IconName> = {
  "app-window": "app",
  "id-card": "idCard",
  sparkles: "sparkle",
  smartphone: "phone",
  "graduation-cap": "graduation",
  web: "app",
  "web-app": "app",
  saas: "app",
  window: "app",
  browser: "app",
  shop: "store",
  marketplace: "store",
  cart: "store",
  booking: "calendar",
  social: "users",
  community: "users",
  people: "users",
  portfolio: "layout",
  landing: "layout",
  site: "layout",
  dashboard: "gauge",
  internal: "gauge",
  chart: "gauge",
  ai: "sparkle",
  extension: "puzzle",
  plugin: "puzzle",
  mobile: "phone",
  api: "server",
  backend: "server",
  database: "server",
  game: "gamepad",
  student: "graduation",
  school: "graduation",
  assignment: "book",
  notebook: "book",
  stack: "layers",
  "pick-for-me": "wand",
  magic: "wand",
};

function resolve(name: string): IconName {
  if (name in ICONS) return name as IconName;
  const alias = ALIASES[name.toLowerCase()];
  return alias ?? "box";
}

/** Creates an icon. Decorative by default (hidden from screen readers). */
export function icon(name: IconName | string, className?: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "24");
  svg.setAttribute("height", "24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.75");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  if (className) svg.setAttribute("class", className);
  for (const [tag, attrs] of ICONS[resolve(name)]) {
    const shape = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) shape.setAttribute(key, String(value));
    svg.appendChild(shape);
  }
  return svg;
}
