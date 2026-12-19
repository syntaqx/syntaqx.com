+++
title = "Threat Modeling"
description = "A lightweight threat model for every new service or trust boundary: four questions, a data flow diagram, a STRIDE pass, and mitigations tracked as work."
category = "Security"
part = "Threats & Data"
order = 2001
tags = ["security", "threat-modeling", "stride", "design"]
+++

A threat model is a design review with an attacker in the room, and its value is timing. A flaw costs a sentence to fix on a whiteboard and a migration in production. A webhook receiver missing signature verification is a one-line change in the design doc; once partners integrate it and it moves money, it's a breaking change, possibly an incident.

It needs no specialist or week, just an hour with the people building the thing while the design is cheap to change.

## When to Do One

Not every change needs one; modeling a copy change teaches the team it's ceremony. Do one when a change:

- **Adds a way in:** a new service, a public endpoint, a webhook receiver, a queue consumer.
- **Creates or moves a trust boundary:** data crosses from a less trusted zone into a more trusted one, where assumptions break.
- **Touches authentication, authorization, money or personal data,** where mistakes are expensive.
- **Adds a third party:** a vendor API, an SDK, an AI model, an MCP server. You're trusting code you don't control.

It's a section of the [design doc](/docs/technical-decisions/design-docs), reviewed with the rest, so it happens before the code exists.

## Four Questions

Adam Shostack's four questions, small enough that teams do it:

1. **What are we working on?** Draw it.
2. **What can go wrong?** Walk it, systematically.
3. **What are we going to do about it?** Mitigate, accept, or transfer each threat.
4. **Did we do a good job?** Check that the mitigations shipped, and revisit when the design changes.

Most failed threat models skip the first or fourth. Without a drawing, people argue about systems they each imagine differently; without a check, nobody acts on the model.

## Draw the System

A data flow diagram, with four kinds of things:

| Element | Example |
| ------- | ------- |
| External entity | A browser, a partner's server, a payment processor |
| Process | The API, a worker, an AI agent |
| Data store | Postgres, Redis, an S3 bucket, a log index |
| Data flow | An HTTPS request, a queue message, a webhook |

Then draw the **trust boundaries**, dashed lines wherever trust changes: the internet and your edge, your API and a vendor's, one tenant's data and another's, user-supplied text and the model that reads it.

The boundaries are the point. Attacks happen where data crosses from something you don't control into something you do, so examine every flow crossing a dashed line; flows inside one zone mostly don't need it.

## What Can Go Wrong: STRIDE

Brainstorming finds the threats people already worry about and misses the rest. STRIDE is a checklist: for every element and every flow across a boundary, ask six questions, one per security property.

| Threat | Violates | Ask | Typical mitigation |
| ------ | -------- | --- | ------------------ |
| **S**poofing | Authentication | Can someone pretend to be a user, a service or a webhook sender? | [Authentication](/docs/api-design/authentication), signed [webhooks](/docs/api-design/webhooks) |
| **T**ampering | Integrity | Can data be changed in transit or at rest? | TLS, signatures, append-only records |
| **R**epudiation | Non-repudiation | Can someone deny an action we can't prove they took? | Audit logs with [request IDs](/docs/observability/overview#request-ids) |
| **I**nformation disclosure | Confidentiality | Can data reach someone who shouldn't see it? | Authorization, [redaction](/docs/security/sensitive-data), encryption |
| **D**enial of service | Availability | Can someone exhaust a resource? | [Rate limits](/docs/requests/rate-limiting), size limits, timeouts |
| **E**levation of privilege | Authorization | Can someone do more than they're allowed? | Object-level checks, least privilege, [tenant isolation](/docs/architecture/multi-tenancy) |

Not every letter applies to every element: a data store can't spoof anyone, but it can be tampered with, leaked or filled up. Skip letters that don't apply, never uncomfortable ones: that's how breaches happen.

### A Worked Example

A webhook receiver that takes payment events from a processor:

- **Spoofing:** anyone can `POST` to a public URL, so without signature verification a forged `payment.succeeded` ships free goods. Mitigation: verify the HMAC on the raw body.
- **Tampering and replay:** a captured valid request, replayed a week later, double-credits an account. Mitigation: reject old timestamps and dedupe by event ID.
- **Denial of service:** junk requests tie up signature-verifying workers. Mitigation: cheap rejections first, rate limits, a queue in front of processing.
- **Information disclosure:** error responses that echo the payload leak card data into the sender's logs. Mitigation: return a bare status.

Four rows, an hour, each far cheaper now than after launch.

## Rate and Decide

Score each threat by **likelihood times impact**, each from 1 (low) to 3 (high). 6 or above gets a mitigation before launch; 3 or 4 gets a ticket; below that, record that you accept it and why.

The scale is deliberately coarse: the score only sorts the list so effort goes to the top, and a finer scale invites arguing over 6.5 versus 7 instead of fixing it.

## The Output Is Work

A threat model that ends as a document has failed. It ends as work:

- Each mitigation is a tracked ticket with an owner, linked from the design doc.
- Accepted risks are listed with the reason and a revisit date, so "we accepted this" is a decision someone can find and question.
- The launch checklist confirms the "before launch" mitigations shipped.

## Template

```markdown
## Threat Model

**System:** one sentence. **Diagram:** link or embed.
**Trust boundaries:** list each, and what crosses it.

| # | Element / flow | STRIDE | Threat | L | I | Score | Decision | Ticket |
| - | -------------- | ------ | ------ | - | - | ----- | -------- | ------ |
| 1 | Webhook receiver | S | Forged events | 3 | 3 | 9 | Verify signatures | #123 |

**Accepted risks:** threat, reason, revisit date.
**Reviewed by:** names, date.
```

## Keep It Alive

Revisit the model when the design changes, after a [security incident](/docs/security/breach-response), and whenever an [AI system](/docs/security/ai-security) gains a new tool or data source. A stale model is worse than none: people trust it, but it covers a design that no longer exists.

## References

**Reference**

- [OWASP: Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html), data flow diagrams, STRIDE and the process end to end
- [Microsoft: Threat Modeling Tool threats](https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats), the STRIDE categories and the properties they violate

**In practice**

- [Adam Shostack: Four Question Framework](https://github.com/adamshostack/4QuestionFrame), the four questions this process is built on
- [Threat Modeling Manifesto](https://www.threatmodelingmanifesto.org/), values and principles for keeping threat modeling practical
