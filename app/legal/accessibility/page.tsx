import Link from "next/link";
import { LegalDocument, type GlanceItem, type LegalSection } from "@/components/legal-document";
import { CONTACT_EMAIL } from "@/lib/constants";
import { pageMetadata } from "@/lib/metadata";
import { ACCESSIBILITY, PRIVACY } from "@/lib/legal";

export const metadata = pageMetadata(
  ACCESSIBILITY.href,
  ACCESSIBILITY.title,
  "How syntaqx.com is built and checked for accessibility (WCAG 2.2 AA as the target), what doesn't work yet, and how to report a barrier.",
);

const ISSUES = "https://github.com/syntaqx/syntaqx.com/issues/new?labels=accessibility";

const glance: GlanceItem[] = [
  { title: "WCAG 2.2 AA", detail: "The target for every page, tool and component." },
  { title: "Checked on every deploy", detail: "Automated checks run on each preview and release." },
  { title: "Keyboard all the way", detail: "Everything works without a mouse, with focus shown." },
  { title: "Your settings win", detail: "Reduced motion, light or dark, and zoom are respected." },
  { title: "Text for every picture", detail: "Diagrams and illustrations come with descriptions." },
  { title: "Report without an account", detail: "Email works as well as GitHub." },
];

const sections: LegalSection[] = [
  {
    id: "goal",
    title: "The goal",
    body: (
      <>
        <p>
          Everything on syntaqx.com should work for everyone who visits it, including people who use
          a keyboard instead of a mouse, a screen reader, voice control, magnification or high zoom,
          or who turn animation off. That covers the posts, docs and books, the tools, the API
          console and the UI components.
        </p>
        <p>
          The standard I build to is <a href="https://www.w3.org/TR/WCAG22/">WCAG 2.2</a> at level
          AA. That&apos;s a target I test against, not a certified claim: no outside auditor has
          evaluated the site. How I apply it is written up in{" "}
          <Link href="/docs/frontend/accessibility">Accessibility</Link>, and this site follows that
          page.
        </p>
      </>
    ),
  },
  {
    id: "how-its-checked",
    title: "How it's checked",
    body: (
      <ul>
        <li>
          <strong>On every deployment</strong>, preview and production, an automated check (
          <a href="https://github.com/dequelabs/axe-core">axe</a>, against WCAG 2.0 to 2.2 A and AA)
          loads one page of every kind on the site, in dark and light themes at desktop width and
          again at 320 pixels wide.
        </li>
        <li>
          <strong>On every change</strong>, lint rules catch missing labels and text alternatives,
          and a test checks that the colors in highlighted code meet contrast in both themes.
        </li>
        <li>
          <strong>By hand</strong>, new pages and controls get a keyboard-only pass. The last full
          keyboard pass over every kind of page was on November 28, 2026.
        </li>
      </ul>
    ),
  },
  {
    id: "what-works",
    title: "What you can expect",
    body: (
      <ul>
        <li>
          <strong>Keyboard</strong>: a skip link comes first, every control shows where focus is,
          and nothing focused hides under the sticky header. Search, menus and dialogs take Escape
          and return focus where it was.
        </li>
        <li>
          <strong>Screen readers</strong>: pages use landmarks and headings in order, controls have
          names, and changes like search results and &ldquo;copied&rdquo; are announced.
        </li>
        <li>
          <strong>Zoom and small screens</strong>: content reflows down to 320 pixels wide, and wide
          tables and code scroll in their own box, which you can reach by keyboard.
        </li>
        <li>
          <strong>Motion</strong>: with reduced motion turned on, the animated illustrations hold
          still, and menus, dialogs and scrolling appear without animating.
        </li>
        <li>
          <strong>Color</strong>: light and dark themes are each checked for contrast, and color is
          never the only way something is shown.
        </li>
        <li>
          <strong>Images</strong>: diagrams carry a short name and a full text description, and
          illustrations are labeled or marked as decoration.
        </li>
      </ul>
    ),
  },
  {
    id: "supported",
    title: "Browsers and assistive technology",
    body: (
      <p>
        The site is built for current versions of Chrome, Edge, Firefox and Safari on desktop and
        mobile, using standard HTML and ARIA patterns so it works with screen readers like NVDA,
        JAWS, VoiceOver and TalkBack. The automated checks run in Chrome.
      </p>
    ),
  },
  {
    id: "known-limitations",
    title: "Known limitations",
    body: (
      <ul>
        <li>
          <strong>The resume PDF isn&apos;t tagged</strong>, so a screen reader may read it out of
          order. The same resume is on <Link href="/resume">its own page</Link> and as{" "}
          <a href="/resume.txt">plain text</a>.
        </li>
        <li>
          <strong>No full screen reader audit yet.</strong> Screen readers get the same semantics
          the automated checks verify, but I haven&apos;t done a complete pass with one. If
          something reads wrong, please tell me.
        </li>
        <li>
          <strong>Other sites</strong>: the docs and books cite outside sources, such as
          regulations, filings and vendor docs, and I can&apos;t vouch for how accessible those are.
        </li>
      </ul>
    ),
  },
  {
    id: "report",
    title: "Report a barrier",
    body: (
      <>
        <p>If something on the site gets in your way, I want to know. Use whichever is easier:</p>
        <ul>
          <li>
            <a href={ISSUES}>Open an issue on GitHub</a>, labeled accessibility.
          </li>
          <li>
            Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> if you&apos;d rather not
            use GitHub.
          </li>
        </ul>
        <p>
          The page, what you were trying to do and what happened are all I need. You don&apos;t have
          to tell me about any disability, or send screenshots or recordings. Your browser and
          assistive technology help if you&apos;re comfortable sharing them.
        </p>
      </>
    ),
  },
  {
    id: "what-happens-next",
    title: "What happens next",
    body: (
      <p>
        I&apos;ll reply within a week. A barrier that stops someone from reading a page or using a
        tool goes ahead of other work on the site, and the fix ships as soon as it&apos;s merged. If
        a full fix will take longer, I&apos;ll say so and offer the content another way in the
        meantime.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: (
      <p>
        I update this page when the checks, the known limitations or the way to report change. The
        &ldquo;updated&rdquo; date at the top shows when. The same statement, with what&apos;s
        expected of contributors, is the{" "}
        <a href="https://github.com/syntaqx/syntaqx.com/blob/main/ACCESSIBILITY.md">
          ACCESSIBILITY.md
        </a>{" "}
        in the site&apos;s repository.
      </p>
    ),
  },
];

export default function AccessibilityPage() {
  return (
    <LegalDocument
      doc={ACCESSIBILITY}
      intro="syntaqx.com is my personal site, and I want all of it to work for everyone. This page says what I build to, how I check it, where it still falls short, and how to tell me when something gets in your way."
      glance={glance}
      sections={sections}
      prev={{ href: PRIVACY.href, label: "Legal", title: PRIVACY.title }}
    />
  );
}
