+++
title = "De-identification & Anonymization"
nav_title = "De-identification"
description = "Pseudonymous versus anonymous under GDPR and HIPAA, how quasi-identifiers re-identify people, and when to use keyed hashing, thresholds, DP or synthetic data."
category = "Data Platforms"
order = 1280
tags = ["data", "privacy", "de-identification", "anonymization", "differential-privacy", "gdpr", "hipaa"]
+++

"We anonymized it" is one of the most common sentences in data engineering and one of the least often true. Usually what happened is that names and emails were dropped or hashed, and the rest of the row (birth date, postcode, timestamps, a device model, a purchase history) was left alone. That data is still about people, often still identifiable, and still regulated.

This page is the vocabulary and the toolkit: what the law means by pseudonymous and anonymous, why removing direct identifiers isn't enough, and which technique fits which job. Classification, masking and access inside the warehouse are in [Data Governance & Access](/docs/data/data-governance); field-level handling in applications is in [Sensitive Data](/docs/security/sensitive-data); test environments are in [Test Data & Environments](/docs/quality/test-data).

I'm not a lawyer, and nothing here is legal advice. Whether a particular dataset is anonymous for a particular recipient is a legal judgment that depends on context; get counsel to sign off before you rely on it to share data or to take it out of a regulation's scope.

## The Vocabulary

Three terms get used interchangeably and mean different things.

**Pseudonymous** data has had direct identifiers replaced, so it can't be attributed to a person without additional information that is kept separately. GDPR Article 4(5) defines pseudonymisation as processing data so it "can no longer be attributed to a specific data subject" without that additional information, which must be kept separate and protected by technical and organisational measures ([GDPR Article 4](https://gdpr-info.eu/art-4-gdpr/)). It is a security measure, not an exit: Recital 26 says pseudonymised data that could be attributed to a person with additional information should be considered information on an identifiable person ([GDPR Recital 26](https://gdpr-info.eu/recitals/no-26/)).

