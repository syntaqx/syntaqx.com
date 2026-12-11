+++
title = "Choosing Languages & Frameworks"
nav_title = "Languages & Frameworks"
description = "A few languages per company, boring technology first, criteria for a new language or framework, earning a place with an owner and an exit, and retiring one."
category = "Development"
order = 131
tags = ["languages", "frameworks", "architecture", "process", "hiring", "maintenance"]
+++

A language choice outlives almost every other technical decision. Services get rewritten, vendors get replaced, the database gets upgraded, and the language the first engineer picked is still there a decade later, in the hiring plan, the on-call rotation, the build images and the shared libraries. That makes it a company decision, not a project decision, and the useful question is rarely "which language is best for this service?" It's "which few languages should this company be good at, and what would it take to add one?"

## My Default

- **Go first, for services and tools.** APIs, workers, CLIs, operators and internal tooling. It compiles to a single binary, starts fast, has concurrency built into the language, and changes slowly enough that code from years ago still builds.
- **Rust where the work demands it:** hot paths where performance is the product, memory safety without a garbage collector, embedded targets, and engines (parsers, codecs, a query or rendering core) that other code links against.
- **TypeScript for the browser and the frontend,** with React and Next.js.
- **SQL, against Postgres,** for data. SQL is a language the whole company shares whether or not anyone lists it ([Postgres Operations](/docs/database/postgres-operations)).
- **Redis beside Postgres** for what doesn't belong in it: caches, [rate limits](/docs/requests/rate-limiting), locks, queues for short-lived work and other state that can be rebuilt. It's never the system of record ([Application Caching](/docs/architecture/application-caching)). A managed service or the Valkey fork both count; [Open-Source Licenses](/docs/compliance/open-source-licenses#relicensing-is-a-property-of-versions) covers the license history behind that choice.

Mobile is the stated exception: native UI per platform, for the reasons in [Mobile Apps](/docs/frontend/mobile-apps). That's the whole list. A new service starts in Go unless it lands in one of Rust's cases, and a new language needs the case below.

## Few Languages, On Purpose

Every language a company runs multiplies work that doesn't show up in the decision to adopt it:

- **Hiring.** Each language is a hiring pool, an interview loop and a bar for what "senior" means in it ([Hiring](/docs/leadership/hiring)). With three, any strong engineer can be productive anywhere in a few weeks. With seven, every team becomes a staffing problem.
- **Tooling.** Each language needs its formatter, linter, test runner, dependency bot, vulnerability scanner, base image, CI cache, profiler and debugger, wired up and kept current ([Formatting and Linting](/docs/development/repositories#formatting-and-linting), [Dependencies](/docs/development/dependencies)). The fifth language gets the worst version of all of them.
- **On-call.** The person paged at night has to read a stack trace, a heap profile and a deploy log in whatever the failing service is written in ([On-Call](/docs/operations/on-call)). A service in a language only its author knows is a service with one real responder.
- **Shared libraries.** Logging, tracing, configuration, auth clients, the error format, the retry policy: each is written once per language and drifts once per language. Three languages means three copies to keep consistent; one more means four.
- **Mobility.** Engineers move to where the work is. A small set of languages is what makes moving people between teams, and reorganizing, cheap.

The cost is paid by the company for as long as the language runs, not by the team that adopted it during the quarter it was adopted. That asymmetry is why the decision belongs to the people who own the whole estate, written down as a short [design doc](/docs/development/design-docs), and why it's part of [Engineering Strategy & Planning](/docs/leadership/engineering-strategy).

## Choose Boring Technology

Dan McKinley's [Choose Boring Technology](https://mcfunley.com/choose-boring-technology) (2015) is still the best framing I know. Its premise: "Let's say every company gets about three innovation tokens." Spend one on a new database, a new language or a new framework, and it isn't available for the thing that makes the product different. Boring tools are the ones whose "failure modes are well understood"; new ones come with unknown unknowns that the team finds in production. And "adding technology to your company comes with a cost," because "the long-term costs of keeping a system working reliably vastly exceed" whatever was inconvenient about building it with the tools already in place.

Boring doesn't mean old or unfashionable, and it doesn't mean behind: Postgres is boring, Postgres three majors behind is a liability ([Dependencies](/docs/development/dependencies#adding-a-dependency)). It means the failure modes are known, the documentation answers the second question and not just the first, and somebody on the team has been paged by it before. A [tech radar](https://www.thoughtworks.com/radar) (Adopt, Trial, Assess, Hold) is a good way to publish which tools are boring here, which are being tried, and which are on their way out.

## What I Weigh

When a language or framework is a real candidate, these are the questions, roughly in order of how often they decide it:

| Criterion | What I look for |
| --- | --- |
| **Ecosystem** | Maintained libraries for what the company actually does: the database driver, the HTTP stack, the cloud SDKs, OpenTelemetry, the payment or identity vendor's SDK. A missing driver is a project; a missing SDK is a dependency on a hobbyist. |
| **Hiring pool** | Enough engineers who know it, or can learn it in weeks, in the markets you hire from. |
| **Operational profile** | Startup time, memory footprint, concurrency model, how it deploys, how it fails. |
| **Support and cadence** | How long a release is supported, how often new ones arrive, and what upgrading costs. |
| **Fit with what's there** | Whether it reuses the existing build, CI, observability and shared libraries, or needs its own of each. |
| **Who owns it** | A named team that will carry it for years, not an enthusiast. |

### Hiring Pool

Surveys give a rough sense of the pool, never a hiring forecast. In the [Stack Overflow Developer Survey 2026](https://survey.stackoverflow.co/2026/technology/data/languages), of 14,099 respondents to the languages question, 62.0% reported using JavaScript, 58.4% SQL, 43.8% TypeScript, 18.0% Rust and 16.5% Go. The respondents choose themselves and the question measures use, not employment, so I read it as "TypeScript and SQL are near-universal; Go and Rust are smaller pools," and nothing finer. A smaller pool is why Go's case leans on learnability: the bar is engineers who can become productive in it quickly, not engineers who already list it.

### Operational Profile

This is where Go and Rust earn their places as defaults, and it's the part a language's marketing rarely covers:

- **Deployment shape.** Go's toolchain "creates statically-linked binaries by default," with the runtime included ([Go FAQ](https://go.dev/doc/faq)). Rust also compiles to a native binary. A single binary makes for a small [container image](/docs/delivery/containers), a fast cold start on [any rung](/docs/delivery/where-to-run), and a CLI that installs by copying a file.
- **Concurrency.** Goroutines "have little overhead beyond the memory for the stack, which is just a few kilobytes," and the FAQ calls it "practical to create hundreds of thousands of goroutines in the same address space" ([Go FAQ](https://go.dev/doc/faq)). For a service that spends its life waiting on the network, that's the model I want.
- **Memory without a collector.** Rust's ownership model "enables Rust to make memory safety guarantees without needing a garbage collector" ([The Rust Book](https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html)). That's the reason to reach for it: predictable latency and footprint, and code that can live inside other programs or on hardware where a runtime doesn't fit.
- **How it fails.** What a crash looks like, whether the profiler and debugger work in production, how it behaves at memory limits in a container. A language whose failures the on-call can't read is the wrong one for a service that pages.

### Support and Release Cadence

A language or framework is a dependency with a release schedule, and the [Runtime Policy](/docs/development/dependencies#runtime-policy) applies to it like any other. What each of my defaults promises, from its own policy:

| Technology | Cadence | Support | Compatibility |
| --- | --- | --- | --- |
| **Go** | "Go is released every six months" ([Go release cycle](https://go.dev/wiki/Go-Release-Cycle)) | "Each major Go release is supported until there are two newer major releases" ([Go release history](https://go.dev/doc/devel/release)), so about a year | Programs written to the Go 1 specification "will continue to compile and run correctly, unchanged" ([Go 1 compatibility](https://go.dev/doc/go1compat)) |
| **Rust** | "Rustc releases every six weeks, like clockwork" ([The Rust Book](https://doc.rust-lang.org/book/appendix-07-nightly-rust.html)) | Security updates only for "the most recent stable release" ([Rust security policy](https://www.rust-lang.org/policies/security)); there's no LTS line | Breaking changes go into opt-in editions, and crates of different editions "must seamlessly interoperate" ([Edition Guide](https://doc.rust-lang.org/edition-guide/editions/index.html)) |
| **Next.js** | Not stated as a schedule | Each major stays in Maintenance LTS "for two years following the initial release" ([Next.js support policy](https://nextjs.org/support-policy)) | Majors break; Maintenance LTS updates "land as semver-minor releases, even if they are breaking changes" |
| **Postgres** | A new major "about once a year" | "5 years after its initial release" ([PostgreSQL versioning policy](https://www.postgresql.org/support/versioning/)) | Major upgrades need a migration path ([Postgres Operations](/docs/database/postgres-operations)) |

The shapes differ, and each implies a habit. Go and Rust make staying current cheap and staying behind expensive: Go supports a release for about a year, and Rust supports only the newest stable, so the toolchain moves with the [small and continuous](/docs/development/dependencies#small-and-continuous) upgrades, not on a project plan. Rust's editions are what keep that cheap: the 2024 edition shipped in Rust 1.85.0 ([Edition Guide: Rust 2024](https://doc.rust-lang.org/edition-guide/rust-2024/index.html)), and each crate opts in on its own schedule. Frameworks are the opposite shape: long support windows, but majors that change how the code is written, so a skipped major is a migration later.

## When a New Language Earns a Place

A new language or framework gets in when all four of these hold, and the proposal says how:

- **A real capability gap.** Something the current languages can't do, or can do only badly, that matters to the business: a latency budget Go can't meet without fighting the garbage collector, a platform whose SDK exists only in Swift or Kotlin, a machine-learning stack whose libraries live in Python. "The team prefers it" or "it's better designed" isn't a gap; those are innovation tokens, and they're spent from the same three.
- **An owner.** A named team that will own the language's toolchain, upgrades, shared libraries and on-call knowledge for years, listed like any other owned thing ([The Service Catalog](/docs/development/code-ownership#the-service-catalog)). One enthusiast is not an owner, because enthusiasts change teams.
- **A paved road before the second service.** The template repository, CI workflow, base image, logging and tracing setup, dependency bot configuration, and a runbook section for the on-call. If the second team to use the language has to build those again, it isn't adopted, it's tolerated.
- **A trial with an exit.** One bounded service, a date to review it, written criteria for "keep" and "remove," and an honest exit plan: how small the code stays until the decision, and who rewrites it in a default language if the answer is no. The tech radar marks it Trial until then.

When the case is narrower than a language, scope it narrower: a Rust library behind a Go service, a Python batch job behind a queue with a clear contract, a WebAssembly module in the browser. The capability arrives without the company becoming a polyglot shop.

## Frameworks and Libraries

The distinction matters because it decides how hard the choice is to undo. Martin Fowler's line: "Inversion of Control is a key part of what makes a framework different to a library." A library is "a set of functions that you can call"; a framework "embodies some abstract design," and "the framework's code then calls your code" ([Martin Fowler: InversionOfControl](https://martinfowler.com/bliki/InversionOfControl.html)). You can swap a library behind an interface. You live inside a framework, and leaving means moving out.

So I take frameworks where they earn the lock-in and libraries everywhere else:

- **On the frontend, a framework.** React's own guidance is to create new apps with a framework (it names Next.js, React Router and Expo), and its team deprecated Create React App for new apps in February 2025 ([React: Sunsetting Create React App](https://react.dev/blog/2025/02/14/sunsetting-create-react-app)). Routing, rendering, bundling and data loading are too much to assemble well by hand, and Next.js is my default.
- **On the backend, libraries.** Go's standard library covers HTTP, JSON, testing and much more; I add a router, a database driver and the observability SDKs, and stop. The domain code stays plain Go that a framework never calls.
- **Keep the domain out of the framework.** Business rules, validation and data access live in modules that don't import the framework, so a framework major is an afternoon in the routing and rendering layers, not a rewrite of the product ([Service Boundaries](/docs/architecture/service-boundaries)).

**Framework churn is a cost to plan for, not a surprise.** Frontend frameworks ship breaking majors regularly, and support policies are written around it: Next.js keeps a major in Maintenance LTS for two years from its release, and after that it's unsupported ([Next.js support policy](https://nextjs.org/support-policy)). Take each major within its window, in its own pull request, with the codemods run ([Dependencies](/docs/development/dependencies#small-and-continuous)). A framework chosen because it's new will be replaced by the next new one; a framework chosen because it's boring tends to still be supported when the next major lands.

## Retiring a Language or Framework

A language leaves the estate the way it arrived: on purpose, with a decision, an owner and a date.

- **Decide and announce.** The tech radar moves it to Hold: no new services in it, existing ones maintained. Write the reason and the target date ([Deprecate With Dates](/docs/development/tech-debt#deprecate-with-dates)).
- **Strangle, don't rewrite.** Move behavior out one slice at a time behind a seam, with each slice proven against the old service before it takes traffic ([Strangle Instead of Rewriting](/docs/architecture/replacing-systems#strangle-instead-of-rewriting)). [Replacing a System](/docs/architecture/replacing-systems) covers cutover, reconciliation and rollback windows.
- **Pay for it in the plan.** A retirement that lives in "spare time" never finishes, and the half-retired state is the worst one: two copies of the shared libraries, two toolchains, and fewer people who remember the old one every quarter ([Tech Debt](/docs/development/tech-debt)).
- **Finish.** Remove the base images, CI templates, dependency bot rules and runbook sections when the last service is gone. Until then, the old language keeps its owner.

Retiring a framework inside a language is the same move at a smaller scale: new code on the new framework, old routes migrated slice by slice, the old one deleted at the end.

## AI-Assisted Development

Coding agents change how fast code gets written in a language, not what it costs to run one. They'll happily build in whatever stack they pick, and that's the risk: [Building It Isn't Owning It](/posts/building-it-isnt-owning-it) is about an agent-built tool arriving on the wrong stack and needing a rewrite to fit. The fix is the one [AI-Assisted Development](/docs/development/ai-assisted-development#standards-live-in-the-repo) gives for every standard: write the default languages, frameworks and layout into the repository's agent instructions, and let CI enforce them, so an agent's first draft lands on the paved road like anyone else's.

## Checklist

- **A short written list** of company languages and frameworks, with an owner for each and the reason it's there.
- **Go for services and tools, Rust for its cases, TypeScript with React and Next.js for the frontend, SQL on Postgres;** native UI for mobile.
- **Innovation tokens counted:** new technology only where it buys a difference customers notice.
- **Candidates judged** on ecosystem, hiring pool, operational profile, support policy and fit with existing tooling.
- **Support windows tracked** for every language, framework and database, with upgrades inside them.
- **A new language needs** a capability gap, an owning team, a paved road and a time-boxed trial with an exit.
- **Libraries over frameworks on the backend;** domain code that doesn't import the framework.
- **Retirement on purpose:** Hold on the radar, a date, strangled slices, and the tooling removed at the end.
- **Defaults written into agent instructions** and enforced in CI.

## References

**Reference**

- [Go: Release history](https://go.dev/doc/devel/release), each major release supported until there are two newer major releases
- [Go: Release cycle](https://go.dev/wiki/Go-Release-Cycle), a release every six months
- [Go 1 and the future of Go programs](https://go.dev/doc/go1compat), the Go 1 compatibility promise
- [Go FAQ](https://go.dev/doc/faq), statically linked binaries by default and goroutines costing a few kilobytes of stack
- [Rust: Security policy](https://www.rust-lang.org/policies/security), support and security updates only for the most recent stable release
- [The Rust Programming Language: How Rust is Made and "Nightly Rust"](https://doc.rust-lang.org/book/appendix-07-nightly-rust.html), the six-week release train and stability without stagnation
- [The Rust Programming Language: Understanding Ownership](https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html), memory safety without a garbage collector
- [The Rust Edition Guide: What are editions?](https://doc.rust-lang.org/edition-guide/editions/index.html), opt-in breaking changes and cross-edition interoperability
- [The Rust Edition Guide: Rust 2024](https://doc.rust-lang.org/edition-guide/rust-2024/index.html), the 2024 edition, stabilized in Rust 1.85.0
- [Next.js: Support policy](https://nextjs.org/support-policy), Active and Maintenance LTS, two years per major
- [PostgreSQL: Versioning policy](https://www.postgresql.org/support/versioning/), a major release about once a year, supported for five years
- [React: Sunsetting Create React App](https://react.dev/blog/2025/02/14/sunsetting-create-react-app), new React apps on a framework
- [Stack Overflow Developer Survey 2026: Languages](https://survey.stackoverflow.co/2026/technology/data/languages), language use among 14,099 respondents

**In practice**

- [Dan McKinley: Choose Boring Technology](https://mcfunley.com/choose-boring-technology), innovation tokens and well-understood failure modes
- [Martin Fowler: InversionOfControl](https://martinfowler.com/bliki/InversionOfControl.html), what makes a framework different from a library
- [Thoughtworks: Technology Radar](https://www.thoughtworks.com/radar), Adopt, Trial, Assess and Hold
