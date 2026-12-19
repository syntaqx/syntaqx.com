+++
title = "Licensing Disputes"
description = "Microsoft's Listed Providers rule and the CISPE settlement, Broadcom's VMware licensing changes and the lawsuits and complaints they drew, as of December 2026."
category = "Hosting & Cloud Industry"
order = 2206
part = "Market Rules and Compliance"
tags = ["licensing", "microsoft", "vmware", "broadcom", "cispe", "competition"]
+++

A cloud's price is partly someone else's software. Windows Server, SQL Server and Office run on most clouds under Microsoft's licensing terms, and a hosting provider's virtualization layer has very often been VMware, under VMware's. When a licensor that also sells a cloud changes the terms for running its software on rival clouds, or a new owner changes the terms for running a hypervisor at all, the providers' costs move overnight and they can't switch quickly. That is what happened in the two great licensing disputes of the 2020s:

- **Microsoft's 2019 restriction** on bringing licenses to the largest rival clouds, which European providers took to the European Commission and settled in 2024.
- **Broadcom's 2023 to 2026 rebuild** of VMware's licensing and partner program after its acquisition, which drew lawsuits from customers and a court challenge to the merger's clearance.

This chapter tells both with dates and current status, as of December 19, 2026. Open source license changes (MongoDB, Elastic, Redis, HashiCorp) are [Open Source & the Clouds](/books/hosting-and-cloud/open-source-and-the-clouds); control panel licensing is [Control Panel Licensing & the Alternatives](/books/hosting-and-cloud/control-panel-licensing); the regulators' wider cases are [Competition Cases](/books/hosting-and-cloud/competition-cases). It adds `byol_declarations` to [the core data model](/books/hosting-and-cloud/hosting-and-cloud-business#the-core-data-model).

## How the Providers Do It

| Licensor | What changed | Who it hit | Status, December 2026 |
| --- | --- | --- | --- |
| **Microsoft** | From October 1, 2019, licenses without License Mobility rights can't be redeployed on "Listed Providers'" dedicated servers: Microsoft, Alibaba, Amazon (including VMware Cloud on AWS) and Google. October 2022 terms added the Flexible Virtualization Benefit for other outsourcers | Customers bringing their own licenses to AWS and Google Cloud; European providers on the other side of the line | CISPE's complaint withdrawn under a July 11, 2024 settlement; its monitor rates Microsoft "Green" (September 2026). Google's complaint withdrawn November 28, 2025. A UK class action over Windows Server on rival clouds was certified April 21, 2026, with Microsoft seeking to appeal |
| **Broadcom (VMware)** | After closing the acquisition on November 22, 2023: end of perpetual licenses and support renewals announced December 11, 2023; the cloud service provider program and white-label model phased out in the EEA from October 31, 2025 | Enterprises on perpetual licenses; hosting providers reselling VMware | AT&T suit settled November 2024; T-Mobile won a support injunction that ran to August 3, 2026; Tesco suit pending with a trial window opening November 1, 2027; CISPE's challenge to the merger clearance (T-503/25) pending; Commission investigating under case AT.40924, with no charges announced; Japan's competition authority closed its probe with no action on July 3, 2026 |

Both cases turn on the same asymmetry: the software is a small share of what the provider sells but can't be swapped out in a contract cycle. Windows workloads need Windows licenses, and a VMware estate needs a migration project to leave.

## How It Got Here

- **August 1, 2019:** Microsoft announced updated licensing rights for dedicated hosted cloud services, effective October 1, 2019, creating the Listed Providers category.
- **May 26, 2022:** Broadcom announced the VMware acquisition, about $61 billion in cash and stock plus $8 billion of VMware net debt; it closed November 22, 2023.
- **October 2022:** Microsoft's Product Terms update extended rights for Software Assurance and subscription customers to run on "Authorized Outsourcers'" shared servers (the Flexible Virtualization Benefit), while keeping Listed Providers excluded.
- **November 2022:** CISPE filed a complaint with the European Commission about Microsoft's licensing.
- **December 11, 2023:** Broadcom announced the end of sale of perpetual licenses and of support renewals for perpetual offerings, "beginning today (effective dates will vary)."
- **July 11, 2024:** CISPE and Microsoft settled.
- **August 29, 2024:** AT&T sued Broadcom in New York over support for its perpetual licenses.
- **September 2024:** Google's complaint to the Commission about Microsoft's cloud licensing became public.
- **July 24, 2025:** CISPE filed an action at the EU General Court to annul the Commission's 2023 clearance of Broadcom's acquisition of VMware (T-503/25).
- **October 31, 2025:** Broadcom began phasing out the VMware cloud service provider program and white-label model in the EEA.
- **November 2025:** the Commission opened its DMA cloud investigations, and Google withdrew its complaint on November 28.
- **2026:** VCSP contracts not renewed after January 26; the Commission's formal information request to Broadcom on February 26; CISPE's complaint to DG COMP on March 19; the UK class action against Microsoft certified on April 21; JFTC closure on July 3; the EU General Court's refusal to suspend the information request on August 3; ECCO's fourth report in September.