**Anonymous** data doesn't relate to an identified or identifiable person, and the GDPR doesn't apply to it. Recital 26 sets the test: identifiability is judged by the means "reasonably likely to be used," taking account of objective factors such as the cost and time required and the technology available ([GDPR Recital 26](https://gdpr-info.eu/recitals/no-26/)). It's a risk test against realistic attackers, not a promise that re-identification is impossible.

**De-identified** is the US term, and under HIPAA it has a precise meaning: health information that meets one of the two methods in 45 CFR 164.514 is no longer protected health information ([HIPAA](/docs/compliance/hipaa#de-identification)).

### Who Holds the Key Matters

The European position moved in 2025 and 2026, and the movement is about perspective: whose ability to re-identify counts.

- **The CJEU's EDPS v SRB judgment** (C-413/23 P, 4 September 2025) held that pseudonymised data "must not be regarded as constituting, in all cases and for every person, personal data" (paragraph 86). Data passed to a recipient who can't re-identify it may not be personal data for that recipient, but only if the technical and organisational measures are "actually put in place" and in fact prevent attribution, including by cross-checking against other data (paragraphs 75 and 77). If the recipient does have means reasonably likely to identify people, the data is personal for the transfer and everything after it (paragraph 85). And for the sender's duty to inform people, identifiability is assessed from the controller's side at the time of collection, before any transfer (paragraph 111) ([CJEU: C-413/23 P judgment](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62023CJ0413)). The case arose under Regulation 2018/1725, which binds EU institutions, but the Court said its definition of personal data is interpreted the same way as the GDPR's (paragraph 52). It set aside the General Court's ruling and sent the case back to it ([Official Journal notice](https://eur-lex.europa.eu/eli/C/2025/5551/oj/eng)).
- **The EDPB's pseudonymisation guidelines** (Guidelines 01/2025) were adopted for consultation in January 2025, with feedback open until 14 March 2025 ([EDPB: Guidelines 01/2025 on Pseudonymisation](https://www.edpb.europa.eu/our-work-tools/documents/public-consultations/2025/guidelines-012025-pseudonymisation_en)). The consultation page still lists only the version 1 draft; I haven't found a final version. Their core points (pseudonymised data stays personal data, the "pseudonymisation domain," and why an unkeyed hash fails) are summarized in [Pseudonymous Is Not Anonymous](/docs/telemetry/consent-and-privacy#pseudonymous-is-not-anonymous). <!-- source-gap: edpb-pseudonymisation-final | status | EDPB Guidelines 01/2025 on pseudonymisation have no final version; the consultation page lists only v1 | closes with: a final version of Guidelines 01/2025 published on edpb.europa.eu | checked: 2026-12-10 -->
- **The EDPB's anonymisation guidelines** (Guidelines 02/2026) were adopted on 7 July 2026 and take the SRB judgment into account. They say whether data is anonymous may vary from one entity to another, judged from that entity's perspective, and offer three tests that data passes to count as anonymous: no record isolation, no linkage and no inference. If any fails, more analysis is needed. They were open for consultation until 30 October 2026 ([EDPB: July 2026 plenary](https://www.edpb.europa.eu/news/edpb-sheds-light-on-anonymisation-and-web-scraping-for-generative-ai-and-adopts-final-version_en)); as of this writing the final version isn't out. <!-- source-gap: edpb-anonymisation-final | status | EDPB Guidelines 02/2026 on anonymisation are a consultation draft (consultation closed 30 October 2026) | closes with: a final version of Guidelines 02/2026 published on edpb.europa.eu | checked: 2026-12-10 -->

The UK ICO's guidance, final since 28 March 2025, makes the same contextual point: information can be personal in one party's hands and "anonymous in the hands of other parties," and the test is whether a "motivated intruder" could identify someone ([ICO: How do we ensure anonymisation is effective?](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/how-do-we-ensure-anonymisation-is-effective/), [ICO: About this guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/about-this-guidance/)).

What this means for engineering: the relative view helps the recipient, not you. Your own pseudonymised warehouse is personal data, because you hold the key. A share can be anonymous for a partner only if what you send, combined with what the partner could reasonably get, doesn't identify anyone, and you have to be able to show why.

### HIPAA's Two Methods

45 CFR 164.514(b) gives two routes ([45 CFR 164.514](https://www.govinfo.gov/content/pkg/CFR-2024-title45-vol2/xml/CFR-2024-title45-vol2-sec164-514.xml)):

- **Safe Harbor** removes 18 kinds of identifiers of the individual and their relatives, employers and household members: names, geography smaller than a state (the first three ZIP digits may stay only where that area contains more than 20,000 people), all date elements except the year, ages over 89 (collapsed into "90 or older"), contact numbers and addresses, record and account numbers, device and vehicle identifiers, biometrics, full-face photos, and "any other unique identifying number, characteristic, or code." The covered entity must also have no actual knowledge that what remains could identify someone.
- **Expert Determination** has a qualified person apply statistical and scientific methods, conclude that "the risk is very small" that an anticipated recipient could identify someone using the information alone or with other reasonably available information, and document "the methods and results of the analysis."

A re-identification code is allowed under 164.514(c) if it "is not derived from or related to information about the individual" and the mechanism isn't disclosed, which is why a plain hash of a medical record number doesn't qualify under Safe Harbor. How health data platforms apply both methods, tokenized linkage across sources and expiring determinations included, is in [De-identification, Research & Data Use](/books/health-tech/de-identification-and-data-use).

## Why Removing Names Isn't Enough

**Quasi-identifiers** are attributes that aren't identifying alone and are together: birth date, sex, postcode, job title, the time of an event. Latanya Sweeney estimated from 1990 US Census data that 87% of the US population (216 million of 248 million) was likely unique on just five-digit ZIP code, sex and full date of birth ([Data Privacy Lab: Simple Demographics Often Identify People Uniquely](https://dataprivacylab.org/projects/identifiability/index.html)). A row with those three columns and no name is, for most people, a row with a name.

The attack is **linkage**: join the "anonymous" dataset to one that has names and the same quasi-identifiers (a voter roll, a breach dump, a public profile, a partner's customer list) and the names come back. The ICO's guidance names the three ways it happens: **singling out** one person's records, **linkability** of records about the same person across datasets, and **inference** of new facts about someone ([ICO](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/how-do-we-ensure-anonymisation-is-effective/)). The EDPB's three draft tests map onto the same three.

Some data barely has quasi-identifiers because the whole record is one. Location traces, timestamped event streams, purchase baskets and free text are high-dimensional: each person's pattern is distinctive, so no amount of column removal makes a row-level release anonymous. For those, the answer is aggregation or noise, not masking.

## Techniques and When Each Fits

| Technique | What it does | Fits | Leaves you with |
| --- | --- | --- | --- |
| Removal and generalization | Drop direct identifiers; coarsen quasi-identifiers (birth year, region, age band) | Every pipeline, as the first step | Personal data, less of it |
| Tokenization or keyed hashing | Replace identifiers with stable tokens; the key or vault stays elsewhere | Joins in analytics, linking across sources | Pseudonymous, personal data |
| k-anonymity | Generalize and suppress until every record matches at least k-1 others on the quasi-identifiers | Low-dimensional microdata releases | Reduced singling-out risk, weak against inference |
| Aggregation thresholds | Publish counts and sums only for groups of at least N people | Dashboards, reports, partner shares | Often anonymous; vulnerable to differencing |
| Differential privacy | Add calibrated noise to results, with a measured privacy loss | Public statistics, repeated queries, external sharing | A provable bound on what any one person changes |
| Synthetic data | Generate records from a model of the real data | Tests, demos, prototyping | Not automatically anonymous |

### Removal and Generalization

Always the first step and never the last. Drop what the purpose doesn't need ([Privacy by Design](/docs/compliance/gdpr#privacy-by-design-and-by-default)), then coarsen what it does: year instead of date, region instead of postcode, a band instead of an exact income, a day instead of a timestamp. Free text gets dropped or scanned, because people write names, phone numbers and diagnoses into notes fields. What's left is still personal data, but there is less of it to protect and less to link.

### Tokenization and Keyed Hashing

For analytics, you usually need to count distinct people and join their events without knowing who they are. A **token** from a vault (a random value mapped to the identifier in a separate store) or a **keyed hash** (HMAC with a secret key) gives a stable join key that can't be reversed without the vault or the key.

A plain hash doesn't do this. SHA-256 of an email is deterministic and public: anyone with a list of emails (a marketing list, a breach dump) hashes them all and matches. Phone numbers, dates of birth and national ID numbers are worse, because the whole space of possible values is small enough to hash exhaustively. A keyed hash fixes that only as long as the key stays out of the attacker's reach, which is the point of holding it outside the warehouse.

```go tab="Go"
// Pseudonym returns a stable join key for an email address. The key comes
// from a secrets manager the warehouse can't read.
func Pseudonym(key []byte, email string) string {
	mac := hmac.New(sha256.New, key)
	mac.Write([]byte(strings.ToLower(strings.TrimSpace(email))))
	return hex.EncodeToString(mac.Sum(nil))
}
```

```rust tab="Rust"
/// Returns a stable join key for an email address. The key comes
/// from a secrets manager the warehouse can't read.
pub fn pseudonym(key: &[u8], email: &str) -> String {
    let mut mac = Hmac::<Sha256>::new_from_slice(key).expect("HMAC takes any key length");
    mac.update(email.trim().to_lowercase().as_bytes());
    hex::encode(mac.finalize().into_bytes())
}
```

Normalize before hashing, or the same person gets two tokens. Use a different key per domain (analytics, a given partner) so tokens can't be joined across them without permission. And remember what the output is: pseudonymous data, still personal, still subject to erasure ([Data Governance](/docs/data/data-governance#access-control) covers hash masking at query time).

### k-anonymity

Sweeney's k-anonymity requires that each person's information "cannot be distinguished from at least k-1 individuals" in the release ([Data Privacy Lab: k-anonymity](https://dataprivacylab.org/dataprivacy/projects/kanonymity/index.html)), achieved by generalizing and suppressing quasi-identifiers until every combination appears at least k times. It's a useful check on any table you're about to release: count the rows per quasi-identifier combination and look at the smallest groups.

Its limits are the reason it isn't the answer by itself. The ICO notes it is "susceptible to certain types of inference attacks" and "weak for data with large numbers of variables" ([ICO](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/how-do-we-ensure-anonymisation-is-effective/)). If all k people in a group share the same diagnosis, the group hides who they are and reveals what they have. It also depends on guessing correctly which columns an attacker can link on, and on a single release: two k-anonymous releases of overlapping data can be combined.

### Aggregation Thresholds

Publishing only aggregates, and suppressing any group smaller than a minimum, is the workhorse of safe sharing. Clean rooms build it in: AWS Clean Rooms lets a data provider require that every result row has at least N distinct data subjects, with N between 2 and 100,000, and rejects queries that don't aggregate ([AWS Clean Rooms: Minimum aggregation thresholds](https://docs.aws.amazon.com/clean-rooms/latest/userguide/custom-min-agg-thresholds.html)). How advertisers use them is in [Data Clean Rooms](/books/advertising/data-clean-rooms).

Thresholds have a known hole: **differencing**. The count for "all customers in the region" minus the count for "all customers in the region except those over 70" is the count for one small group, even when both published numbers were large. Defend with fixed, pre-defined cuts rather than ad hoc queries, suppression of complementary cells so a suppressed one can't be computed from totals, and rounding. When queries are open-ended, use differential privacy.

### Differential Privacy

Differential privacy changes the question from "is this record hidden?" to "how much can any one person's presence change the answer?" A differentially private analysis gives output that is "roughly the same, whether or not you contribute your data" ([NIST: Differential Privacy for Privacy-Preserving Data Analysis](https://www.nist.gov/blogs/cybersecurity-insights/differential-privacy-privacy-preserving-data-analysis-introduction-our)), achieved by adding carefully calibrated random noise.

**Epsilon** (ε) is the dial. In plain words, it bounds how much more likely any result becomes because one particular person is in the data. NIST: "The lower the value of the ε parameter, the more indistinguishable the results," which means stronger privacy and noisier answers. It's also a **budget**: every query spends some, and the total across all releases is what protects people, so a system has to track it. NIST notes researchers have recommended values around 1 and that real deployments have used much larger ones; the 2020 US Census redistricting data was planned at a total ε of 19.61 ([NIST: Differential privacy, future work and open challenges](https://www.nist.gov/blogs/cybersecurity-insights/differential-privacy-future-work-open-challenges)). The same post points out the less visible parameter, the **unit of privacy**: whether the guarantee covers one event, one person-day or everything about a person. A small ε over one event protects much less than it sounds. NIST's [SP 800-226](https://csrc.nist.gov/pubs/sp/800/226/final) (March 2025) is the practitioner's guide to evaluating these claims and their "privacy hazards."

Don't write the mechanisms yourself; floating-point noise and budget accounting are easy to get subtly wrong. Use a maintained library:

- **OpenDP**, a Harvard-hosted community project, is "implemented in Rust, with bindings for easy use from Python and R" ([OpenDP on GitHub](https://github.com/opendp/opendp)).
- **Google's differential privacy libraries** provide building blocks in C++, Go and Java, Privacy on Beam ("an end-to-end differential privacy framework for Go built on top of Apache Beam"), an accounting library for the privacy budget and a CLI for differentially private SQL ([google/differential-privacy](https://github.com/google/differential-privacy)).
- **Warehouses and clean rooms** increasingly offer it as a policy on a table, with budgets per user or group (see [Data Clean Rooms](/books/advertising/data-clean-rooms)).

The Census is also the cautionary example on adoption. The Bureau moved to differential privacy for 2020 after its own simulated attack on 2010 data: "We perfectly reconstruct 2010 Census records for 97 million people" ([Census: Disclosure avoidance and differential privacy](https://www.census.gov/programs-surveys/decennial-census/decade/2020/planning-management/process/disclosure-avoidance/differential-privacy.html)). Then in June 2026 a Commerce Department order (DAO 216-26) barred noise infusion in new Census Bureau statistical products, leaving coarsening and, as a last resort, suppression; already-published products such as the 2020 Census stay available ([Census: Understanding the New Disclosure Avoidance Policy](https://www.census.gov/newsroom/blogs/director/2026/08/understanding-the-new-disclosure-avoidance-policy.html)). Noise costs accuracy, and accuracy has constituencies; decide the budget and explain it before release, not after someone complains about a number.

### Synthetic Data

Synthetic records generated from a model of real data are excellent for tests and demos, and they aren't automatically anonymous. Building the generator means processing real personal data, and a generator that learned the real data too well reproduces it: the ICO's AI guidance warns that with an unusual individual in the source, "it may be possible to infer that the individual was in the real dataset by analysing the synthetic dataset" ([ICO: Security and data minimisation in AI](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/artificial-intelligence/guidance-on-ai-and-data-protection/how-should-we-assess-security-and-data-minimisation-in-ai/)). The more realistic the output, the more it can leak.

If synthetic data derived from personal data leaves the domain, train the generator with differential privacy and test the output with attack-based tools; the ICO points to Anonymeter, which evaluates "the risk of singling out and linkability" ([ICO](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/how-do-we-ensure-anonymisation-is-effective/)). For test environments, data generated from factories with no production input at all is simpler and safer ([Test Data](/docs/quality/test-data#synthetic-data-not-production-copies)).

## My Defaults

- **Analytics: pseudonymize at ingestion, with keys held outside the warehouse.** Identifiers are replaced by tokens or keyed hashes in the pipeline before data lands; the key lives in a secrets manager or KMS the warehouse and its users can't read, and the identity mapping lives in one restricted table. The warehouse is still personal data and is governed as such ([Data Governance](/docs/data/data-governance#classifying-personal-data)), but a leak exposes random IDs, and erasure touches few places.
- **Sharing outside: aggregates with minimum cell sizes, or differential privacy.** Partners, vendors, researchers and the public get counts and sums over groups above a threshold, through pre-defined cuts, with complementary suppression. Where they need to run their own queries or the release repeats, I use a DP library with a recorded budget. Row-level data leaves only under a contract that treats it as personal data.
- **Treat "anonymized" claims skeptically,** including your own and especially a vendor's. Ask what was removed, what quasi-identifiers remain, who could link it, and whether anyone tried. If the answer is "we hashed the emails," it's pseudonymous.
- **Test data is synthetic,** per [Test Data](/docs/quality/test-data#synthetic-data-not-production-copies), not a masked production copy.
- **Health data follows HIPAA's methods** when HIPAA applies, documented per release ([De-identification, Research & Data Use](/books/health-tech/de-identification-and-data-use)).

## Checklist

- Is every dataset labeled as personal, pseudonymous or anonymous, and does anything labeled anonymous have a written reason?
- Are direct identifiers dropped or tokenized in the pipeline, before data lands in the warehouse?
- Are pseudonyms keyed (HMAC or vault tokens), with the key outside the warehouse and a separate key per sharing domain?
- Are quasi-identifiers (dates, postcodes, ages, timestamps) generalized to what the purpose needs, and free text removed or scanned?
- Do external shares use aggregates with a minimum group size and complementary suppression, or a DP library with a tracked budget?
- Is the unit of privacy for any DP release a person, not an event?
- Is synthetic data derived from personal data tested for singling out and linkage before it leaves the domain?
- For HIPAA data, is the method (Safe Harbor or Expert Determination) recorded per release, with no re-identification codes derived from identifiers?
- Has counsel reviewed any claim that a dataset is outside GDPR or HIPAA scope?

## References

**Specifications**

- [GDPR-Info: Recital 26](https://gdpr-info.eu/recitals/no-26/), pseudonymised data as personal data, the means-reasonably-likely test and anonymous information outside scope
- [GDPR-Info: Article 4](https://gdpr-info.eu/art-4-gdpr/), the definition of pseudonymisation in Article 4(5)
- [CJEU: Judgment in C-413/23 P, EDPS v SRB (EUR-Lex)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62023CJ0413), pseudonymised data not personal for every person, conditions for the recipient's perspective, and the controller's duty assessed at collection
- [Official Journal: C-413/23 P operative part](https://eur-lex.europa.eu/eli/C/2025/5551/oj/eng), the General Court's ruling set aside and the case referred back
- [EDPB: Guidelines 01/2025 on Pseudonymisation](https://www.edpb.europa.eu/our-work-tools/documents/public-consultations/2025/guidelines-012025-pseudonymisation_en), the consultation draft and its feedback period
- [EDPB: Anonymisation guidelines adopted for consultation (July 2026)](https://www.edpb.europa.eu/news/edpb-sheds-light-on-anonymisation-and-web-scraping-for-generative-ai-and-adopts-final-version_en), Guidelines 02/2026, entity-relative anonymity, the three tests and the consultation deadline
- [45 CFR 164.514 (govinfo)](https://www.govinfo.gov/content/pkg/CFR-2024-title45-vol2/xml/CFR-2024-title45-vol2-sec164-514.xml), Safe Harbor's identifiers, Expert Determination and re-identification codes

**Reference**

- [ICO: How do we ensure anonymisation is effective?](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/how-do-we-ensure-anonymisation-is-effective/), the motivated intruder, singling out, linkability, inference, k-anonymity's limits and Anonymeter
- [ICO: About this guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/about-this-guidance/), the anonymisation and pseudonymisation guidance and its 28 March 2025 publication
- [ICO: How should we assess security and data minimisation in AI?](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/artificial-intelligence/guidance-on-ai-and-data-protection/how-should-we-assess-security-and-data-minimisation-in-ai/), synthetic data inferring an individual's presence, membership inference and model inversion
- [Data Privacy Lab: Simple Demographics Often Identify People Uniquely](https://dataprivacylab.org/projects/identifiability/index.html), the 87% uniqueness estimate on ZIP code, sex and date of birth from 1990 Census data
- [Data Privacy Lab: k-anonymity](https://dataprivacylab.org/dataprivacy/projects/kanonymity/index.html), the definition and the 2002 paper
- [NIST: Differential Privacy for Privacy-Preserving Data Analysis](https://www.nist.gov/blogs/cybersecurity-insights/differential-privacy-privacy-preserving-data-analysis-introduction-our), the plain-language definition and epsilon
- [NIST: Differential privacy, future work and open challenges](https://www.nist.gov/blogs/cybersecurity-insights/differential-privacy-future-work-open-challenges), recommended and deployed epsilon values and the unit of privacy
- [NIST SP 800-226: Guidelines for Evaluating Differential Privacy Guarantees](https://csrc.nist.gov/pubs/sp/800/226/final), the differential privacy pyramid and privacy hazards
- [OpenDP on GitHub](https://github.com/opendp/opendp), a Rust core with Python and R bindings
- [google/differential-privacy](https://github.com/google/differential-privacy), building-block libraries, Privacy on Beam, accounting and DP SQL
- [AWS Clean Rooms: Minimum aggregation thresholds](https://docs.aws.amazon.com/clean-rooms/latest/userguide/custom-min-agg-thresholds.html), minimum distinct data subjects per result row, from 2 to 100,000

**In practice**

- [Census Bureau: Disclosure avoidance and differential privacy](https://www.census.gov/programs-surveys/decennial-census/decade/2020/planning-management/process/disclosure-avoidance/differential-privacy.html), the 2020 move to differential privacy and the 2010 reconstruction research
- [Census Bureau: Understanding the New Disclosure Avoidance Policy (August 2026)](https://www.census.gov/newsroom/blogs/director/2026/08/understanding-the-new-disclosure-avoidance-policy.html), DAO 216-26's ban on noise infusion in new products, with coarsening and suppression remaining
