+++
title = "Interface Writing"
description = "Interface words as design: plain language, buttons named for their action, real labels, errors that help, one term per thing, and copy reviewed like code."
category = "Frontend"
order = 411
tags = ["frontend", "ux", "content-design", "accessibility", "i18n"]
+++

Every screen is mostly words: the button label decides whether someone clicks, the error message whether they fix the problem or leave. Those words usually get written last, by whoever builds the component, which is how products end up with "Submit", "Invalid input" and three names for one thing. Interface writing is design work, with defaults that are cheap to follow from the start.

## Words Are Design

Content design starts from what someone needs to know or do: "Good content design helps people quickly find out what they need to know or do" ([GOV.UK: understand content design](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/plan-manage-content/understand-content-design)). A flow that needs a paragraph of explanation often needs redesigning. Apple says the same about errors: if language alone can't fix an error that affects many people, rethink the interaction ([Apple HIG: Writing](https://developer.apple.com/design/human-interface-guidelines/writing)).

My default: copy is drafted with the design, in the real component and width, before code review. Lorem ipsum hides a label that wraps, a translation that overflows ([Text Expansion](/docs/frontend/internationalization#text-expansion)) or a step that needs words nobody planned room for.

## Plain Language

Write for someone tired, distracted, reading in a second language or using a screen reader at speed: everyone, sometimes.

- **Short sentences, one idea each.** "Break up copy into short sentences. One idea per sentence" ([GOV.UK Service Manual: writing for user interfaces](https://www.gov.uk/service-manual/design/writing-for-user-interfaces)), and GOV.UK's publishing standards suggest splitting sentences over 25 words ([GOV.UK: clear language](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-language/)).
- **Common words.** "Do not use formal or long words when easy or short ones will do" (same page). "Buy", not "purchase"; "start", not "initiate".
- **Experts too.** GOV.UK notes that "the more educated the person and the more specialist their knowledge, the greater their preference for plain English", and NN/g's study of domain experts found the same: "even highly educated online readers crave succinct information that is easy to scan" ([NN/g: plain language for experts](https://www.nngroup.com/articles/plain-language-experts/)). A developer tool doesn't get a pass.
- **Front-load the point.** "Lead with what's most important. Front-load keywords for scanning" ([Microsoft Style Guide: top 10 tips](https://learn.microsoft.com/en-us/style-guide/top-10-tips-style-voice)). People decide from the first words.

WCAG's reading-level criterion, [3.1.5](https://www.w3.org/TR/WCAG22/#reading-level), is AAA: text needing reading ability beyond lower secondary education gets a simpler version or supplemental content. I treat it as a direction, not a gate. Readability formulas are a smoke test; reading aloud, which GOV.UK, Apple and Microsoft all recommend, catches more.

## Buttons Say What They Do

Name the action with a verb, specific enough that someone reading only the button knows what they're agreeing to.

- **Verbs, not acknowledgements.** Apple: "When labeling buttons and links, it's almost always best to use a verb", and "just saying 'Send' often works better than 'Let's do it!'" ([Apple HIG: Writing](https://developer.apple.com/design/human-interface-guidelines/writing)). GOV.UK writes button text "describing the action it performs" ([GOV.UK Design System: Button](https://design-system.service.gov.uk/components/button/)): "Save and continue", "Pay", "Sign out".
- **"OK" only acknowledges.** It's fine for dismissing an informational message. Anywhere it commits something, it hides what's being committed. NN/g's advice is to "name a button to explain what it does", because "an explicit label serves as just-in-time help" ([NN/g: OK-Cancel or Cancel-OK?](https://www.nngroup.com/articles/ok-cancel-or-cancel-ok/)).
- **The button matches the heading.** A dialog titled "Delete project?" has a "Delete project" button, not "Confirm". A "Create invoice" flow ends on a button that creates the invoice.
- **Links say where they go.** "Learn more about billing", not "Click here". Apple stresses this for screen reader users, who often navigate a list of links out of context.
- **The accessible name contains the visible text.** If a button reads "Send" on screen, its accessible name must include "Send", or a voice-control user saying "click Send" gets nothing ([WCAG 2.5.3, Label in Name](https://www.w3.org/TR/WCAG22/#label-in-name)). An `aria-label` that rephrases the visible label quietly breaks this.

## Labels, Hints and Placeholders

Every input gets a visible label saying what to enter; WCAG requires labels or instructions wherever input is accepted ([3.3.2, Labels or Instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html)), and that labels "describe topic or purpose" ([2.4.6, Headings and Labels](https://www.w3.org/TR/WCAG22/#headings-and-labels)). Markup is in [Forms & Validation](/docs/frontend/forms#native-html-first).

- **The label is the question.** "Email address", "When did you move in?". Short, sentence case, no colon, no trailing punctuation ([GOV.UK Service Manual](https://www.gov.uk/service-manual/design/writing-for-user-interfaces)).
- **Hint text carries format and examples,** below the label, attached with `aria-describedby`, visible while typing: "For example, 27 3 2007".
- **Placeholders aren't labels.** The W3C says "placeholder text is not a replacement for labels" and notes assistive technologies don't treat it as one ([W3C WAI: Form instructions](https://www.w3.org/WAI/tutorials/forms/instructions/)). NN/g lists why: it disappears when typing starts, so people can't check their work; it's mistaken for a filled-in value; and its default light grey usually fails contrast ([NN/g: placeholders in form fields are harmful](https://www.nngroup.com/articles/form-design-placeholders/)). My default is no placeholder; if used, it holds nothing essential.
- **Say what's optional, not what's required.** If most fields are required, add "(optional)" to the label of the few that aren't, which works without color or an asterisk legend.

## Error Messages

Error structure (what happened, what to do, no blame, keep the input) is in [Error & Empty States](/docs/frontend/error-states#error-messages-people-can-act-on) for system failures and [Forms & Validation](/docs/frontend/forms#error-messages-that-fix-the-problem) for field errors. The writing rules, mostly from the [GOV.UK Design System's error message guidance](https://design-system.service.gov.uk/components/error-message/):

- **Mirror the question.** For a label of "How many hours do you work a week?", the error is "Enter how many hours you work a week".
- **Instruction for empty, description for wrong.** An empty field gets an instruction ("Enter your name"); a field in the wrong shape gets a description of the rule ("Name must be 35 characters or less").
- **Cut the filler.** GOV.UK avoids "please" (it implies a choice), "sorry" (it doesn't fix anything), "valid" and "invalid" (they add nothing) and "oops". Apple likewise finds interjections like "oops!" "can sound insincere".
- **Say it positively.** Apple's example: "Use only letters for your name" beats "Don't use numbers or symbols", and "Choose a password with at least 8 characters" beats "That password is too short".
- **Not every problem is an error message.** GOV.UK doesn't use error messages to say someone is ineligible, lacks permission or hit a service problem; those get a page explaining what happened and what to do next.

WCAG backs the core: an automatically detected error is identified and described in text ([3.3.1](https://www.w3.org/TR/WCAG22/#error-identification)), and a known correction is suggested ([3.3.3](https://www.w3.org/TR/WCAG22/#error-suggestion)).

## Confirm or Undo

A confirmation dialog interrupts everyone to protect the few who misclicked, and stops working once people learn to click through it. NN/g warns "if you cry wolf too many times, people will stop paying attention", and recommends confirmations only for actions with serious consequences, never for routine ones ([NN/g: confirmation dialogs](https://www.nngroup.com/articles/confirmation-dialog/)).

My default:

- **Undo for the routine.** Archiving, removing a list item, moving a card: do it immediately and offer "Undo" in the message that reports it. NN/g's closing advice is to "go to great lengths to provide undo". This usually needs a soft delete in the data model.
- **Confirm the irreversible,** specifically. The title names the object and the consequence ("Delete the Acme project? Its 14 API keys stop working immediately"), and the buttons name the outcomes ("Delete project", "Keep project"), which is NN/g's guideline too. "Are you sure?" with "Yes" and "No" invites the automatic click.
- **Type-to-confirm for the catastrophic,** like deleting an organization: typing the name forces the reading a button press skips.

For legal commitments or financial transactions, WCAG requires at least one of: a reversible submission, input checked with a chance to correct it, or a review and confirm step before finalizing ([3.3.4, Error Prevention](https://www.w3.org/TR/WCAG22/#error-prevention-legal-financial-data)). The usual answer is a review page with an explicit "Confirm and pay" button.

## Empty States

[Error & Empty States](/docs/frontend/error-states#empty-states-teach-the-next-step) covers these: say why it's empty, what the thing is for, and give the action. Apple notes empty states are temporary, so "don't show crucial information that could then disappear" ([Apple HIG: Writing](https://developer.apple.com/design/human-interface-guidelines/writing)). What people need after their first item belongs somewhere that stays.

## One Term per Thing

If the navigation says "Projects", settings says "Workspaces" and the API says `apps`, people assume those are three different things. Use one word per concept everywhere: UI, docs, emails, support macros, and as close as practical in the API.

WCAG requires this for controls: components with the same function across a set of pages "are identified consistently" ([3.2.4, Consistent Identification](https://www.w3.org/TR/WCAG22/#consistent-identification)). Google's style guide asks for "that exact same term elsewhere, including the same capitalization" ([Google: writing for a global audience](https://developers.google.com/style/translation)), and Apple recommends you "create a list of common terms, and reference that list to keep your language consistent".

That list is a **glossary**: each product term, its definition, words not to use for it, and its capitalization. It's short, lives in the repository beside the message catalog, and is the first thing a translator asks for. A prose linter can enforce it: [Vale](https://docs.vale.sh/keys/vocabularies) vocabularies hold an `accept.txt` of terms in their exact case and a `reject.txt` of words to flag, and the same check runs over docs ([Documentation](/docs/development/documentation#docs-as-code)).

## Sentence Case

Capitalize the first word and proper nouns, and nothing else: "Create project", "Billing settings", "Delete API key". Microsoft's guide makes sentence style the default for titles, headings and UI labels such as button and checkbox names ([Microsoft Style Guide: capitalization](https://learn.microsoft.com/en-us/style-guide/capitalization)); GOV.UK says "Use sentence case everywhere, except for proper nouns" ([GOV.UK Service Manual](https://www.gov.uk/service-manual/design/writing-for-user-interfaces)); Google uses it for headings ([Google: capitalization](https://developers.google.com/style/capitalization)).

Sentence case reads faster, keeps product names distinct from ordinary words, and ends arguments over which words in "Sign In With Your Account" get capitals. Apple is less prescriptive: pick a style per element type and apply it consistently. Either way, decide once in the style guide.

Microsoft says not to use all uppercase for emphasis. If a design wants uppercase labels, use CSS `text-transform` so the string stays in sentence case for screen readers and translators.

## Numbers, Dates and Units

Each kind of quantity has its own page; the writing rules:

- **Numerals in the interface.** Microsoft spells out zero through nine in body text but allows numerals "when you have limited space, such as in tables and UI", and always uses numerals for measurements and percentages ([Microsoft Style Guide: numbers](https://learn.microsoft.com/en-us/style-guide/numbers)). "3 files" scans faster.
- **Spell out the month.** "6/12/2017 might be June 12, 2017 or December 6, 2017" (same page). Format dates by locale ([Formatting](/docs/frontend/internationalization#formatting-use-intl-not-strings)), preferring a month name over an all-numeric date. For times ([Time & Date Formats](/docs/fundamentals/time)), name the zone whenever the reader might not be in it.
- **Avoid K, M and B** in UI unless space forces it, as Microsoft does: machine translation can get them wrong, and the target language may lack the abbreviation.
- **Money and units come from the data,** never typed into a string: amounts in [Money & Amounts](/docs/money/amounts), measurements in [Units & Quantities](/docs/fundamentals/units-and-quantities), and names and contact details in [Personal Names](/docs/fundamentals/personal-names) and [Phone Numbers & Email Addresses](/docs/fundamentals/phones-and-emails).

## Writing for Translation

Write translatable copy even in English-only products: it helps everyone reading in a second language. [Internationalization](/docs/frontend/internationalization) covers the engineering; the writing side:

- **Whole sentences in one message.** No `"You have " + n + " items"`: word order differs by language ([Never Concatenate Sentences](/docs/frontend/internationalization#never-concatenate-sentences)). The same goes for building a sentence from a dropdown's value or reusing one fragment ("Delete") in two grammatical roles.
- **Plurals in ICU MessageFormat,** never a ternary ([Plurals and Grammar](/docs/frontend/internationalization#plurals-and-grammar-icu-messageformat)).
- **A description for every message:** where it appears and what the placeholders hold. "Open" as a verb on a button and "Open" as a ticket status are different words in most languages, and the translator only sees the string.
- **No idioms.** "Avoid colloquialisms, idioms, or slang", and "The shorter the sentence, the easier it is to translate" ([Google: writing for a global audience](https://developers.google.com/style/translation)).
- **Room to grow.** Translations usually run longer, short labels most; copy that fits only in English is a layout bug waiting for a locale ([Text Expansion](/docs/frontend/internationalization#text-expansion)).

A catalog entry with its description, in the common message-library shape:

```json
{
  "invoices.list.empty": {
    "defaultMessage": "{count, plural, =0 {No unpaid invoices} one {# unpaid invoice} other {# unpaid invoices}}",
    "description": "Heading above the invoice table. count is the number of unpaid invoices for the selected customer."
  }
}
```

Lint rules enforce this in review: [eslint-plugin-formatjs](https://formatjs.github.io/docs/tooling/linter/) includes `no-literal-string-in-jsx` ("prevents untranslated strings in JSX"), `enforce-description`, and `no-count-without-plural`, which requires an ICU plural when a count argument is followed by a noun.

## A Short Style Guide

Voice is the constant personality; tone adjusts to the moment. Apple says to "determine your app's voice" from who you're talking to and then "match your tone to the context": direct for a serious problem, lighter for a celebration ([Apple HIG: Writing](https://developer.apple.com/design/human-interface-guidelines/writing)). Google asks for a conversational, friendly and respectful voice, and warns off both "super-entertaining" and "super-dry" ([Google: voice and tone](https://developers.google.com/style/tone)). Jokes belong nowhere near an error, a payment or a deletion.

A style guide people use fits on one page. Mine covers:

- **Voice in three adjectives,** with a do and a don't for each.
- **Tone by moment:** errors and destructive actions are plain and calm; success is brief; onboarding can be warmer.
- **Mechanics:** sentence case, contractions, the serial comma, dates and times, and punctuation, where house styles differ most: Microsoft writes em dashes without surrounding spaces; a house guide may ban them in favor of commas, colons and parentheses. Either works if decided once.
- **The glossary** of product terms and banned words.
- **Pointers** to a fuller external guide (Microsoft's, Google's or GOV.UK's) for the rest.

## Owning and Reviewing Copy

Somebody owns the words: the content designer if there is one, otherwise the designer and the engineer who ships the component, with product breaking ties on terminology. If nobody owns it, the first draft ships.

Review copy like code: in the pull request, against the style guide, by someone other than the author.

- **Strings in catalogs make copy reviewable:** the message file diff shows every wording change in one place, readable without running the product.
- **Linters take the mechanical comments.** Glossary terms, banned words ("please", "invalid", "click here") and heading case belong in Vale or lint rules, so humans review whether the words are right ([Commits, PRs & Code Review](/docs/development/commits-and-reviews)).
- **Read it in context.** Screenshots or a preview deploy in the pull request, at narrow widths, in a pseudo-locale ([Pseudo-Localization in CI](/docs/frontend/internationalization#pseudo-localization-in-ci)).
- **Test the words that carry weight.** Sign-up, checkout, permission requests and the main error paths deserve a usability test where people explain a screen in their own words. If they can't, the copy is wrong.

## Checklist

- **Copy drafted with the design,** in the real component and width, not lorem ipsum.
- **Short sentences and common words,** read aloud before review.
- **Every button a specific verb;** "OK" only for acknowledgements; accessible names contain the visible label.
- **A visible label on every input,** hints for format, no placeholder doing a label's job.
- **Errors mirror the question,** say how to fix it, and skip "please", "sorry", "invalid" and "oops".
- **Undo for routine actions,** specific confirmations only for irreversible ones, review steps for legal and financial commitments.
- **Empty states explain and offer the next action,** with nothing crucial that vanishes.
- **One term per concept,** in a glossary in the repository, enforced by a linter.
- **Sentence case** for buttons, labels, titles and headings.
- **Numbers, dates, money and units formatted from data** by locale, months spelled out.
- **Whole messages with ICU plurals and translator descriptions,** no concatenation, no idioms.
- **A one-page style guide** for voice, tone, mechanics and terms.
- **An owner for copy,** and copy changes reviewed in the pull request.

## References

**Specifications**

- [W3C: Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/), headings and labels (2.4.6), label in name (2.5.3), reading level (3.1.5), consistent identification (3.2.4), error identification, suggestion and prevention (3.3.1, 3.3.3, 3.3.4)
- [W3C: Understanding WCAG 2.2, Labels or Instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html), labels wherever input is accepted

**Reference**

- [GOV.UK Design System: Error message](https://design-system.service.gov.uk/components/error-message/), wording, words to avoid, and when not to use an error message
- [GOV.UK Design System: Button](https://design-system.service.gov.uk/components/button/), sentence-case button text that describes the action
- [GOV.UK Service Manual: Writing for user interfaces](https://www.gov.uk/service-manual/design/writing-for-user-interfaces), short sentences, sentence case, unpunctuated labels
- [GOV.UK: Clear language](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-language/), plain English, sentence length and specialists' preference for it
- [GOV.UK: Understand content design](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/plan-manage-content/understand-content-design), what content design is for
- [Apple Human Interface Guidelines: Writing](https://developer.apple.com/design/human-interface-guidelines/writing), voice and tone, verb labels, errors, empty states and term lists
- [Microsoft Style Guide: Top 10 tips for style and voice](https://learn.microsoft.com/en-us/style-guide/top-10-tips-style-voice), front-loading, brevity and sentence-style capitals
- [Microsoft Style Guide: Capitalization](https://learn.microsoft.com/en-us/style-guide/capitalization), sentence style for titles and UI labels
- [Microsoft Style Guide: Numbers](https://learn.microsoft.com/en-us/style-guide/numbers), numerals in UI, spelled-out months, K, M and B
- [Google developer documentation style guide: Voice and tone](https://developers.google.com/style/tone), conversational without being cute
- [Google developer documentation style guide: Writing for a global audience](https://developers.google.com/style/translation), idioms, sentence length and consistent terms
- [Google developer documentation style guide: Capitalization](https://developers.google.com/style/capitalization), sentence case in titles and headings
- [W3C WAI: Form instructions](https://www.w3.org/WAI/tutorials/forms/instructions/), placeholder text is not a label
- [Vale: Vocabularies](https://docs.vale.sh/keys/vocabularies), accepted and rejected terms for a prose linter
- [FormatJS: ESLint plugin](https://formatjs.github.io/docs/tooling/linter/), rules against literal strings, missing descriptions and missing plurals

**In practice**

- [NN/g: Placeholders in Form Fields Are Harmful](https://www.nngroup.com/articles/form-design-placeholders/), why placeholders fail as labels
- [NN/g: Confirmation Dialogs Can Prevent User Errors (If Not Overused)](https://www.nngroup.com/articles/confirmation-dialog/), when to confirm, specific button labels, and undo
- [NN/g: OK-Cancel or Cancel-OK?](https://www.nngroup.com/articles/ok-cancel-or-cancel-ok/), buttons named for what they do
- [NN/g: Plain Language Is for Everyone, Even Experts](https://www.nngroup.com/articles/plain-language-experts/), specialists prefer plain, scannable text
- [NN/g: Error-Message Guidelines](https://www.nngroup.com/articles/error-message-guidelines/), placement, blame and constructive advice
