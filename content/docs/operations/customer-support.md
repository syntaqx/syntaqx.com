+++
title = "Customer Support Operations"
nav_title = "Customer Support"
description = "Running support as a system: channels, tickets with states and context, classify and route, macros, bots that hand off, escalation, metrics and QA."
category = "Operations"
order = 2508
tags = ["operations", "support", "customer-service", "automation", "tickets"]
+++

Every other system's failures show up in support: a charge that unlocked nothing, a taken-over account, a decision the customer thinks wrong, an outage at dinner. Each becomes a contact from someone frustrated and sometimes not who they claim. Support has a consumer product's volume, the spikes of every launch and incident, and staff who can change accounts and move money, so this page treats it as an engineered system.

The staff side of data access is [Support Access & Internal Tools](/docs/security/support-access), and the rules for automated agents are in [AI Agents in the Product](/docs/building-blocks/ai-agents). A store's version, where most contacts ask where an order is, is the Commerce volume's [Customer Service](/books/commerce/customer-service).

## Channels

Customers use more doors than most teams plan for:

| Channel | Strengths | Costs |
| --- | --- | --- |
| Help center (web, and inside the product) | Answers common questions without a contact; searchable; localized once | Goes stale every release unless owned |
| Ticket form | Structured fields, attachments, asynchronous | Customers pick the wrong category; slow by design |
| In-product entry point | The product fills in context; no app switch | A surface to build, update and localize on every platform |
| Chat or messaging | Fast for simple cases | Staffing across time zones; long sessions for hard cases |
| Email | Universal, asynchronous | Unstructured, easy to spoof, hard to authenticate |
| Phone | Fastest for urgent and complex cases; required in some industries | Support's most expensive minute; recording and payment rules apply |
| Community (forums, social) | Scales through other customers; spots outages early | Never a channel for anything involving an account |
| Platform or partner support | App stores, marketplaces and resellers own their transactions | You don't control the outcome but still get the upset customer |

My default: an in-product entry point deep-linking to the right article or form, a public help center with the same articles for people who can't sign in, and a ticket form or messaging behind both. Phone where the business or law needs it, on the same ticket. Community channels for announcements and peer help, with a standing reply that moves account questions to a private channel.

Every channel feeds **one ticket model**. A customer who emails, chats, then calls is one person with one problem; an agent who can't see the email has to ask again.

## The Ticket

A ticket records one problem for one customer, with a conversation attached. The conversation usually lives in a helpdesk product; the product's database keeps the fields needed to route, act and report:

```sql
CREATE TABLE support_tickets (
  id                UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id         UUID NOT NULL,
  account_id        UUID REFERENCES accounts (id),   -- null when the customer can't sign in
  channel           TEXT NOT NULL CHECK (channel IN
                      ('in_product', 'web_form', 'messaging', 'email', 'phone', 'partner')),
  category          TEXT NOT NULL,
  category_source   TEXT NOT NULL CHECK (category_source IN ('customer', 'classifier', 'agent')),
  priority          TEXT NOT NULL CHECK (priority IN ('urgent', 'high', 'normal', 'low')),
  locale            TEXT NOT NULL,
  state             TEXT NOT NULL DEFAULT 'new' CHECK (state IN
                      ('new', 'waiting_on_agent', 'waiting_on_customer',
                       'waiting_on_third_party', 'solved', 'closed')),
  assignee          TEXT,                            -- typed actor: 'agent:<id>', 'bot:<flow>'
  helpdesk_xid      TEXT,                            -- the helpdesk's own ticket ID
  linked_incident_id UUID,                           -- set when the cause is a known incident
  opened_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  first_response_at TIMESTAMPTZ,
  solved_at         TIMESTAMPTZ,
  reopened_count    INTEGER NOT NULL DEFAULT 0
);
```

`account_id` is nullable because the hardest tickets come from people who can't sign in. `category_source` separates the customer's choice, the classifier's and the agent's correction, so you can measure each.

### Ticket States

States answer one question: whose move is it? Zendesk's defaults are a good public reference: **Pending** means the agent is "waiting on information from the requester", **On-hold** means waiting on "someone other than the requester", such as a supervisor or developer, and **Solved** gives the interaction a defined end ([Zendesk: About ticket fields](https://support.zendesk.com/hc/en-us/articles/4408843029658-About-Zendesk-Support-ticket-fields)). My machine maps onto that:

- `new` becomes `waiting_on_agent` once it's classified and routed.
- An agent's reply moves it to `waiting_on_customer`; the customer's moves it back.
- `waiting_on_third_party` is for escalations to engineering, a partner or a payment processor. The customer still sees it open, and your promise's clock keeps running.
- `solved` is set by whoever resolved it, and becomes `closed` after a quiet period. A reply in that period reopens it to `waiting_on_agent` and increments `reopened_count`; a reply after closing starts a new linked ticket.

