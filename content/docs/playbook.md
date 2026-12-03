+++
title = "The Playbook"
description = "How to read the playbook, the principles behind every standard in it, and a map of the whole book, from HTTP fundamentals to leading the team."
category = "Start Here"
order = 1
tags = ["architecture", "standards", "principles"]
+++

This is the playbook I bring to every team: the decisions I've already made, written down so they don't get re-argued in every new codebase. Little of it is novel. Most of it is a published standard (an RFC, a spec, a practice from Stripe, GitHub or Google) applied consistently, and the consistency is the value.

Each doc makes its own case: the problem, the default, why it beats the alternatives, and what it costs. The sources at the bottom are evidence and further reading, not the argument. If a default can't be defended without "because Stripe does it", it doesn't belong here.

Defaults can be overridden, but an override is a decision, and it gets written down ([Decisions & Design Docs](/docs/development/design-docs)). Where this site departs from its own playbook, the departure is an [ADR](https://github.com/syntaqx/syntaqx.com/tree/main/docs/adr); everywhere else, the playbook is the explanation. CI fails any doc that drops its references, links to a doc that doesn't exist, or wraps JSON in an envelope.

## How to Read It

It reads front to back. The sections run from the shared vocabulary and how the work is decided and written, through designing, building and protecting the system and the money it moves, to how it is tested, shipped and run, what its data teaches you, and how the team behind it grows. Every doc links to the one before and after it.

It also reads by chapter. Each doc stands on its own and links back to anything it builds on, so you can start wherever your problem is.

## Principles

The rest of the playbook is built from these.

1. **Standards before inventions.** If an RFC, a spec or a widely adopted practice already solves it, use that: `Link` for pagination, RFC 3339 for time, `Idempotency-Key`, `RateLimit`, `Deprecation` and `Sunset`, `QUERY`. A standard arrives with documentation, client libraries and engineers who already know it. An invention has to earn its place.
2. **HTTP means what it says.** Methods carry intent, status codes carry outcome, headers carry metadata. Bodies carry resources: a list is an array, a single resource is an object, and there are no `data` envelopes.
3. **Make the wrong thing hard.** Money is an integer, so it can't drift. State transitions are guarded in the database. Method overrides can only become `QUERY`. A guardrail beats a guideline.
4. **Everything retries, so everything is idempotent.** Networks fail after the work is done. Keys, dedupe and at-least-once handling are designed in from the start, not added after the first double charge.
5. **Nothing is rewritten.** Financial records, events, decisions and incidents are appended, corrected with new entries, and kept explainable.
6. **Change is additive.** APIs, schemas and events grow without breaking anyone. Breaking changes ship as new versions with a dated, announced sunset.
7. **Observable by default.** Every request has an ID, every log line is structured, every service has an SLO. If you can't see it, you can't own it.
8. **Small, reversible steps.** Small PRs, expand-and-contract migrations, flags and progressive rollouts. The cost of a mistake is how hard it is to undo.

## The Map

| Section | What it's for | Chapters |
| ------- | ------------- | -------- |
| **Fundamentals** | The shared vocabulary everything else assumes | [REST & HTTP Verbs](/docs/fundamentals/rest-http-verbs), [Time & Date Formats](/docs/fundamentals/time), [Identifier Conventions](/docs/fundamentals/identifier-conventions), [Addresses & Geocoding](/docs/fundamentals/addresses), [Phones & Emails](/docs/fundamentals/phones-and-emails), [Text & Unicode](/docs/fundamentals/text-and-unicode) |
| **Product** | Deciding what to build, what not to, and when it's ready for whom | [Discovery & Research](/docs/product/discovery), [Problem Statements & Acceptance Criteria](/docs/product/problem-statements), [Backlogs](/docs/product/backlogs), [Roadmaps & Capacity](/docs/product/roadmaps), [Release Stages](/docs/product/release-stages) |
| **Development** | How code gets decided, written, reviewed and kept healthy | [Decisions & Design Docs](/docs/development/design-docs), [Repos & Local Dev](/docs/development/repositories), [Commits & Review](/docs/development/commits-and-reviews), [Code Ownership](/docs/development/code-ownership), [Documentation](/docs/development/documentation), [Dependencies & Upgrades](/docs/development/dependencies), [Build vs Buy](/docs/development/build-vs-buy), [Tech Debt](/docs/development/tech-debt), [AI-Assisted Development](/docs/development/ai-assisted-development), [Autonomous Engineering](/docs/development/autonomous-engineering) |
| **Architecture** | How services divide the work and talk to each other | [Service Boundaries](/docs/architecture/service-boundaries), [Retries & Timeouts](/docs/architecture/retries-and-timeouts), [Events](/docs/architecture/events), [Background Jobs](/docs/architecture/background-jobs), [Application Caching](/docs/architecture/application-caching), [Realtime Connections](/docs/architecture/realtime-connections), [Admission Control](/docs/architecture/admission-control), [Multi-Tenancy](/docs/architecture/multi-tenancy), [Replacing a System](/docs/architecture/replacing-systems) |
| **Database** | Schemas, queries and changes that hold up under load | [Naming](/docs/database/naming-conventions), [Transactions & Concurrency](/docs/database/transactions-and-concurrency), [Performance](/docs/database/performance), [Zero-Downtime Migrations](/docs/database/zero-downtime-migrations), [Effective Dating & History](/docs/database/temporal-data) |
| **API Design** | The shape of an API before any endpoint exists | [Principles](/docs/api-design/principles), [Naming](/docs/api-design/naming-conventions), [Relationships & Expansion](/docs/api-design/resource-relationships), [Authentication](/docs/api-design/authentication), [Versioning](/docs/api-design/versioning), [API Styles](/docs/api-design/api-styles), [GraphQL](/docs/api-design/graphql), [SDK Design](/docs/api-design/sdk-design), [Webhooks](/docs/api-design/webhooks) |
| **Requests & Responses** | What crosses the wire, request by request | [JSON Fields](/docs/requests/json-conventions), [Errors](/docs/requests/error-responses), [Idempotency](/docs/requests/idempotency), [Pagination](/docs/requests/pagination), [Filtering & Sorting](/docs/requests/filtering-and-sorting), [HTTP QUERY](/docs/requests/http-query), [Caching](/docs/requests/caching), [Rate Limiting](/docs/requests/rate-limiting), [Long-Running Operations](/docs/requests/long-running-operations), [Bulk Operations](/docs/requests/bulk-operations), [HTTP Compression](/docs/requests/http-compression) |
| **Frontend** | Interfaces that work for everyone, fast | [Accessibility](/docs/frontend/accessibility), [Web Performance](/docs/frontend/web-performance), [Design Tokens](/docs/frontend/design-tokens), [Forms & Validation](/docs/frontend/forms), [Error & Empty States](/docs/frontend/error-states), [Internationalization](/docs/frontend/internationalization), [SEO](/docs/frontend/seo), [Link Previews & Social Cards](/docs/frontend/link-previews), [Mobile Apps](/docs/frontend/mobile-apps) |
| **Building Blocks** | The features nearly every product ends up building, from audit trails to AI agents | [Audit Trails](/docs/building-blocks/audit-trails), [Data Retention](/docs/building-blocks/data-retention), [Custom Fields](/docs/building-blocks/custom-fields), [Rules as Data](/docs/building-blocks/rules-as-data), [Workflows](/docs/building-blocks/workflows), [Matching & Merging](/docs/building-blocks/record-linkage), [Search](/docs/building-blocks/search), [Imports & Exports](/docs/building-blocks/imports-and-exports), [Integrations](/docs/building-blocks/integrations), [Notifications & Consent](/docs/building-blocks/notifications), [File Uploads](/docs/building-blocks/file-uploads), [Media Compression](/docs/building-blocks/media-compression), [Generated Documents](/docs/building-blocks/generated-documents), [Offline-First Sync](/docs/building-blocks/offline-sync), [Location Tracking](/docs/building-blocks/location-tracking), [Reservations & Holds](/docs/building-blocks/reservations-and-holds), [Automated Risk Decisions](/docs/building-blocks/risk-scoring), [Trust & Safety](/docs/building-blocks/trust-and-safety), [Weighing Competing Objectives](/docs/building-blocks/weighing-objectives), [LLM Features](/docs/building-blocks/llm-features), [AI Agents in the Product](/docs/building-blocks/ai-agents) |
| **Security** | Deciding what to defend, then defending it | [Threat Modeling](/docs/security/threat-modeling), [Authentication & Sessions](/docs/security/authentication), [Choosing an Identity Provider](/docs/security/identity-providers), [SSO & Identity Federation](/docs/security/sso-and-federation), [Authorization](/docs/security/authorization), [API Security](/docs/security/api-security), [Security Headers & CSP](/docs/security/security-headers), [Sensitive Data](/docs/security/sensitive-data), [Encryption at Rest](/docs/security/encryption-at-rest), [Support Access & Internal Tools](/docs/security/support-access), [Infrastructure Access](/docs/security/infrastructure-access), [Vulnerability Management](/docs/security/vulnerability-management), [Securing Software Updates](/docs/security/software-updates), [AI & LLM Security](/docs/security/ai-security) |
| **Money** | The engineering of money, for anyone who handles it | [Money](/docs/money/amounts), [Payment States & Ledgers](/docs/money/payment-states), [Multi-Currency & FX](/docs/money/multi-currency), [Subscriptions & Recurring Billing](/docs/money/subscriptions), [Usage-Based Billing](/docs/money/usage-based-billing), [Sales Tax & VAT](/docs/money/sales-tax), [Accounting & Revenue Recognition](/docs/money/accounting) |
| **Compliance** | The frameworks auditors and regulators hold you to, and what meeting them takes | [PCI DSS](/docs/compliance/pci-dss), [SOC 2](/docs/compliance/soc-2), [GDPR & Privacy](/docs/compliance/gdpr), [HIPAA](/docs/compliance/hipaa), [Calls, Texts & Email](/docs/compliance/consumer-contact), [Electronic Signatures & Records](/docs/compliance/electronic-signatures), [Children's Privacy & Age Assurance](/docs/compliance/childrens-privacy), [Open-Source Licenses](/docs/compliance/open-source-licenses) |
| **Quality** | Knowing it works before customers do, and learning fast when it doesn't | [Quality Strategy](/docs/quality/strategy), [Testing Strategy](/docs/quality/testing), [Automated Testing](/docs/quality/automated-testing), [Manual & Exploratory Testing](/docs/quality/exploratory-testing), [AI-Assisted Testing](/docs/quality/ai-assisted-testing), [Test Data & Environments](/docs/quality/test-data), [Visual & Cross-Platform Testing](/docs/quality/cross-platform-testing), [Load & Performance Testing](/docs/quality/load-testing), [Defects & Triage](/docs/quality/defects), [Release Readiness](/docs/quality/release-readiness), [Quality Metrics](/docs/quality/metrics) |
| **Delivery** | Getting a change from merge to production safely | [CI & Continuous Deployment](/docs/delivery/ci-pipelines), [Feature Flags](/docs/delivery/feature-flags), [Deployment Strategies](/docs/delivery/deployment-strategies), [Where to Run It](/docs/delivery/where-to-run), [Containers](/docs/delivery/containers), [Infrastructure as Code](/docs/delivery/infrastructure-as-code), [Mobile Releases](/docs/delivery/mobile-releases) |
| **Observability** | Seeing what a running system is doing, and why | [Observability](/docs/observability/overview), [Logs](/docs/observability/logs), [Metrics](/docs/observability/metrics), [Tracing & Sampling](/docs/observability/tracing), [Instrumenting with OpenTelemetry](/docs/observability/opentelemetry), [Running the Collector](/docs/observability/collector), [Errors & Profiling](/docs/observability/errors-and-profiling), [Frontend & Synthetic Monitoring](/docs/observability/frontend-and-synthetic), [Dashboards & Alerts](/docs/observability/dashboards-and-alerts) |
| **Operations** | Running it, and recovering when it breaks | [Environments & Configuration](/docs/operations/environments), [Kubernetes](/docs/operations/kubernetes), [SLOs](/docs/operations/slos), [On-Call](/docs/operations/on-call), [Incidents & Postmortems](/docs/operations/incident-response), [Disaster Recovery](/docs/operations/disaster-recovery), [Cost & FinOps](/docs/operations/cost-and-finops), [Customer Support Operations](/docs/operations/customer-support) |
| **Telemetry & Analytics** | Measuring what people do with the product, and keeping that data honest and lawful | [Event Design & Instrumentation](/docs/telemetry/event-design), [Collecting Events](/docs/telemetry/collection), [Consent & Privacy in Telemetry](/docs/telemetry/consent-and-privacy), [Product Analytics](/docs/telemetry/product-analytics), [Experimentation & A/B Testing](/docs/telemetry/experimentation) |
| **Data Platforms** | Where analytical data lives, how it moves and is modeled, and who may read it | [Separating Production from Analytics](/docs/data/separating-production-and-analytics), [Warehouses, Lakes & Lakehouses](/docs/data/warehouses-and-lakes), [Running a Cloud Warehouse](/docs/data/cloud-warehouses), [Real-Time Analytical Databases](/docs/data/analytical-databases), [Streaming & Event Processing](/docs/data/streaming), [Data Pipelines](/docs/data/data-pipelines), [Modeling Analytical Data](/docs/data/data-modeling), [Data Science & ML Platforms](/docs/data/data-science-platforms), [Data Governance & Access](/docs/data/data-governance) |
| **Leadership** | Hiring, growing and organizing the people who do all of this | [Hiring & Interviews](/docs/leadership/hiring), [Onboarding](/docs/leadership/onboarding), [1:1s & Feedback](/docs/leadership/one-on-ones), [Career Ladders](/docs/leadership/career-ladders), [Performance Reviews](/docs/leadership/performance-reviews), [Team Structure](/docs/leadership/team-structure), [Growing Managers](/docs/leadership/growing-managers), [Communication & Meetings](/docs/leadership/communication), [Measuring Engineering](/docs/leadership/measuring-engineering) |

### Books

The playbook applies anywhere. When one subject needs more than a chapter, like an industry's networks, rules and economics, I write it as a book instead: see [Books](/books), starting with [Payments](/books/payments), [Field Operations](/books/field-operations) and [Gaming](/books/gaming).

## Where to Start

- **Designing an API?** [API Design Principles](/docs/api-design/principles), then [Errors](/docs/requests/error-responses), [Pagination](/docs/requests/pagination) and [Versioning](/docs/api-design/versioning).
- **Moving money?** [Money](/docs/money/amounts) and [Idempotency](/docs/requests/idempotency) before writing a line of code.
- **Building payments into a product?** [How Card Payments Work](/books/payments/card-payments), [Interchange & Pricing](/books/payments/interchange-and-pricing) and [Payments for Software Platforms](/books/payments/software-platforms).
- **Running a business that sends people to customers?** [The Field Operations Business](/books/field-operations/field-operations-business), then [Route Optimization](/books/field-operations/route-optimization) and [Billing Recurring Service](/books/field-operations/billing-recurring-service).
- **Building for any industry?** [Audit Trails](/docs/building-blocks/audit-trails), [Notifications & Consent](/docs/building-blocks/notifications) and [Rules as Data](/docs/building-blocks/rules-as-data) come up in every industry.
- **Starting a new codebase?** [Repositories & Local Development](/docs/development/repositories), [Documentation](/docs/development/documentation) and [Where to Run It](/docs/delivery/where-to-run).
- **Splitting a system?** [Service Boundaries](/docs/architecture/service-boundaries) and [Events](/docs/architecture/events).
- **Running it in production?** [Observability](/docs/observability/overview) and [Instrumenting with OpenTelemetry](/docs/observability/opentelemetry), then [SLOs](/docs/operations/slos) and [Incidents & Postmortems](/docs/operations/incident-response).

## References

**Specifications**

- [RFC 9110: HTTP Semantics](https://datatracker.ietf.org/doc/html/rfc9110), the foundation for methods, status codes and headers
- [RFC 9205: Building Protocols with HTTP](https://datatracker.ietf.org/doc/html/rfc9205), the IETF's best practice for HTTP APIs

**Reference**

- [MDN: HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP), the most readable reference for every header, method and status code

**In practice**

- [Stripe: API Reference](https://docs.stripe.com/api), the benchmark for payments APIs: idempotency, expansion, versioning
- [GitHub Docs: REST API](https://docs.github.com/en/rest), unwrapped responses, `Link` pagination and conditional requests
- [Google: API Improvement Proposals](https://google.aip.dev/), design guidance written as numbered, citable decisions
- [Microsoft: Azure REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md), long-running operations, paging and concurrency at scale
- [Zalando: RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/), a public, opinionated rulebook in the same spirit
- [Heroku: HTTP API Design Guide](https://github.com/interagent/http-api-design), concise conventions from the Heroku Platform API
- [Google: Site Reliability Engineering](https://sre.google/sre-book/table-of-contents/), SLOs, error budgets and blameless postmortems
