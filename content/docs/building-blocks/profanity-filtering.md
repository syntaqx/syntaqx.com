+++
title = "Profanity & Offensive-Text Filtering"
nav_title = "Profanity Filtering"
description = "Filtering profanity without blocking Scunthorpe or Dick Pound: where filters belong, matching that resists evasion, actions by severity, codes that spell words."
category = "Building Blocks"
part = "Trust & Abuse"
order = 478
tags = ["trust-and-safety", "moderation", "text", "unicode", "usernames", "content-filtering"]
+++

Every product that shows one person's words to another needs some text filter: usernames, display names, chat, reviews, team names, generated codes. The obvious version, a list of bad words checked with "contains", fails on the first real town. In 1996 AOL's registration program would not accept a man's hometown, Scunthorpe, because it contains a four-letter word; after talking to AOL staff, he found he could register only by spelling it "Sconthorpe" (reported in April 1996 in [RISKS Digest 18.07](http://catless.ncl.ac.uk/Risks/18.07.html)). The failure is now called the **Scunthorpe problem**, and thirty years later filters still make it.

This page is the filter: the policy it enforces, where it runs, how it matches, what it does on a hit and how it's corrected. The full moderation pipeline (reports, queues, penalties, appeals, transparency) is [Trust & Safety](/docs/building-blocks/trust-and-safety). Unicode normalization and confusables are [Text & Unicode](/docs/fundamentals/text-and-unicode). Score bands, decision records and error costs are [Automated Risk Decisions](/docs/building-blocks/risk-scoring).

## Real Names Fail Naive Filters

A filter's false positives land on real people, and on the places they live. Each of these is a legitimate name:

