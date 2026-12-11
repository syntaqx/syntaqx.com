+++
title = "Personal Names"
description = "Names as people write them: one full-name field and a name to call them, legal parts only when a document needs them, no character rules, and careful matching."
category = "Fundamentals"
order = 108
tags = ["names", "data-modeling", "unicode", "forms", "internationalization", "privacy"]
+++

A personal name looks like the simplest field on a form, and most systems model it as two strings, first and last, that can be joined for a greeting, split for a sort and compared for a match. Each of those operations is wrong for a large share of the world. The family name comes first in Chinese, Japanese, Korean, Vietnamese and Hungarian; many people have one name and no family name; Spanish speakers commonly have two family names; an Icelandic second name is a patronymic, not a surname ([W3C](https://www.w3.org/International/questions/qa-personal-names)); and people change their names, write them in scripts your font may not have, and spell them with apostrophes your validator rejects. Patrick McKenzie's 2010 list of falsehoods starts with "People have exactly one canonical full name" and ends with "People have names" ([Kalzumeus](https://www.kalzumeus.com/2010/06/17/falsehoods-programmers-believe-about-names/)). Every item on it is a bug report somebody filed.

The defaults below follow from one rule: store the name the way the person wrote it, and derive everything else (keys for matching, Latin forms for search, parts for a document) as separate, labeled values. The text underneath, its encoding, normalization and collation, is [Text & Unicode](/docs/fundamentals/text-and-unicode); the form around the field is [Forms & Validation](/docs/frontend/forms).

## My Default

**One full-name field, plus an optional "What should we call you?" field.** That's the W3C's advice: "it will be simpler, where it is possible, to just use the full name as the user provides it," with a separate field asking "What should we call you? (for example, when we send you mail?)" ([W3C: Personal names around the world](https://www.w3.org/International/questions/qa-personal-names)). The GOV.UK Design System agrees that "A single name field can accommodate the broadest range of name types," and adds the step before it: ask for names only if the service needs them ([GOV.UK: Names](https://design-system.service.gov.uk/patterns/names/)).

```html
<label for="full-name">Full name</label>
<input id="full-name" name="full_name" autocomplete="name" spellcheck="false" required>

<label for="call-name">What should we call you?</label>
<input id="call-name" name="call_name" autocomplete="nickname" spellcheck="false">
```

- **`autocomplete="name"`** is the HTML token for "Full name" ([WHATWG: Autofill](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill)), and GOV.UK notes the attribute is needed to meet WCAG 2.2 success criterion 1.3.5, Identify Input Purpose. `nickname` is defined as "a typically short name used instead of the full name," which is what the second field asks for.
- **`spellcheck="false"`**, because a browser underlining someone's own name in red is telling them they're wrong (GOV.UK).
- **No title field.** GOV.UK: "Avoid asking users for their title," since "you're asking them to potentially reveal their gender and marital status."

The call name drives greetings, notifications and the avatar label. The full name goes on receipts, invoices, shipping labels and anywhere a person is identified to someone else. Neither is ever split to make the other.

## When You Need Parts

Some names have to be in parts because a document or a counterparty demands them: identity verification and the bank's customer identification program (name is the first required element, per [KYC & Account Opening](/books/banking-and-lending/kyc-and-account-opening#the-cip-rule)), airline bookings that must match a passport, payroll and tax forms, insurance and health records exchanged in structured formats. For those, collect a **legal name** as a separate record, with a label that says which name you mean: GOV.UK says to "Make it clear whether you need someone's common name, or their name as it's written on official documents."

How to structure it:

- **Label the parts by role, not position.** GOV.UK uses "First name" and "Last name" for UK users and "Given names" and "Family name" when "users are from outside the UK"; the W3C says to "avoid using the labels 'first name' and 'last name' in non-localized forms." The HTML spec's own tokens are `given-name`, `additional-name` and `family-name`, and the spec encourages "the broader fields rather than the narrower fields" because "the narrower fields tend to expose Western biases."
- **Follow the document's model when a document is the source.** Passports don't have first and last names. ICAO Doc 9303 splits a name into a **primary identifier** (which the issuing state chooses: "the family name, the maiden name or the married name, the main name, the surname, and in some cases, the entire name where the holder's name cannot be divided into two parts") and a **secondary identifier** for the rest ([ICAO Doc 9303 Part 3](https://www.icao.int/publications/doc-series/doc-9303), 8th edition, 2021, section 3.4). A schema that mirrors that, with the secondary identifier optional, takes every passport.
- **Never require a given name.** A name may have "only a primary identifier" in ICAO's terms, and the W3C notes "a large number of people have names that consist of a given name only." A required second field gets filled with a dot or a repeat of the first name, and that junk then fails the very document match it was collected for.
- **Ask for the parts; never derive them by splitting the full name.** There is no rule that splits "Mao Zedong," "María José García Márquez" and "Jón Einarsson" correctly. CLDR's person-name formatting, which turns parts into a full name in each locale's order, lists "Parsing of names" as out of scope ([UTS #35 Part 8: Person Names](https://www.unicode.org/reports/tr35/tr35-personNames.html)).
- **Collect the Latin form separately when a document needs one.** For names in other scripts the W3C suggests asking "in both native script and Latin-only form, using separate fields." The person knows their official romanization; a transliteration library doesn't (below).

## Accept What People Type

The W3C's list is short: "allow people to use punctuation such as hyphens, apostrophes, etc.," "Allow the user to enter a name with spaces," "Don't assume that a single letter name is an initial," and "Make input fields long enough to enter long names." GOV.UK goes further: "Support all the characters users may need to enter, including numbers and symbols." My validation for a name field is therefore almost nothing:

- **Required only if the service truly needs it,** and then a minimum of one character after trimming. No maximum below a generous byte ceiling (below).
- **Reject what no name contains:** invalid UTF-8, NUL, control characters, surrogates and noncharacters, the code points [RFC 9839](https://www.rfc-editor.org/rfc/rfc9839.html) excludes ([Text & Unicode](/docs/fundamentals/text-and-unicode#utf-8-everywhere)).
- **No script, letter-only or "real name" checks.** No profanity filter either: "I can safely assume that this dictionary of bad words contains no people's names in it" is on McKenzie's list.
- **Isolate on display.** A name in Arabic or Hebrew inside a Latin sentence needs `dir="auto"` or `<bdi>` so it can't reorder the text around it ([Bidi and Invisible Characters](/docs/fundamentals/text-and-unicode#bidi-and-invisible-characters)).

A name someone else will trust (a payee, a sender, a seller) is different: that's an identity claim, and the confusables check in [Confusables and Identifier Security](/docs/fundamentals/text-and-unicode#confusables-and-identifier-security) applies to it. Abuse of display names belongs to [Trust & Safety](/docs/building-blocks/trust-and-safety), not to the validator on everyone's sign-up form.

## Storage

Names are text, and every rule in [Text & Unicode](/docs/fundamentals/text-and-unicode) applies: UTF-8, NFC before storage, `text` columns. Two more for names:

- **Generous byte ceilings, not character limits.** The W3C warns not to "assume that a four-character Japanese name in UTF-8 will fit in four bytes"; "you are likely to actually need 12." It also says to "avoid limiting the field size for names in your database." I set a byte ceiling well above anything a person would type (1,024 bytes is my default) as protection against abuse, not as a rule about names. Where a downstream system has a hard limit (a card network field, a shipping label, an MRZ), truncate in the adapter for that system and keep the full name in yours.
- **Names are records with a kind, a source and a validity period,** because a person has more than one and they change.

```sql
CREATE TABLE person_names (
  id                   uuid PRIMARY KEY,
  person_id            uuid NOT NULL REFERENCES people (id),
  kind                 text NOT NULL CHECK (kind IN ('full', 'call', 'legal')),
  full_name            text NOT NULL CHECK (full_name IS NFC NORMALIZED
                                            AND octet_length(full_name) BETWEEN 1 AND 1024),
  primary_identifier   text,          -- legal only: as the document gives it
  secondary_identifier text,          -- legal only: null for one-part names
  latin_full_name      text,          -- as the person or document writes it in Latin script
  source               text NOT NULL, -- 'self', 'passport', 'kyc_vendor', 'import'
  name_key             text NOT NULL, -- NameKey(full_name), recomputed when the code changes
  valid_from           timestamptz NOT NULL DEFAULT now(),
  valid_to             timestamptz    -- null while current
);

CREATE UNIQUE INDEX person_names_current ON person_names (person_id, kind) WHERE valid_to IS NULL;
CREATE INDEX person_names_key ON person_names (name_key);
```

The `full_name` column is what the person wrote, in their case and their script. Everything else is derived or sourced and says so.

## Capitalization and Greetings

**Never change the case of a name.** The W3C: "Don't normalize the casing in names" and "Forms should preserve the case the user enters." Title-casing turns "McDonald" into "Mcdonald," "van der Berg" into "Van Der Berg," "DeShawn" into "Deshawn" and "d'Artagnan" into "D'artagnan." Even passports don't apply one rule: ICAO recommends upper case for the primary identifier "except in the case of a prefix, e.g. 'von,' 'Mc' or 'de la,' in which case a mixture of upper- and lower-case is appropriate." Upper-casing for display is equally wrong for names in scripts that have case, and meaningless in those that don't.

Data that arrives already damaged (all capitals from a legacy system or an MRZ read) stays as it is, flagged by its `source`, and the person is asked to confirm their name the next time it matters. A guessed fix is a second corruption.

**Greet with the call name.** When there isn't one, use the full name. Never take the first token of the full name as a "first name": for Mao Zedong that's the family name (the W3C's own example), and a Vietnamese Prime Minister is addressed by his given name "even in a formal situation," which is the last token. Salutations that need a title or a family name ("Dear Ms. García") are a reason to use the full name, not to ask for more parts.

When you must format a name from parts (a legal record shown back to the person, a generated document), use CLDR's person-name patterns rather than concatenating: the spec picks given-first or surname-first by the name's locale, and its own example data lists Japanese, Korean, Vietnamese, Cantonese, Chinese and Hungarian names as surname-first ([UTS #35 Part 8](https://www.unicode.org/reports/tr35/tr35-personNames.html)). Building display text is otherwise [Internationalization](/docs/frontend/internationalization)'s job.

## Legal Name, Display Name, Pronouns

Three different facts, often confused:

- **The legal name** is what a document says. It's needed for KYC, contracts, tax forms, travel and payments that must match an account holder, and it's shown only where that document is relevant. Its source is the document or a verification vendor, not a free-text edit.
- **The full and call names** are what the person wants to be known as. They can differ from the legal name entirely, and the person can change them at any time; GOV.UK: "Allowing users to change their name helps your service respect their personal identity."
- **Pronouns,** if the product shows them (profiles, staff directories, messaging), are an optional free-text field the person fills in, shown where people address each other. Never inferred from a name, a title or a photo, and never required.

Keeping these apart is what lets a person whose legal name hasn't caught up with their life see the right name everywhere except the one form that requires the other.

## Name Changes and History

"People's names do not change" and "People's names change, but only at a certain enumerated set of events" are both on McKenzie's list. Marriage, divorce, gender transition, naturalization, adoption, religious conversion and plain preference all change names, and none of them should need a support ticket.

- **Close the old record, open a new one.** `valid_to` on the old row, a new current row, with the change in the [audit trail](/docs/building-blocks/audit-trails#amend-don-t-overwrite). A correction of a typo is an amendment; a new name is a new record. Either way, a person's request to correct their data is also a right under privacy law ([GDPR: Data Subject Rights](/docs/compliance/gdpr#data-subject-rights)).
- **Snapshot names into the documents that used them.** A signed contract, an issued invoice or a shipped label keeps the name it was made with ([Snapshot What Changes Underneath You](/docs/building-blocks/audit-trails#snapshot-what-changes-underneath-you)); everything live shows the current one.
- **Former names are for matching, not display.** Keep them searchable by the people and processes that need them (fraud, sanctions, patient matching, support verifying a caller) and out of everything else. Showing a former name to colleagues or other users can out someone; role-gate it like any other sensitive personal data.
- **A legal name change is a re-verification and a re-screening trigger** in regulated products: a bank's screening triggers include "a new name," which "is a new screening" ([When to Screen](/books/banking-and-lending/sanctions-screening#when-to-screen)).

## Sorting

The W3C: "Lists of names are not always sorted by family name around the world"; "Thai and Icelandic people expect lists to be sorted by given name instead," and Spanish-speaking regions differ among themselves. So:

- **Sort by the full name as displayed,** with an ICU collation chosen per viewer ([Collation and Sorting](/docs/fundamentals/text-and-unicode#collation-and-sorting)). That's predictable and never wrong about which token is the surname.
- **A directory that must sort by family name** needs the family name as data the person supplied, not a guess. CLDR's formatter has a sorting order for exactly this case, built from the parts.
- **Japanese names need a reading to sort.** Kanji have several readings, so the W3C notes "you will need an additional field for them to type how their name is pronounced." The W3C notes "Japanese people will commonly provide a phonetic version of their name"; sort on that field where it exists.

## Searching and Matching

Searching for a person ("find the customer called José O'Brien") and deciding two records are the same person are different jobs, and both start with a comparison key that's never stored as the name. The key below folds case, removes accents from Latin letters only, treats straight and curly apostrophes as nothing and hyphens, commas and runs of spaces as one space. Accents are stripped only after a Latin base because in other scripts a combining mark can be a vowel: in Devanagari, removing marks would merge different names. That rule follows the Unicode Script property, under which a combining mark "should inherit the script property value of its base character" ([UAX #24](https://www.unicode.org/reports/tr24/)).

```go tab="Go"
import (
	"strings"
	"unicode"

	"golang.org/x/text/cases"
	"golang.org/x/text/unicode/norm"
)

var fold = cases.Fold()

// NameKey builds a comparison key for search and candidate matching.
// It is never stored as the name and never shown to anyone.
func NameKey(s string) string {
	var b strings.Builder
	prevLatin, inSpace := false, true
	for _, r := range norm.NFKD.String(fold.String(s)) {
		switch {
		case unicode.Is(unicode.Mn, r):
			if !prevLatin {
				b.WriteRune(r) // marks in other scripts can be letters' vowels
			}
		case r == '\'' || r == '\u2019' || r == '\u02BC' || r == '.':
			// O'Brien, O’Brien and OBrien share a key
		case unicode.IsSpace(r) || strings.ContainsRune("-\u2010\u2013,", r):
			if !inSpace {
				b.WriteByte(' ')
				inSpace = true
			}
			prevLatin = false
		default:
			b.WriteRune(r)
			inSpace = false
			prevLatin = unicode.Is(unicode.Latin, r)
		}
	}
	return norm.NFC.String(strings.TrimSpace(b.String()))
}
```

```rust tab="Rust"
use caseless::default_case_fold_str;
use unicode_normalization::{char::is_combining_mark, UnicodeNormalization};
use unicode_script::{Script, UnicodeScript};

/// A comparison key for search and candidate matching.
/// It is never stored as the name and never shown to anyone.
pub fn name_key(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let (mut prev_latin, mut in_space) = (false, true);
    for c in default_case_fold_str(s).nfkd() {
        if is_combining_mark(c) {
            if !prev_latin {
                out.push(c); // marks in other scripts can be letters' vowels
            }
        } else if matches!(c, '\'' | '\u{2019}' | '\u{02BC}' | '.') {
            // O'Brien, O’Brien and OBrien share a key
        } else if c.is_whitespace() || matches!(c, '-' | '\u{2010}' | '\u{2013}' | ',') {
            if !in_space {
                out.push(' ');
                in_space = true;
            }
            prev_latin = false;
        } else {
            out.push(c);
            in_space = false;
            prev_latin = c.script() == Script::Latin;
        }
    }
    out.trim_end().nfc().collect()
}
```

Both turn `"José O’Brien-Smith"` and `"JOSE OBRIEN SMITH"` into `"jose obrien smith"`, `"Nguyễn Thị Minh Khai"` into `"nguyen thi minh khai"` and `"Straße"` into `"strasse"`, and leave `"毛泽东"` and `"देवी"` as they are. The key is a policy, so store it with the rows (`name_key` above) and recompute it for every row when the function changes, the same way as a collation-dependent index.

On top of the key:

- **Typo tolerance:** trigram similarity on the key ([Fuzzy Matching With Trigrams](/docs/building-blocks/search#fuzzy-matching-with-trigrams)). Postgres's phonetic functions need care: "`soundex`, `metaphone`, `dmetaphone`, and `dmetaphone_alt` functions do not work well with multibyte encodings (such as UTF-8)," and "Soundex is not very useful for non-English names," while "Daitch-Mokotoff Soundex is significantly more useful for non-English names" ([PostgreSQL: fuzzystrmatch](https://www.postgresql.org/docs/current/fuzzystrmatch.html)).
- **Across scripts:** a transliterated key lets a search for "Wang" find a record in Han characters. ICU's transforms do this (`Any-Latin`, then `Latin-ASCII`), with two warnings from its own guide: "script transliteration is not translation," and "Standard transliteration methods often do not follow the pronunciation rules of any particular language" ([ICU: Transforms](https://unicode-org.github.io/icu/userguide/transforms/general/)). Use it for a search key, never as the Latin name you print on anything.
- **Same person or not:** a name is evidence, never an identifier. Two records with similar names are candidates; date of birth, address, document numbers and contact details decide. Agreement on a common surname should count for less than agreement on a rare one, which is what term frequency adjustments in probabilistic linkage do ([Probabilistic Linkage](/docs/building-blocks/record-linkage#probabilistic-linkage)). Health care's version of the problem, with no national identifier to fall back on, is [Patient Matching & Identity](/books/health-tech/patient-matching-and-identity).
- **Against travel documents:** a name read from a passport's machine-readable zone is not the name printed on it. The MRZ uses only upper-case Latin letters without diacritics, drops apostrophes ("D'ARTAGNAN" becomes "DARTAGNAN"), turns hyphens into a filler ("MARIE<ELISE"), transliterates national characters by the issuing state's choice (ICAO's table gives "AE or A" for Ä and "N or NXX" for Ñ) and truncates names longer than the field ([ICAO Doc 9303 Part 3](https://www.icao.int/publications/doc-series/doc-9303), section 4.6). Compare MRZ data to what the person typed through the key above plus those mappings, and treat a prefix match as a match when the MRZ name fills its field.

## Sanctions and Watchlists

Screening customers and payments against sanctions lists is name matching with legal consequences, and the hard parts (list management, thresholds per product, secondary identifiers, clearing hits, records) are in [Sanctions & Export Controls](/docs/compliance/sanctions-and-export-controls) and, for a bank, [Sanctions Screening](/books/banking-and-lending/sanctions-screening#matching-and-tuning). What this page adds is what to feed it: the legal name, every current and former name, and both the native-script and Latin forms where you hold them, because screening normalizes names and transliterates non-Latin scripts "to the forms the list uses," and a better input gives that step less to guess. A screen that sees only the display name misses the name on the passport, and one that sees only the current name misses the one on the list. I'm not a lawyer; whether and how your product must screen is a question for counsel.

## Checklist

- **Ask for names only when the service needs them;** one "Full name" field with `autocomplete="name"`, plus an optional "What should we call you?"
- **No title field, no first/last split** unless a document or counterparty requires parts.
- **Legal names as a separate record,** labeled by role (given names, family name, or the document's primary and secondary identifiers), with the given or secondary part optional; never split a full name to get parts.
- **No character rules:** accept any script, apostrophes, hyphens, spaces, digits and one-letter names; reject only invalid UTF-8 and control or noncharacter code points.
- **Store NFC `text` with a generous byte ceiling;** truncate only in adapters for systems with hard limits.
- **Never change case;** greet with the call name, never the first token.
- **Keep name history** with validity periods; snapshot names into issued documents; role-gate former names.
- **Sort by the displayed full name** with a per-viewer collation; use a supplied family name or reading only where one exists.
- **Search and match on a derived key,** recomputed when it changes; names are evidence, decided by other identifiers.
- **Screen every legal, former and alternate-script name** when sanctions apply.

## References

**Specifications**

- [WHATWG: Autofill](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill), the `name`, `given-name`, `additional-name`, `family-name` and `nickname` tokens and the warning that narrower fields expose Western biases
- [ICAO Doc 9303 Part 3: Specifications Common to all MRTDs](https://www.icao.int/publications/doc-series/doc-9303), 8th edition, 2021: primary and secondary identifiers, MRZ punctuation, transliteration and truncation rules
- [UTS #35 Part 8: Person Names](https://www.unicode.org/reports/tr35/tr35-personNames.html), CLDR formatting of names from parts, name order by locale, and parsing out of scope
- [UAX #24: Unicode Script Property](https://www.unicode.org/reports/tr24/), script values and combining marks inheriting their base's script
- [RFC 9839: Unicode Character Repertoire Subsets](https://www.rfc-editor.org/rfc/rfc9839.html), code points to reject in any text field

**Reference**

- [W3C: Personal names around the world](https://www.w3.org/International/questions/qa-personal-names), name structures, a single full-name field, "What should we call you?", case, field sizes, scripts and sorting
- [GOV.UK Design System: Names](https://design-system.service.gov.uk/patterns/names/), single versus multiple fields, labels, autocomplete, spellcheck, titles and name changes
- [Falsehoods Programmers Believe About Names](https://www.kalzumeus.com/2010/06/17/falsehoods-programmers-believe-about-names/), Patrick McKenzie's list of assumptions that break
- [PostgreSQL: fuzzystrmatch](https://www.postgresql.org/docs/current/fuzzystrmatch.html), Soundex, Metaphone, Daitch-Mokotoff and Levenshtein, and their limits with UTF-8 and non-English names
- [ICU: General Transforms](https://unicode-org.github.io/icu/userguide/transforms/general/), script transliteration, `Latin-ASCII`, and why transliteration is not translation
- [golang.org/x/text/cases](https://pkg.go.dev/golang.org/x/text/cases) and [golang.org/x/text/unicode/norm](https://pkg.go.dev/golang.org/x/text/unicode/norm), case folding and normalization in Go
- [caseless](https://docs.rs/caseless), [unicode-normalization](https://docs.rs/unicode-normalization) and [unicode-script](https://docs.rs/unicode-script), the Rust equivalents
