+++
title = "AI-Assisted Development"
description = "Working with AI coding agents: a person owns every change, review follows measured risk, standards live in the repo, CI enforces them, nothing ships unverified."
category = "Development"
aliases = ["engineering/ai-assisted-development"]
order = 306
tags = ["ai", "agents", "process", "security"]
+++

Coding agents write plausible code fast. Plausible isn't correct. People err too, but an agent's mistakes look exactly like its successes: same confidence, same tidy formatting, same "done". Agents need the practices this section already describes, held to a higher standard, because review fatigue sets in long before the agent slows down.

## A Human Owns Every Change

Ownership never moves to the agent. A person owns every change as if they'd typed it: the engineer who merged it, or, for an automatic merge, the team whose policy let it through. "The AI wrote it" is not an explanation in a postmortem, any more than "the intern wrote it" would be. Owning doesn't mean reading every line; it means review depth matches risk, and risk is measured, not guessed:

- **Read the diff where it matters.** The one-way-door list (billing, auth, data deletion, migrations, public APIs), and areas where agent changes often fail, get a teammate-grade review: read it, question it, reject what you don't understand.
- **Let low-risk changes merge on green, once the numbers say so.** A patch or minor dependency update past a minimum release age can merge on required checks alone. A small fix can merge with a test that failed before and passes after, a green pipeline, and an independent review by a different model in a different session. That permission is earned per area from the track record below; [Autonomous Engineering](/docs/development/autonomous-engineering) covers the tiers, policy and safety net.
- **Keep changes small enough to review.** An agent will happily produce a 3,000-line diff; ask for steps. See [Commits, PRs & Code Review](/docs/development/commits-and-reviews).
- **Decisions stay human.** Agents can draft a [design doc](/docs/technical-decisions/design-docs) and its tradeoffs; people choose. A customer-visible change needs a person twice: to approve the plan, and to turn it on after checking a [preview environment](/docs/operations/environments). In between it can merge dark, behind a flag that's off.

## Measure Agents Like Any Contributor

Trust is calibrated against a track record, and an agent's exists only if you keep one.

