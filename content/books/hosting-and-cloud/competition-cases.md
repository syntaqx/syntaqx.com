+++
title = "Competition Cases"
search_title = "Cloud Antitrust Cases: UK CMA, EU DMA & FTC"
description = "The EU made AWS and Azure DMA gatekeepers in December 2026. That case, the UK CMA's SMS investigation of Microsoft and the FTC's inquiry, with dates."
category = "Hosting & Cloud Industry"
order = 2205
part = "Market Rules and Compliance"
tags = ["competition", "antitrust", "cma", "dma", "ftc", "regulation"]
+++

Cloud infrastructure became a competition case in 2022, when the UK's communications regulator opened a market study and a group of European providers filed a complaint about Microsoft's licensing. Four years on, three regulators have taken three routes. The UK's Competition and Markets Authority ran a full market investigation, found harm to competition, then chose voluntary steps on egress and interoperability plus a strategic market status investigation into Microsoft. The European Commission investigated whether AWS and Azure should be Digital Markets Act gatekeepers even though they don't meet the law's numeric thresholds, and on December 8, 2026 designated both. The US Federal Trade Commission ran a public inquiry, then a non-public investigation of Microsoft that, as of December 2026, has produced no public action that I found. The concerns are the same everywhere: egress fees, software licensing that favors the licensor's own cloud, committed-spend discounts that make multi-cloud uneconomic, and interoperability.

