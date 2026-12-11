+++
title = "US State Privacy Laws"
nav_title = "US State Privacy"
description = "The US state privacy patchwork: which laws apply when, the common shape, opt-out signals, teen rules, California's new duties and health data laws."
category = "Compliance"
order = 910
tags = ["compliance", "privacy", "ccpa", "state-law", "gpc", "health-data"]
+++

The United States has no comprehensive federal privacy law. In its place is a patchwork: as of December 10, 2026, nineteen states have comprehensive consumer privacy laws in force, three more take effect in 2027, a fourth in 2028, and a separate set of consumer health data laws sits on top. The laws were written from a handful of templates, so they agree on most things and disagree on exactly the details that change code: who is covered, whether sensitive data needs consent, which opt-out signals must be honored, how teenagers are treated, and how long you get to fix a violation before you're sued.

This chapter covers the landscape, the common shape, the differences that matter for engineering, California's newer rules, and health data laws. California basics (the CCPA, the CPRA amendments, the rights it grants) are in [GDPR & Privacy](/docs/compliance/gdpr); honoring Global Privacy Control in a telemetry pipeline is [Consent & Privacy](/docs/telemetry/consent-and-privacy); children under 13 and age assurance are [Children's Privacy & Age Assurance](/docs/compliance/childrens-privacy). For an ad system's view of the same laws, see [US State Privacy Law for Advertising](/books/advertising/us-state-privacy-law).

I'm not a lawyer, and this describes how the laws shape a system. It isn't legal advice; which laws reach you depends on where your users are, what you collect and what you do with it, which is a question for counsel. Dates and thresholds change every legislative session, which is the strongest argument for keeping them as data rather than code.

## The Landscape

Comprehensive laws in force as of December 10, 2026:

| State | Law | In force from |
| --- | --- | --- |
| California | California Consumer Privacy Act (CCPA), amended by the CPRA | January 1, 2020; CPRA amendments January 1, 2023 |
| Virginia | Consumer Data Protection Act, Va. Code 59.1-575 et seq. | January 1, 2023 |
| Colorado | Colorado Privacy Act, C.R.S. 6-1-1301 et seq. | July 1, 2023 |
| Connecticut | Connecticut Data Privacy Act, Conn. Gen. Stat. 42-515 et seq. | July 1, 2023 |
| Utah | Utah Consumer Privacy Act, Utah Code 13-61 | December 31, 2023 |
| Texas | Data Privacy and Security Act, Bus. & Com. Code ch. 541 | July 1, 2024 |
| Oregon | Oregon Consumer Privacy Act, ORS 646A.570 et seq. | July 1, 2024; 501(c)(3) nonprofits July 1, 2025 |
| Montana | Consumer Data Privacy Act, MCA 30-14-2801 et seq. | October 1, 2024 |
| Iowa | Iowa Code ch. 715D | January 1, 2025 |
| Delaware | Personal Data Privacy Act, 6 Del. C. ch. 12D | January 1, 2025 |
| Nebraska | Data Privacy Act, Neb. Rev. Stat. 87-1101 et seq. | January 1, 2025 |
| New Hampshire | RSA 507-H | January 1, 2025 |
| New Jersey | P.L.2023, c.266 | January 15, 2025 (the 365th day after its January 16, 2024 approval) |
| Tennessee | Information Protection Act, Tenn. Code 47-18-3201 et seq. | July 1, 2025 |
| Minnesota | Consumer Data Privacy Act, Minn. Stat. 325M.10 to 325M.21 | July 31, 2025; postsecondary institutions July 31, 2029 |
| Maryland | Online Data Privacy Act, Com. Law 14-4701 et seq. | October 1, 2025 |
| Indiana | Consumer Data Protection Act, Ind. Code 24-15 | January 1, 2026 |
| Kentucky | Consumer Data Protection Act, KRS 367.3611 et seq. | January 1, 2026 |
| Rhode Island | Data Transparency and Privacy Protection Act, R.I. Gen. Laws 6-48.1 | January 1, 2026 |

Enacted and taking effect later:

| State | Law | Takes effect |
| --- | --- | --- |
| Oklahoma | SB 546 (2026), approved March 20, 2026 | January 1, 2027 |
| Louisiana | SB 386 (2026), Act 502, signed May 29, 2026 | January 1, 2027 |
| Alabama | HB 351 (2026), Personal Data Protection Act | May 1, 2027 |
| Vermont | S.71 (2026), Act 145, signed June 16, 2026 | January 1, 2028 |