- **Tag authorship.** Every commit records who or what wrote it (a co-author trailer) and which model reviewed it.
- **Slice the numbers you already collect** by author and area: change failure rate, reverts, escaped defects, review rounds, and how often a person caught something both agents missed. The delivery numbers are the [DORA set](/docs/quality/metrics#delivery-stability-dora); put them on a self-updating dashboard and read them as [Measuring Engineering](/docs/leadership/measuring-engineering#measuring-ai-assisted-development-honestly) describes.
- **Turn them into policy.** Per area, write down what may merge unattended and what needs a person. Widen one category at a time while the numbers hold; tighten automatically when they turn.
- **Re-baseline after every model upgrade.** A new model fixes old mistakes and makes new ones; the track record belongs to the model version, not the tool.

## Agents Review Agents

- **The reviewer is a different model, in a different session.** Two instances of one model share blind spots, and a reviewer sharing the writer's context is already talked into the change, just as nobody approves their own pull request.
- **Review the tests harder than the code.** The assertions are the spec. An agent will mock the function under test or edit an assertion to match a bug; [mutation testing](/docs/quality/metrics#mutation-testing-measuring-the-tests) shows whether the tests catch anything.
- **A loop that doesn't converge is a signal.** When the reviewer finds new problems after every fix, stop and hand it to a person. Usually nobody defined what done looks like.

## Standards Live in the Repo

An agent only follows rules it can read. Write them where it looks:

- **An agent instructions file** ([`AGENTS.md`](https://agents.md/), or a tool-specific one like `CLAUDE.md`) with the project's commands, conventions and hard constraints: what not to reintroduce, what needs a human, how to verify. See [Docs for Coding Agents](/docs/development/documentation#docs-for-coding-agents).
- **The playbook,** in or linked from the repository: the agent follows the defaults untold, and the repository's own docs say where this codebase differs and why.
- **Escalation rules.** Which paths (the `CODEOWNERS` file), kinds of change and [one-way doors](/docs/technical-decisions/design-docs) need a person, and what counts as customer-visible. A rule that lives as vague unease in someone's head doesn't reach the agent.
- **The architecture.** Module boundaries, where new code goes, and the rule that a new service, datastore or deployment target starts with a design doc. Left alone, an agent builds a feature as its own app with its own database, or gives every handler its own function; see [Service Boundaries](/docs/architecture/service-boundaries).
- **Correct the instructions, not just the output.** When an agent gets something wrong twice, add a sentence to the instructions file so future sessions get it right. When the mistake matters, add a check that makes it impossible.

## CI Enforces, Review Confirms

Don't rely on agents to remember rules, any more than you'd rely on engineers; that's why linters exist. Make the build fail when a rule breaks. Beyond tests, lint and typechecks as [required checks](/docs/delivery/ci-pipelines), add **checks for your own conventions**: every doc has references, links resolve, no response wraps data in an envelope. An agent can't drift from a tested rule.

## Run It Before You Believe It

The most common agent failure is claiming success without checking. Verify every change by running it:

- **Tests that fail first.** A test that passes before the fix proves nothing.
- **Real requests** against a running server: status codes, headers, response bodies.
- **The browser** for anything visual, in each theme and at phone width. An agent with a browser can look for itself; see [AI-Assisted Testing](/docs/quality/ai-assisted-testing).
- **Prove the mechanism, not just the result.** A rate-limit test that passes because both instances fell back to the same in-memory counter is a false positive. Assert the state where it should be (the key in Redis), not just the expected number.
- **Evidence in the pull request,** as from any engineer: commands and output, screenshots of anything visual, and for a user-facing flow a recording of the agent clicking through. "Tests pass" is a claim; reviewers check evidence.
- **A scheduled walk.** Nightly, a browser agent uses the product like a new customer and reports what broke, confused it or seems missing. Each failure becomes a test. Its feature suggestions show where the product hurts; they aren't a roadmap.

## Plausible but Wrong

Models produce code that looks right and isn't. The usual suspects:

- **APIs that don't exist,** or existed two versions ago. Check the docs for the version you have installed.
- **Packages that don't exist,** often enough to be an attack surface. A [USENIX Security 2025 study](https://www.usenix.org/conference/usenixsecurity25/presentation/spracklen) of 16 code models found hallucinated package names in at least 5.2% of commercial models' suggestions and 21.7% of open-source models', over 200,000 unique fake names in all. Models repeat the same inventions, so attackers can register those names with malicious code and wait, an attack called [slopsquatting](https://www.socket.dev/blog/slopsquatting-how-ai-hallucinations-are-fueling-a-new-class-of-supply-chain-attacks). A person [vets every new dependency](/docs/development/dependencies#adding-a-dependency).
- **Insecure defaults:** string-built SQL, disabled certificate checks, secrets in code, permissive CORS. Public code is full of these, so the most common pattern in training isn't the safe one. [OWASP](https://genai.owasp.org/llmrisk/llm092025-misinformation/) lists unsafe code generation as a consequence of over-relying on model output.
- **Licensing and provenance.** Generated code that closely mirrors an existing project carries that project's license. Treat long verbatim-looking blocks with suspicion.

## Least Privilege for Agents

An agent with your credentials can do anything you can, at machine speed, steered by any text it reads.

- **No production secrets** in the agent's environment: development credentials, scoped tokens, sandboxes.
- **Confirm outward actions:** pushes to shared branches, deploys, messages, anything that spends money or deletes data. Read-only work runs freely. An agent at your terminal confirms with you; an unattended one in a pipeline confirms against the policy and required checks, enforced by what its token can't do. See [Autonomous Engineering](/docs/development/autonomous-engineering#agents-that-ask-for-a-person).
- **Never paste secrets into prompts.** Prompts are logged, cached and sometimes used for training. Rotate anything that slips.
- **Treat what the agent reads as untrusted.** Web pages, issues and files can carry instructions aimed at the agent. See [AI Security](/docs/security/ai-security#coding-agents-on-developer-machines).
- **Run it on a hardened machine.** Agents with shell access inherit the laptop's risks; see [Devices & Endpoints](/docs/security/devices).

## Parallel Agents, One Integrator

Independent work parallelizes well, such as agents writing separate docs or modules. Give each a clear scope and the files it owns, and have one integrator (a person, or a lead agent with a person reviewing) merge and cross-check the results. Agents on the same files produce conflicts, not speed.

## Work Nobody Started

Agents can take work off a queue unprompted: a support bug, an alert's ticket, a Dependabot pull request with breaking changes to fix. That's an [on-call rotation](/docs/operations/on-call) that never sleeps, and it needs the same structure: an allowlist of ticket types an agent may take alone, an owner for every queue, and a ticket for every run, including work started in chat. [Autonomous Engineering](/docs/development/autonomous-engineering) covers how far that can go: the risk tiers, when the agent stops for a person, and why what gets built stays a person's decision.

## Builders Outside Engineering

Product managers and designers now ship real software with agents, which is good. The tools produce a working artifact, not the judgment to spot what the demo hides: an invented package, a second database beside the real one, a crossed service boundary. Keep an engineer in the loop: a reviewer who owns the boundaries, dependencies vetted like any other, and a real escalation path for when the agent gets stuck or production breaks. Asking the agent again is not an escalation path.

## Attackers Have Agents Too

The same tools speed up vulnerability discovery. Assume known vulnerabilities in your dependencies get exploited faster than they used to, and patch accordingly. See [Vulnerability Management](/docs/security/vulnerability-management).

## References

**Specifications**

- [AGENTS.md](https://agents.md/), the open format for instructions to coding agents

**In practice**

- [Spracklen et al.: We Have a Package for You! (USENIX Security 2025)](https://www.usenix.org/conference/usenixsecurity25/presentation/spracklen), how often code models invent package names
- [OWASP: LLM09:2025 Misinformation](https://genai.owasp.org/llmrisk/llm092025-misinformation/), hallucinated packages and unsafe code suggestions
- [OWASP: Top 10 for LLM Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications), the wider set of risks when building with models
- [Socket: Slopsquatting](https://www.socket.dev/blog/slopsquatting-how-ai-hallucinations-are-fueling-a-new-class-of-supply-chain-attacks), registering package names that AI assistants invent