The dates and decisions below are as of December 19, 2026. The pricing side is [Egress & Switching](/books/hosting-and-cloud/egress-and-switching); the licensing disputes are [Licensing Disputes](/books/hosting-and-cloud/licensing-disputes). This chapter adds `regulatory_commitments` to [the core data model](/books/hosting-and-cloud/hosting-and-cloud-business#the-core-data-model).

## How the Regulators Do It

| Regulator | Instrument | Status as of December 2026 |
| --- | --- | --- |
| **UK CMA** | Market investigation, then strategic market status (SMS) under the digital markets regime | Final decision July 31, 2025: adverse effect on competition; recommended SMS investigations into Microsoft and AWS. March 31, 2026: Microsoft and Amazon took "material steps" on egress and interoperability; an SMS investigation into Microsoft, not AWS. Microsoft SMS investigation launched May 14, 2026; proposed decision October 16, 2026 that Microsoft meets the conditions; consultation closed November 13, 2026; final decision due by February 13, 2027 |
| **European Commission** | Digital Markets Act market investigations | Opened November 18, 2025: two on designating AWS and Azure as gatekeepers below the thresholds, one on whether DMA obligations fit cloud; a 12-month target for the two designations and 18 months for the third's report. Preliminary view June 25, 2026 that both should be designated. Both designated December 8, 2026, with six months to comply. The third investigation is still open |
| **US FTC** | Request for information (2023), then a non-public investigation | RFI summary November 16, 2023. Investigation of Microsoft reported in November 2024; press reported in February 2026 that the FTC was questioning Microsoft's competitors. No complaint or public action found as of December 2026 |

The UK and EU tracks share a premise, that a cloud market with two leaders and high switching costs won't correct itself, but differ in instrument. The CMA's market investigation could have imposed remedies directly; instead it handed the case to a newer, conduct-based regime. The DMA's obligations are fixed in the regulation, so the fight was over designation. AWS and Azure now have six months to comply, with fines of up to 10% of worldwide turnover behind the deadline.

## How It Got Here

- **October 6, 2022:** Ofcom opened its cloud market study; CISPE complained to the Commission about Microsoft's licensing in November.
- **2023:** the FTC asked for comment on cloud in March and summarized what it heard on November 16; Ofcom referred the market to the CMA on October 5.
- **July 11, 2024:** CISPE settled with Microsoft; Google's complaint became public in September.
- **July 31, 2025:** the CMA's final decision found an adverse effect on competition.
- **November 18, 2025:** the Commission opened DMA cloud investigations; Google withdrew its complaint ten days later.
- **2026:** the CMA's March 31 package, the Microsoft SMS investigation from May 14, the Commission's preliminary view on June 25, the CMA's proposed SMS decision on October 16, and the Commission's designation of AWS and Azure on December 8.

## The UK: Market Investigation to SMS

Ofcom opened its cloud services market study on October 6, 2022 and referred the market to the CMA on October 5, 2023. The CMA published its provisional decision on January 28, 2025 and its final decision on July 31, 2025. It found an adverse effect on competition, with appendices on egress fees, software licensing and committed spend agreements. Rather than impose market investigation remedies itself, it recommended that the CMA prioritise SMS investigations into Microsoft and AWS under the digital markets regime.

On March 31, 2026 the CMA announced a package. Microsoft and Amazon had taken "material steps to address interoperability and cloud egress fees" for UK customers, "subject to ongoing review". The steps were not binding, the CMA's board would review progress in six months, and further steps were needed on multi-homing and switching. The CMA chose not to open an SMS investigation into AWS. I found no published result of that review as of December 2026. <!-- source-gap: hc-cma-six-month-review | status | The CMA board's six-month review of Microsoft's and Amazon's March 31, 2026 voluntary steps on egress and interoperability | closes with: a CMA update on the cloud services market investigation case page or a news release | checked: 2026-12-19 --> The specifics (direct interconnects starting with Google Cloud, an interoperability application process, extending EU switching standards to the UK) come from the firms and press coverage, not from the CMA's release. One visible UK-specific change from the same period is Microsoft's UK egress variant ([Exit Waivers, 2024](/books/hosting-and-cloud/egress-and-switching#exit-waivers-2024)): 180 days and single-service coverage for UK billing addresses from May 1, 2026.

The SMS investigation into Microsoft's "business software ecosystem" (Windows, Word, Excel, Teams and Copilot, with cloud licensing within it) launched on May 14, 2026. On October 16, 2026 the CMA published a proposed decision provisionally finding that Microsoft meets the statutory conditions for SMS designation; the final decision is due by February 13, 2027. The consultation closed on November 13, and on December 2 the CMA published 37 responses. By Computer Weekly's count, 26 back designation and four oppose it, and Microsoft calls the proposed scope "unjustifiably broad and disproportionate" ([Computer Weekly, December 3, 2026](https://www.computerweekly.com/news/366655693/Microsoft-calls-CMA-software-designation-disproportionate)).

Designation would let the CMA impose conduct requirements, which is where cloud licensing terms would be addressed. Its [roadmap of possible interventions](https://assets.publishing.service.gov.uk/media/6ad1d1e7a89985bb97026787/Roadmap_of_possible_interventions.pdf) lists cloud licensing first among the areas it would look at, and says the evidence since the cloud investigation is that Microsoft hasn't altered its licensing practices. The CMA would gather that evidence in the first half of a designation period and consult before imposing anything, so a February designation wouldn't change licensing terms by itself.

## The EU: DMA Gatekeeper Designation

The DMA designates gatekeepers for core platform services, cloud computing among them, mainly by thresholds of turnover and users. It also allows designation after a market investigation where a provider is an important gateway despite missing the thresholds. That is the route the Commission took on November 18, 2025, opening three market investigations: two on whether AWS and Azure should be designated, and a third on whether the DMA can tackle practices in cloud computing (interoperability, business users' access to data, tying and bundling, and contract terms). It aimed to conclude the two designation investigations "within 12 months" and to publish the third investigation's final report "within 18 months," possibly proposing updated cloud obligations by delegated act.

On June 25, 2026 the Commission reached a preliminary position that Amazon and Microsoft "should be designated as gatekeepers" for AWS and Azure, as "an important gateway between businesses and their customers in the EU," citing lock-in and switching costs. On December 8, 2026 it made that final, designating "the first gatekeepers for cloud computing services" under the DMA: Amazon for AWS and Microsoft for Azure ([IP/26/2704](https://ec.europa.eu/commission/presscorner/api/files/document/print/en/ip_26_2704/IP_26_2704_EN.pdf)). It found that the two are the largest cloud providers in the EU, that they have held "a durable leading market position for nearly two decades," and that "proprietary technical features in particular make it difficult for businesses to switch." Investment in AI services reinforces all of it.

What follows from the decision, and what doesn't yet:

- **The clock is six months,** which by my count ends around June 8, 2027. The release says AWS and Azure must comply with "the relevant obligations under the DMA" without listing them, so the detail will come from the compliance work.
- **The third investigation "is still ongoing."** It asks whether the DMA's obligations fit cloud at all. Its 18-month target falls in May 2027, just before the compliance deadline.
- **Google Cloud isn't designated.** Only AWS and Azure were investigated. The Data Act's switching rules still apply to every provider, whatever its size.
- **Expect a challenge.** AWS called the decision "wrong on the facts and the law" and was reported to be preparing to contest it; Microsoft objected that it ignores Google Cloud's growth ([Thurrott, December 8, 2026](https://www.thurrott.com/cloud/344643/eu-commission-designates-aws-and-azure-as-gatekeepers-under-the-digital-markets-act)). I found no court filing as of December 19.

Two related threads ran alongside. Google filed an antitrust complaint with the Commission about Microsoft's cloud licensing, made public in September 2024, and withdrew it on November 28, 2025, after the DMA investigations opened. And CISPE's 2022 complaint about Microsoft's licensing had already been withdrawn under a July 2024 settlement ([Licensing Disputes](/books/hosting-and-cloud/licensing-disputes)). The DMA route replaces case-by-case antitrust with standing obligations, which is why complainants stepped back.

## The US: Inquiry Without Action

The FTC asked for public comment on cloud computing in March 2023 and summarized 102 comments on November 16, 2023. The themes: egress fees, software licensing, minimum spend commitments, cloud credits from investors tying AI startups to one provider, single points of failure, and unclear security responsibilities. An investigation of Microsoft was reported in November 2024, covering the use of Office 365 to favor Azure, exit fees and incompatibility with rival clouds, with a civil investigative demand to Microsoft reported in late 2024. In February 2026 Bloomberg reported that the FTC was issuing demands to Microsoft's competitors about cloud, licensing and AI. The investigation is non-public, and I found no complaint, enforcement action or newer report as of December 2026.

## What Each Case Is About

| Concern | UK CMA | EU DMA | US FTC |
| --- | --- | --- | --- |
| **Egress fees** | Appendix in the final decision; voluntary steps March 2026 | Switching difficulty cited in the December 2026 designation; the Data Act already regulates egress charges | RFI theme |
| **Software licensing** | Appendix; addressed through the Microsoft SMS investigation | Theme of the withdrawn Google and CISPE complaints | Reported focus of the Microsoft investigation |
| **Committed spend** | Appendix in the final decision | | RFI theme |
| **Interoperability** | Voluntary steps March 2026 | Third market investigation on DMA fit, still open | |
| **AI** | Copilot within the Microsoft SMS scope | AI investment cited as reinforcing both positions | Investor credits theme; reported AI questions in 2026 |

## The Alternatives

| Instrument | Strengths | Failure modes | Used by |
| --- | --- | --- | --- |
| **Market investigation with remedies** | Can impose structural or behavioral remedies market-wide | Slow (three years from study to decision); the CMA chose not to use it | UK CMA (2022 to 2025) |
| **Voluntary commitments** | Fast; firms design the fix | Not binding; depends on review | UK CMA (March 2026) |
| **Conduct regime designation** | Standing, tailored obligations; fines | Designation fights; remedies still to be written | EU DMA (AWS and Azure, designated December 2026), UK SMS (Microsoft, proposed) |
| **Ex ante sector law** | Applies to everyone; clear deadlines | Fixed rules may not fit every service | EU Data Act on switching |
| **Antitrust investigation** | Can address specific conduct | Non-public, years long, uncertain outcome | US FTC, EC complaints before 2025 |

## My Default

My reading of the cases is that every jurisdiction is converging on the same answer for the regulated behaviors (egress at exit and in parallel, licensing that penalizes running software on rival clouds, discounts that require exclusivity). For a provider, the cheapest course is to adopt that answer globally before a designation forces it in one market: free switching egress, at-cost in-parallel transfer, licensing that doesn't depend on which cloud runs it, and commitments measured in spend rather than exclusivity. A provider below the hyperscalers' scale isn't a target of these cases, but its customers will read the outcomes as the standard of fair terms.

What would change this: specific obligations. AWS and Azure have them in the EU now, and Microsoft may in the UK after February 2027. A provider subject to them should implement exactly those, with dates, rather than a general policy.

## How to Build It

A provider under regulatory review has obligations with deadlines: commitments to a regulator, conduct requirements after designation, compliance reports. They are rules as data with an owner and a clock, and they link to the systems that implement them.

```sql
CREATE TABLE regulatory_commitments (    -- what the provider promised or was ordered to do
  id               UUID PRIMARY KEY DEFAULT uuidv7(),
  authority        TEXT NOT NULL,        -- 'uk_cma', 'eu_commission', 'us_ftc'
  instrument       TEXT NOT NULL CHECK (instrument IN ('voluntary_step', 'undertaking',
                     'conduct_requirement', 'dma_obligation', 'settlement', 'order')),
  case_ref         TEXT NOT NULL,        -- the authority's case name or number
  jurisdiction     TEXT NOT NULL,        -- ISO 3166-1 or 'EU'
  summary          TEXT NOT NULL,
  binding          BOOLEAN NOT NULL,
  effective_during TSTZRANGE NOT NULL,
  review_due_at    TIMESTAMPTZ,          -- e.g. the CMA board's six-month review
  owner            TEXT NOT NULL,        -- the accountable team
  implemented_by   TEXT[],               -- feature flags, price versions, policy rows
  status           TEXT NOT NULL CHECK (status IN ('planned', 'implemented', 'reported',
                     'superseded'))
);
```

Notes on the sketch:

- **Commitments point at implementations.** A UK egress commitment names the waiver policy and price versions that implement it, so a regulator's review question ("show the step") is a join.
- **Binding is a column.** Voluntary steps and orders differ in consequence, and both need a review date.
- **Events:** `regulatory_commitment.review_due` and `regulatory_commitment.status_changed` go through the [outbox](/docs/architecture/events#the-transactional-outbox) to legal and the owning team.

## Auditing

- **Every commitment with its implementation and dates,** for the regulator's review.
- **Price and term changes made under a commitment,** linked to it, so their origin is clear in later disputes.

## What This Means for the System You Build

- **Track egress, licensing, committed spend and interoperability** as the four recurring concerns.
- **Expect the UK and EU outcomes to set customer expectations everywhere,** whatever the provider's size.
- **Record regulatory commitments as data** with owners, implementations and review dates.
- **Treat a designation as a dated project:** AWS and Azure have until about June 8, 2027 under the DMA.

## References

**United Kingdom**

- [CMA: Cloud services market investigation](https://www.gov.uk/cma-cases/cloud-services-market-investigation), the Ofcom reference, provisional and final decisions and the SMS recommendation
- [CMA: Package of actions on business software and cloud services](https://www.gov.uk/government/news/cma-announces-package-of-actions-on-business-software-and-cloud-services), March 31, 2026, the voluntary steps, review and the Microsoft SMS plan
- [CMA: Proposed decision, SMS investigation into Microsoft's business software ecosystem](https://www.gov.uk/government/consultations/proposed-decision-sms-investigation-into-microsofts-business-software-ecosystem), October 16, 2026, launch date, consultation and final decision deadline
- [CMA: Microsoft's business software ecosystem (case page)](https://www.gov.uk/cma-cases/microsofts-business-software-ecosystem), the published responses and the February 13, 2027 deadline
- [CMA: Roadmap of possible interventions (PDF)](https://assets.publishing.service.gov.uk/media/6ad1d1e7a89985bb97026787/Roadmap_of_possible_interventions.pdf), October 16, 2026, cloud licensing, AI features, communication apps and security software, and the order of work after a designation
- [Computer Weekly: Microsoft calls CMA software designation disproportionate](https://www.computerweekly.com/news/366655693/Microsoft-calls-CMA-software-designation-disproportionate), December 3, 2026, the count of responses and Microsoft's submission
- [Tech Policy Press: UK cloud regulator opts for voluntary commitments](https://www.techpolicy.press/uk-cloud-regulator-opts-for-voluntary-commitments-launches-microsoft-investigation/), the commitment specifics as reported

**European Union**

- [European Commission: Market investigations on cloud computing under the DMA](https://digital-markets-act.ec.europa.eu/commission-launches-market-investigations-cloud-computing-services-under-digital-markets-act-2025-11-18_en), November 18, 2025
- [European Commission: Preliminary position on Amazon's and Microsoft's cloud services](https://digital-markets-act.ec.europa.eu/commission-reaches-preliminary-position-amazons-and-microsofts-market-leading-cloud-services-should-2026-06-25_en), June 25, 2026
- [European Commission press release IP/25/2717](https://ec.europa.eu/commission/presscorner/api/files/document/print/en/ip_25_2717/IP_25_2717_EN.pdf), Brussels, November 18, 2025: the three investigations, the 12-month and 18-month targets and the six-month compliance period
- [European Commission press release IP/26/1444](https://ec.europa.eu/commission/presscorner/api/files/document/print/en/ip_26_1444/IP_26_1444_EN.pdf), Brussels, June 25, 2026: the preliminary findings, rights of defence and the next steps
- [European Commission: AWS and Azure designated under the DMA](https://digital-markets-act.ec.europa.eu/commission-designates-amazons-and-microsofts-cloud-services-under-digital-markets-act-2026-12-08_en), December 8, 2026
- [European Commission press release IP/26/2704](https://ec.europa.eu/commission/presscorner/api/files/document/print/en/ip_26_2704/IP_26_2704_EN.pdf), Brussels, December 8, 2026: the findings, the qualitative route, six months to comply and the open third investigation
- [Thurrott: EU Commission designates AWS and Azure as gatekeepers](https://www.thurrott.com/cloud/344643/eu-commission-designates-aws-and-azure-as-gatekeepers-under-the-digital-markets-act), December 8, 2026, the companies' reactions, citing Bloomberg
- [The Register: Commission lines up Amazon and Microsoft for cloud gatekeeper status](https://www.theregister.com/legal/2026/06/25/european-commission-lines-up-amazon-and-microsoft-for-cloud-gatekeeper-status/5262127), lock-in, the six-month compliance period and fines
- [PYMNTS: Google withdraws EU antitrust complaint targeting Microsoft's cloud business](https://www.pymnts.com/antitrust/2025/google-withdraws-european-union-antitrust-complaint-targeting-microsoft-cloud-business/), November 28, 2025

**United States**

- [FTC: Cloud computing RFI, what we heard and learned](https://www.ftc.gov/policy/advocacy-research/tech-at-ftc/2023/11/cloud-computing-rfi-what-we-heard-learned), November 16, 2023, 102 comments and the themes
- [PYMNTS: FTC grills Microsoft rivals](https://www.pymnts.com/antitrust/2026/ftc-grills-microsoft-rivals-to-bolster-antitrust-probe/), February 13, 2026, the reported demands to competitors and the 2024 investigation
- [Bloomberg: FTC ratchets up Microsoft probe](https://www.bloomberg.com/news/articles/2026-02-13/ftc-ratchets-up-microsoft-probe-queries-rivals-on-cloud-ai), February 13, 2026