## Microsoft and the Listed Providers

Microsoft's outsourcing guidance draws the line: "An Authorized Outsourcer is any entity that is not a Listed Provider nor using a Listed Provider for data center resources." The Listed Providers are Microsoft, Alibaba, Amazon (including VMware Cloud on AWS) and Google. Customers can bring licenses with License Mobility through Software Assurance to any provider, but licenses without mobility rights, which before October 2019 could be deployed on dedicated hosts at any provider, can't be redeployed on Listed Providers' servers. The concern regulators heard is that a customer who already owns the licenses pays more to run them on AWS or Google Cloud than on Azure.

European providers' complaint ran the other way: they weren't Listed Providers, but they wanted the terms Azure customers got. In the CISPE settlement of July 11, 2024, CISPE withdrew its November 2022 complaint. In exchange, Microsoft agreed to:

- Build a product for European hosters within nine months, or CISPE could refile. It was described as "Azure Stack HCI for Hosters," with Windows 11 multi-session virtual desktops, free Extended Security Updates and pay-as-you-go SQL Server.
- Pay a lump sum for CISPE's costs, reported in the press at about €20 million.
- Accept an independent monitor.

AWS, Google and Alibaba were excluded from the settlement's benefits.

The monitor, the European Cloud Competition Observatory (ECCO), tracked delivery. Its first report (February 2025) rated Microsoft "Amber/Offtrack" over slow progress; its second (May 16, 2025) kept Amber, with both sides agreeing the product phase had ended because "the proposed product did not deliver," and gave Microsoft until July 10 to propose a commercially equivalent offer. Microsoft moved to Green in the third report (October 2025), and the fourth (September 2026) "maintains Microsoft's Green status," noting implementation of the July 2025 commitments and harmonized Extended Security Updates pricing. The same report rated Broadcom "Red – Critical."

