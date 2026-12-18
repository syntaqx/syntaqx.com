+++
title = "Testing Strategy"
description = "The test pyramid and why it has that shape, what each test type covers, real databases over mocks, deterministic fixtures, and zero tolerance for flaky tests."
category = "Quality"
order = 1052
tags = ["testing", "quality", "process", "ci"]
aliases = ["testing", "engineering/testing"]
+++

Tests let you change code with confidence, and everything downstream, from [code review](/docs/development/commits-and-reviews) to deploying every merge, leans on them. A suite that's slow, flaky, or only checks that mocks were called costs as much as tests and gives no confidence.

## The Pyramid

Each layer up costs more to write, run and keep passing, and tells you less about where the bug is. So a healthy suite is a pyramid (Mike Cohn, *Succeeding with Agile*): a broad base of unit tests, fewer integration tests, and a handful of end-to-end tests at the top.

![The test pyramid: static checks on everything as the foundation, then most tests as unit tests whose failures name the function and input, fewer integration tests whose failures name a service and its wiring, and a handful of end-to-end tests whose failures name only a broken journey. A ruler shows time to run rising from instant at the base to minutes at the top. Contract tests sit beside the pyramid, at every boundary.](/diagrams/test-pyramid.svg "Most tests belong at the bottom. Each level up takes longer to run and its failures say less about where the bug is, so each behavior is tested at the lowest level that can catch it.")

Four properties get worse going up:

- **Speed is feedback.** A unit test runs in milliseconds, so thousands run on every save, while the code is still in your head. Integration tests take tens of milliseconds to seconds, end-to-end tests seconds to minutes. Those run in CI after you've moved on, and every failure costs a context switch.
- **Precision.** A failing unit test names the function and input. A failing end-to-end test says "checkout is broken" and leaves you to find which of a dozen components did it.
- **Reliability.** Each layer adds a network, timing, shared data and an environment, each a source of flakes. A unit test of a pure function can't be flaky.
- **Combinatorics.** Edge cases multiply: currency, times rounding rule, times refund state. At the unit level that's a table of cases in one test. End to end, it's a full journey per combination, so most combinations never get tested.

The rule: **test each behavior at the lowest level that can catch its bug**, and go up only for what the lower level can't see. A rounding error belongs in a unit test. A missing database constraint belongs in an integration test. "A customer can pay and get a receipt" belongs in one end-to-end test.

## Test Types

| Type | What it exercises | Runs in | How many |
| ---- | ----------------- | ------- | -------- |
| Static | Types, linting, formatting | Instant | Everything |
| Unit | One function or module, no I/O | Milliseconds | Most |
| Integration | One service with its real dependencies (database, cache, queue), through its API | Tens of ms to seconds | Fewer |
| Contract | The agreement between a service and its consumers | Milliseconds | Every boundary |
| End to end | Critical journeys across the deployed system, through the UI or public API | Seconds to minutes | A handful |

Names vary. *Functional*, *acceptance* and *behavior* tests usually mean the top of the pyramid: a feature checked from the user's side, as a black box. Behavior-driven development (given, when, then) is a way of writing tests at any level, not a layer. Load and security testing sit outside the pyramid because they answer different questions: see [Load Testing](/docs/quality/load-testing) and [Vulnerability Management](/docs/security/vulnerability-management).

## Where the Pyramid Goes Wrong

The pyramid counts tests; it doesn't excuse bad ones. It fails two ways.

- **The ice-cream cone.** The inverted shape: mostly end-to-end and manual tests, few unit tests. It's slow, flaky, and every failure is an investigation. It usually means business logic lives inside request handlers and UI components, so the code can't be tested in pieces. The fix is design (pull the logic into plain functions), not more end-to-end tests.
- **Unit tests of wiring.** A test that mocks the database, router and validator, then asserts the handler called them in order, is a pyramid by count and tests nothing that can break. Most service bugs live in that wiring: an unregistered route, a query that violates a constraint, an error mapped to the wrong status. Kent C. Dodds' [testing trophy](https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications) reacts to suites like that, and its point stands: wiring gets integration tests against real dependencies, never mocks.

The base is wide because the logic is extracted and unit-testable, not because every handler has a mock-heavy test. Units for logic, integration for wiring, end to end to prove the journeys hold together.

## What to Test Where