Alabama's enrolled text fixes the May 1, 2027 date; the governor's signing date and act number I could only find in secondary sources. <!-- source-gap: alabama-hb351-signing | secondary | Alabama HB 351 signed by the governor in April 2026 (act number and date) | closes with: the Alabama Legislature's bill status page or the Secretary of State's act record | checked: 2026-12-10 -->

Two narrower laws are often counted alongside these. **Florida's** Digital Bill of Rights (Fla. Stat. 501.701 et seq., in force July 1, 2024) reaches only controllers with more than $1 billion in global revenue that also run a smart speaker service, an app store with at least 250,000 apps, or make at least half their revenue from online ads, though its consent rule for selling sensitive data applies more widely. **Nevada** has an online privacy notice and sale opt-out law (NRS 603A) and a consumer health data law, covered below. Other states keep trying: Massachusetts and Pennsylvania both had comprehensive bills move in 2026 without enactment as of this writing.

Amendments are continuous. In 2026 alone, New Jersey banned the sale of sensitive data, New Hampshire barred selling a child's data from January 1, 2027, Kentucky added consent for smart TV content recognition data from July 1, 2027, and Utah extended coverage to motor vehicle makers from January 1, 2027. A table that's right today is wrong next July.

## The Common Shape

Almost every state law after California follows the Virginia and Connecticut template, so the core is close to uniform. Virginia's text is representative:

- **Rights.** Access, correction, deletion, a portable copy, and opt-outs of "targeted advertising," "the sale of personal data," and profiling that produces legal or similarly significant effects. The controller responds within 45 days, extendable once by 45 more with notice, and must run an appeal process for refusals, answered within 60 days, that points the consumer to the attorney general if denied.
- **Sensitive data.** Most states require opt-in consent to process it (racial or ethnic origin, religion, health diagnosis, sexual orientation, citizenship or immigration status, genetic or biometric data, precise geolocation, and a known child's data, in Virginia's list).
- **Data protection assessments.** Documented assessments before targeted advertising, selling data, high-risk profiling, processing sensitive data, or anything else with a heightened risk of harm. Regulators can ask for them in an investigation.
- **Processor contracts.** A written contract with each processor setting instructions, the data and duration, confidentiality, deletion or return at the end, cooperation with assessments, and flow-down to subprocessors. If you already sign GDPR data processing agreements, these are the same idea ([GDPR & Privacy](/docs/compliance/gdpr)).
- **Enforcement by the attorney general,** with civil penalties (up to $7,500 per violation in Virginia) and **no private right of action.** California is the exception that proves the rule: consumers can sue only over breaches of unencrypted personal information caused by a failure to keep reasonable security; everything else is the Attorney General or the California Privacy Protection Agency (CPPA).

The exemptions follow a pattern too. Virginia exempts whole entities (HIPAA covered entities and business associates, GLBA financial institutions, nonprofits, higher education) and, separately, data (protected health information, FCRA-regulated consumer reports, FERPA records); other states draw the lines in different places, Oregon and Delaware for instance covering nonprofits. Check the carve-out precisely; "the data is exempt" and "the company is exempt" lead to very different systems.

## Build to the Strictest Common Denominator

The per-state differences tempt teams into per-state logic: a resolver that looks up the user's state and branches. I'd avoid it. Location is unreliable (VPNs, travel, users who move), the rules change every session, and a branch per state is a branch per state to test. **My default: one behavior everywhere in the US, set to the strictest rule that applies to you, with state data only where a rule genuinely can't be generalized.** In practice that means:

- Honor GPC and other opt-out preference signals for every US visitor, as an opt-out of sale, sharing and targeted advertising.
- Treat sensitive data as opt-in everywhere, and don't sell it at all.
- Treat anyone you know or should know is under 18 as out of targeted advertising and data sales by default.
- Run data protection assessments for the activities that trigger them anywhere, and keep them current.
- Give every user the same rights, regardless of state; it's cheaper than verifying residency.