| Name | What it is | What a naive filter sees |
| --- | --- | --- |
| Scunthorpe | An English town, blocked by AOL in 1996 ([RISKS Digest](http://catless.ncl.ac.uk/Risks/18.07.html)) | A slur inside the word |
| Dick Pound | Richard W. Pound, IOC member from 1978, IOC vice-president 1987 to 1991 and 1996 to 2000, and chairman of the World Anti-Doping Agency from its creation in 1999 to 2007 ([Canadian Olympic Committee](https://olympic.ca/team-canada/richard-w-pound/)); WADA has since named him its Founding President ([ANOC](https://www.anocolympic.org/?p=33455)) | Two vulgar words, each a whole word |
| Bitchfield | A village in South Kesteven, Lincolnshire, whose Grade I parish church is listed under the parish of Bitchfield and Bassingthorpe ([Lincolnshire Heritage Explorer](https://heritage-explorer.lincolnshire.gov.uk/Designation/DLI7169)) | An insult as a prefix |
| Bitche | A town of about 5,000 in Moselle, France. Facebook unpublished its official page on March 19, 2021 and restored it on April 13, blaming "incorrect analysis by the platform's systems" ([Euronews](https://www.euronews.com/2021/04/13/life-is-a-bitche-for-french-town-after-facebook-page-removed-in-error)) | An insult with a letter added |
| Fort Gay | A town in Wayne County, West Virginia. In September 2010 Xbox Live suspended a player for listing it as his location; Microsoft lifted the suspension and said "a mistake was made" ([Spokesman-Review](https://www.spokesman.com/stories/2010/sep/09/towns-name-confuses-xbox/)) | An identity term read as a slur |
| Cockburn | A Scottish surname. In March 2010 its bearer wrote that "I am no longer allowed to use my name on the BBC site" ([Silicon Glen](https://blog.siliconglen.scot/2010/03/bbc-fail-my-correct-name-is-not.html)) | A vulgar prefix |
| Shitterton | A hamlet near Bere Regis, Dorset, whose residents paid £680 in 2010 for a 1.5-tonne stone sign because earlier signs kept being stolen ([Stone Specialist](https://stonespecialist.com/news/stones-quarries/purbeck-sign-shitterton)) | A vulgar prefix |
| Penistone, Clitheroe, Lightwater | A town in the borough of Barnsley ([Wikipedia](https://en.wikipedia.org/wiki/Penistone)), a town with its own town council in Ribble Valley ([Ribble Valley Borough Council](https://www.ribblevalley.gov.uk/directory-record/214398/clitheroe-town-council)), a village in Surrey Heath ([Wikipedia](https://en.wikipedia.org/wiki/Lightwater)) | Anatomy, then an insult, hidden mid-word |

Ordinary words fail the same way: "Arsenal", "classic", "assassin", "Sussex", "cocktail", "therapist". Replacing instead of rejecting makes it worse. The Daily WTF's 2008 "clbuttic" post collected the output of a filter that swapped "ass" for "butt" everywhere: "clbuttic", "buttumptions", "mbuttive" ([The Daily WTF](https://thedailywtf.com/articles/The-Clbuttic-Mistake-)).

The table shows two separate failures:

- **Substring matching** (Scunthorpe, Penistone, Cockburn, "clbuttic") is a matching bug. Word-boundary matching fixes it.
- **Whole words with innocent meanings** (Dick Pound, Fort Gay, Bitche) are a policy problem. No matcher fixes it, because the word really is there. Only not filtering that field, or a softer action than a block, avoids it.

Wikipedia's [Scunthorpe problem](https://en.wikipedia.org/wiki/Scunthorpe_problem) article lists dozens more incidents. I use it as a test corpus, not as a source for any single one.

## Where Filtering Belongs

Filter text a person chose to show to others, on surfaces where the product has a standard. Don't filter text that identifies a person to you.

| Surface | Filter? | Why |
| --- | --- | --- |
| Username, handle, gamer tag | Yes, at creation and change | Public, chosen, reused everywhere, hard to escape once seen |
| Display name, profile bio, team, clan or guild name | Yes | Public and chosen; display names in a product, not legal names |
| Vanity URL, workspace slug, custom short-link code | Yes | Public, permanent, often printed |
| Public chat, comments, reviews, listing titles | Yes, with actions by severity | High volume, many viewers |
| Gift messages, custom engraving, printed or embroidered text | Yes, before production | Can't be unprinted |
| Legal name, billing or shipping name | **No** | Identifies a person; the name is not a choice |
| Postal address | **No** | Real places have these names; see the table above |
| Search queries | **No** (filter suggestions instead) | A person searching for "Scunthorpe United" must get results |
| Payment, tax and identity-verification fields | **No** | They must match a document or a bank record exactly |
| Private notes, drafts, support tickets | Usually no | Only the author or staff reads them |

[Personal Names](/docs/fundamentals/personal-names#accept-what-people-type) says it directly: no profanity filter on name fields. [Addresses](/docs/fundamentals/addresses) are validated against postal data, never a word list. When a legal name is also shown publicly, display a separate display name and filter that, so the person's real name never has to pass a word list.

Search is the subtle case. Filtering the query hides real places and products, so I filter what the product *suggests* (autocomplete, trending terms, related searches) and leave the query and its results alone. Shutterstock's list, below, was built for exactly that: filtering autocomplete and recommendations.

Generated text that people will see counts as a surface too: random usernames, coupon codes, short-link codes, order numbers read aloud. Roblox's creator documentation names words generated from random characters, alongside player input and stored text, as text creators must filter ([Roblox: Text filtering](https://create.roblox.com/docs/ui/text-filtering)). [Generated Codes](#generated-codes-that-spell-words) covers preventing them.

## Policy First

A filter enforces a policy, so write the policy before choosing a list. The policy answers, per surface and per audience:

- **What counts.** Separate categories: mild profanity, strong profanity, sexual terms, slurs and hate terms, harassment, threats, personal information (phone numbers, addresses in chat). A slur and a mild swear are not the same decision, and one list can't make both.
- **Who sees it.** A game's adult ranked chat, a children's product and a B2B workspace's team names have different floors. Minors get stricter defaults: Xbox set child accounts to its strictest level, "Friendly", with viewing filtered content off by default ([Xbox Wire, 2019](https://news.xbox.com/en-us/2019/10/14/our-vision-for-content-filtration/)), and Roblox's filtering API produces per-viewer text that accounts for the viewer's age ([Roblox: Text filtering](https://create.roblox.com/docs/ui/text-filtering)). How you know a user is a minor is [Children's Privacy](/docs/compliance/childrens-privacy#designing-age-assurance).
- **What happens.** An action per category and severity, below.
- **Who owns it.** A named owner for each list, with a change process, because adding a word changes what thousands of people can say.

Reviews carry an extra legal constraint in the US. The FTC's rule on reviews lets a business withhold reviews containing "defamatory, harassing, abusive, obscene, vulgar, or sexually explicit content" only under criteria "applied equally to all reviews submitted without regard to sentiment" ([16 CFR 465.7](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-465/section-465.7)). A profanity filter that a seller tunes more strictly for one-star reviews is suppression. I'm not a lawyer; how a review or content-moderation rule applies to your product is a question for counsel. [Reviews & Ratings](/docs/building-blocks/reviews-and-ratings#moderate-by-policy-not-by-sentiment) has the rest of the rule.

**My default:** policy is data. Lists, categories, severities and per-surface actions live in versioned tables with effective dates, as [Rules as Data](/docs/building-blocks/rules-as-data) describes, so every decision can say which list version made it.

## Matching That Holds Up

Matching has five steps, in order.

1. **Normalize a matching key.** Apply NFKC, case-fold, NFKC again, the same key [Text & Unicode](/docs/fundamentals/text-and-unicode#identifiers-and-usernames) builds for usernames. This folds fullwidth letters, ligatures and case. Store the person's text as typed (in NFC); the key is only for matching.
2. **Fold look-alikes.** NFKC doesn't map Cyrillic "а" to Latin "a". UTS #39's confusable skeleton does, with the warning that a skeleton is "intended only for internal use for testing confusability" and is "not stable across versions of Unicode" ([UTS #39](https://www.unicode.org/reports/tr39/)). Compute skeletons at match time; never store them as the text ([Confusables and Identifier Security](/docs/fundamentals/text-and-unicode#confusables-and-identifier-security)).
3. **Tokenize on word boundaries.** Split on anything that isn't a letter, digit or combining mark, and compare whole tokens. This one change fixes Scunthorpe, Penistone and "clbuttic". Scripts without spaces need more: UAX #29 says reliable word boundaries in "Thai, Lao, Chinese, or Japanese" require dictionary methods, and its defaults need tailoring for East Asian and Brahmic scripts ([UAX #29](https://www.unicode.org/reports/tr29/)), so use a per-language segmenter there.
4. **Undo common evasion.** Players route around filters with digits for letters, spaced-out letters and look-alike characters; Microsoft's Community Sift advertises "proactive handling of subversions, acronyms, l33T speak, emojis, Unicode characters, slang, misspellings" ([Microsoft: Community Sift](https://developer.microsoft.com/en-us/games/products/community-sift/)). Run extra passes over a de-leeted copy (0→o, 1→i, 3→e, 4→a, 5→s, @→a, $→s) and over runs of single letters joined together ("s h i t"). A token that matches only after these passes was written to evade, which is a signal worth recording on its own.
5. **Check the exception list before the block list.** Exceptions (allowlists) are whole tokens or phrases that are never blocked on a surface: place names, surnames your users have, product names, terms of art.

Substring matching has one legitimate use: terms so specific they never occur inside innocent words. Make it opt-in per term (a `prefix` or `anywhere` match mode), as Discord's AutoMod does with `*` wildcards: a keyword without wildcards matches only as a standalone word or phrase ([Discord: Auto Moderation](https://docs.discord.com/developers/resources/auto-moderation)). Treat each wildcard term as a decision, and test it against the regression set below before it ships.

A sketch of steps 1, 3, 4 and 5. Terms in the lists are stored as keys built the same way; confusable folding (step 2) comes from an ICU or UTS #39 library and is left out here:

```go tab="Go"
package textfilter

import (
	"strings"
	"unicode"
	"unicode/utf8"

	"golang.org/x/text/cases"
	"golang.org/x/text/unicode/norm"
)

type Match struct {
	Term     string
	Severity int
	Evasive  bool // matched only after de-leeting or joining spaced letters
}

type List struct {
	Block map[string]int  // term key -> severity
	Allow map[string]bool // term keys never blocked on this surface
}

var fold = cases.Fold()

var unleet = strings.NewReplacer(
	"0", "o", "1", "i", "3", "e", "4", "a", "5", "s", "7", "t", "@", "a", "$", "s",
)

// Key: compatibility-normalize, fold case, normalize again.
func Key(s string) string {
	return norm.NFKC.String(fold.String(norm.NFKC.String(s)))
}

// tokens splits on anything that isn't a letter, digit or combining mark,
// so "Scunthorpe" stays one token and never matches a shorter term.
func tokens(s string) []string {
	return strings.FieldsFunc(s, func(r rune) bool {
		return !unicode.IsLetter(r) && !unicode.IsNumber(r) && !unicode.IsMark(r)
	})
}

// joinSingles turns runs of one-character tokens ("s h i t") into one token.
func joinSingles(toks []string) []string {
	var out []string
	var run strings.Builder
	n := 0
	flush := func() {
		if n > 1 {
			out = append(out, run.String())
		}
		run.Reset()
		n = 0
	}
	for _, t := range toks {
		if utf8.RuneCountInString(t) == 1 {
			run.WriteString(t)
			n++
			continue
		}
		flush()
	}
	flush()
	return out
}

func (l *List) Find(text string) []Match {
	plain := Key(text)
	seen := map[string]bool{}
	var out []Match
	check := func(toks []string, evasive bool) {
		for _, t := range toks {
			if seen[t] || l.Allow[t] {
				continue
			}
			if sev, ok := l.Block[t]; ok {
				seen[t] = true
				out = append(out, Match{Term: t, Severity: sev, Evasive: evasive})
			}
		}
	}
	check(tokens(plain), false)
	check(tokens(unleet.Replace(plain)), true)
	check(joinSingles(tokens(plain)), true)
	return out
}
```

```rust tab="Rust"
use std::collections::{HashMap, HashSet};

use caseless::default_case_fold_str;
use unicode_normalization::char::is_combining_mark;
use unicode_normalization::UnicodeNormalization;

pub struct Match {
    pub term: String,
    pub severity: u8,
    pub evasive: bool, // matched only after de-leeting or joining spaced letters
}

pub struct List {
    pub block: HashMap<String, u8>, // term key -> severity
    pub allow: HashSet<String>,     // term keys never blocked on this surface
}

/// Compatibility-normalize, fold case, normalize again.
pub fn key(s: &str) -> String {
    default_case_fold_str(&s.nfkc().collect::<String>()).nfkc().collect()
}

fn unleet(s: &str) -> String {
    s.chars()
        .map(|c| match c {
            '0' => 'o', '1' => 'i', '3' => 'e', '4' => 'a',
            '5' => 's', '7' => 't', '@' => 'a', '$' => 's',
            c => c,
        })
        .collect()
}

/// Splits on anything that isn't a letter, digit or combining mark,
/// so "Scunthorpe" stays one token and never matches a shorter term.
fn tokens(s: &str) -> Vec<String> {
    s.split(|c: char| !(c.is_alphanumeric() || is_combining_mark(c)))
        .filter(|t| !t.is_empty())
        .map(str::to_string)
        .collect()
}

/// Turns runs of one-character tokens ("s h i t") into one token.
fn join_singles(toks: &[String]) -> Vec<String> {
    let mut out = Vec::new();
    let mut run = String::new();
    let mut n = 0;
    for t in toks {
        if t.chars().count() == 1 {
            run.push_str(t);
            n += 1;
            continue;
        }
        if n > 1 {
            out.push(std::mem::take(&mut run));
        }
        run.clear();
        n = 0;
    }
    if n > 1 {
        out.push(run);
    }
    out
}

impl List {
    pub fn find(&self, text: &str) -> Vec<Match> {
        let plain = key(text);
        let passes = [
            (tokens(&plain), false),
            (tokens(&unleet(&plain)), true),
            (join_singles(&tokens(&plain)), true),
        ];
        let mut seen = HashSet::new();
        let mut out = Vec::new();
        for (toks, evasive) in passes {
            for t in toks {
                if seen.contains(&t) || self.allow.contains(&t) {
                    continue;
                }
                if let Some(&severity) = self.block.get(&t) {
                    seen.insert(t.clone());
                    out.push(Match { term: t, severity, evasive });
                }
            }
        }
        out
    }
}
```

Two limits are worth knowing. The de-leet pass will occasionally turn an innocent code or number into a word, which is one reason evasive matches go to a softer action than direct ones. And none of this sees meaning: "Dick Pound" still matches a whole-word "dick". That case is handled by policy (don't filter legal names; treat ambiguous words as mild) and by overrides, not by a cleverer matcher.

## Lists: Per Language, Versioned, Owned

A word list is the cheapest filter and the easiest to explain. It also needs the most upkeep.

- **One list per language and category,** keyed by a language tag. A word that is a slur in one language is ordinary in another, and many filters' worst failures are foreign words that happen to spell an English one. Detect the language of the text and apply that language's lists plus a small cross-language list of terms that are offensive everywhere.
- **Severity per term,** not one flat list. Discord's platform presets split profanity, sexual content and slurs into separate lists for this reason ([Discord: Auto Moderation](https://docs.discord.com/developers/resources/auto-moderation)).
- **Exceptions live beside the list,** global ("scunthorpe", "penistone", "cockburn") and per surface, each with a reason and who added it. Discord's keyword-preset rules accept up to 1,000 allow-list entries each (same source), a sign of how many exceptions a real list collects.
- **Start from a maintained list, then own it.** LDNOOBW's "List of Dirty, Naughty, Obscene, and Otherwise Bad Words" was published by Shutterstock, which used it to filter its autocomplete and recommendations, under CC BY 4.0 with lists in more than two dozen languages. Its README is candid: "Clearly, what goes in these lists is subjective," and the content "varies between culture, language, and geographies, so in the end we just have to make our best guess" ([LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words)). A borrowed list is a starting point. Review every entry against your policy, and assign each a category and severity.
- **Review on a schedule** with each term's hit count and override count, so terms that mostly catch innocent text get found. The Advertising volume's [Blocklists, Inclusion Lists and Keywords](/books/advertising/brand-safety-and-suitability#blocklists-inclusion-lists-and-keywords) shows the same decay in ad keyword lists.

```sql
CREATE TABLE filter_terms (
  id          uuid PRIMARY KEY,
  list_id     uuid NOT NULL REFERENCES filter_lists (id),  -- versioned list, with owner
  term_key    text NOT NULL,          -- Key(term): NFKC, case-folded, NFKC
  language    text NOT NULL,          -- BCP 47 tag, or 'und' for every language
  category    text NOT NULL,          -- profanity, sexual, slur, harassment, threat
  severity    smallint NOT NULL,      -- 1 mild .. 4 zero tolerance
  match_mode  text NOT NULL DEFAULT 'word',  -- word | phrase | prefix | anywhere
  added_by    uuid NOT NULL,
  added_at    timestamptz NOT NULL DEFAULT now(),
  removed_at  timestamptz,
  UNIQUE (list_id, term_key, language)
);

CREATE TABLE filter_exceptions (
  id          uuid PRIMARY KEY,
  text_key    text NOT NULL,          -- token or phrase key: 'scunthorpe', 'dick pound'
  surface     text,                   -- null for every surface
  account_id  uuid,                   -- set for a person-specific override
  reason      text NOT NULL,          -- 'place name', 'surname, verified by support'
  granted_by  uuid NOT NULL,
  granted_at  timestamptz NOT NULL DEFAULT now(),
  revoked_at  timestamptz
);
```

## Classifiers Versus Lists

Lists catch words; classifiers catch meaning. "You should uninstall and go outside forever" has no listed word, and a list can't tell a slur used at someone from the same word in a news quote. A text classifier scores the whole message per category and finds what lists miss. It also makes mistakes that are harder to see.

- **Classifiers inherit their training data's bias.** Dixon and colleagues at Google showed in 2018 that imbalanced training data produced toxicity classifiers biased against common identity terms, and proposed rebalancing to mitigate it ([Google Research: Measuring and Mitigating Unintended Bias in Text Classification](https://research.google/pubs/measuring-and-mitigating-unintended-bias-in-text-classification/)); a 2019 follow-up built a large test set of comments annotated for identity references to measure it on real data ([Borkan et al.](https://arxiv.org/abs/1903.04561)). Sap and colleagues found toxicity labels correlated with markers of African American English in several widely used hate-speech datasets, and that in models trained on them, tweets in African American English and by self-identified African Americans were "up to two times more likely to be labelled as offensive" ([ACL 2019: The Risk of Racial Bias in Hate Speech Detection](https://aclanthology.org/P19-1163/)). A filter built on such a model blocks the people it's meant to protect.
- **Coverage is uneven by language.** Microsoft says its Azure AI Content Safety text classifiers are trained and tested on eight languages and can classify others with performance that "can vary", and asks users to "evaluate both false positives and false negatives with representative content in every language used by your application" ([Microsoft Learn: Harm categories](https://learn.microsoft.com/en-us/azure/ai-services/content-safety/concepts/harm-categories)). The User-Generated Platforms volume's [Language Coverage](/books/user-generated-platforms/moderation-at-scale#language-coverage) has the per-language rules.
- **Vendors end.** Jigsaw's Perspective API, the best-known free toxicity classifier, "is sunsetting and service is officially ending after 2026," remaining active until December 31, 2026 with no migration support ([Perspective API](https://perspectiveapi.com/)). Keep the vendor behind your own interface, with your own labeled set to evaluate a replacement against.
- **Severity, not a verdict.** Azure's text model scores each category on a 0 to 7 severity scale, optionally trimmed to 0, 2, 4 and 6 (same source), and pairs classifiers with custom blocklists holding up to 10,000 terms across all lists ([Microsoft Learn: Use blocklists](https://learn.microsoft.com/en-us/azure/ai-services/content-safety/how-to/use-blocklist)). Lists and models work together: the list enforces terms you've decided on, the model scores the rest.

**My default:** lists with exceptions for short, chosen text (usernames, display names, slugs, team names), where meaning comes from the words alone. A classifier plus lists for free text (chat, comments, reviews), turned into actions through bands as [Rules and Models Together](/docs/building-blocks/risk-scoring#rules-and-models-together) describes. The model may hide or hold content; it never penalizes an account by itself. A model that classifies is safer than one that acts, and a model reading user text can be prompt-injected if it's a language model ([AI & LLM Security](/docs/security/ai-security)). How large platforms use classifiers as queue prioritizers is in [Classifiers as Prioritizers](/books/user-generated-platforms/moderation-at-scale#classifiers-as-prioritizers).

## Actions by Severity

A hit is not a verdict, so pick the lightest action that meets the policy:

| Action | What happens | Use it for |
| --- | --- | --- |
| **Allow and log** | Shown as written; the match is recorded | Mild terms on adult surfaces; measuring a new term before enforcing it |
| **Mask** | Shown with the term replaced by a fixed mask (`****`), never a substitute word | Profanity in chat or reviews where the message is otherwise fine |
| **Viewer-controlled** | Each viewer's setting decides whether it's shown | Chat and messages with a mixed audience |
| **Soft block** | Rejected at submit with a reason and a way to edit | Usernames, display names, slugs, team names |
| **Hold for review** | Accepted, hidden from others until a person decides | Ambiguous hits, evasive matches, classifier middle band |
| **Hard block** | Rejected or not delivered; may count toward a penalty | Slurs and threats at the policy's zero-tolerance level |

Rules for each:

- **Mask with a fixed character, never a replacement word.** Replacement is how "classic" became "clbuttic". A mask keeps the text's shape and shows a filter acted.
- **Viewer-controlled filtering moves the choice to the reader.** Xbox offers four levels, "Friendly, Medium, Mature and Unfiltered", can turn filtering off for messages from friends while keeping it on for message requests from strangers, and shows "[Potentially offensive message hidden]" with a shortcut to the setting ([Xbox Wire, 2019](https://news.xbox.com/en-us/2019/10/14/our-vision-for-content-filtration/)). Filter per viewer at display time, on the server, and fail closed: Roblox's sample code shows nothing when the filtering call fails, and Roblox removes experiences that don't filter until they add it ([Roblox: Text filtering](https://create.roblox.com/docs/ui/text-filtering)).
- **A soft block says what to fix.** "This name contains a word we don't allow in public names" beats "Invalid name". Don't echo back which word matched for slur categories (it teaches evasion); do say which field failed, per [Error Messages That Fix the Problem](/docs/frontend/forms#error-messages-that-fix-the-problem), and offer the override path below. Discord's AutoMod lets a community attach a custom explanation of up to 150 characters to a blocked message ([Discord: Auto Moderation](https://docs.discord.com/developers/resources/auto-moderation)).
- **Hold, don't silently drop.** Shadow-hiding a message without telling the author looks like a bug to them. The User-Generated Platforms volume's [Automod](/books/user-generated-platforms/volunteer-moderation#automod-rules-engines-for-volunteers) section explains why "hold for review" is what lets a cautious rule run.
- **Penalties belong to Trust & Safety.** A filter hit can be one input to a strike, but the escalation ladder, notices and appeals are [Penalties and Escalation Ladders](/docs/building-blocks/trust-and-safety#penalties-and-escalation-ladders). Games' chat-specific practice (auto-mute, filtering before send) is in the Gaming volume's [Text Chat](/books/gaming/player-behavior#text-chat).

## Overrides for False Positives

A person whose real name, town or business trips the filter needs a way through that doesn't depend on renaming themselves.

- **Every soft block links to a request.** "My name is really Cockburn" goes to a queue with the text, the surface and the match. Support can grant a per-account exception (the `account_id` row above), or a global one when the term is a place or common surname.
- **Grant fast, and record who granted.** A person blocked at sign-up leaves; a queue measured in days loses them. Exceptions carry a reason and the staff member who granted them, and are revocable.
- **Fold confirmed false positives back.** A global exception, or a narrowed or removed term, so the next Cockburn isn't blocked. A term that keeps producing overrides is the wrong term.
- **Appeals of filter-driven penalties** follow [Appeals](/docs/building-blocks/trust-and-safety#appeals), and a reversal restores whatever the filter took.

## Generated Codes That Spell Words

Random strings spell words often enough that any system issuing millions of codes will print some. Coupon codes, short-link codes, invite codes, ticket and booking references and random default usernames are all shown to people, sometimes on paper.

- **Pick an alphabet that spells less.** Crockford's Base32 excludes I, L and O (they look like 1 and 0) and U, for "Accidental obscenity" ([Crockford's Base32](https://www.crockford.com/base32.html)). Dropping all vowels removes most English words; digits can still stand in for vowels ("5H1T"), so a vowel-free alphabet reduces the problem without ending it.
- **Check candidates and regenerate.** Run each generated code through the same matcher, including the de-leet pass, and draw again on a hit. Sqids does this with a built-in blocklist: words of three characters must match the whole ID, words of four or more match anywhere in it, and encoding returns an error if every regeneration attempt fails ([Sqids FAQ](https://sqids.org/faq)). For codes, substring matching is right: nobody is named after a coupon.
- **Filter generated words for the viewer.** Random name generators that combine dictionary words ("Purple Gorilla") need the same check on the combination, not only the parts.

Code length, entropy and alphabets are in [Short Random Strings](/docs/fundamentals/identifier-conventions#short-random-strings) and [The Link Record](/docs/building-blocks/short-links#the-link-record).

## Measuring Precision and Recall

A filter is a classifier, and gets measured like one: precision (of what it caught, how much was really offensive) and recall (of what was offensive, how much it caught), per surface, category and language ([Measuring It](/docs/building-blocks/risk-scoring#measuring-it)).

- **Keep a labeled set.** A sample of real text from each surface, labeled against the written policy by at least two people, with disagreements resolved. Re-sample regularly, because slang moves.
- **Keep a regression set of known-good text** that must always pass: the place names and surnames in [Real Names Fail Naive Filters](#real-names-fail-naive-filters), words like "classic", "assassin" and "Sussex", and names from every language your users write. Run it in CI on every list or model change, like any other test.
- **Count overrides and holds.** The share of soft blocks that are overridden, and of held items approved on review, is a direct false-positive rate for that rule. A rising rate after a list change is a regression.
- **Shadow-run changes.** A new term or model runs in "allow and log" first; its hit sample is reviewed before it enforces anything.

## Logging and Transparency

Every filter decision gets a record: the surface, the list and model versions, the matched term IDs (not the full text in general logs), whether the match was evasive, the action, and any later override or review. That's the [decision record](/docs/building-blocks/risk-scoring#the-decision-record), and it's what answers "why can't I use my name?" months later.

Tell people a filter acted. Show "hidden by your filter settings" rather than nothing, name the field in a soft block, and say when a held post is waiting for review. Where a regulation requires a statement of reasons for moderation decisions, filter decisions count too; [Notices and Statements of Reasons](/docs/building-blocks/trust-and-safety#notices-and-statements-of-reasons) has the contents, and [Auditing Moderation Decisions](/docs/building-blocks/trust-and-safety#auditing-moderation-decisions) has the storage.

## Checklist

- A written policy per surface and audience: categories, severities and the action for each, with an owner.
- No filter on legal names, addresses, search queries, payment or identity fields; public display names are separate and filtered.
- Matching on a normalized key (NFKC, case fold, NFKC) with confusable folding at match time.
- Whole-token matching by default; substring matching only per term, by decision.
- De-leet and spaced-letter passes, with evasive matches recorded as such.
- Lists per language and category, versioned, reviewed on a schedule with hit and override counts.
- Exceptions checked before blocks, global and per account, each with a reason and granter.
- Classifiers for free text through bands; models hide or hold, never penalize accounts alone; vendors behind your own interface.
- Masking with a fixed character, never replacement words.
- Viewer-level filter settings where audiences are mixed, with stricter defaults for minors, applied server-side and failing closed.
- Soft blocks that name the field and link to an override request answered quickly.
- Generated codes from a low-spelling alphabet, checked and regenerated on a hit.
- A labeled set and a known-good regression set run on every change.
- A decision record for every action, and a visible sign to users when a filter acted.

## References

**Specifications**

- [Unicode Standard Annex #29: Text Segmentation](https://www.unicode.org/reports/tr29/), default word boundaries and why scripts without spaces need dictionary-based tailoring
- [Unicode Technical Standard #39: Unicode Security Mechanisms](https://www.unicode.org/reports/tr39/), confusable skeletons, mixed- and whole-script confusables, and the warning that skeletons are internal and unstable across versions
- [Crockford's Base32](https://www.crockford.com/base32.html), an alphabet that excludes I, L and O as look-alikes and U for accidental obscenity

**Regulation**

- [16 CFR 465.7: Review suppression](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-465/section-465.7), withholding abusive, obscene or vulgar reviews only under criteria applied regardless of sentiment

**Reference**

- [Google Research: Measuring and Mitigating Unintended Bias in Text Classification](https://research.google/pubs/measuring-and-mitigating-unintended-bias-in-text-classification/), Dixon et al. (2018), identity-term bias from imbalanced training data and a rebalancing mitigation
- [Borkan et al.: Nuanced Metrics for Measuring Unintended Bias with Real Data for Text Classification](https://arxiv.org/abs/1903.04561), a test set of comments annotated for identity references
- [Sap et al.: The Risk of Racial Bias in Hate Speech Detection](https://aclanthology.org/P19-1163/), ACL 2019, African American English labeled offensive up to twice as often
- [LDNOOBW: List of Dirty, Naughty, Obscene, and Otherwise Bad Words](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words), Shutterstock's multilingual lists under CC BY 4.0, and their caveats
- [Wikipedia: Scunthorpe problem](https://en.wikipedia.org/wiki/Scunthorpe_problem), a long list of incidents, useful as a regression corpus
- [RISKS Digest 18.07](http://catless.ncl.ac.uk/Risks/18.07.html), the April 1996 report of AOL refusing Scunthorpe
- [The Daily WTF: The Clbuttic Mistake](https://thedailywtf.com/articles/The-Clbuttic-Mistake-), what substring replacement does to ordinary words

**In practice**

- [Discord: Auto Moderation](https://docs.discord.com/developers/resources/auto-moderation), whole-word versus wildcard keywords, allow lists, profanity, sexual-content and slur presets, block-message explanations
- [Roblox: Text filtering](https://create.roblox.com/docs/ui/text-filtering), filtering text you don't control including random words, per-viewer filtering, failing closed
- [Xbox Wire: Putting You in Control of Your Gaming Experience](https://news.xbox.com/en-us/2019/10/14/our-vision-for-content-filtration/), four viewer filter levels, child-account defaults, friends versus strangers
- [Microsoft: Community Sift](https://developer.microsoft.com/en-us/games/products/community-sift/), a commercial filter that handles leetspeak and other subversions
- [Microsoft Learn: Harm categories in Azure AI Content Safety](https://learn.microsoft.com/en-us/azure/ai-services/content-safety/concepts/harm-categories), categories, the 0 to 7 severity scale and language coverage
- [Microsoft Learn: Use blocklists for text moderation](https://learn.microsoft.com/en-us/azure/ai-services/content-safety/how-to/use-blocklist), custom term lists beside a classifier and their limits
- [Perspective API](https://perspectiveapi.com/), the toxicity API and its end-of-2026 sunset
- [Sqids FAQ](https://sqids.org/faq), regenerating generated IDs that contain blocklisted words
- [Spokesman-Review: Town's name confuses Xbox](https://www.spokesman.com/stories/2010/sep/09/towns-name-confuses-xbox/), the 2010 Fort Gay suspension
- [Euronews: Bitche's Facebook page removed in error](https://www.euronews.com/2021/04/13/life-is-a-bitche-for-french-town-after-facebook-page-removed-in-error), the 2021 removal and restoration
- [Silicon Glen: a surname the BBC site refused](https://blog.siliconglen.scot/2010/03/bbc-fail-my-correct-name-is-not.html), a surname rejected in 2010
- [Canadian Olympic Committee: Richard W. Pound](https://olympic.ca/team-canada/richard-w-pound/), IOC membership, vice-presidencies and WADA chairmanship
- [ANOC: WADA grants title of Founding President to Richard Pound](https://www.anocolympic.org/?p=33455), WADA's first president, 1999 to 2007
- [Lincolnshire Heritage Explorer: Church of St Mary Magdalene, Bitchfield](https://heritage-explorer.lincolnshire.gov.uk/Designation/DLI7169), the listed church in the parish of Bitchfield and Bassingthorpe, South Kesteven
- [Stone Specialist: Purbeck sign for Shitterton](https://stonespecialist.com/news/stones-quarries/purbeck-sign-shitterton), the hamlet's stone sign, 2010
