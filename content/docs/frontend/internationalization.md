+++
title = "Internationalization"
description = "Building software that can be translated and localized: externalized messages with ICU plurals, Intl formatting, locale choice, RTL layouts, and Unicode traps."
category = "Frontend"
order = 407
tags = ["i18n", "localization", "unicode", "frontend"]
+++

Internationalization (i18n) is engineering: making the product *able* to work in any language and region. Localization (l10n) is the content work that follows: translating and adapting formats for a locale. Skipping i18n costs all at once, when the first translation exposes every hard-coded string, concatenated sentence and English-sized layout.

English-only products benefit too: dates, numbers and currencies differ between US and UK readers, names break validation assumptions, and a later translation becomes a content project, not a rewrite.

## Externalize Every String

User-facing text lives in message catalogs keyed by ID, never inline in components. Grep the UI code for English sentences: every hit is a string a translator will never see. Keys describe meaning, not wording (`checkout.submit_button`, not `place_order`), so when "Place order" becomes "Pay now", the key stays valid and the translation system flags the string as changed instead of losing it.

## Plurals and Grammar: ICU MessageFormat

English has two plural forms, so code grows `count === 1 ? "file" : "files"`, which is wrong for most of the world. [CLDR's plural rules](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html) give Arabic six categories (zero, one, two, few, many, other), Polish and Russian four (one, few, many, other), and Japanese one. No ternary survives that.

[ICU MessageFormat](https://unicode-org.github.io/icu/userguide/format_parse/messages/) moves the grammar into the message, where each translator writes the forms their language needs:

```text
{count, plural,
  =0 {No files}
  one {# file}
  other {# files}
}
```

`select` handles grammatical gender and other variants the same way. The code passes values (`count`, `gender`); the message decides the words. In JavaScript, [`Intl.PluralRules`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules) exposes the same CLDR categories when you need them directly.

## Never Concatenate Sentences

`"Welcome back, " + name + "!"` assumes the name goes at the end, the punctuation is the same, and "welcome back" doesn't change form with the person. Word order differs across languages, so a sentence assembled from translated fragments is often ungrammatical, and translators can't fix what they can't see whole. Use one message with placeholders, `"Welcome back, {name}!"`, so the translator controls the sentence. Embedded links or emphasis stay inside the message as named tags.

## Formatting: Use Intl, Not Strings

Dates, numbers, currencies, lists and relative times have locale rules that string templates get wrong. `1,234.5` is `1.234,5` in Germany and `1 234,5` in France; a US date `3/4/2026` is March 4th in New York and April 3rd in London.

The browser and Node ship the [`Intl`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl) APIs, built on CLDR data:

```ts
new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(1234.5);
// "1.234,50 €"
new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(date);
```

Format for display only. Data stays canonical, as the API sends it: amounts as integer minor units with a currency code ([Money & Amounts](/docs/money/amounts)), instants as UTC timestamps ([Time & Date Formats](/docs/fundamentals/time)). Convert when rendering, never before storing, or you'll be parsing "1.234,50" back into a number someday.

## Choosing the Locale

The browser sends its preferences in [`Accept-Language`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Accept-Language), a weighted list of [BCP 47](https://datatracker.ietf.org/doc/html/rfc5646) language tags. It's a good first-visit default, better than IP location, which says where someone is, not what they read.

An explicit choice always wins. Show a language switcher, persist the choice (in the account, or a cookie for anonymous visitors), and never override it with the header again; browser defaults are often the device's factory setting. Put the locale in the URL (`/de/pricing`) for public pages, so each version is shareable and indexable, and tie the versions together for search engines with [hreflang](/docs/frontend/seo#international-sites).

## Right-to-Left Layouts

Arabic, Hebrew and Persian read right to left, and mirroring isn't a translation detail: navigation, directional icons, progress bars and padding all flip.

[CSS logical properties](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values) make this nearly free from the start: `margin-inline-start` instead of `margin-left`, `text-align: start` instead of `left`, and `dir="rtl"` on the document flips the layout. Retrofitting a codebase full of `left` and `right` means a long search-and-replace with visual review. Don't mirror blindly: logos, media controls and numbers keep their direction.

## Text Expansion

Translated text is usually longer than English, short strings most of all. The W3C's [summary of IBM's guidelines](https://www.w3.org/International/articles/article-text-size) puts strings of up to 10 English characters at 200 to 300% of their original length, and strings over 70 characters at about 130%. A button labeled "Save" has to fit "Speichern"; a tab bar sized to English labels overflows in German.

Let containers grow, avoid fixed widths on text, allow wrapping, and truncate only with the full text on hover or focus.

## Unicode Traps

The three that bite interface work first ([Text & Unicode](/docs/fundamentals/text-and-unicode) covers the rest):

- **Length isn't characters.** JavaScript's `string.length` counts UTF-16 code units, so "👍" has length 2 and a family emoji can be 11. Limits, truncation and cursor movement should count graphemes (what a person sees as one character) with [`Intl.Segmenter`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter), which follows [Unicode's segmentation rules](https://unicode.org/reports/tr29/).
- **Equal-looking strings may differ.** "é" can be one code point or "e" plus a combining accent. Normalize with [`String.prototype.normalize`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize) (NFC is the usual choice, per [Unicode normalization forms](https://unicode.org/reports/tr15/)) before comparing, deduplicating or using text as a key.
- **Names don't follow your rules** ([Personal Names](/docs/fundamentals/personal-names)). One field, not first and last; no minimum length; no rejecting apostrophes, hyphens, spaces or non-Latin scripts. See the W3C's [personal names guidance](https://www.w3.org/International/questions/qa-personal-names) for the assumptions a "first name" field bakes in.

## Pseudo-Localization in CI

[Pseudo-localization](https://learn.microsoft.com/en-us/globalization/methodology/pseudolocalization) generates a fake locale from English: accented characters ("Ŝåṽé"), about 40% padding to simulate expansion, and brackets around each string. That can catch most i18n bugs before anything is translated: unaccented text was never externalized, a missing closing bracket means truncation, and a bracket pair mid-sentence reveals concatenation. The `en-XA` (accents) and `en-XB` (bidirectional) pseudo-locales exist for this. Run the UI in one in CI with screenshot or end-to-end tests, so these bugs fail the build instead of a release ([Localization Checks](/docs/quality/cross-platform-testing#localization-checks)).

## What Not to Translate

Translate what people read. Identifiers stay stable (API field names, enum values, log messages, error codes and URLs), so code, support and search work across languages. An [error response](/docs/requests/error-responses) has a stable shape and a human message; the message is localizable, the shape isn't. Brand and product names usually stay as they are, by a written decision.

## References

**Specifications**

- [Unicode CLDR: Language Plural Rules](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html), plural categories per language
- [ICU: Formatting Messages](https://unicode-org.github.io/icu/userguide/format_parse/messages/), MessageFormat syntax for plurals and selects
- [RFC 5646: Tags for Identifying Languages](https://datatracker.ietf.org/doc/html/rfc5646), BCP 47 language tags
- [Unicode UAX #29: Text Segmentation](https://unicode.org/reports/tr29/), grapheme clusters
- [Unicode UAX #15: Normalization Forms](https://unicode.org/reports/tr15/), NFC and NFD

**Reference**

- [MDN: Intl](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl), locale-aware formatting in JavaScript
- [MDN: Intl.NumberFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat), numbers and currencies by locale
- [MDN: Intl.PluralRules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules), CLDR plural categories in code
- [MDN: Intl.Segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter), counting and splitting graphemes
- [MDN: String.prototype.normalize](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize), Unicode normalization
- [MDN: CSS logical properties and values](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values), direction-independent layout
- [MDN: Accept-Language](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Accept-Language), the browser's language preferences

**In practice**

- [W3C: Text size in translation](https://www.w3.org/International/articles/article-text-size), expansion rates by string length
- [W3C: Setting language preferences in a browser](https://www.w3.org/International/questions/qa-lang-priorities), how users set the preferences behind Accept-Language
- [W3C: Personal names around the world](https://www.w3.org/International/questions/qa-personal-names), assumptions name fields shouldn't make
- [Microsoft: Pseudolocalization](https://learn.microsoft.com/en-us/globalization/methodology/pseudolocalization), pseudo-translation techniques and the en-XA and en-XB locales
