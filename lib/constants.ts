// Canonical origin for the public site. www is the primary domain in Vercel;
// the apex (syntaqx.com) 307-redirects to it. Every canonical/OG/sitemap URL
// MUST use this so we never emit a URL that immediately redirects.
export const SITE_URL = "https://www.syntaqx.com";
/** The MCP server (app/mcp), for searching the playbook, posts and books. */
export const MCP_URL = "https://mcp.syntaqx.com";

export const CONTACT_EMAIL = "syntaqx@gmail.com";

export const socials = [
  { href: "https://github.com/syntaqx", icon: "github", label: "GitHub" },
  {
    href: "https://www.linkedin.com/in/syntaqx/",
    icon: "linkedin",
    label: "LinkedIn",
  },
  {
    href: "https://stackoverflow.com/users/syntaqx",
    icon: "stackoverflow",
    label: "Stack Overflow",
  },
  { href: "https://x.com/syntaqx", icon: "x", label: "X" },
  {
    href: "https://www.youtube.com/@syntaqx",
    icon: "youtube",
    label: "YouTube",
  },
];

// Homepage bio. Also rendered into the Markdown homepage (lib/markdown.ts).
export const bio = [
  {
    label: "currently",
    text: "I lead software engineering orgs, own architecture and delivery, and still write code. The architecture needs to be right to enable building the right products. Without it, you're fighting the system instead of building on it. Problem clarity tells you what to build. Then the architecture circles back to provide the right solution, and when requirements change, that should be a configuration change, not a bug.",
  },
  {
    label: "previously",
    text: "Writing code since I was 11. Over 20 years across gaming, social media, fintech, e-commerce, proptech, hosting, travel, sports tech, and more. The problems are universal. The fun part is solving them.",
  },
  {
    label: "otherwise",
    text: "Open sorcerer. Perpetually online. Obsessed with technology, hooked on shipping. Your favorite internet junkie with a love of all things digital and bacon-based.",
  },
];

export type NavLink = { href: string; label: string };
export type NavGroup = { label: string; links: NavLink[] };

// Header navigation. A group renders as a disclosure in the header and as a
// labeled group in the mobile menu.
export const nav: (NavLink | NavGroup)[] = [
  { href: "/posts", label: "posts" },
  { href: "/projects", label: "projects" },
  { href: "/docs", label: "docs" },
  { href: "/books", label: "books" },
  { href: "/ui", label: "ui" },
  { href: "/tools", label: "tools" },
  { href: "/about", label: "about" },
];

// Every nav page, groups flattened, in header order.
export const navLinks = nav.flatMap((item) => ("links" in item ? item.links : [item]));

// Footer link groups. Non-page routes (feeds, machine-readable files) are
// flagged `file` so they render as plain anchors, not client-side Links.
export const footerNav: {
  label: string;
  links: { href: string; label: string; file?: boolean }[];
}[] = [
  { label: "site", links: navLinks },
  {
    label: "connect",
    links: [
      { href: "/contact", label: "contact" },
      { href: "/resume", label: "resume" },
      { href: "/tags", label: "topics" },
      { href: "/feed.xml", label: "rss", file: true },
      { href: "/updates.xml", label: "updates rss", file: true },
    ],
  },
  {
    label: "developers",
    links: [
      { href: "/docs/api", label: "api" },
      { href: "/docs/mcp", label: "mcp" },
      { href: "/openapi.json", label: "openapi", file: true },
      { href: "/llms.txt", label: "llms.txt", file: true },
    ],
  },
  {
    label: "legal",
    links: [
      { href: "/legal", label: "legal" },
      { href: "/legal/terms", label: "terms" },
      { href: "/legal/privacy", label: "privacy" },
      { href: "/legal/accessibility", label: "accessibility" },
    ],
  },
];

// Site owner's timezone. GitHub's contributions HTML pads the trailing week
// with level-0 cells for days that haven't happened in the owner's local
// time yet; we use this to trim them off so "no activity" can't be confused
// with "hasn't happened."
export const OWNER_TZ = "America/Denver";

// Vacation ranges (inclusive start, exclusive end) used to annotate the
// GitHub activity graph. Zero-contribution days inside these windows are
// rendered as vacation rather than as quiet days.
export const vacations: { label: string; start: string; end: string }[] = [
  { label: "Rome", start: "2026-04-04", end: "2026-04-14" },
  // `end` is exclusive, so this covers Sep 12-14.
  { label: "Camping", start: "2026-09-12", end: "2026-09-15" },
  // Nov 11-15.
  { label: "Cruise", start: "2026-11-11", end: "2026-11-16" },
];
