+++
title = "Trust & Safety"
description = "Moderation for any product where people post, chat or trade: policies, report queues, automated detection with review, penalties, appeals and reporting duties."
category = "Building Blocks"
part = "Trust & Abuse"
aliases = ["security/trust-and-safety"]
order = 476
tags = ["security", "trust-and-safety", "moderation", "abuse", "child-safety", "audit"]
+++

Any product where one user can reach another needs moderation: a game with chat, a social app, a marketplace, a review site, a SaaS tool with shared workspaces. The rest of this section defends the system from attackers; this page defends users from each other. The "attack" is often legal speech in the wrong place, the attacker often a customer you want to keep, and the evidence a message, image or voice clip someone has to judge.

Trust and safety is a system, not a team's inbox: a specification (the policy), an intake (reports and detection), a decision engine (automation and people), outputs (penalties and notices), a correction loop (appeals), a record (the audit trail) and a public account (transparency reports). Each part is ordinary engineering; failures come from building one part well and skipping the others. A good classifier with no appeals path bans innocent people at scale, and a report button with no queue behind it teaches users reporting is pointless.

The Fair Play Alliance and the ADL's Center for Technology and Society frame it in three parts: **policy** (rules of conduct), **procedure** (how infractions are handled and the people affected told) and **product** (the reporting, assessment, penalty, measurement and feedback systems that enforce the policy) ([FPA and ADL: Planning a Penalty and Reporting System](https://thrivingingames.org/wp-content/uploads/2020/12/FPA-Framework-Planning-Penalty-Reporting-System.pdf)). Their guide targets games, but the framing isn't game-specific.

## Policy Is the Specification

Decisions are only as consistent as the rules, so the policy comes first, in two layers:

- **Public rules** (community standards, a code of conduct, prohibited listings) users can read and notices can cite.
- **Enforcement guidelines** for moderators and models: definitions, examples on both sides of each line, the evidence a decision needs, and the penalty for each violation at each ladder step.

Community-built platforms add a third layer: each community's own rules, enforced by volunteer moderators on top of the sitewide policy, as Reddit and Discord do ([Volunteer Moderation & Community Governance](/books/user-generated-platforms/volunteer-moderation#two-tiers-of-rules)).

Make the categories data: one enum shared by the report form, classifiers, moderator console, penalty ladder, notice templates and transparency report: `harassment`, `hate`, `sexual_content`, `child_safety`, `violent_extremism`, `self_harm`, `spam`, `fraud`, `impersonation`, `personal_information`, `illegal_goods`. If the form says "abusive" and the penalty table says "harassment", someone writes a mapping, and that's where your numbers stop adding up.