- **Unit test the logic that's easy to get wrong.** Rounding and remainder allocation from [Money & Amounts](/docs/money/amounts), every allowed and rejected transition in [Payment States](/docs/money/payment-states), signature verification in [Webhooks](/docs/api-design/webhooks).
- **Integration test through the HTTP interface.** Send a request, assert on the response and resulting state. This covers routing, validation, [error format](/docs/requests/error-responses) and the database together, where wiring bugs live.
- **Test behavior, not implementation.** A test that breaks when you rename a private function tests the wrong thing.
- **Test the failure paths.** Timeouts, duplicate requests, a replayed [idempotency key](/docs/requests/idempotency), a webhook delivered twice. Payments bugs live in the unhappy paths.

## Real Dependencies Over Mocks

A mock encodes your belief about how a dependency behaves. When the belief is wrong, the test is wrong the same way as the code, and both pass.

- **Test against real Postgres** in a container ([Testcontainers](https://testcontainers.com/), or CI service containers), with migrations applied. A mocked repository accepts a duplicate key the real unique constraint rejects.
- **Isolate per test** with a transaction rolled back at the end, or a fresh schema per worker for parallel runs.
- **Mock only what you don't own,** at the network edge: processors, email providers, third-party APIs. Use recorded responses or the vendor's sandbox, not hand-written guesses.

## Contract Tests

When one service calls another, each side's tests can pass while the integration breaks. Contract tests catch that.

- **Consumer-driven:** the consumer records what it relies on (endpoints, fields, status codes), and the provider's CI verifies every consumer's contract. [Pact](https://docs.pact.io/) is the common tool.
- **Schema-driven:** for public APIs, the OpenAPI document is the contract. CI fails on breaking changes to it, per [Versioning & Deprecation](/docs/api-design/versioning).
- **Events too.** Event schemas between producers and consumers are contracts. See [Events & Async Messaging](/docs/architecture/events).

## Deterministic Fixtures

Tests produce the same result every run, on every machine.

- **Stable IDs.** Derive fixture IDs with [UUID v5](https://www.rfc-editor.org/rfc/rfc9562.html#section-5.5) from readable names (`uuid5(ns, "merchant-with-expired-card")`), per [Identifier Conventions](/docs/fundamentals/identifier-conventions). Failures reproduce and IDs are recognizable in output.
- **Controlled time.** Inject a clock; never assert against "now". Tests for authorization expiry or [idempotency key](/docs/requests/idempotency) retention set the clock explicitly.
- **Seeded randomness.** A test using random data logs the seed so a failure can be replayed.
- **Builders, not shared fixtures.** Each test builds the data it needs, with defaults for the rest, so one test's setup can't break another.

## Flaky Tests

A flaky test is a failing test. The damage is what the team learns: once "just rerun it" is a habit, a red build means nothing, and the next real failure gets rerun until it passes. Flakes are often real bugs, too: a race that shows up in CI one time in fifty shows up in production.

- **Quarantine within a day.** Move it out of the required suite and open a ticket with an owner. A day is long enough to look, and short enough that nobody learns to ignore red.
- **Fix or delete within a week.** A quarantined test protects nothing. If nobody fixes it, delete it and write down the gap it leaves.
- **Never retry in CI to hide it.** Automatic retries make a flaky test slow and silent, and hide the race behind it. The exception is infrastructure you don't control, such as a [device cloud](/docs/quality/cross-platform-testing) dropping a session: one retry is fine if it's recorded and counted against the device or provider, never silently against the test.

## In CI

- The full suite runs on every pull request and blocks the merge, in under about 10 minutes. Parallelize before you skip. See [CI & Continuous Deployment](/docs/delivery/ci-pipelines) and [Keeping It Fast](/docs/quality/automated-testing#keeping-it-fast).
- Coverage is a signal for finding untested code, not a target. Make it a target and people write tests that execute lines without asserting anything; 100% coverage of the wrong assertions proves nothing.

## References

**Specifications**

- [RFC 9562: UUIDs](https://www.rfc-editor.org/rfc/rfc9562.html), name-based UUID v5 for stable fixtures

**Reference**

- [Pact Docs](https://docs.pact.io/), consumer-driven contract testing
- [Testcontainers](https://testcontainers.com/), real Postgres in tests

**In practice**

- [Martin Fowler: TestPyramid](https://martinfowler.com/bliki/TestPyramid.html), the shape and the ice-cream cone it guards against
- [Ham Vocke: The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html), what to test at each level
- [Kent C. Dodds: The Testing Trophy](https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications), the counterpoint on mock-heavy unit tests
- [Martin Fowler: Eradicating Non-Determinism in Tests](https://martinfowler.com/articles/nonDeterminism.html), quarantining and fixing flaky tests