Google pursued its own complaint, made public in September 2024, and withdrew it on November 28, 2025, after the Commission opened the DMA investigations that ended in AWS and Azure being designated gatekeepers on December 8, 2026 ([The EU: DMA Gatekeeper Designation](/books/hosting-and-cloud/competition-cases#the-eu-dma-gatekeeper-designation)). The UK CMA's cloud decision treated licensing in an appendix and folded it into its SMS investigation of Microsoft's business software ecosystem.

**The UK class action.** Customers are suing too. In *Stasi v Microsoft*, the Competition Appeal Tribunal certified a claim on April 21, 2026 for UK organizations that licensed Windows Server from Listed Providers and say Microsoft's licensing left them overcharged. The tribunal refused Microsoft permission to appeal on May 20, and the Court of Appeal has listed a hearing on its renewed application. A case management conference set for December 4 was vacated by consent, with no new date ([CAT case 1696/7/7/24](https://www.catribunal.org.uk/cases/16967724-dr-maria-luisa-stasi)). Certification decides that the claims can be heard together, not that they're right.

## Broadcom and VMware

Broadcom's changes after closing the VMware deal reached customers first, then providers, and drew a challenge to the deal itself.

**Customers.** On December 11, 2023 Broadcom announced the end of perpetual licenses and of support renewals for perpetual offerings, moving customers to subscriptions. AT&T sued Broadcom in New York state court on August 29, 2024, arguing that its contract entitled it to renew support for its perpetual licenses; the parties told the court on November 21, 2024 that they had a settlement in principle, with terms not disclosed. Tesco sued Broadcom, VMware and its reseller Computacenter in the UK High Court in 2025; as of June 2026 the trial was listed for a window from November 1, 2027 to February 25, 2028. I found no later change. Broadcom stopped supporting Tesco's estate in January 2026, and Tesco is paying for third-party support while it migrates.

Courts have ordered Broadcom to keep supporting customers while they leave, which matters to anyone still holding perpetual licenses:

- **Rijkswaterstaat.** In June 2025 a court in The Hague ordered up to two years of support for the Dutch infrastructure agency during its migration, at a reasonable price, with fines of up to €25 million for failing to provide it ([The Register, June 30, 2025](https://www.theregister.com/software/2025/06/30/vmware-must-support-dutch-govt-agencys-migration-judge/1261808)).
- **T-Mobile.** A New York court made Broadcom honor an option for extended support, with T-Mobile paying $5.28 million and posting a $500,000 undertaking. The injunction was due to expire on August 3, 2026 ([The Register, July 1, 2026](https://www.theregister.com/virtualization/2026/07/01/t-mobile-appears-to-be-quitting-vmware-and-fighting-a-very-familiar-battle-for-support-rights-on-the-way-out/5264750)). I found no report of what followed. <!-- source-gap: hc-tmobile-broadcom-after-injunction | status | What happened in T-Mobile USA v. Broadcom (N.Y. Sup. Ct. 654741/2025) after the support injunction's August 3, 2026 expiry | closes with: a docket entry, ruling or press report dated after August 3, 2026 | checked: 2026-12-19 -->

Broadcom sues as well. VMware brought a copyright case against Siemens in Delaware in March 2025, and at the end of September 2026 a judge dismissed its claims against several Siemens companies for lack of jurisdiction, without reaching the merits ([Bloomberg Law, October 1, 2026](https://news.bloomberglaw.com/ip-law/siemens-avoids-delaware-copyright-suit-over-data-center-software)).

**Providers.** Broadcom phased out the VMware Cloud Service Provider program and its white-label model in the EEA from October 31, 2025: no VCSP contract renewals after January 26, 2026, open opportunities to close by March 31, 2026, and a new program by invitation only. For a hosting provider reselling VMware-based private cloud, that meant either qualifying for the new program, buying licenses directly at enterprise terms, or migrating to another hypervisor. [Epilogue: Broadcom and VMware](/books/hosting-and-cloud/virtualization-and-vps#epilogue-broadcom-and-vmware) covers where the hosts went.

**The challenge.** CISPE filed an action at the EU General Court on July 24, 2025 to annul the Commission's 2023 clearance of the merger (Case T-503/25); the Commission's decision summary had been published on May 13, 2025, which is the date sometimes mistaken for the decision. CISPE lodged its reply to the Commission's defence on December 3, 2025. In late October 2026 the court refused Broadcom's request to see the names of the members backing CISPE, which must "remain confidential vis-à-vis Broadcom" ([CISPE, November 2, 2026](https://www.cispe.cloud/eu-general-court-finds-for-cispe/)). The case itself is undecided, and I found no hearing date.

**The Commission's investigation.** On March 19, 2026 CISPE filed a complaint with the Commission's competition directorate asking for interim measures against Broadcom's licensing practices. The Commission was already asking questions. On February 26 it had sent Broadcom a formal request for information in case AT.40924, VMware software licensing. Broadcom went to court over having to hand over in-house legal advice that US law protects, and on August 3 the President of the General Court refused to suspend the request ([order in T-280/26 R](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=celex%3A62026TO0280%2801%29)). Its action to annul the request is still pending. The request concerns possible tying or bundling, abusive prices, limits on interoperability and unfair contract terms ([Macfarlanes, September 7, 2026](https://www.macfarlanes.com/insights/102o0cz/broadcom-vmware-eu-general-court-again-weighs-in-favour-of-commissions-broad-in/)). As of December 2026 I found no statement of objections and no interim measures. In Japan, the Fair Trade Commission closed its VMware probe on July 3, 2026 without action, according to press reports.

## The Alternatives

For a provider whose costs depend on a licensor's terms:

| Approach | Model | Strengths | Failure modes | Who does it |
| --- | --- | --- | --- | --- |
| **Resell the licensor's subscription** | License-included instances, provider's agreement with the licensor | Simple for customers | Prices follow the licensor; margin squeezed | Every cloud for Windows Server |
| **Bring your own license** | Customer supplies licenses with mobility rights | Customer's existing investment | Listed Provider restrictions; audit exposure for the customer | AWS, Google Cloud, Azure, hosters |
| **Litigate or complain** | Courts and competition authorities | Can change terms for everyone | Years; settlements may exclude others | CISPE, AT&T, Tesco, Google |
| **Migrate off** | Replace the licensed layer with open source or another vendor | Removes the dependency | Migration cost; feature gaps | Hosts moving from VMware to KVM-based stacks |
| **Build your own** | Own hypervisor or OS stack | No licensor | Large engineering investment | Hyperscalers' own hypervisors |

## My Default

My default for a provider is to keep any licensed layer it can't replace in a year out of the core of its platform:

- Run an open-source hypervisor (KVM), and sell licensed software as license-included SKUs with the license fee as a pass-through, so a licensor's price change is a price change on that SKU and not a crisis.
- Where customers bring licenses, record what they declared and on what basis, because the licensor's audit goes to the customer and the customer comes to the provider.
- Treat a licensor's partner program as a contract that can end, with a migration plan priced before it does.

What would change this: a provider whose customers specifically buy VMware-compatible or Windows-heavy environments has to carry the license, and should then negotiate term length and price protection as hard as it negotiates power.

## How to Build It

License fees already have a home: a SKU with `pass_through = 'license'`, and for panels, `license_seats` in [Control Panel Licensing & the Alternatives](/books/hosting-and-cloud/control-panel-licensing#how-to-build-it); upstream open source licenses are `product_licenses` from [Open Source & the Clouds](/books/hosting-and-cloud/open-source-and-the-clouds#how-to-build-it). This chapter adds the customer's declaration when it brings its own license, so the provider can show what the customer claimed and what placement it got.

```sql
CREATE TABLE byol_declarations (         -- a license the customer says it brings
  id                UUID PRIMARY KEY DEFAULT uuidv7(),
  account_id        UUID NOT NULL REFERENCES accounts (id),
  resource_id       UUID NOT NULL REFERENCES resources (id),   -- the VM or host it runs on
  licensor          TEXT NOT NULL,       -- 'microsoft', 'oracle', 'broadcom', ...
  product           TEXT NOT NULL,       -- 'windows_server', 'sql_server_enterprise'
  basis             TEXT NOT NULL CHECK (basis IN ('license_mobility_sa',
                      'flexible_virtualization', 'dedicated_host_pre_2019', 'other')),
  quantity          NUMERIC NOT NULL,    -- cores, processors, users, as the licensor counts
  tenancy           TEXT NOT NULL CHECK (tenancy IN ('shared', 'dedicated_host', 'bare_metal')),
  declared_at       TIMESTAMPTZ NOT NULL,
  declared_by       TEXT NOT NULL,       -- typed actor
  valid_during      TSTZRANGE NOT NULL,  -- while the resource runs under it
  terms_version     TEXT NOT NULL        -- the licensor terms version the declaration cites
);
```

Notes on the sketch:

- **The declaration is the customer's.** The provider records it and its basis; it doesn't certify compliance, which is between customer and licensor.
- **Tenancy matters to the terms.** Several bases depend on dedicated hardware, so the declaration records the tenancy of the resource at the time, from [`virtual_machines.tenancy`](/books/hosting-and-cloud/hosting-and-cloud-business#one-resource-table).
- **Terms are versioned.** A declaration cites the licensor terms version in force, because the 2019 and 2022 changes made the same deployment compliant or not depending on its date.
- **License-included is a SKU.** When the provider supplies the license, it is a `pass_through = 'license'` SKU with its own price versions, so a licensor's price change is a new version with notice.
- **Events:** `byol_declaration.created` and `byol_declaration.ended` go through the [outbox](/docs/architecture/events#the-transactional-outbox) to billing (license-included SKUs stop rating) and to the customer's license reports.

## Auditing

- **Every BYOL declaration with its basis, quantity, tenancy and terms version,** so a customer facing a licensor audit can show what ran where and when.
- **License pass-through billed against what the provider paid the licensor,** per SKU and period.
- **Partner program terms and their end dates,** with the migration plan's status.

## What This Means for the System You Build

- **Know which licensed layers you can't replace quickly,** and price the migration before a licensor changes terms.
- **Sell licensed software as pass-through SKUs** so a licensor's change is a price version, not a margin crisis.
- **Record BYOL declarations** with basis, tenancy and the terms version.
- **Expect Listed Provider-style restrictions** to follow the licensor's competitive position, and the settlement terms to exclude the largest rivals.
- **Track the open cases** (T-503/25, AT.40924, Tesco) as dated risks to VMware-based products.

## References

**Microsoft**

- [Microsoft: Updated licensing rights for dedicated cloud](https://www.microsoft.com/en-us/licensing/news/updated-licensing-rights-for-dedicated-cloud), August 1, 2019, the Listed Providers and the October 1, 2019 effective date
- [Microsoft: Listed Providers](https://www.microsoft.com/licensing/docs/view/Listed-Providers), effective October 1, 2019
- [Microsoft: Outsourcing software management guidance](https://www.microsoft.com/licensing/guidance/Outsourcing), the Authorized Outsourcer definition, the 2019 and 2022 Product Terms changes and the Flexible Virtualization Benefit
- [CISPE: Settlement with Microsoft in the fair software licensing case](https://cispe.cloud/cispe-and-microsoft-agree-settlement-in-fair-software-licensing-case/), July 11, 2024, terms and exclusions
- [Tech Monitor: CISPE and Microsoft settle](https://www.techmonitor.ai/?p=407550), July 11, 2024, the reported amount
- [CISPE: ECCO first report on Microsoft](https://cispe.cloud/website_cispe/wp-content/uploads/2025/02/ECCO-first-report-Microsoft-FINAL.pdf), February 2025, Amber/Offtrack
- [CISPE: ECCO highlights new phase in agreement with Microsoft](https://cispe.cloud/ecco-highlights-new-phase-in-agreement-with-microsoft/), May 16, 2025, the product phase ending and the July 10 deadline
- [CISPE: Fourth ECCO report](https://www.cispe.cloud/website_cispe/wp-content/uploads/2026/09/2026_09-Fourth-ECCO-Report-FINAL.pdf), September 2026, Microsoft Green, Broadcom Red, the Commission request for information
- [PYMNTS: Google withdraws EU antitrust complaint](https://www.pymnts.com/antitrust/2025/google-withdraws-european-union-antitrust-complaint-targeting-microsoft-cloud-business/), November 28, 2025
- [Competition Appeal Tribunal: 1696/7/7/24, Stasi v Microsoft](https://www.catribunal.org.uk/cases/16967724-dr-maria-luisa-stasi), the certification, the appeal application and the vacated December 2026 conference

**Broadcom and VMware**

- [Broadcom: Acquisition announcement (8-K exhibit)](https://www.sec.gov/Archives/edgar/data/1730168/000119312522160371/d323890dex991.htm), May 26, 2022, consideration and assumed debt
- [Broadcom: Completion of the VMware acquisition (8-K exhibit)](https://www.sec.gov/Archives/edgar/data/1730168/000114036123054354/ef20015100_ex99-1.htm), November 22, 2023
- [VMware: VMware by Broadcom business transformation](https://news.vmware.com/company/vmware-by-broadcom-business-transformation), December 11, 2023, end of perpetual licenses and support renewals
- [The Register: Broadcom and VMware cloud partners](https://www.theregister.com/2026/01/31/broadcom_vmware_cloud_partners/), the EEA VCSP phase-out dates
- [Legal Dive: Broadcom and AT&T settle](https://www.legaldive.com/news/broadcom-att-vmware-settlement-licensing-support-lawsuit/733955/), November 22, 2024, the filing and the settlement in principle
- [The Register: Tesco v. Broadcom trial window](https://www.theregister.com/a/5256133), June 17, 2026, the trial window, the end of support and the migration
- [The Register: VMware must support Dutch government agency's migration](https://www.theregister.com/software/2025/06/30/vmware-must-support-dutch-govt-agencys-migration-judge/1261808), June 30, 2025, the Rijkswaterstaat ruling
- [The Register: T-Mobile appears to be quitting VMware](https://www.theregister.com/virtualization/2026/07/01/t-mobile-appears-to-be-quitting-vmware-and-fighting-a-very-familiar-battle-for-support-rights-on-the-way-out/5264750), July 1, 2026, the injunction, its terms and its expiry
- [Bloomberg Law: Siemens avoids Delaware copyright suit](https://news.bloomberglaw.com/ip-law/siemens-avoids-delaware-copyright-suit-over-data-center-software), October 1, 2026, the dismissal for lack of jurisdiction
- [CISPE: Action to annul the Broadcom and VMware clearance](https://www.cispe.cloud/?p=24784), July 24, 2025, Case T-503/25
- [CISPE: Reply to the Commission's defence](https://www.cispe.cloud/?p=25170), December 3, 2025, and the summary publication date
- [CISPE: Complaint to DG COMP](https://www.cispe.cloud/?p=25724), March 19, 2026, interim measures
- [CISPE: EU General Court finds for CISPE](https://www.cispe.cloud/eu-general-court-finds-for-cispe/), November 2, 2026, the confidentiality order in T-503/25
- [EUR-Lex: Order in Case T-280/26 R, Broadcom and VMware v Commission](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=celex%3A62026TO0280%2801%29), August 3, 2026, the information request in AT.40924 and the refusal to suspend it
- [Macfarlanes: Broadcom/VMware and the Commission's information gathering powers](https://www.macfarlanes.com/insights/102o0cz/broadcom-vmware-eu-general-court-again-weighs-in-favour-of-commissions-broad-in/), September 7, 2026, what the request covers and the pending main action
- [PYMNTS: Japan closes Broadcom VMware antitrust probe](https://www.pymnts.com/cpi-posts/japan-closes-broadcom-vmware-antitrust-probe/), July 4, 2026, the July 3 closure
