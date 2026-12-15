+++
title = "Sanctions & Export Controls"
nav_title = "Sanctions & Export"
description = "Selling software abroad from the US: OFAC lists and the 50 Percent Rule, screening, geo-blocking and its limits, encryption under the EAR, matches and records."
category = "Compliance"
order = 912
tags = ["compliance", "sanctions", "ofac", "export-controls", "encryption", "screening"]
+++

A US software company that sells online sells to the world by default. Anyone with a card and a browser can sign up, a reseller can pass seats to people it never names, and a customer can hand logins to staff in another country. Two bodies of US law care about where that ends up. **Sanctions**, run by the Treasury's Office of Foreign Assets Control (OFAC), ask *who* you deal with and *where* they are. **Export controls**, the Export Administration Regulations (EAR) run by Commerce's Bureau of Industry and Security (BIS), ask *what* you send: software, source code and technical data, and above all encryption. Neither has a minimum size, and OFAC "may impose civil penalties for sanctions violations based on strict liability" ([OFAC FAQ 65](https://ofac.treasury.gov/faqs/65)), so not knowing is not a defense.

For an engineering team that turns into a short list of systems: a screen on the parties you contract with and pay, location controls on where the service is used, a classification for what you ship, a review queue for what matches, and records that outlive most of your other data. I'm not a lawyer, and this is how the rules reach a system's design, not legal advice. Which programs apply to your customers, and what to do about a real match, are questions for counsel, ideally counsel who does sanctions work.

Other pages go deeper on the pieces this one touches. A bank's version of screening, with the 50 Percent Rule worked through and name matching tuned, is the Banking & Lending volume's [Sanctions Screening](/books/banking-and-lending/sanctions-screening). The EAR's structure, ECCNs and restricted party lists for physical goods are the Logistics volume's [Export Compliance & Screening](/books/logistics/export-compliance). Sanctions on cloud and hosting services, including the Russia software determination and the EU's Article 5n, are [What the Rules Require](/books/hosting-and-cloud/sanctions-and-bulletproof-hosts#what-the-rules-require).

## Two Regimes, Two Questions

| | Sanctions (OFAC) | Export controls (EAR) |
| --- | --- | --- |
| **Question** | Who is the counterparty, and where are they? | What item is leaving the US, to where, for whom? |
| **Rules** | 31 CFR chapter V, one part per program | 15 CFR parts 730 to 774 |
| **What it reaches in a SaaS business** | Services to people in a sanctioned place; any dealing with a blocked person, including payments out | Software downloads and installers, client apps, SDKs, source code, non-public technical data |
| **Lists** | The SDN List and OFAC's non-SDN lists | The Entity List, Denied Persons List and others, gathered with OFAC's on the Consolidated Screening List |
| **Records** | 10 years ([31 CFR 501.601](https://www.law.cornell.edu/cfr/text/31/501.601)) | 5 years ([15 CFR 762.6](https://www.law.cornell.edu/cfr/text/15/762.6)) |

A hosted service on its own is mostly a sanctions question. BIS's 2009 advisory opinion on cloud computing said "the service of providing computational capacity would not be subject to the EAR as the service provider is not shipping or transmitting any commodity, software, or technology to the user"; but if the provider "ships or transmits software that is subject to the EAR, an 'export' would occur," and the same goes for non-public technical data ([BIS Advisory Opinion, January 13, 2009](https://www.bis.gov/media/1343)). The desktop client, the mobile app, the CLI and the on-premises edition are exports. Sanctions don't make that distinction: OFAC's Iran regulations prohibit the export of "services" from the US to Iran, and a cloud subscription used from Iran is one (see [The Cases](#the-cases-ip-data-you-already-had)).

## OFAC Basics

**The lists.** The Specially Designated Nationals and Blocked Persons List (SDN List) names individuals, entities, vessels and aircraft whose property is blocked, and US persons generally can't deal with them, wherever they are. OFAC also keeps non-SDN lists with narrower prohibitions. For automated screening OFAC publishes the lists as XML, CSV and other data files, and says its Sanctions List Search tool "should not be utilized by automated systems that are configured to continually run searches through the tool" ([OFAC FAQ 287](https://ofac.treasury.gov/faqs/287)).

**Comprehensively sanctioned jurisdictions.** As of OFAC's FAQ update of October 26, 2026, the places under broad, "at times referred to as comprehensive," sanctions are **Cuba, Iran, North Korea, the Crimea region of Ukraine, and the so-called Donetsk People's Republic and Luhansk People's Republic regions of Ukraine** ([OFAC FAQ 10](https://ofac.treasury.gov/faqs/10)). OFAC notes Russia is not under the same degree of jurisdiction-based prohibitions, though it prohibits certain categories of transactions with Russia; for software, the one that matters is the 2024 determination on IT and enterprise software services ([What the Rules Require](/books/hosting-and-cloud/sanctions-and-bulletproof-hosts#what-the-rules-require)). OFAC itself doesn't keep "a specific list of countries with which U.S. persons may not do business," so this list is a reading of its programs that changes; Syria and Sudan, which older blocklists still carry, aren't on it today. Keep it as dated data with its source, as [Effective Dates and Versions](/docs/building-blocks/rules-as-data#effective-dates-and-versions) describes, and recheck it when OFAC updates the FAQ.

**The 50 Percent Rule.** An entity owned 50 percent or more, directly or indirectly, in the aggregate, by one or more blocked persons is itself blocked, whether or not it's on a list; stakes of different blocked owners add up, even across programs ([OFAC: 50 Percent Rule FAQs](https://ofac.treasury.gov/faqs/topic/1521)). A name screen can't find these companies. Only ownership data can, which is why enterprise deals and large payees need an ownership question, and why [The 50 Percent Rule](/books/banking-and-lending/sanctions-screening#the-50-percent-rule) works the arithmetic through.

**Strict liability, and "reason to know."** Penalties don't require intent. When there was no actual knowledge, OFAC's Enforcement Guidelines ask whether the company "should reasonably have known" from "all readily available information" and "reasonable due diligence" ([31 CFR part 501, Appendix A](https://www.law.cornell.edu/cfr/text/31/appendix-A_to_part_501)). For a software company the readily available information is mostly its own telemetry: IP addresses, billing countries, phone prefixes, language and time zone settings.

**A program, sized to the risk.** OFAC's [A Framework for OFAC Compliance Commitments](https://ofac.treasury.gov/media/16331/download?inline) (May 2019) says a risk-based sanctions compliance program "should be predicated on and incorporate at least five essential components of compliance: (1) management commitment; (2) risk assessment; (3) internal controls; (4) testing and auditing; and (5) training." Its appendix of root causes includes screening software that wasn't updated for list changes and screening that "did not account for alternative spellings of prohibited countries or parties," with "Habana instead of Havana, Kuba instead of Cuba, Soudan instead of Sudan" as examples. The engineering in this chapter is the internal controls and the evidence for testing; someone in the company still has to own the program.

## Screening Customers and Payees

Name screening runs on the parties you contract with or pay, not on every login. For a typical SaaS company:

| Party | Screen | When |
| --- | --- | --- |
| **Business customers** | Legal name, trading names, address and country; for enterprise and high-risk accounts, owners above your threshold | At signup or contract, on change, on every list update |
| **Individual customers** (self-serve) | Name and billing address | At signup and on change, on every list update |
| **Payees** (vendors, contractors, affiliates, marketplace sellers, refund recipients) | Name, address, country, bank country | Before the first payment, on change, on every list update |
| **Resellers and distributors** | Legal name, owners, country; their stated end customers where the contract requires them | At onboarding and on renewal; their customer lists when reported |

Resellers are on the list because of what happened to SAP: software sold through partners in Turkey, the UAE, Germany and Malaysia reached "pass-through entities" that supplied users in Iran, and OFAC's release says screening for companies using "third-party vendors or distributors for product delivery, or who deliver services to customers who might provide them to employees or other users" is "especially important," with due diligence on distributors, resellers and agents "essential" ([OFAC: SAP SE, April 29, 2021](https://ofac.treasury.gov/media/97351/download)).

**Use the Consolidated Screening List.** The International Trade Administration's [Consolidated Screening List](https://www.trade.gov/consolidated-screening-list) combines 13 export screening lists from Commerce, State and Treasury, including OFAC's SDN List and BIS's Entity List, refreshes automatically every day at 5:00 AM Eastern, downloads as CSV, TSV or JSON, and has an API with fuzzy name search on ITA's [developer portal](https://developer.trade.gov/). It's free and covers both regimes in one call, which is why it's my default first screen. ITA's own caveat applies to every hit: a possible match calls for "additional due diligence," and before acting you check the Federal Register and the agency's official list. Commercial screening vendors add other countries' lists, adverse media and ownership data, and the vendor comparison is in [How the Platforms Do It](/books/banking-and-lending/sanctions-screening#how-the-platforms-do-it).

**Fuzzy matching and false positives.** Names get transliterated, reordered and misspelled, and the most common names on the lists are common names among your customers, so exact matching misses real hits and loose matching buries the reviewer. The working pattern is to normalize (case, diacritics, legal suffixes such as LLC and GmbH), score loosely on names, then clear or escalate on secondary identifiers: country, address, date of birth for people, registration numbers for companies. The tuning, with worked Jaro-Winkler and Soundex numbers, is in [Matching and Tuning](/books/banking-and-lending/sanctions-screening#matching-and-tuning), and the band between "clear" and "match" is the same machine as [Review Bands](/docs/building-blocks/record-linkage#review-bands). Two rules I keep: the threshold is a reviewed parameter with a record of why, not a constant in code, and a suppressed false positive carries the list entry version it was cleared against, so a change to that entry reopens it.

**Rescreen when the lists change.** A customer who was clean at signup can be designated next month, and the Framework's first screening root cause is software that never picked up the update. Store every list version you load (source, fetch time, hash, entry count) and record against each screening which version it used; on every new version, rescreen the whole base or at least the delta. "Was this customer on the list when we renewed them?" should be a query.

**When the screen is down.** A screening API outage is a degraded mode to design, not discover. My default: new signups and first payouts fail closed into a pending state, existing service carries on, and everything screened in degraded mode is rescreened when the service is back ([When the Scorer Is Down](/docs/building-blocks/risk-scoring#when-the-scorer-is-down)).

## Geo-Blocking and Its Limits

Name screening can't see a user in Tehran on a seat bought by a company in Dubai. Location controls can, partly, and OFAC has made clear it expects them.

### The Cases: IP Data You Already Had

Three settlements turned on IP address data the companies already collected:

- **BitGo (December 30, 2020, $98,830).** A wallet service processed 183 transactions totaling $9,127.79 for users who, "based on their IP addresses, were located in sanctioned jurisdictions." BitGo "tracked its users' IP addresses for security purposes related to account logins" but "did not use this IP address information for sanctions compliance purposes"; it had relied on each user's attestation of their country. Remediation included "IP address blocking, as well as email-related restrictions, for sanctioned jurisdictions" ([OFAC: BitGo, Inc.](https://ofac.treasury.gov/media/50266/download)).
- **SAP (April 29, 2021, $2,132,174, satisfied by larger DOJ and BIS payments).** Internal audits in 2006, 2007, 2010 and 2014 found SAP "did not screen customers' Internet Protocol (IP) addresses," and the 2014 audit recommended geolocation IP screening; SAP didn't implement it until 2015, and IP data later "confirmed that SAP software was being downloaded by users in Iran." OFAC said screening for companies providing software online, "including through cloud-based services, direct downloads, or other such means," will "generally include IP address identification and blocking capabilities" ([OFAC: SAP SE](https://ofac.treasury.gov/media/97351/download)).
- **Kraken (November 28, 2022, $362,158.70).** Kraken checked IP addresses at onboarding but "did not implement IP address blocking on transactional activity," and 826 transactions totaling about $1,680,577.10 appeared to come from Iran. OFAC's lesson: limiting such controls "only to the time of account opening, and not throughout the lifetime of the account or with respect to subsequent transactions," presents sanctions risk ([OFAC: Kraken](https://ofac.treasury.gov/media/929541/download)).

Two of the three were crypto businesses, but the reasoning isn't about crypto. If the location data is in your logs, OFAC treats you as having reason to know what it says.

### What to Check, and When

- **Signals.** IP geolocation at signup, at login and on sensitive actions (purchase, download, payout, admin changes); billing country and card-issuing country from the payment processor; the address entered at checkout ([Addresses & Geocoding](/docs/fundamentals/addresses)); phone number country where you have one. Any one in a sanctioned place is enough to stop and look.
- **Region, not just country.** Three of the five jurisdictions are regions of Ukraine. Country-level geolocation can't tell Kyiv from Sevastopol, so the check needs subdivision codes (ISO 3166-2: UA-43 Crimea, UA-40 Sevastopol, UA-14 Donetsk oblast, UA-09 Luhansk oblast, as Debian's [iso-codes](https://salsa.debian.org/iso-codes-team/iso-codes) data and Unicode's [CLDR subdivisions](https://github.com/unicode-org/cldr/blob/main/common/subdivisions/en.xml) both list them; ISO's own browsing platform shows the codes only after accepting its terms of use).<!-- source-gap: ua-subdivision-codes | secondary | ISO 3166-2 codes for Crimea, Sevastopol, Donetsk and Luhansk | closes with: ISO's Online Browsing Platform entry for UA, read directly | checked: 2026-12-14 | human: ISO's Online Browsing Platform needs its terms accepted --> The so-called DNR and LNR regions aren't the whole oblasts, so blocking the oblasts over-blocks; that is a choice for counsel, and an unknown subdivision on a Ukrainian IP is a decision you write down, not a default you inherit.
- **Through the account's life, not once.** Kraken's failure was a check at onboarding only. Run it on every session and on the actions that move value or software.
- **Downloads and updates.** Installers, update channels and package registries you run are exports and services; put the same check in front of them, not just the web app.
- **Record the decision.** Which signal, which value, which jurisdiction list version, and what happened, in the [decision record](/docs/building-blocks/risk-scoring#the-decision-record).

The check itself is small; the list it runs against is data:

```go tab="Go"
package geo

// Signal is one source's view of where a user is.
type Signal struct {
	Source      string // "ip", "billing", "card_issuer", "phone"
	Country     string // ISO 3166-1 alpha-2, e.g. "CU"
	Subdivision string // ISO 3166-2, e.g. "UA-43"; empty when unknown
}

// Jurisdictions is the blocked list, loaded from versioned data with its source.
type Jurisdictions struct {
	Version      string
	Countries    map[string]bool
	Subdivisions map[string]bool
}

// Check returns the signals that place the user in a blocked jurisdiction.
// Any hit stops the action; the hits and the list version go in the decision record.
func (j Jurisdictions) Check(signals []Signal) []Signal {
	var hits []Signal
	for _, s := range signals {
		if j.Countries[s.Country] || j.Subdivisions[s.Subdivision] {
			hits = append(hits, s)
		}
	}
	return hits
}
```

```rust tab="Rust"
use std::collections::HashSet;

/// One source's view of where a user is.
pub struct Signal {
    pub source: String,      // "ip", "billing", "card_issuer", "phone"
    pub country: String,     // ISO 3166-1 alpha-2, e.g. "CU"
    pub subdivision: String, // ISO 3166-2, e.g. "UA-43"; empty when unknown
}

/// The blocked list, loaded from versioned data with its source.
pub struct Jurisdictions {
    pub version: String,
    pub countries: HashSet<String>,
    pub subdivisions: HashSet<String>,
}

impl Jurisdictions {
    /// The signals that place the user in a blocked jurisdiction.
    /// Any hit stops the action; the hits and the list version go in the decision record.
    pub fn check<'a>(&self, signals: &'a [Signal]) -> Vec<&'a Signal> {
        signals
            .iter()
            .filter(|s| self.countries.contains(&s.country) || self.subdivisions.contains(&s.subdivision))
            .collect()
    }
}
```

### What It Can't Do

IP geolocation is an estimate of where a network says it is, not where a person is. A VPN, a proxy, Tor, a corporate network that exits in another country or a roaming mobile connection all put a user somewhere else, and geolocation databases are wrong at the edges. None of this makes the control optional; it makes it one signal among several. In practice:

- **Treat hosting and VPN exits as unknown, not clean.** Where your geolocation data flags anonymizing or data-center ranges, a login from one, on an account whose other signals point to a sanctioned place, is a review, not a pass.
- **Watch for the pattern, not the packet.** A billing address in one country with a steady stream of sessions from a sanctioned one, a device time zone that never matches the billing address: these are what "reason to know" is made of.
- **Put it in the contract.** Terms that prohibit use from sanctioned jurisdictions and by blocked persons, and that let you suspend for it, don't stop anyone, but they set expectations for resellers and give you a clean basis to act. BitGo's remediation included updating its end-user agreements.

## Export Controls on Software

### Classify What You Ship

Everything subject to the EAR either has an Export Control Classification Number (ECCN) on the Commerce Control List or is EAR99; the [EAR's structure](/books/logistics/export-compliance#the-export-administration-regulations) explains how ECCNs read. For most software the question is encryption, because almost all of it uses TLS. Category 5, Part 2 controls information security items, and **5D002** is software for them. The relief valve is the **mass market** note: items that meet it are "classified as ECCN 5A992 or 5D992 following self-classification or classification by BIS," and are "removed from 'EI' and 'NS' controls" ([15 CFR 740.17](https://www.law.cornell.edu/cfr/text/15/740.17)). Most SaaS clients, mobile apps and desktop apps that use standard cryptography for ordinary purposes end up there, by self-classification; the note's criteria are what you write down.

**License Exception ENC** (740.17) is how 5D002 items go out without individual licenses:

- **(b)(1)** covers most 5D002 software, by self-classification and a self-classification report.
- **(b)(2) and (b)(3)** cover the more sensitive items (network infrastructure, some source code, customized items, toolkits, "non-standard cryptography" and others), which need a classification request to BIS and, for most, a 30-day wait after it's registered in SNAP-R.

**The self-classification report** shrank in 2021. BIS's rule of March 29, 2021 said that "'mass market' encryption items that fall under Sec. 740.17(b)(1) no longer require classification by BIS or submission of a self-classification report" except for mass-market components and executable software, and estimated "a 60% reduction in encryption self-classification reports" ([86 FR 16482](https://www.govinfo.gov/content/pkg/FR-2021-03-29/html/2021-05481.htm)). The current text keeps the report for mass-market components and "executable software" classified 5A992 or 5D992, and for non-mass-market items that stay in 5A002, 5B002 or 5D002, due "no later than February 1 the following year" (740.17(e)(3)). So a typical mass-market application needs a written self-classification kept on file and no annual report; a product that stays in 5D002 under (b)(1) files one.

**Mass market isn't "anywhere."** Classification answers what the item is, not whether a given export is allowed. Part 746 still carries embargoes: for Cuba, a license is required for all items on the Commerce Control List and most EAR99 items ([15 CFR 746.1](https://www.law.cornell.edu/cfr/text/15/746.1)). The Entity List and the other end-user rules apply on top, which is the other half of the Consolidated Screening List.

### Open Source and Publicly Available Code

Published software is outside the EAR: 15 CFR 734.3(b)(3) excludes information and software that "are published, as described in § 734.7" ([15 CFR 734.3](https://www.law.cornell.edu/cfr/text/15/734.3)). Encryption has its own rule. Under [15 CFR 742.15(b)](https://www.law.cornell.edu/cfr/text/15/742.15), publicly available encryption source code classified 5D002 "is not subject to the EAR," even when a license fee or royalty applies to commercial use, subject to one notification: for code that "provides or performs 'non-standard cryptography,'" you email BIS and the ENC Encryption Request Coordinator (crypt@bis.doc.gov and enc@nsa.gov) the URL or a copy. Since the 2021 rule, code using standard cryptography needs no notification at all. The note to 734.3(b) extends the exclusion to publicly available object code "when the corresponding source code meets the criteria specified in § 742.15(b)."

For a company that publishes its SDKs or libraries openly, that means the public repository is generally outside the EAR, but the proprietary build you sell isn't, and a private repository shared with a foreign contractor is an export of whatever is in it. [Publishing Open Source](/docs/development/publishing-open-source) covers the rest of putting code out; [Open Source Licenses](/docs/compliance/open-source-licenses) covers the licenses.

## The EU and UK, at a Pointer Level

Selling into Europe adds two more sets of lists with their own reach. I treat them as additional lists and jurisdiction rules in the same screen, and leave the analysis to counsel in those countries.

- **European Union.** The Council adopts restrictive measures, at unanimity, and they're "binding on EU nationals or people located in the EU or doing business here"; member states' national authorities enforce them. The [EU Sanctions Map](https://sanctionsmap.eu/) lists every regime with its legal acts, and the [consolidated financial sanctions list](https://webgate.ec.europa.eu/fsd/fsf#!/files) is the machine-readable source for screening ([European Commission: Overview of sanctions](https://finance.ec.europa.eu/eu-and-world/sanctions-restrictive-measures/overview-sanctions-and-related-resources_en)). The legal text is what's in the Official Journal on [EUR-Lex](https://eur-lex.europa.eu/). EU subsidiaries, EU staff and EU-hosted services are where a US company meets them; the Russia software and AI service bans are in [What the Rules Require](/books/hosting-and-cloud/sanctions-and-bulletproof-hosts#what-the-rules-require).
- **United Kingdom.** Since 28 January 2026, the [UK Sanctions List](https://www.gov.uk/government/publications/the-uk-sanctions-list), published by the Foreign, Commonwealth & Development Office, is "the only source for all UK sanctions designations"; the OFSI Consolidated List closed that day and is no longer updated. A screen that still pulls the old OFSI file is screening against a frozen list. The Office of Financial Sanctions Implementation, part of HM Treasury, "helps ensure financial sanctions are properly understood, implemented and enforced in the United Kingdom" ([OFSI](https://www.gov.uk/government/organisations/office-of-financial-sanctions-implementation)).

## When Something Matches

Most hits are false. The ones that aren't have deadlines. OFAC's [Assessing OFAC Name Matches](https://ofac.treasury.gov/faqs/topic/1591) sets the review order, and a review screen should follow it:

1. **Hold, don't decide.** The account, order, payout or download goes to a pending state. Nothing is deleted, refunded or returned yet: for a real SDN match, property may have to be blocked, not given back.
2. **Is it OFAC's list?** A hit on another agency's or vendor's list follows that list's rules.
3. **Compare the details:** aliases, dates of birth, identification numbers, nationality and addresses against yours. Few matching details suggest a false hit; several suggest a real one. A location hit (an IP in a sanctioned region) goes straight to compliance, since there's no name to clear.
4. **Decide and act.** Block property of a blocked person; reject a prohibited transaction with no blockable interest; or clear it, recording why. OFAC "does not confirm potential matches or false positives"; the call is yours.
5. **Report within 10 business days** of blocking or rejecting; the report contents and the blocked-account mechanics are in [Blocking, Rejecting and Reporting](/books/banking-and-lending/sanctions-screening#blocking-rejecting-and-reporting).
6. **Look back.** A confirmed match or a location hit raises the question of what else went through: other accounts, earlier sessions, earlier downloads.

**Voluntary self-disclosure.** If the look-back finds past violations, disclosure is counsel's decision, but the systems decide how good the disclosure can be. OFAC defines a voluntary self-disclosure as a "self-initiated notification to OFAC" made before or at the same time OFAC or another agency discovers it; it moves a non-egregious case's base penalty from the applicable schedule amount to one-half of the transaction value, and an egregious case's from the statutory maximum to one-half of it ([Enforcement Guidelines](https://www.law.cornell.edu/cfr/text/31/appendix-A_to_part_501)). Kraken and SAP both self-disclosed. BIS has its own process: an initial notification to the Office of Export Enforcement as soon as possible, then a full narrative within 180 days; disclosure "is a mitigating factor," and a deliberate decision not to disclose a significant violation is an aggravating one ([15 CFR 764.5](https://www.law.cornell.edu/cfr/text/15/764.5)). Both depend on being able to say exactly what happened, which is what the records are for.

## Keeping Records

OFAC's retention period doubled recently. An interim final rule extended recordkeeping "from five to 10 years," effective March 12, 2025 ([89 FR 74832](https://www.federalregister.gov/api/v1/documents/2024-20674.json)), and 31 CFR 501.601 now requires records of transactions under OFAC's regulations to be available "for at least 10 years after the date of such transaction," and records of blocked property for as long as it's blocked and at least 10 years after it's unblocked. The EAR's period is five years from the latest of the export, any known reexport, or the end of the transaction (762.6). Retention schedules written before 2025 often still say five for both.

What to keep, per decision: the party data screened, the list versions, the match scores and the matcher configuration, the reviewer, the outcome and its reason, and for location checks the signals and the jurisdiction list version. For exports: the classification of each product and version, with its reasoning, and any ENC report or classification request. These belong in an append-only store ([Audit Trails](/docs/building-blocks/audit-trails)) on their own schedule in [Data Retention & Deletion](/docs/building-blocks/data-retention#retention-schedules-by-record-type), and they hold personal data, so the schedule is also the privacy answer for why you kept it ten years.

## My Default

For a US SaaS company selling internationally without a dedicated compliance team:

- **Screen every customer entity and every payee** against the Consolidated Screening List at onboarding, on change and on every list refresh, with a review queue and a recorded reason for every clear. Ask enterprise customers, resellers and large payees about ownership.
- **Block the comprehensively sanctioned jurisdictions** by IP, billing address and card country, at the region level for Ukraine, on every session and every download, not only at signup; treat anonymizing networks as unknown.
- **Classify every shipped artifact** (apps, CLIs, SDKs, on-premises builds) once per major version, write the 5D992 or 5D002 reasoning down, and diary the February 1 report if anything stays in 5D002.
- **Keep the jurisdiction list and screening thresholds in versioned data,** owned by a named person, rechecked against OFAC FAQ 10 and the UK and EU sources on a schedule.
- **Keep the records ten years.**
- **Get counsel** before the first enterprise deal in a high-risk region, the first reseller agreement, and the first real match.

## Checklist

| Obligation | Engineering practice |
| --- | --- |
| Don't deal with blocked persons | Name screening of customers, owners, payees and resellers against the Consolidated Screening List (plus EU and UK lists where you operate) |
| The 50 Percent Rule | Ownership questions for enterprise customers, resellers and large payees; owners screened too |
| Keep up with designations | Every list version stored with its hash and count; full or delta rescreen on each update; screening records the version used |
| Tune matching deliberately | Normalization, a documented threshold under change control, secondary identifiers to clear hits, suppressions tied to a list entry version |
| No services to sanctioned jurisdictions | IP, billing, card and phone country checks at signup, login, purchase, download and payout, with region-level checks for Ukraine |
| Use the location data you have | Security and analytics geolocation feeds the sanctions check; anonymizing networks treated as unknown |
| Indirect sales | Reseller due diligence and contract terms on end users; their customer lists screened where reported |
| Classify software exports | ECCN (5D992 or 5D002) per shipped artifact and version, with reasoning on file |
| ENC reporting | Self-classification report by February 1 where required; classification requests for (b)(2) and (b)(3) items |
| Publicly available encryption code | Confirm the code is published; notify BIS and the ENC Coordinator only for non-standard cryptography |
| Act on a match | Hold, review in OFAC's order, block or reject, report within 10 business days, look back |
| Self-disclosure readiness | A decision record good enough to reconstruct what happened, for whom, and against which list |
| Records | 10 years for OFAC, 5 for the EAR, append-only, on a schedule that names them |
| A program, not a feature | Named owner, risk assessment, training and periodic testing, per OFAC's Framework |

## References

**Specifications**

- [31 CFR 501.601](https://www.law.cornell.edu/cfr/text/31/501.601), OFAC recordkeeping: 10 years after the transaction, and 10 years after unblocking
- [31 CFR part 501, Appendix A: Economic Sanctions Enforcement Guidelines](https://www.law.cornell.edu/cfr/text/31/appendix-A_to_part_501), reason to know, the definition of voluntary self-disclosure and its effect on the base penalty
- [Federal Register: Reporting, Procedures and Penalties Regulations, 89 FR 74832 (September 13, 2024)](https://www.federalregister.gov/api/v1/documents/2024-20674.json), recordkeeping extended from five to 10 years, effective March 12, 2025
- [15 CFR 734.3](https://www.law.cornell.edu/cfr/text/15/734.3), published software outside the EAR in (b)(3), and publicly available encryption object code
- [15 CFR 740.17](https://www.law.cornell.edu/cfr/text/15/740.17), License Exception ENC: mass-market classification as 5A992 or 5D992, paragraphs (b)(1) to (b)(3), the 30-day wait and the February 1 self-classification report
- [15 CFR 742.15](https://www.law.cornell.edu/cfr/text/15/742.15), publicly available encryption source code and the notification for non-standard cryptography
- [15 CFR 746.1](https://www.law.cornell.edu/cfr/text/15/746.1), embargoes and special controls, including Cuba's license requirement for CCL and most EAR99 items
- [15 CFR 762.6](https://www.law.cornell.edu/cfr/text/15/762.6), EAR record retention of five years
- [15 CFR 764.5](https://www.law.cornell.edu/cfr/text/15/764.5), BIS voluntary self-disclosures: initial notification, the 180-day narrative and mitigation
- [Federal Register: Implementation of Wassenaar Arrangement 2019 Plenary Decisions; Elimination of Reporting Requirements for Certain Encryption Items, 86 FR 16482 (March 29, 2021)](https://www.govinfo.gov/content/pkg/FR-2021-03-29/html/2021-05481.htm), the end of self-classification reports for most mass-market items and of notification for standard-cryptography source code
- [Debian iso-codes](https://salsa.debian.org/iso-codes-team/iso-codes), the ISO 3166-2 subdivision codes as published data, including Ukraine's
- [Unicode CLDR: subdivision names](https://github.com/unicode-org/cldr/blob/main/common/subdivisions/en.xml), English names keyed by subdivision code (`ua43` Crimea, `ua40` Sevastopol)

**Reference**

- [OFAC: FAQ 10](https://ofac.treasury.gov/faqs/10), the jurisdictions under comprehensive sanctions as of October 26, 2026, and the note on Russia
- [OFAC: FAQ 65](https://ofac.treasury.gov/faqs/65), civil penalties based on strict liability
- [OFAC: FAQ 287](https://ofac.treasury.gov/faqs/287), Sanctions List Search not for automated systems, and the data files instead
- [OFAC: 50 Percent Rule FAQs](https://ofac.treasury.gov/faqs/topic/1521), aggregation and indirect ownership
- [OFAC: Assessing OFAC Name Matches](https://ofac.treasury.gov/faqs/topic/1591), the review steps, reporting within 10 business days, and no confirmation of matches by OFAC
- [OFAC: A Framework for OFAC Compliance Commitments (May 2019)](https://ofac.treasury.gov/media/16331/download?inline), the five essential components and the screening root causes
- [BIS: Advisory Opinion on grid and cloud computing (January 13, 2009)](https://www.bis.gov/media/1343), computational capacity not subject to the EAR; transmitted software and technical data are
- [International Trade Administration: Consolidated Screening List](https://www.trade.gov/consolidated-screening-list), the 13 lists, the daily 5:00 AM refresh, the downloads, the API with fuzzy name search and the due diligence caveat
- [International Trade Administration: Developer Portal](https://developer.trade.gov/), the Consolidated Screening List API
- [European Commission: Overview of sanctions and related resources](https://finance.ec.europa.eu/eu-and-world/sanctions-restrictive-measures/overview-sanctions-and-related-resources_en), adoption by the Council, who EU sanctions bind, national enforcement, the Sanctions Map and the consolidated list
- [EU Sanctions Map](https://sanctionsmap.eu/), every EU regime with its legal acts
- [EU consolidated financial sanctions list](https://webgate.ec.europa.eu/fsd/fsf#!/files), the machine-readable list
- [FCDO: The UK Sanctions List](https://www.gov.uk/government/publications/the-uk-sanctions-list), the single source of UK designations since 28 January 2026, its formats, and the closed OFSI Consolidated List
- [OFSI](https://www.gov.uk/government/organisations/office-of-financial-sanctions-implementation), the HM Treasury office for UK financial sanctions

**In practice**

- [OFAC: Settlement with BitGo, Inc. (December 30, 2020)](https://ofac.treasury.gov/media/50266/download), IP data collected for login security but not used for sanctions, and IP blocking as remediation
- [OFAC: Settlement with SAP SE (April 29, 2021)](https://ofac.treasury.gov/media/97351/download), downloads and cloud subscriptions reaching Iran, years of audit findings on IP screening, and the guidance for software sold online and through resellers
- [OFAC: Settlement with Payward, Inc. (Kraken) (November 28, 2022)](https://ofac.treasury.gov/media/929541/download), geolocation at onboarding only, and controls through the life of the account
