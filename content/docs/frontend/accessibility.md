+++
title = "Accessibility"
description = "WCAG 2.2 AA as the baseline: semantic HTML first, keyboard and focus, contrast, reduced motion, and testing that goes beyond what automated tools can catch."
category = "Frontend"
order = 401
tags = ["accessibility", "a11y", "wcag", "frontend"]
+++

About [1 in 6 people](https://www.who.int/news-room/fact-sheets/detail/disability-and-health) worldwide live with a significant disability, and far more are situationally impaired at any moment: a broken arm, a phone in direct sunlight, a noisy train. Accessibility isn't a feature for a niche audience; it's whether a large share of your users can use the product at all.

It's part of "done", not a later pass. Retrofitting means redesigning components people already depend on, while building it in mostly means using the platform the way it was designed, so most of what follows costs nothing if it's done first. This page is about the web; native apps follow the same criteria through platform APIs, covered in [Accessibility on Mobile](/docs/frontend/mobile-apps#accessibility-on-mobile).

## The Baseline: WCAG 2.2 AA

I target [WCAG 2.2](https://www.w3.org/TR/WCAG22/) at level AA for everything I ship. Level A alone leaves real barriers, like insufficient contrast, in place. AAA can't be met by all content, so it's an aspiration for specific pages, not a baseline. AA is achievable everywhere without compromising design, and it's the level regulators, procurement teams and courts reference.

WCAG 2.2 added criteria worth knowing by name ([what's new](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)):

| Criterion | Level | In practice |
| --- | --- | --- |
| 2.4.11 Focus Not Obscured (Minimum) | AA | Sticky headers and cookie banners can't completely cover the focused element |
| 2.5.7 Dragging Movements | AA | Anything done by dragging has a single-pointer alternative |
| 2.5.8 Target Size (Minimum) | AA | Pointer targets are at least 24 by 24 CSS pixels, or spaced as if they were |
| 3.2.6 Consistent Help | A | Help links appear in the same place across pages |
| 3.3.7 Redundant Entry | A | Don't make people retype what they already entered in the same flow |
| 3.3.8 Accessible Authentication (Minimum) | AA | No cognitive tests to log in; allow paste and password managers |

## Semantic HTML First

The browser already knows how to make a `<button>` focusable, keyboard-operable and announced correctly. A `<div>` with a click handler knows none of that.

- **Use the element that means what you're building:** `<button>` for actions, `<a href>` for navigation, `<nav>`, `<main>`, `<label>`, `<table>` for tabular data, headings in order.
- **ARIA only when HTML can't do it.** ARIA changes what's announced, not how anything behaves. `role="button"` on a `<div>` makes a screen reader say "button", but the div still ignores Enter and Space and can't receive focus: a broken button that claims to work. That's why the W3C's [first rule of ARIA](https://www.w3.org/TR/using-aria/) is to use a native element whenever one exists.
- **Custom widgets** (tabs, comboboxes, dialogs) follow the [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) patterns, including their keyboard behavior.
- **The visible text is the name.** Someone using voice control says what they see ("click preview"), so an accessible name has to contain the visible label, ideally starting with it ([2.5.3 Label in Name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html)). An `aria-label` that rephrases the text breaks that; add context as visually hidden text after the visible text instead. Watch for adjacent spans with no space between them: "Download" and "PDF" side by side read as "DownloadPDF".

## Keyboard and Focus

Everything usable with a mouse is usable with a keyboard alone.

- **Logical tab order,** following the visual order. No positive `tabindex`.
- **Visible focus, always.** Never remove outlines without a replacement. `:focus-visible` shows focus for keyboard users without flashing it on every mouse click.
- **Dialogs trap focus** while open and return it to the trigger when closed. `Escape` closes them.
- **A skip link** to the main content on pages with long navigation.
- **Clear the sticky header.** A sticky header covers whatever scrolls to the top of the viewport: the focused element, and every `#anchor` a heading link jumps to ([2.4.11 Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)). `scroll-padding-top` on `html`, a little taller than the header, fixes both at once.
- **Scrollable regions take focus.** A wide table or code block that scrolls sideways has to be reachable by keyboard, or its hidden columns are mouse-only. Give it `tabindex="0"`, `role="region"` and a label, but only while it actually overflows: a tab stop on every table that fits costs keyboard users more than it helps.

## Color and Contrast

- **Text:** at least 4.5:1 against its background, 3:1 for large text (18pt, or 14pt bold).
- **UI components and graphics:** at least 3:1 for borders of inputs, focus indicators, icons and chart marks that carry meaning.
- **Never color alone.** Errors get an icon and text, links get an underline or another cue, charts get labels or patterns.
- **Check every theme.** A palette that passes in dark mode can fail in light mode. See [Design Tokens & Theming](/docs/frontend/design-tokens).
- **Check every surface.** A token is checked against each surface it sits on, not only the page background: cards, hover rows, selected rows and tinted badges are all darker (or lighter) than the page, and that's where a borderline color fails.
- **Opacity is a contrast trap.** Muted text made with opacity (`text-muted/70`), and text set in a color meant for borders, usually lands under 4.5:1. Dim with a text token that's checked, not with transparency.
- **Syntax highlighting themes fail out of the box.** Popular code themes set comments and punctuation well under 4.5:1. Remap just the failing token colors per theme (Shiki's `colorReplacements` does this), and test the colors the highlighter actually emits against each code background, so a theme upgrade can't quietly bring them back.

## Motion

Respect [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion). Animations that move, zoom or parallax get a reduced or static alternative. Nothing flashes more than three times a second.

## Forms

Forms are where most accessibility failures cost someone a task: unlabeled inputs, errors only shown in red, a form cleared on failure. [Forms & Validation](/docs/frontend/forms) covers labels, attached error messages and `autocomplete` in full.

## Images and Media

- **Meaningful images** get `alt` text that says what the image communicates, not what it looks like.
- **Decorative images** get `alt=""`, so screen readers skip them.
- **Video** has captions; audio has transcripts.

## Testing

Automated tools are necessary and nowhere near sufficient. They can tell that an image has `alt` text, not whether it describes the image; that a button has a name, not whether the name makes sense. [axe-core](https://github.com/dequelabs/axe-core), the engine behind most of them, reports finding about 57% of WCAG issues on average, so a clean report means the easy half is done. The rest takes a person:

1. **Automated checks in CI** with axe, failing the build on new violations ([wiring it into the suite](/docs/quality/cross-platform-testing#automated-accessibility-checks)). Pick one page per route pattern from the sitemap, so a new kind of page is covered the day it ships, and run it in every theme and at 320px width: most contrast failures only show in one theme, and most overflow and target-size failures only at the narrow width. Once, when you adopt it, crawl every URL: content-driven pages (a table, a code block, a long word) fail in ways their template doesn't. Block your error reporter's ingestion while it runs, or the crawl files its own issues.
2. **A keyboard pass** on every new flow: unplug the mouse and finish the task.
3. **A screen reader pass** on new components: VoiceOver on macOS and iOS, NVDA on Windows.
4. **Zoom to 200%** and check at 320px width: content reflows, nothing overlaps or gets cut off.

## It's the Law, Too

In the US, the Department of Justice's position is that the ADA applies to the websites of businesses open to the public ([ADA.gov guidance](https://www.ada.gov/resources/web-guidance/)). For state and local governments it's a written rule: the ADA Title II rule makes WCAG 2.1 AA the standard for their websites and mobile apps, and an interim final rule of April 20, 2026 moved compliance to April 26, 2027 for governments serving 50,000 people or more and April 26, 2028 for smaller ones and special districts ([ADA.gov: Fact sheet on the web and mobile accessibility rule](https://www.ada.gov/resources/2024-03-08-web-rule/)). In the EU, the [European Accessibility Act](https://commission.europa.eu/strategy-and-policy/policies/justice-and-fundamental-rights/disability/union-equality-strategy-rights-persons-disabilities-2021-2030/european-accessibility-act_en) has applied since 28 June 2025 and covers e-commerce and other consumer services. Its technical yardstick is the European standard EN 301 549: the version in force, V3.2.1, is built on WCAG 2.1 AA, and V4.1.1, published September 2, 2026, moves to WCAG 2.2 AA and maps its clauses to the Act, but it only gives a presumption of conformity once the Commission cites it in the Official Journal, which Ireland's National Disability Authority expected on December 16, 2026 ([NDA: EN 301 549 V4.1.1 published](https://nda.ie/news/en301549-published)). <!-- source-gap: en-301-549-v4-oj | status | EN 301 549 V4.1.1 cited in the Official Journal as the harmonised standard for the EAA | closes with: the Commission implementing decision citing V4.1.1 in the OJ | checked: 2026-12-10 --> Building to WCAG 2.2 AA puts you on the right side of all of them. I'm not a lawyer; which of these rules applies to a product, and how, is a question for counsel. The litigation against online stores, and what it asks for, is in [Accessibility and ADA Litigation](/books/commerce/storefronts#accessibility-and-ada-litigation).

## References

**Specifications**

- [W3C: Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/), success criteria, contrast ratios and conformance levels
- [W3C: What's New in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/), the nine criteria added in 2.2
- [W3C: Using ARIA](https://www.w3.org/TR/using-aria/), the rules of ARIA use, starting with native HTML first
- [W3C: Understanding Label in Name (2.5.3)](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html), why the accessible name contains the visible label
- [W3C: Understanding Focus Not Obscured (2.4.11)](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), sticky headers and focused content

**Reference**

- [W3C: ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/), keyboard and ARIA patterns for custom widgets
- [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), detecting the reduced-motion preference
- [MDN: scroll-padding-top](https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-padding-top), keeping scrolled-to content clear of a sticky header
- [Shiki: Color Replacements](https://shiki.style/guide/theme-colors#color-replacements), remapping a theme's token colors
- [Deque: axe-core](https://github.com/dequelabs/axe-core), the automated testing engine and what share of issues it catches

**In practice**

- [WHO: Disability and health](https://www.who.int/news-room/fact-sheets/detail/disability-and-health), 1.3 billion people, about 1 in 6, with significant disability
- [ADA.gov: Guidance on Web Accessibility and the ADA](https://www.ada.gov/resources/web-guidance/), how the ADA applies to websites
- [ADA.gov: Fact sheet on the web and mobile accessibility rule](https://www.ada.gov/resources/2024-03-08-web-rule/), WCAG 2.1 AA for state and local governments and the compliance dates moved on April 20, 2026
- [NDA: EN 301 549 V4.1.1 published](https://nda.ie/news/en301549-published), the move to WCAG 2.2 AA, the EAA mapping and the pending Official Journal citation
- [European Commission: European Accessibility Act](https://commission.europa.eu/strategy-and-policy/policies/justice-and-fundamental-rights/disability/union-equality-strategy-rights-persons-disabilities-2021-2030/european-accessibility-act_en), scope of the EU requirements