What's left as data is what can't be flattened: thresholds (whether you're covered at all), effective dates, cure periods, and the regulator to notify. The table below is the subset that changes engineering.

| Difference | The range | Strictest case to build to |
| --- | --- | --- |
| **Who is covered** | Most: 100,000 consumers, or 25,000 plus a revenue share from selling data (Virginia, Kentucky, Iowa, Oklahoma). Lower: 35,000 in Maryland, New Hampshire and Rhode Island; Montana 25,000 since 2025; Delaware 10,000 from January 1, 2027; Vermont 35,000, or 3,000 if processing their sensitive data, from 2028. Connecticut from July 1, 2026: 35,000, **or any** sensitive data processing, **or any** sale. Texas and Nebraska: no count, every business that isn't an SBA small business, and even small businesses need consent to sell sensitive data. California: revenue over $26,625,000 (2025 to 2026; $28,488,750 from January 1, 2027), or buying, selling or sharing data of 100,000 consumers or households, or half of revenue from selling or sharing | Assume you're covered; thresholds measure residents, which you rarely know precisely |
| **Sensitive data** | Opt-in consent in most states. Notice and opt-out in Utah and Iowa. California: a right to limit its use. Maryland: collect only when "strictly necessary" for the requested service, and never sell it. New Jersey: sale banned by a 2026 amendment (P.L.2026, c.25) | Opt-in, minimal collection, no sale |
| **Opt-out preference signals** | Required in 12 states today, with more coming; not required in Virginia, Utah, Iowa, Tennessee, Kentucky, Rhode Island, Oklahoma or Alabama (see below) | Honor GPC for everyone |
| **Teens** | From none beyond COPPA (Virginia, Utah, Texas, Kentucky) to a flat ban on targeted ads and sale for under-18s (Maryland, Connecticut from July 1, 2026) (see below) | No targeted ads or sale for known minors under 18 |
| **Cure period** | 30 days with no sunset in Virginia, Utah, Texas, Nebraska and Kentucky; 60 in Tennessee; 90 in Iowa; ended in Colorado (January 1, 2025), Minnesota (January 31, 2026) and Oregon (January 1, 2026); discretionary in Connecticut, Delaware and New Hampshire; none in Rhode Island; discretionary for the CPPA in California | Don't plan on one; fix fast anyway |

### Opt-Out Preference Signals

A universal opt-out mechanism is a signal a browser or device sends on the user's behalf, in practice **Global Privacy Control** (`Sec-GPC: 1` and `navigator.globalPrivacyControl`). The states that require controllers to honor one, and from when:

| From | States |
| --- | --- |
| Since the regulations (California's AG: "must be honored") | California |
| July 1, 2024 | Colorado |
| January 1, 2025 | Connecticut, Montana, New Hampshire; Texas and Nebraska (framed as an authorized agent using "an Internet browser setting or extension, or a global setting on an electronic device") |
| About July 15, 2025 (six months after its effective date) | New Jersey |
| July 31, 2025 | Minnesota |
| October 1, 2025 | Maryland |
| January 1, 2026 | Oregon, Delaware |
| January 1, 2027 | Louisiana, qualified: honored "if the controller is able to verify" the agent |
| January 1, 2028 | Vermont |

Alabama's law contains a clause about what happens when a signal conflicts with a loyalty program, but nothing that requires honoring the signal in the first place; Indiana's attorney general lists no signal duty in its guide to the law.

On the browser side, California's **AB 566, the Opt Me Out Act**, signed October 8, 2025, "requires browsers operating in California to offer easy-to-use opt-out preference signals," taking effect in January 2027, by the CPPA's announcement. Until now GPC came mostly from privacy-focused browsers and extensions; from 2027 mainstream browsers must offer the setting, so the share of traffic carrying the signal will grow, and any gap in honoring it grows with it. How to read the signal at the edge and apply it to pseudonymous profiles and the linked account is in [Consent & Privacy](/docs/telemetry/consent-and-privacy); carrying it through an ad chain is [GPP, GPC & US Opt-Outs](/books/advertising/gpp-gpc-and-us-opt-outs).

### Teens

COPPA covers children under 13 ([Children's Privacy & Age Assurance](/docs/compliance/childrens-privacy)). The state laws add rules for teenagers, and they diverge more than anything else:

| State | Rule |
| --- | --- |
| California | Selling data of a known consumer under 16 needs opt-in: the parent's under 13, the teen's own from 13 to 15 |
| Colorado | Since October 1, 2025, for anyone under 18: consent before targeted ads, sale or profiling, plus a duty of care; these sections apply to anyone doing business in Colorado, regardless of thresholds |
| Connecticut | From July 1, 2026, no targeted ads and no sale for a consumer the controller knows or wilfully disregards is 13 to 17 (before that, consent for 13 to 15) |
| Maryland | No targeted ads and no sale for a consumer under 18 the controller "knew or should have known" is a minor |
| Oregon | Under 16: no targeted ads or profiling, and no sale (since a 2025 amendment, HB 2008) |
| Delaware | Consent before targeted ads or sale for ages 13 to 17 |
| New Jersey | Consent before targeted ads, sale or profiling for ages 13 to 16 |
| Minnesota | Consent before targeted ads for ages 13 to 16 |
| New Hampshire, Montana | Consent before targeted ads or sale for ages 13 to 15; Montana added duties for under-18s in 2025 |
| Virginia | Social media platforms must limit users under 16 to one hour a day unless a parent changes it (2025 amendment) |
| Vermont (2028), Alabama (2027) | Vermont: no targeted ads or sale for 13 to 17; Alabama: consent for 13 to 15 |

Maryland's "should have known" is the one that bites: inferring a teen-shaped interest profile and then targeting ads to it is exactly what the standard reaches. The strictest-denominator rule (no targeted ads or sale for any known or likely minor, restricted mode driven by the age signal) satisfies all of them, and is the same restricted mode [Consent & Privacy](/docs/telemetry/consent-and-privacy) describes for analytics.

## California's Newer Rules

California keeps moving ahead of the other states. Three developments since the CPRA change what a system has to do.

**Automated decisionmaking, risk assessments and cybersecurity audits.** The CPPA's regulations on these were approved by the Office of Administrative Law on September 22, 2025 and took effect January 1, 2026, with phase-ins:

- **ADMT.** The rules define automated decisionmaking technology as "any technology that processes personal information and uses computation to replace human decisionmaking or substantially replace human decisionmaking," and a **significant decision** as one that provides or denies financial or lending services, housing, education, employment or compensation, or healthcare services. A business using ADMT for a significant decision owes a pre-use notice, an opt-out (with an exception when it offers an appeal to a human reviewer with authority to overturn the decision), and a right to access information about the ADMT's use. Compliance is required from **January 1, 2027**, including for ADMT already in use before then.
- **Risk assessments,** before starting processing that presents significant risk: selling or sharing personal information, processing sensitive personal information, using ADMT for a significant decision, certain automated inferences about applicants, workers or people at sensitive locations, and training ADMT or identification technology on personal information. Processing that began before 2026 and continues needs an assessment by **December 31, 2027**; for assessments conducted in 2026 and 2027, an executive's attestation and summary are due to the CPPA by **April 1, 2028**, then annually.
- **Cybersecurity audits,** for businesses whose processing presents significant security risk: those making half their revenue from selling or sharing personal information, or over the revenue threshold and processing personal information of 250,000 or more consumers or sensitive personal information of 50,000 or more. First certifications are due **April 1, 2028** for businesses with revenue over $100 million, **April 1, 2029** for $50 million to $100 million, and **April 1, 2030** below $50 million.

For engineering, the ADMT rules mean every automated decision about lending, housing, jobs, education or care needs a record of what was decided and how, an explanation path, and either an opt-out or a working human appeal. The risk assessment triggers overlap heavily with the other states' data protection assessments, so one assessment process serves both. The EU's equivalent for high-risk AI is [EU AI Act](/docs/compliance/eu-ai-act).

**The Delete Act and DROP.** California's Delete Act built a single deletion mechanism for data brokers. The CPPA launched the **Delete Request and Opt-out Platform (DROP)** on January 1, 2026, and "consumers immediately began submitting deletion requests"; by November 1, 2026, more than half a million consumers had submitted requests to 680 data brokers with active accounts. Registered data brokers must access DROP "at least once every 45 days" and process the requests, **beginning August 1, 2026**, and from January 1, 2028, and every three years after, undergo an independent audit. If you're a data broker under California's definition, deletion is a recurring batch job against DROP's list, matched against your records and suppressed so the person doesn't come back on the next import ([Data Retention & Deletion](/docs/building-blocks/data-retention)). How brokers and buyers handle this is covered in [Data Brokers](/books/advertising/data-brokers).

**AB 566.** Covered above: browsers must offer an opt-out preference signal from January 2027.

## Consumer Health Data Laws

Health data outside HIPAA (a fitness app, a period tracker, a pharmacy search, an inference from purchases) has its own laws, and they are stricter than the comprehensive ones. HIPAA applies only to covered entities and their business associates ([HIPAA](/docs/compliance/hipaa)); these laws reach everyone else.

**Washington's My Health My Data Act** (RCW 19.373) is the strictest:

- **Scope.** Its core duties applied to regulated entities from March 31, 2024, and small businesses from June 30, 2024. A "consumer" is anyone "whose consumer health data is collected in Washington," not just residents. Consumer health data includes inferences: the attorney general's guidance says data from nonhealth sources, including purchases, counts when used to associate a person with a health status.
- **Consent.** Collecting needs consent for a specified purpose (or necessity for a requested product or service), and sharing needs a second consent "separate and distinct" from the first.
- **Sale.** Only with a signed authorization that expires after one year; seller and buyer keep it for six years.
- **Geofencing.** No geofence within 2,000 feet of an in-person health care provider to track people, collect their health data or send them ads.
- **Enforcement.** A violation is a violation of the Consumer Protection Act, enforced by the attorney general "as well as through private action." That private right is what sets it apart from the comprehensive laws.

**Nevada** (NRS 603A.400 to 603A.550) follows the same pattern: affirmative consent to collect and a separate one to share, written authorization to sell, and no geofence within 1,750 feet of a medical facility, but with no private right of action. **Connecticut** folded consumer health data into its comprehensive law, and its consumer health data duties apply with no revenue or volume threshold. New York's legislature passed a health information privacy act (S.929) that the governor vetoed.

The engineering consequence: classify health-adjacent data, including inferences, as its own category ([Sensitive Data Handling](/docs/security/sensitive-data)); keep a separate consent record for collection and for sharing; keep ad pixels and analytics SDKs off pages and screens that reveal a health interest unless that sharing is consented; and keep location-based ad targeting away from health facilities. The Health Tech volume's [State Health Privacy](/books/health-tech/state-health-privacy) goes deeper.

## No Federal Law Yet

Congress has tried for years to pass a comprehensive privacy law, and as of December 2026 none has passed. The current attempt is the **SECURE Data Act** (H.R. 8413), introduced in April 2026 by House Energy and Commerce Republicans; the Commerce, Manufacturing and Trade Subcommittee held a legislative hearing on it on June 3, 2026. I found no record of a markup or a floor vote, so it is pending. <!-- source-gap: secure-data-act-status | status | H.R. 8413 (SECURE Data Act) pending after the June 3, 2026 subcommittee hearing, no markup or passage found | closes with: congress.gov actions for H.R. 8413 showing markup, passage or no further action at the end of the 119th Congress | checked: 2026-12-10 --> The question every federal bill turns on is preemption: whether it replaces the state laws or sets a floor under them. Until one passes and answers that, the state laws are the law, and the strictest-denominator design is the one that survives either outcome.

## Checklist

| Obligation | Engineering practice |
| --- | --- |
| Know which laws apply | Jurisdiction rules kept as dated data (state, threshold, effective date, cure period, signal duty, teen rule), with a source per row |
| One US behavior | The strictest common rule applied to every US user; state branches only where a rule can't be generalized |
| Rights | Access, correction, deletion and portability as built features that walk every store, a 45-day clock, an appeal path, an audit record per request |
| Opt-outs | Sale, sharing, targeted advertising and significant profiling switchable per person and per device, enforced in the pipeline, not just the client |
| Opt-out preference signals | GPC read at the edge for every US visitor and applied to the device's profiles and the linked account |
| Sensitive data | A field-level classification; opt-in consent before processing; never sold |
| Teens | An age signal drives a restricted mode: no targeted ads, no sale, no profiling for known or likely minors under 18 |
| Assessments | A data protection or risk assessment before selling or sharing, targeted ads, sensitive data, profiling or ADMT, kept current and producible on request |
| Processors | A contract with every processor with the required terms, and a list of who they are |
| Automated decisions | For lending, housing, jobs, education or care: a decision record, a pre-use notice, an opt-out or human appeal, and an access response, by January 1, 2027 for California |
| Data brokers | If you are one: registration, DROP retrieval every 45 days, deletion plus suppression, audit readiness for 2028 |
| Health data | Health-adjacent data and inferences classified separately; separate consents for collection and sharing; no ad pixels on health surfaces; no geofencing near care |
| Proof | Every request, opt-out, consent and assessment recorded with its date and the rule version that decided it |

## References

**Specifications**

- [CPPA: California Consumer Privacy Act statute (PDF)](https://cppa.ca.gov/regulations/pdf/ccpa_statute.pdf), the business definition and thresholds (1798.140(d)), breach-only private action and cure notice (1798.150), agency discretion to allow a cure (1798.199.45), operative January 1, 2020 (1798.198)
- [CPPA: Text of regulations for CCPA updates, cybersecurity audits, risk assessments, ADMT and insurance (PDF)](https://cppa.ca.gov/regulations/pdf/ccpa_updates_cyber_risk_admt_appr_text.pdf), the ADMT and significant decision definitions, risk assessment triggers and deadlines, audit thresholds, and the ADMT opt-out and appeal exception
- [Virginia Code: Consumer Data Protection Act, chapter 53](https://law.lis.virginia.gov/vacodefull/title59.1/chapter53/), rights, 45-day responses, appeals, processor contracts, assessments, thresholds, the 30-day cure and penalties
- [Virginia Acts 2021, chapter 36 (SB 1392)](https://legacylis.virginia.gov/cgi-bin/legp604.exe?212+ful+CHAP0036), the January 1, 2023 effective date
- [Virginia Code 59.1-577.1](https://law.lis.virginia.gov/vacode/title59.1/chapter53/section59.1-577.1/), the one-hour daily limit for social media users under 16
- [Colorado Revised Statutes 2024, Title 6 (PDF)](https://content.leg.colorado.gov/sites/default/files/images/olls/crs2024-title-06.pdf), the universal opt-out mechanism from July 1, 2024, sensitive data consent, minors' rules, and the cure period repeals
- [Colorado General Assembly: SB21-190](https://leg.colorado.gov/bills/sb21-190), the July 1, 2023 effective date and thresholds
- [Connecticut Public Act 25-113 (PDF)](https://www.cga.ct.gov/2025/ACT/PA/PDF/2025PA-00113-R00SB-01295-PA.PDF), the thresholds and minors' ban effective July 1, 2026
- [Connecticut General Statutes, chapter 743jj](https://www.cga.ct.gov/current/pub/chap_743jj.htm), the cure period and its end
- [Utah Code Title 13 (PDF)](https://le.utah.gov/xcode/Title13/C13_1800010118000101.pdf), thresholds, sensitive data notice and opt-out, the 30-day cure and no private right of action
- [Utah Code 13-61-102, effective January 1, 2027](https://le.utah.gov/xcode/Title13/Chapter61/C13-61-S102_2026050620270101.html), the motor vehicle manufacturer coverage
- [Texas HB 4 (88th Legislature), enrolled](https://capitol.texas.gov/tlodocs/88R/billtext/html/HB00004F.htm), the small business test, the browser or device opt-out from January 1, 2025, the 30-day cure and the July 1, 2024 effective date
- [Oregon Revised Statutes chapter 646A](https://www.oregonlegislature.gov/bills_laws/ors/ors646A.html), thresholds, the under-16 sale ban and no private right of action
- [Oregon SB 619 (2023), enrolled](https://olis.oregonlegislature.gov/liz/2023R1/Downloads/MeasureDocument/SB619/Enrolled), the July 1, 2024 and nonprofit dates, the signal duty and the end of the cure period on January 1, 2026
- [Oregon HB 2008 (2025), enrolled](https://olis.oregonlegislature.gov/liz/2025R1/Downloads/MeasureDocument/HB2008/Enrolled), the under-16 rules and the sale ban
- [Montana SB 297 (2025), chapter 567 (PDF)](https://archive.legmt.gov/content/Sessions/69th/Contractor_index/CH0567.pdf), the lower thresholds and minors' duties
- [Montana Code 30-14-2809](https://mca.legmt.gov/bills/mca/title_0300/chapter_0140/part_0280/section_0090/0300-0140-0280-0090.html), the opt-out preference signal by January 1, 2025
- [Iowa Code chapter 715D (PDF)](https://www.legis.iowa.gov/docs/code/715D.pdf), thresholds, sensitive data opt-out and the 90-day cure
- [Iowa Acts 2023, chapter 17 (PDF)](https://www.legis.iowa.gov/docs/publications/iactc/90.1/CH0017.pdf), the January 1, 2025 effective date
- [Delaware Code Title 6, chapter 12D](https://delcode.delaware.gov/title6/c012d/index.html), thresholds and their 2027 change, the signal by January 1, 2026, the 13 to 17 consent rule and the cure period
- [Delaware Laws, volume 84, chapter 197 (HB 154)](https://legis.delaware.gov/legacy/SessionLaws/ga152/chp197.shtml), the January 1, 2025 effective date
- [Nebraska LB 1074 (2024), slip law (PDF)](https://nebraskalegislature.gov/FloorDocs/108/PDF/Slip/LB1074.pdf), the small business test, the browser or device opt-out, the 30-day cure and the January 1, 2025 date
- [New Hampshire RSA 507-H](https://gc.nh.gov/rsa/html/LII/507-H/507-H-mrg.htm), thresholds, the signal by January 1, 2025, the 13 to 15 consent rule, the 2027 ban on selling a child's data and the cure period
- [New Jersey P.L.2023, c.266 (PDF)](https://pub.njleg.state.nj.us/Bills/2022/PL23/266_.PDF), approval on January 16, 2024, the 365-day effective date, the signal six months later, the 13 to 16 consent rule and the cure period
- [New Jersey P.L.2026, c.25](https://pub.njleg.gov/Bills/2026/PL26/25_.HTM), the ban on selling sensitive data
- [Tennessee HB 1181 (2023)](https://wapp.capitol.tn.gov/apps/BillInfo/Default.aspx?BillNumber=HB1181&GA=113), the July 1, 2025 effective date, with the text in [House Amendment 1 (PDF)](https://capitol.tn.gov/Bills/113/Amend/HA0348.pdf), the 60-day cure
- [Minnesota Statutes chapter 325M](https://www.revisor.mn.gov/statutes/cite/325M/full), the opt-out preference signal, the 13 to 16 rule and the cure period's January 31, 2026 expiry
- [Minnesota Laws 2024, chapter 121](https://www.revisor.mn.gov/laws/2024/0/Session+Law/Chapter/121/), the July 31, 2025 effective date and the postsecondary delay
- [Maryland Code, Commercial Law 14-4707](https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=gcl&section=14-4707&enactments=false), the strictly necessary standard, the sensitive data sale ban and the under-18 rules
- [Maryland Code, Commercial Law 14-4714](https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=gcl&section=14-4714&enactments=false), the discretionary 60-day cure through April 1, 2027
- [Maryland 2024 chapter 455 (PDF)](https://mgaleg.maryland.gov/2024RS/Chapters_noln/CH_455_sb0541e.pdf), the October 1, 2025 effective date and the opt-out preference signal
- [Kentucky HB 15 (2024), enrolled (PDF)](https://apps.legislature.ky.gov/recorddocuments/bill/24RS/hb15/bill.pdf), the 30-day cure, no private right of action and the January 1, 2026 date
- [Kentucky HB 692 (2026)](https://apps.legislature.ky.gov/record/26RS/hb692.html), consent for automatic content recognition data from July 1, 2027
- [Rhode Island Public Laws 2024, chapter 430](https://webserver.rilegislature.gov/PublicLaws/law24/law24430.htm), the January 1, 2026 date, thresholds, and no signal duty or cure period
- [Oklahoma SB 546 (2026), enrolled (PDF)](https://www.oklegislature.gov/cf_pdf/2025-26%20ENR/SB/SB546%20ENR.PDF), effective January 1, 2027, with its approval on the [bill page](http://www.oklegislature.gov/BillInfo.aspx?Bill=SB546&Session=2600)
- [Louisiana SB 386 (2026), Act 502](https://www.legis.la.gov/legis/BillInfo.aspx?s=26RS&b=SB386&sbi=y), signed May 29, 2026, effective January 1, 2027, the qualified browser opt-out and the 2027 cure window
- [Alabama HB 351 (2026), enrolled (PDF)](https://alaleg.gov/files/pdf/SearchableInstruments/2026RS/HB351-enr.pdf), the May 1, 2027 date, thresholds, the 13 to 15 consent rule and the 45-day cure
- [Vermont Act 145 (2026), as enacted (PDF)](https://legislature.vermont.gov/Documents/2026/Docs/ACTS/ACT145/ACT145%20As%20Enacted.pdf), the January 1, 2028 date, thresholds, the signal, the 13 to 17 rule and the cure window
- [Florida Statutes 501.702](http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0500-0599/0501/Sections/0501.702.html), the $1 billion controller definition, and [Laws of Florida 2023-201](https://laws.flrules.org/2023/201), the July 1, 2024 date
- [Washington RCW 19.373](https://app.leg.wa.gov/RCW/default.aspx?cite=19.373&full=true), the My Health My Data Act: consumer definition, separate consents, sale authorization and the 2,000-foot geofence
- [Nevada NRS 603A](https://www.leg.state.nv.us/nrs/NRS-603A.html), consumer health data consents, sale authorization, the 1,750-foot geofence and no private right of action

**Reference**

- [California Attorney General: California Consumer Privacy Act](https://oag.ca.gov/privacy/ccpa), CPRA protections from January 1, 2023, GPC, the under-16 opt-in and the breach-only private action
- [CPPA: Updated monetary thresholds in the CCPA](https://cppa.ca.gov/regulations/cpi_adjustment.html), $26,625,000 for 2025 to 2026 and $28,488,750 from January 1, 2027
- [CPPA: California finalizes regulations to strengthen consumers' privacy (September 23, 2025)](https://cppa.ca.gov/announcements/2025/20250923.html), the ADMT, risk assessment and audit compliance dates
- [CPPA: CCPA updates, cybersecurity audits, risk assessments, ADMT and insurance regulations](https://cppa.ca.gov/regulations/ccpa_updates.html), approved September 22, 2025, effective January 1, 2026
- [CPPA: Governor signs AB 566 (October 8, 2025)](https://cppa.ca.gov/announcements/2025/20251008_2.html), browsers must offer opt-out preference signals from January 2027
- [CPPA: Information for data brokers](https://cppa.ca.gov/data_brokers/), DROP access every 45 days from August 1, 2026 and audits from January 1, 2028
- [CPPA: Data broker updates and DROP audits, notice of proposed rulemaking (PDF)](https://cppa.ca.gov/regulations/pdf/data_broker_updates_and_drop_audits_nopr.pdf), DROP's January 1, 2026 launch and request volumes as of November 1, 2026
- [Connecticut Attorney General: The Connecticut Data Privacy Act](https://portal.ct.gov/ag/sections/privacy/the-connecticut-data-privacy-act), the July 1, 2023 date, signals from January 1, 2025, and consumer health data controllers without thresholds
- [Oregon DOJ: Privacy](https://www.doj.state.or.us/consumer-protection/id-theft-data-breaches/privacy/), the July 1, 2024 date and signals from January 1, 2026
- [Utah Division of Consumer Protection: UCPA](https://commerce.utah.gov/dcp/ucpa/), the December 31, 2023 effective date
- [Indiana Attorney General: Consumer Data Protection Bill of Rights (PDF)](https://www.in.gov/attorneygeneral/files/Indiana-Consumer-Data-Protection_Consumer-Bill-of-Rights_CDPCBOR.pdf), the January 1, 2026 date, thresholds and consent for sensitive data
- [Kentucky Attorney General: Rights under the KCDPA](https://ag.ky.gov/about/Office-Divisions/ODP/KCDPA/Pages/default.aspx), the January 1, 2026 date, thresholds and cure
- [Washington Attorney General: Protecting Washingtonians' personal health data and privacy](https://www.atg.wa.gov/protecting-washingtonians-personal-health-data-and-privacy), the 2024 dates, inferences as health data, and private action
- [New York Senate: Statement on the veto of the Health Information Privacy Act](https://www.nysenate.gov/newsroom/press-releases/2025/liz-krueger/statement-senator-liz-krueger-and-assemblymember-linda), S.929 vetoed
- [House Energy and Commerce: Hearing on establishing a federal data privacy law](https://energycommerce.house.gov/posts/chairmen-guthrie-and-bilirakis-announce-hearing-on-establishing-a-federal-data-privacy-law), H.R. 8413, the SECURE Data Act, and the June 3, 2026 hearing
- [Massachusetts S.2619](https://malegislature.gov/Bills/194/S2619) and [Pennsylvania HB 78](https://www.palegis.us/legislation/bills/2025/hb78), comprehensive bills not enacted as of December 2026

**In practice**

- [IAPP: US State Privacy Legislation Tracker](https://iapp.org/resources/article/us-state-privacy-legislation-tracker/), a regularly updated map and chart of bills and enacted laws, useful to spot new ones before checking the statute
- [W3C: Global Privacy Control](https://w3c.github.io/gpc/), the `Sec-GPC` header and `navigator.globalPrivacyControl`
