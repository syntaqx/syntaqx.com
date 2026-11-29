# Accessibility

Everything on [syntaqx.com](https://www.syntaqx.com) should work for everyone who visits it: keyboard users, screen reader users, people using voice control, magnification or high zoom, and people who turn animation off. That covers the posts, docs and books, the tools, the API console and the [UI components](https://www.syntaqx.com/ui) published from this repository.

The visitor-facing version of this statement is at [syntaqx.com/legal/accessibility](https://www.syntaqx.com/legal/accessibility).

## Target

[WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA, on every page, tool and component. That's a target the site is tested against, not a conformance claim: no outside auditor has evaluated it. How I apply WCAG in practice is in [Accessibility](https://www.syntaqx.com/docs/frontend/accessibility), and this site follows that page.

## How it's checked

| When                                      | What                                                                                                                             | Where                                                                        |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Every deployment (preview and production) | axe (WCAG 2.0 to 2.2 A and AA) on one page per route pattern from the sitemap, dark and light at 1280px, dark at 320px           | [a11y.yml](.github/workflows/a11y.yml), [scripts/a11y.mjs](scripts/a11y.mjs) |
| Every pull request                        | `eslint-plugin-jsx-a11y` rules in lint; a contrast test for every color the code highlighter emits, in both themes               | [ci.yml](.github/workflows/ci.yml), [lib/shiki.test.ts](lib/shiki.test.ts)   |
| New pages and controls                    | A keyboard-only pass by hand                                                                                                     |                                                                              |
| November 28, 2026                         | A keyboard pass over every kind of page: focus order, visible focus, focus clear of the sticky header, dialogs, search, headings |                                                                              |

Run the automated check against any deployment yourself:

```bash
npm run a11y -- https://your-preview.vercel.app
```

## Supported environments

Current Chrome, Edge, Firefox and Safari, on desktop and mobile. The markup uses native HTML first and [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) patterns for custom widgets, so it works with screen readers like NVDA, JAWS, VoiceOver and TalkBack. The automated checks run in Chrome.

## Known limitations

- **The resume PDF isn't tagged.** It's generated with `@react-pdf/renderer`, which doesn't produce tagged PDFs, so a screen reader may read it out of order. The same content is at [/resume](https://www.syntaqx.com/resume) and [/resume.txt](https://www.syntaqx.com/resume.txt).
- **No full screen reader audit yet.** Screen readers get the semantics the automated checks verify, but nobody has done a complete pass with one. Reports of anything that reads wrong are welcome.
- **Cited sources.** Docs and books link to regulations, filings and vendor docs on other sites, whose accessibility I can't vouch for.

## Contributing

Every change that touches the UI keeps the bar above. In particular:

- **Native elements first.** `<button>` for actions, `<a href>` for navigation, real labels on inputs, headings in order with one `<h1>` per page. ARIA only where HTML has no equivalent.
- **Keyboard and focus.** Anything you can click, you can reach and operate by keyboard, with a visible focus indicator. Don't remove an outline without replacing it. Dialogs trap focus, close on Escape and return focus to their trigger.
- **Contrast in both themes.** Text at 4.5:1, large text and UI parts at 3:1, checked in light and dark against the surface it actually sits on. Dim with a checked text token, not opacity.
- **Motion.** Anything that animates on its own honors `prefers-reduced-motion`.
- **Text alternatives.** Diagrams get alt text (the first sentence becomes the name, the rest the description); decorative images get `alt=""` or `aria-hidden`.
- **Shared controls.** Use the components in [registry/](registry/) and [components/](components/) instead of rebuilding them; their keyboard and ARIA behavior is already done.
- **Before asking for review**, wait for the Accessibility check on your preview deployment, and do a keyboard pass on anything new.

Coding agents working in this repository follow the same rules; [AGENTS.md](AGENTS.md) points here.

## Report a barrier

[Open an issue](https://github.com/syntaqx/syntaqx.com/issues/new?labels=accessibility) with the `accessibility` label, or email [syntaqx@gmail.com](mailto:syntaqx@gmail.com) if you'd rather not use GitHub.

The page, what you were trying to do and what happened are all I need. You don't have to disclose a disability or send screenshots or recordings. Your browser and assistive technology help if you're comfortable sharing them.

## What happens next

I reply within a week. I label the issue `accessibility`, and a barrier that stops someone from reading a page or using a tool goes ahead of other work. The fix ships to production when it merges, and I close the issue with a link to it. If a full fix will take longer, I say so on the issue and offer the content another way in the meantime.

## Ownership

[Chase Pierce](https://github.com/syntaqx) maintains the site and this statement, and updates it whenever the checks, the known limitations or the way to report change. Suggestions for this statement itself are welcome as issues or pull requests.