Version the policy as [Rules as Data](/docs/building-blocks/rules-as-data#effective-dates-and-versions) versions any rule: effective-dated, with every decision recording the version it applied. When the rule on a slur changes, last month's decisions were right under last month's rule, and an appeal reviews them under the version in force.

The FPA guide warns against the commonest shortcut: staff applying penalties ad hoc as they encounter bad behavior. It advises being clear on who can issue, modify or revoke penalties, tracking every penalty issued or modified and why, and sending even a staff member's complaint through the reporting system. That's [least privilege](/docs/security/authorization#least-privilege) for enforcement.

## Reports and Queues

A report is a signal, not a verdict. Users report things that break no rule (an opponent who beat them, a seller slow to reply), coordinate false reports against people they dislike, and report real abuse under the wrong category. Design for all three.

**Capture context at report time.** The report names the reporter, the subject (account, message, listing, match), the category, an optional comment and a pointer to the evidence as it was when reported: message ID and text, image hash, audio clip, listing version. Content gets edited and deleted; the moderator judges the snapshot ([Audit Trails](/docs/building-blocks/audit-trails#snapshot-what-changes-underneath-you) makes the same point).

**Group reports into cases.** Fifty reports about one message are one decision. Group by subject and time window, link every report to its case, and let the count and diversity of reporters raise priority.

**Prioritize by harm, then by age.** Sorting by arrival buries a threat of violence behind ten thousand spam reports. Priority comes from category severity, then signals (reporter credibility, distinct reporters, the subject's history, classifier scores), then age. Child safety and threats to life go to a separate, staffed queue with its own response target, never behind the general backlog.

**Weigh reporters.** Track each reporter's upheld rate and feed it into priority; repeated bad-faith reporting is itself a violation (abuse of the reporting system) with its own penalty.

**Close the loop with the reporter.** Tell reporters action was taken, without naming the penalty or the person. Silence teaches them to stop reporting.

```sql
CREATE TABLE moderation_cases (
  id               UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id        UUID NOT NULL REFERENCES tenants (id),
  subject_type     TEXT NOT NULL CHECK (subject_type IN ('account', 'message', 'media', 'listing', 'profile')),
  subject_id       UUID NOT NULL,
  category         TEXT NOT NULL,
  priority         SMALLINT NOT NULL,
  source           TEXT NOT NULL CHECK (source IN ('user_report', 'proactive', 'trusted_flagger', 'legal_request')),
  state            TEXT NOT NULL DEFAULT 'open'
                     CHECK (state IN ('open', 'in_review', 'decided', 'escalated', 'closed')),
  evidence_ref     TEXT NOT NULL,
  report_count     INTEGER NOT NULL DEFAULT 0,
  opened_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  decided_at       TIMESTAMPTZ
);

CREATE TABLE reports (
  id               UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id        UUID NOT NULL REFERENCES tenants (id),
  case_id          UUID NOT NULL REFERENCES moderation_cases (id),
  reporter_id      UUID NOT NULL REFERENCES users (id),
  category         TEXT NOT NULL,
  comment          TEXT,
  reported_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

The `evidence_ref` points into an evidence store with its own access controls and retention, not the live content table. Child-safety evidence has stricter rules (below).

## Automated Detection, Human Review

At real scale most moderation is automated. Xbox's 2025 transparency report says 14.8 billion pieces of content were proactively scanned, 2.5% was identified as harmful or policy-violating, and "65% of user reports and 97% of total reports were processed using automated systems" ([Xbox Transparency Report 2025](https://cms-assets.xboxservices.com/assets/8b/d9/8bd9775f-8742-4f12-ae2f-b296307316e7.pdf?n=2834905.pdf)). The question is where the humans sit.

Three kinds of detection fail differently:

- **Hash matching** finds copies of content already judged: known child sexual abuse imagery, known terrorist content, your own removed images. Precise, and finds nothing new.
- **Rules and lists** (blocked terms, link and phone-number patterns, velocity limits on new accounts) are cheap, explainable and easily evaded with spacing, look-alike characters and slang. Commercial filters advertise handling those evasions; Microsoft's Community Sift lists "subversions, acronyms, l33T speak, emojis" ([Microsoft: Community Sift](https://developer.microsoft.com/en-us/games/products/community-sift/)).
- **Classifiers** (text, image, audio and behavior models) find new content and patterns, produce scores rather than answers, and drift as language and abuse change.

Turn scores into decisions with bands, as [Matching & Merging](/docs/building-blocks/record-linkage#review-bands) does for record links: above the upper threshold the system acts, between thresholds a person reviews, below the lower one nothing happens. Set bands per category, because costs differ. Auto-removing spam at a 2% false positive rate is fine; auto-banning for harassment at that rate means thousands of wrongful bans a week, each a support ticket and an appeal. How the largest platforms do it (classifier scores ordering human review, vendors and outsourced reviewers, prevalence as the measure) is in [Moderation at Scale](/books/user-generated-platforms/moderation-at-scale#classifiers-as-prioritizers).

Keep the automation honest:

- **Act on content before accounts.** Hiding a message is cheap to undo; suspending an account is not. Let automation remove, blur or hold content freely; require higher confidence, or a person, for account penalties.
- **Sample automated decisions** into a daily human QA queue by category, and measure precision from the samples. Xbox names "a robust quality assurance program, moderator reviews, a suite of player reporting tools, and an appeals process" as its safeguards on automation.
- **Watch the appeal reversal rate** of automated decisions as a first-class model metric.
- **Record the model and threshold** on every automated decision (below).

Anything built on a language model inherits [AI & LLM Security](/docs/security/ai-security): the content under review is attacker-controlled, so the message being judged can inject the moderation prompt. A model that classifies is safer than one that acts; keep the action in code.

## Penalties and Escalation Ladders

A penalty system answers two questions for every violation: how severe was it, and has this person done it before? Write the answer down as a ladder per category, not moderator discretion.

| Step | Typical penalty | Applies to |
| --- | --- | --- |
| 1 | Warning with the content shown and the rule cited | First minor violation |
| 2 | Feature restriction (chat, posting, messaging, listing) for a short period | Repeat minor, first moderate |
| 3 | Longer feature restriction or temporary suspension | Continued violations |
| 4 | Long suspension | Severe, or a long pattern |
| 5 | Permanent ban, with device or payment-instrument bans where evasion is likely | Zero-tolerance categories, any step |

Three rules make ladders work:

- **Severity can skip steps.** Some categories go straight to the top on a first offense. Xbox's report says that at Xbox Game Studios, violations of its child sexual exploitation, grooming and violent extremism policies mean removal and a permanent suspension "even if it is a first offense".
- **Strikes expire.** A violation two years ago shouldn't weigh like one yesterday. Each strike carries a `valid_during` range and the ladder counts strikes in force, giving reformed users a path back.
- **Restrict the feature that was abused.** Someone who harasses in chat can lose chat and keep everything else, which protects others without taking away a product they paid for. In Xbox's ladder, repeated violations lead to longer suspensions and "can culminate in a 12-month suspension of social features", with permanent account suspensions or device bans for particularly egregious violations.

```sql
CREATE TABLE penalties (
  id                 UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id          UUID NOT NULL REFERENCES tenants (id),
  account_id         UUID NOT NULL REFERENCES users (id),
  decision_id        UUID NOT NULL,                  -- the decision that imposed it (below)
  kind               TEXT NOT NULL CHECK (kind IN
                       ('warning', 'feature_restriction', 'suspension', 'permanent_ban')),
  restricted_feature TEXT,
  ladder_step        SMALLINT NOT NULL,
  valid_during       TSTZRANGE NOT NULL,
  revoked_at         TIMESTAMPTZ,
  revoked_reason     TEXT
);
```

Enforcement reads penalties where they matter (sign-in, posting, messaging, joining a session), not just in the moderation console, caching briefly with explicit invalidation when a penalty starts or is revoked.

Every ban invites evasion through new accounts, so a ban without links to devices, payment instruments and other signals is a speed bump. Linking accounts to one person is a [Matching & Merging](/docs/building-blocks/record-linkage) problem with the usual rule: link with evidence, review the uncertain middle, never merge two people because they share a household router ([What Linked Accounts Prove](/docs/building-blocks/abuse-and-account-takeover#what-linked-accounts-prove)).

## Notices and Statements of Reasons

A penalty nobody explains can't be learned from or contested. Every decision against a user gets a notice: what was actioned, which rule it broke, how it was detected (report, automation, person), how long it lasts and how to appeal. The Santa Clara Principles, a civil-society moderation standard, ask for notice to "each user whose content is removed, whose account is suspended", naming the specific guideline, how the content was detected, and how to appeal including any time limits ([Santa Clara Principles 2.0](https://santaclaraprinciples.org/)).

In the EU this is law. The Digital Services Act requires hosting providers to give affected users a statement of reasons. Under Article 17(3), that statement gives the type of restriction with its duration and territorial scope, the facts and circumstances relied on, information on the use of automated means, and the legal or contractual ground with an explanation ([DSA Transparency Database: Documentation](https://transparency.dsa.ec.europa.eu/page/documentation)). Online platforms must also submit statements of reasons, without personal data, to a public database (Article 24(5)), whose front page counted more than 4.5 billion statements submitted in the last 180 days as of October 26, 2026 ([DSA Transparency Database](https://transparency.dsa.ec.europa.eu/)). Its fields record whether automated means detected the content and whether the decision was fully, partially or not automated. I store exactly that on every decision, EU or not. Why these duties attach to hosts, and why liability under Section 230, the DMCA and the DSA turns on what the host knew, is in [The Law of Hosting User Content](/books/user-generated-platforms/hosting-liability#knowledge-is-the-trigger).

Build notices from the decision record, not free text: category, policy version, evidence excerpt, automation level and penalty come from the data, and a template per locale turns them into words. Send them through the normal [notification](/docs/building-blocks/notifications) path and keep them visible in the account (a "your standing" page) so they aren't lost in an inbox.

## Appeals

Moderation makes mistakes, and appeals find them. Xbox handled over 332,000 appeals ("case reviews") in 2025 and reinstated 26% ([Xbox Transparency Report 2025](https://cms-assets.xboxservices.com/assets/8b/d9/8bd9775f-8742-4f12-ae2f-b296307316e7.pdf?n=2834905.pdf)). A system without appeals makes those mistakes silently.

- **A different reviewer.** Santa Clara asks for review by a person or panel not involved in the original decision, who understands the language and cultural context, with a chance for the user to add information and a result with understandable reasoning. Enforce "not the original reviewer" in data, as [Support Access](/docs/security/support-access#approvals-and-nobody-approves-their-own) enforces separate approvers.
- **Proportionate.** Not every warning needs an appeal; Xbox offers case reviews when an enforcement exceeds a certain length. Every suspension and ban does.
- **Outcomes are decisions too.** An appeal upholds, modifies or reverses, and each outcome is a new decision record pointing at the one it reviewed, never an edit to it ([Amend, Don't Overwrite](/docs/building-blocks/audit-trails#amend-don-t-overwrite)).
- **Reversals feed back.** A reversal shows which reviewer, rule or model was wrong. Report reversal rates by category, detection source and model version, and treat a rising rate as an incident.
- **Restore everything.** A reversed ban restores the account, content and purchases, removes the strike, and the notice says so.

## Child Safety

Child safety is the one area where the law sets obligations with deadlines, and the response can't be improvised.

**Reporting in the United States.** Under 18 U.S.C. § 2258A, a provider that obtains actual knowledge of facts or circumstances indicating an apparent violation of the federal child sexual exploitation statutes must report to the CyberTipline of the National Center for Missing & Exploited Children (NCMEC) "as soon as reasonably possible" ([18 U.S.C. § 2258A](https://www.law.cornell.edu/uscode/text/18/2258A)). A completed report is treated as a request to preserve the reported contents for one year. Knowing and willful failure to report carries fines that, as of October 2026, run up to $850,000 for a first failure and $1,000,000 for later ones for providers with at least 100 million monthly active users, and up to $600,000 and $850,000 for smaller providers.

The statute doesn't require providers to monitor users or to "affirmatively search, screen, or scan", but once you know, you must report. Xbox's report says Microsoft reports all apparent child sexual exploitation imagery and grooming to NCMEC "as required by US law"; 1,254 of its 2025 reports came from Xbox. Other countries have their own regimes; counsel maps them, and the system supports a report per jurisdiction. How platforms run the reporting duty, preservation and hash lists at scale, including the REPORT Act's changes and the EU and UK regimes, is in [Child Safety: Detection & Reporting](/books/user-generated-platforms/child-safety#the-reporting-duty).

**Hash matching for known imagery.** PhotoDNA hashes an image and compares it against databases of hashes of previously identified illegal images; it "cannot be used to identify a person or object in an image", the hash is not reversible, and Microsoft provides it free to qualified organizations, including as a cloud service ([Microsoft: PhotoDNA](https://www.microsoft.com/en-us/photodna)). Any service accepting user images should match uploads against known hashes before they're visible.

**Build the path before you need it:**

- **A dedicated category and queue** with trained, designated reviewers, its own response target and an escalation to whoever files the report.
- **Restricted evidence.** A separate store, access limited to those who must see it, every view logged ([Log Access, Not Just Changes](/docs/building-blocks/audit-trails#log-access-not-just-changes)), nothing downloadable or forwardable through ordinary tools. Preservation overrides normal [retention](/docs/building-blocks/data-retention#retention-windows) for exactly the period the law requires.
- **Immediate account action** (the zero-tolerance step) without notice text that would tip off an investigation where counsel says not to.
- **Grooming signals, not just imagery.** Adults contacting many minors, moving conversations off-platform, requesting images: behavior detection matters as much as content detection. Defaults limiting who can contact young users are a moderation feature; [Children's Privacy & Age Assurance](/docs/compliance/childrens-privacy) covers age assurance and the defaults the law expects for minors.

The same staffed path handles threats to life. Xbox's report calls threats of self-harm the most common real-world concern on its platform and says it sent 10,051 referral messages to players for counseling through the Crisis Text Line or international partners in 2025.

## Auditing Moderation Decisions

Every decision, automated or human, is an [audit record](/docs/building-blocks/audit-trails#automated-and-ai-decisions): who or what decided, on what evidence, under which rule, with which result. It's the evidence in an appeal, a regulator's inquiry, a press story and sometimes a lawsuit, and "the model did it" isn't an answer.

```sql
CREATE TABLE moderation_decisions (
  id                   UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id            UUID NOT NULL REFERENCES tenants (id),
  case_id              UUID NOT NULL REFERENCES moderation_cases (id),
  reviews_decision_id  UUID REFERENCES moderation_decisions (id),
  actor_type           TEXT NOT NULL CHECK (actor_type IN ('system', 'moderator', 'appeal_reviewer')),
  actor_id             UUID,
  automation_level     TEXT NOT NULL CHECK (automation_level IN ('full', 'partial', 'none')),
  is_detected_automatically BOOLEAN NOT NULL,
  model_version        TEXT,
  score                NUMERIC(5, 4),
  threshold            NUMERIC(5, 4),
  policy_version       TEXT NOT NULL,
  category             TEXT NOT NULL,
  outcome              TEXT NOT NULL CHECK (outcome IN
                         ('no_violation', 'content_removed', 'penalty_applied', 'upheld', 'modified', 'reversed')),
  rationale            TEXT,
  decided_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT moderation_decisions_reviewer_check
    CHECK (reviews_decision_id IS NULL OR actor_type = 'appeal_reviewer')
);

ALTER TABLE penalties ADD FOREIGN KEY (decision_id) REFERENCES moderation_decisions (id);
```

Moderators are privileged users who read other people's private messages, so audit their work as [Support Access](/docs/security/support-access#logging-support-access) audits support: every case opened, every piece of evidence viewed, every decision made. Then review it: decision rates per moderator against peers, decisions on accounts the moderator is connected to, a reversal rate far above the team's.

## Transparency Reporting

A transparency report is the system describing itself in public; with decisions recorded as above, it's a query. Santa Clara's "Numbers" principle asks for actions against content and accounts by rule category and by country or region, appeals and their outcomes, and regular, machine-readable reporting. Xbox's report models what's worth publishing: proactive volume and share found violating, reports received and share actioned, restrictions by category, automated versus manual processing, appeals and reinstatement rates, and child-safety referrals.

Two rules keep it honest. Define every number once, in the code behind internal dashboards, so public and internal figures can't drift. And publish denominators: "we removed 2 million posts" means nothing without how many were reviewed, reported and appealed. The mandatory reports filed under the DSA and in the UK, Australia and US states, and how to produce them as queries, are in [Transparency Reporting](/books/user-generated-platforms/transparency-reporting#making-the-report-a-query).

## Moderator Wellbeing

People who review the worst content carry its cost. The FPA guide says exposure to negativity in complaints and appeals "can take its toll", even a single occurrence can be damaging, and it asks whether staff have access to counseling, whether roles rotate to avoid prolonged exposure, whether paid time off is supported and whether the team knows the signs of desensitization. It also notes that "passing judgment on behavior is more taxing than almost any other support request yet lumped together as part of day-to-day support": an argument for a separate team with its own staffing model, not a tab in the support tool.

Tooling helps. Xbox credits automation with reducing "human exposure to sensitive content" and focusing moderators on nuanced cases; Community Sift offers optional image blurring to shield moderators from disturbing visuals. Build in blurred media by default with a deliberate reveal, the least content needed for the decision, and routing that spreads the most harmful categories across trained people instead of whoever is next in the queue.

## Checklist

- **A versioned policy** with public rules, internal guidelines and one category enum used by reports, models, penalties, notices and reports to the public.
- **Reports grouped into cases** with evidence snapshots, priority by severity then signals then age, reporter credibility, and outcomes sent back to reporters.
- **Detection in bands per category,** content actions before account actions, daily QA samples and the reversal rate tracked per model version.
- **A penalty ladder per category,** with zero-tolerance skips, expiring strikes, feature restrictions, and enforcement at every entry point.
- **A notice for every action** naming the rule, the detection method, the duration and the appeal path; statements of reasons and database submissions where the DSA applies.
- **Appeals reviewed by someone else,** recorded as new decisions, with reversals restoring everything and feeding back into models and guidelines.
- **A child-safety path** with designated reviewers, hash matching, restricted and preserved evidence, and reporting to NCMEC and other required authorities.
- **Every decision audited** with actor, automation level, model and threshold, policy version and evidence, and moderators' own access logged and reviewed.
- **A transparency report** computed from decision records, with denominators.
- **Wellbeing designed in:** blurred media, minimal exposure, rotation, counseling and a staffing model of its own.

## References

**Specifications**

- [18 U.S.C. § 2258A](https://www.law.cornell.edu/uscode/text/18/2258A), providers' duty to report apparent child sexual exploitation to NCMEC's CyberTipline, one-year preservation, fines for knowing failures, and no duty to monitor
- [European Commission: DSA Transparency Database](https://transparency.dsa.ec.europa.eu/), statements of reasons submitted by online platforms and the running count
- [European Commission: DSA Transparency Database documentation](https://transparency.dsa.ec.europa.eu/page/documentation), what Article 17(3) requires in a statement of reasons, automation fields, and no personal data under Article 24(5)

**Reference**

- [Santa Clara Principles 2.0](https://santaclaraprinciples.org/), numbers, notice and appeal principles for content moderation
- [Fair Play Alliance and ADL: Planning a Penalty and Reporting System](https://thrivingingames.org/wp-content/uploads/2020/12/FPA-Framework-Planning-Penalty-Reporting-System.pdf), policy, procedure and product, consistent penalties, and the toll on staff
- [Microsoft: PhotoDNA](https://www.microsoft.com/en-us/photodna), hash matching of known illegal images, non-reversible hashes, and free access for qualified organizations

**In practice**

- [Xbox Transparency Report 2025](https://cms-assets.xboxservices.com/assets/8b/d9/8bd9775f-8742-4f12-ae2f-b296307316e7.pdf?n=2834905.pdf), proactive and reactive volumes, automation share and safeguards, enforcement ladder, appeals, NCMEC and Crisis Text Line figures
- [Microsoft: Community Sift](https://developer.microsoft.com/en-us/games/products/community-sift/), text, image, video and username classification, evasion handling, escalation to humans and image blurring for moderators