Tickets that become something else (a moderation report, a dispute, a security incident, a legal request) stay linked but leave this machine: that process decides the outcome, not support.

### Context Comes With the Ticket

A ticket that says "it's not working" costs an agent ten minutes of questions. One that arrives with the account, plan, platform, version and last few actions costs one. The product already knows most of it, so send it:

- **Who:** the account, the signed-in identity, and any linked accounts (one person may have several).
- **Where:** product, platform, app version or build, region, device and OS.
- **What just happened:** recent orders, payments and grants, recent errors with request IDs ([Request IDs](/docs/observability/overview#request-ids)), active restrictions, and open incidents affecting this customer.
- **Locale and any age or vulnerability flags,** so the ticket reaches an agent who speaks the language, with handling that fits.

Collect it on the server wherever possible: the entry point passes an authenticated token and the support backend looks up the rest, instead of trusting client-filled fields. Show agents a masked view by default and unmask on purpose with a reason ([Read-Only by Default](/docs/security/support-access#read-only-by-default)). Never ask for a password, and say so on the form: "support" asking for credentials is the classic phishing script, and customers who know real support never asks are harder to phish.

## Classify, Route, Answer

Customers choose the wrong category often enough to matter. Riot's account of automating player support still has the clearest published numbers: around 12,000 requests a day, players selecting the correct issue "about 80% of the time", responses taking up to 25 hours and resolution up to 3 days on average before automation ([Riot Games: Blitzcrank Bot](https://www.riotgames.com/en/news/blitzcrank-bot)). Routing on the customer's choice alone puts a fifth of tickets in the wrong queue, where they wait twice.

- **Classify first.** A classifier trained on solved tickets per language assigns a category and confidence. Store both the customer's and the classifier's category, and measure how often agents correct each. Consistent categories also make tickets usable as [discovery](/docs/product/discovery) input.
- **Route by category, language, priority and skill,** to owned queues. Urgent categories (account takeover, safety threats, a double charge) skip the line and page someone after hours.
- **Link to incidents.** During an incident, tickets matching its signature link to it, get the status page answer, and leave the queue together when it resolves. A category spike after a release is usually a bug report, not a staffing problem.
- **Deduplicate per customer.** Three contacts about the same problem in an hour are one ticket with three messages.

## Macros

A **macro** is a saved response plus its field changes: reply text, category, state, sometimes a tag or action. Macros make answers consistent and fast, and they're where policy meets the customer, so treat them as owned content:

- **Versioned and owned.** Each macro has an owner, a last-reviewed date, and the policy or article it reflects. A refund policy change ships with its macro changes, or agents keep promising the old policy.
- **Parameterized, not pasted.** Order numbers, dates and amounts come from the ticket's context.
- **Localized** with the help center, by the same process.
- **Measured.** Reopen rate and satisfaction per macro show which answers don't answer.

A macro that acts (issue a credit, extend a trial) calls the same named operation as an agent's button, under the same caps.

## Bots and Deflection

Most contacts ask something the help center answers or need an action the product could take itself. Automating those well is the best thing support can do for customers; doing it badly moves work around and makes people angry.

Copy the design from Riot's post:

- **Automate runbooks, not conversations.** Its example is a promotional item: reply if the player isn't eligible, escalate to an agent if they already own it, otherwise grant it and reply. Every branch is a rule over known data; the odd case goes to a person. That's [Decide in Code](/docs/building-blocks/ai-agents#decide-in-code): the model classifies, the code acts.
- **A human one click away.** Riot added a "REQUEST A HUMAN" button "for maximum visibility" after satisfaction with bot answers lagged; handoff should work at any point, in any phrasing, with the transcript and the bot's actions attached ([Human Handoff Is a Product Feature](/docs/building-blocks/ai-agents#human-handoff-is-a-product-feature)).
- **Measure what the bot closes.** At the time of the post, the bot routed or answered 20% of tickets, "doing the daily work of about 50 agents". Vendors now claim far higher rates; treat those as marketing until measured on your tickets, with satisfaction and reopen rate beside the automation rate. A bot whose tickets get reopened is moving work, not removing it.

### When a Person Must Decide

Some answers should come from a person even when a bot could give them:

- **Denials.** Riot found satisfaction "about 20% lower" when the bot delivered a denial instead of a live agent. Same answer; the messenger changed how it landed. Automate the yeses and the routing; let a person say no.
- **Money beyond a cap.** Refunds, credits and goodwill above what a bot can grant, and anything reversing a charge to a different instrument.
- **Account control.** Recovery, ownership disputes and changes to contact points; an agent verifies evidence against a written threshold and unlocks self-service, never sets a password or sign-in factor directly ([Recovery Is the Real Login](/docs/security/authentication#recovery-is-the-real-login)). Callers impersonating the owner are why ([Social Engineering](/docs/security/social-engineering)).
- **Safety.** Threats to life, self-harm, child safety and harassment follow the urgent path in [Trust & Safety](/docs/building-blocks/trust-and-safety), from any channel, at any hour.
- **Penalties and appeals.** Ban and suspension appeals go to the process that decided them, reviewed by someone uninvolved; an agent who reverses a penalty because the ticket was persuasive has bypassed that process ([Explanations and Appeals](/docs/building-blocks/risk-scoring#explanations-and-appeals)).

Phone voice agents follow the same rules, plus disclosure and recording rules that vary by jurisdiction ([Telling People They're Talking to an AI](/docs/compliance/consumer-contact#telling-people-they-re-talking-to-an-ai)).

## Actions Are Operations

Agents and bots act on accounts: grant, refund, credit, extend, restore, unlock. Each is a **named operation** with a kind, a cap and an approval rule, called the same way by an agent's button, a macro and a bot's runbook:

```sql
CREATE TABLE support_operations (
  id              UUID PRIMARY KEY DEFAULT uuidv7(),
  tenant_id       UUID NOT NULL,
  ticket_id       UUID NOT NULL REFERENCES support_tickets (id),
  account_id      UUID NOT NULL REFERENCES accounts (id),
  kind            TEXT NOT NULL CHECK (kind IN
                    ('issue_credit', 'refund', 'extend_subscription', 'restore_item',
                     'unlock_recovery', 'escalate_to_engineering')),
  idempotency_key TEXT NOT NULL,          -- ticket + kind + target, so a double click acts once
  requested_by    TEXT NOT NULL,          -- 'agent:<id>', 'bot:<runbook>'
  value_minor     BIGINT,                 -- for caps and approvals
  approved_by     TEXT,                   -- required above the cap; never the requester
  status          TEXT NOT NULL CHECK (status IN
                    ('pending_approval', 'submitted', 'applied', 'rejected', 'failed')),
  result_ref      TEXT,                   -- the refund, ledger or entitlement record it produced
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, idempotency_key),
  CHECK (approved_by IS NULL OR approved_by <> requested_by)
);
```

- **The operation calls the owning service.** A refund goes through the payment service, a credit through the ledger; support never writes those tables ([Idempotency](/docs/requests/idempotency)).
- **Submitted isn't applied.** Save the row as `submitted` before calling the owning service, and mark it `applied` only when that service confirms the result. A timeout leaves it `submitted`, and a job checks with the owner until it settles or a person takes it. Until then the reply, whoever writes it, says the request is in and not yet confirmed ([Typed Results](/docs/building-blocks/ai-agents#typed-results)).
- **Caps per actor and per day** live in configuration: a bot's runbook may grant one thing only, an agent may credit up to a value, a second person approves above it ([Approvals, and Nobody Approves Their Own](/docs/security/support-access#approvals-and-nobody-approves-their-own)).
- **Some things are deliberately not operations.** No `set_password`, no `set_email`, no `lift_ban`.

A general-purpose "edit account" screen is an insider incident waiting to happen. Start with a small catalog and add a kind only when a ticket category is common enough to write its runbook.

## Escalation to Engineering

Some tickets are bugs; the path to engineering decides how fast they're fixed and whether the customer hears back.

- **Tiers with criteria.** Frontline support answers and acts; a specialist tier handles hard cases and reproduces bugs; engineering gets a ticket only with a reproduction or a clear trail: account, time, request ID, steps, expected and actual ([what a good bug report contains](/docs/quality/defects#the-bug-report)). Write criteria for each hop, so escalation isn't a judgment call under pressure.
- **One engineering ticket, many customer tickets.** The bug lives in the engineering tracker; every affected customer ticket links to it and moves to `waiting_on_third_party`. When the fix ships, every linked customer gets a macro update the same day.
- **A severity path to incidents.** When tickets reveal something widespread (many customers, money moving wrongly, data exposed), support declares or joins an incident instead of filing a ticket ([Declare Early](/docs/operations/incident-response#declare-early)), and the incident's communications lead owns customer updates.
- **An agreed response clock.** Engineering commits to triage escalations within a stated time per priority, and support reports on it. Escalations that wait a week teach support to stop escalating.

## Complaints With Legal Clocks

Some contacts are complaints a regulator, bank partner or card network expects handled on a deadline. For consumer electronic fund transfers in the US, Regulation E gives the consumer 60 days after the statement to report an error. The institution then has 10 business days to determine whether an error occurred, or up to 45 days if it provisionally credits the account within those 10 business days ([12 CFR 1005.11](https://www.law.cornell.edu/cfr/text/12/1005.11)). Card complaints often become disputes, with their own process; privacy requests, accessibility complaints and regulated-industry complaints have their own clocks.

- **Tag complaints as complaints,** with a category, owner and outcome, so patterns surface and partner reports write themselves.
- **Store the deadline on the ticket** at creation, computed from the rule and its inputs, not on read ([Deadlines Are Computed and Stored](/docs/building-blocks/rules-as-data#deadlines-are-computed-and-stored)).
- **Publish your own deadline** for everything the law doesn't cover, and keep it.

## Metrics

The useful numbers are few, all from timestamps and states already on the ticket:

- **First response time,** opened to first human or substantive reply, as a distribution per category, channel and priority. Customers remember the tail; Riot's "up to 25 hours" made its case for automation.
- **Resolution time,** opened to solved, the same way.
- **First-contact resolution:** the share of tickets solved by the first response without a reopen or a second contact. Riot reported that "70% of support requests were resolved within the first response" from an agent.
- **Satisfaction (CSAT):** a one-question survey after solving, per category, channel and resolver (bot, agent, macro). Response bias is real, so watch trends and differences between resolvers, not the absolute number.
- **Reopen rate** per category and resolver: catches answers, macros and bots that close without resolving.
- **Contacts per active user,** by category, over time, joined to releases and incidents. The goal isn't answering tickets fast; it's needing fewer. A category that grows after a release is a bug; one that stays high is a product problem support can describe better than anyone.

Never measure agents on handle time alone. It rewards closing over solving, which shows up in reopens and repeat contacts.

## Quality Assurance and Recordings

Metrics say how fast; QA says whether answers were right.

- **Sample and score.** Reviewers score a random sample of solved tickets per agent, bot flow and category against a rubric: correct, complete, policy followed, actions justified, tone. Sample bots at the same rate as humans.
- **Calibrate the reviewers.** Reviewers periodically score the same tickets and compare, or the rubric means something different to each.
- **Close the loop.** Findings update macros, help articles and runbooks, not only coaching notes.
- **Recordings and transcripts are personal data.** Call and screen recordings and chat transcripts hold names, account details and sometimes health or payment information. Disclose recording at the start of calls as local law requires ([Recording Calls](/docs/compliance/consumer-contact#recording-calls)), keep card numbers out of recordings by pausing or taking payment through a link, set retention per record type, and restrict who can play them ([Recordings and Transcripts Are Personal Data](/docs/building-blocks/ai-agents#recordings-and-transcripts-are-personal-data)).
- **Log access.** Every read of customer data from the support console is logged with agent and ticket, including transcripts opened in QA ([Logging Support Access](/docs/security/support-access#logging-support-access)).

## Checklist

- **Every channel into one ticket model,** with an in-product entry point, a public help center and a private channel for account questions.
- **Tickets with explicit states** saying whose move it is, a third-party state for escalations, reopens counted.
- **Context from the server:** account, platform, version, recent actions and request IDs, masked by default; never a password request.
- **Classification per language,** customer and classifier categories both stored, routing by category, language, priority and skill, tickets linked to incidents.
- **Macros versioned and owned,** parameterized, localized and measured by reopen rate.
- **Bots that run runbooks in code,** a human one click away; denials, money above a cap, account control, safety and appeals left to people.
- **Every action a named, idempotent operation** calling the owning service, with caps, a second approver and no operation for credentials or penalties.
- **Escalation with written criteria,** one engineering ticket linked to many customer tickets, and an incident path for anything widespread.
- **Complaints with stored deadlines** for legal clocks, and published ones for the rest.
- **Metrics as distributions:** first response, resolution, first-contact resolution, CSAT, reopen rate and contacts per active user.
- **QA on humans and bots alike,** calibrated reviewers, recordings disclosed and retained by policy, every read logged.

## References

**Specifications**

- [12 CFR 1005.11 (Cornell LII)](https://www.law.cornell.edu/cfr/text/12/1005.11), Regulation E error resolution: 60 days to report, 10 business days to investigate, 45 days with provisional credit

**Reference**

- [Zendesk: About ticket fields](https://support.zendesk.com/hc/en-us/articles/4408843029658-About-Zendesk-Support-ticket-fields), the default New, Open, Pending, On-hold and Solved statuses and what each waits on

**In practice**

- [Riot Games: Blitzcrank Bot](https://www.riotgames.com/en/news/blitzcrank-bot), request volume, response and resolution times, first-touch resolution, category accuracy, the Request a Human button, the bot's share of tickets and lower satisfaction with bot-delivered denials
