+++
title = "Red, Blue & Purple Teams"
nav_title = "Red & Blue Teams"
description = "What red, blue and purple teams do, how a red team differs from a pen test or a scan, rules of engagement, ATT&CK emulation, and when to build or buy."
category = "Security"
order = 724
tags = ["security", "red-team", "blue-team", "purple-team", "detection"]
+++

The colors are shorthand for a simple split: one side attacks, the other defends, and someone keeps the exercise fair. The vocabulary comes from military exercises and is now used loosely enough that "red team" can mean anything from a scripted scan to a months-long covert operation. This page pins the terms down, says what each kind of exercise is good for, and says when a company should pay for one. Running a single test well (scoping a pen test, a bug bounty, a tabletop) is [Pen Tests, Bounties & Tabletops](/docs/security/security-testing); who owns the whole program is [Security Programs & the CISO](/docs/security/security-program).

## The Teams

| Team | Job | Measured by |
| ---- | --- | ----------- |
| **Red** | Emulate a real adversary against an objective: reach the payment database, get domain admin, exfiltrate a named dataset | Whether the objective was reached, and what the defenders saw on the way |
| **Blue** | Defend, detect and respond: the people running detections, triaging alerts and handling incidents, often called the SOC | Time to detect, time to contain, coverage of the techniques that matter |
| **Purple** | Red and blue working side by side: run a technique, check whether it was detected, fix the detection, run it again | Detections added or fixed per session |
| **White** | Referees: set the rules, know what the red team is doing, stop the exercise if it goes wrong | A safe, fair exercise with a clean record |

The US government's glossary defines a red team as a group "authorized and organized to emulate a potential adversary's attack or exploitation capabilities," whose objective is to improve security "by demonstrating the impacts of successful attacks" and what works for the defenders ([NIST CSRC: red team](https://csrc.nist.gov/glossary/term/red_team), from CNSSI 4009-2022). The blue team is "the group responsible for defending an enterprise's use of information systems" ([NIST CSRC: blue team](https://csrc.nist.gov/glossary/term/blue_team)), and the white team "acts as the judges, enforces the rules of the exercise," and is the small group with prior knowledge of unannounced red team activity ([NIST CSRC: white team](https://csrc.nist.gov/glossary/term/white_team)).

The key word for red is **objective**. A red team doesn't hand back a list of every vulnerability it found; it answers "could someone with these goals and this skill get *that*, and would anyone notice?" A report full of medium-severity findings is a pen test wearing a red team's name.

Purple isn't a third group of people. It's a way of working, and for most companies it's the most useful one: the attacker explains each step as it happens, the defender watches the logs in real time, and every gap becomes a detection the same afternoon. A covert red team tells you that you missed something three weeks ago; a purple session fixes it before lunch.

### The Color Wheel

You'll also meet yellow (the builders who write the software), and orange and green (builders working with red or blue, to teach attacker thinking or to make systems produce the logs defenders need). These come from conference talks and blog posts, not a standard, and organizations use them inconsistently. They're a reasonable reminder that engineers are part of defense; I don't build an org chart on them.

## Red Team, Pen Test, Scan

The three get mixed up in contracts and budgets. They answer different questions:

| | Vulnerability scan | Penetration test | Red team |
| - | ------------------ | ---------------- | -------- |
| **Goal** | Find known weaknesses | Find as many exploitable weaknesses as possible in a scope | Reach an objective the way a real adversary would, and test detection and response |
| **Scope** | Every host, image and dependency, automatically | A named application, network or environment | The organization: people, endpoints, cloud, code, whatever the adversary would use |
| **Who knows** | Everyone | Engineering and security; often a heads-up to the SOC | Only the white team; defenders shouldn't know it's happening |
| **Output** | A list of findings with severities | A report of exploitable findings with evidence and fixes | A narrative of the attack path, what was detected, what wasn't |
| **Cadence** | Continuous, in CI and on a schedule | Yearly, and after major changes | Yearly at most, once the basics are in place |
| **Cost tier** | Low: tooling, mostly free | Medium: days to weeks of a specialist's time | High: weeks of a team's time, plus your own team's time responding |

The scan is the floor ([Vulnerability Management](/docs/security/vulnerability-management)). A pen test is how most companies meet customer and compliance expectations. A red team only pays off once you have defenders and detections worth testing: hiring one before you have logging is paying someone to tell you that nobody was watching.

## Rules of Engagement

A red team does things that look exactly like a breach, on purpose. Without written rules, a successful exercise can be indistinguishable from an incident, and a careless one can cause one. Before anything runs, the white team and the testers sign off on:

- **Objectives and scope:** the crown jewels to target, the systems and techniques in scope, and what is explicitly out (production databases written to, customer accounts, third parties you don't own).
- **Authorization in writing,** signed by someone who can actually authorize it, often called the get-out-of-jail letter. The tester carries it, and it names who to call to confirm it. Testing a cloud provider, SaaS vendor or hosting company also means following that provider's own testing policy; you can authorize your accounts, not their platform.
- **Safety limits:** no destructive actions, no real exfiltration of customer data (prove access with a planted file or a hash), no denial of service, working hours if production stability matters.
- **Deconfliction:** how the white team tells a real intrusion from the exercise without tipping off the defenders. If the SOC escalates, the white team answers within minutes, and a real attacker found mid-exercise stops the exercise.
- **Social engineering limits:** who may be phished or called, and what's off limits. Pretexts that exploit layoffs, medical news or family emergencies cause harm that outlasts the exercise. See [Social Engineering](/docs/security/social-engineering).
- **Data handling:** where captured credentials and evidence live, who can see them, and when they're destroyed.
- **A stop word** and the people allowed to use it.

NIST's [SP 800-115](https://csrc.nist.gov/pubs/sp/800/115/final) (2008) is still the government reference for planning and running technical security tests; it predates cloud, so treat it as a checklist of things to decide, not a method.

## Adversary Emulation with ATT&CK

"Act like an attacker" is too vague to measure. [MITRE ATT&CK](https://attack.mitre.org/), "a globally-accessible knowledge base of adversary tactics and techniques based on real-world observations," gives both sides a shared vocabulary: the red team says which technique it ran (credential dumping, a scheduled task for persistence, exfiltration over a web service), and the blue team records whether it prevented, detected or missed it. Coverage becomes a grid, not an opinion.

That's **threat-informed defense**: picking what to test and what to detect by what real adversaries against your industry actually do, not by what's easiest to demonstrate. The building blocks are free:

- **[MITRE Center for Threat-Informed Defense: Adversary Emulation Library](https://github.com/center-for-threat-informed-defense/adversary_emulation_library),** full emulation plans for named groups such as APT29, FIN6 and Wizard Spider, plus micro plans for single behaviors like web shells.
- **[Atomic Red Team](https://github.com/redcanaryco/atomic-red-team),** "small and highly portable detection tests" mapped to ATT&CK, one technique at a time. The natural tool for a purple session.
- **[MITRE Caldera](https://caldera.mitre.org/),** "an open-source cybersecurity platform for automated adversary emulation," for chaining techniques without a person driving every step.

My default for a first exercise: pick the five to ten techniques most used against companies like yours, run each as an atomic test with the blue team watching, and fix what wasn't seen. It costs days, not weeks, and produces detections instead of a report.

### Breach and Attack Simulation

Commercial breach and attack simulation (BAS) products run that loop continuously: agents on endpoints and in the cloud replay ATT&CK techniques on a schedule and report which ones your controls stopped or alerted on. They're good at catching drift, the EDR policy someone loosened or the log source that quietly stopped shipping. They don't think: a BAS run replays known techniques against known paths and won't find the misconfigured trust between two accounts that a human would. Buy one when you have detections worth protecting from regression, not before.

## When You Need Each

| Stage | What to do |
| ----- | ---------- |
| **Early (no security team)** | Scanning in CI, a [vulnerability disclosure channel](/docs/security/vulnerability-management#receiving-reports), and a yearly pen test when customers ask for one. No red team. |
| **Scale-up (SOC 2 customers, first security hires)** | Pen tests yearly and before risky launches; centralized [logging and detection](/docs/security/detection); a first purple exercise with Atomic Red Team once alerts go to a person. |
| **Enterprise or regulated** | A blue team or MDR running 24/7, quarterly purple sessions against current threat intelligence, a yearly red team with an objective the board cares about, BAS for regression. |

The order matters. Detection before testing detection; testing before red teaming. A red team against an organization with no detections succeeds every time and teaches nothing you didn't already know.

## Building a Blue Team or Buying One

Someone has to look at alerts at 3am. The choice is who:

- **Managed detection and response (MDR):** a provider runs detection and first response on your telemetry, usually through their agent or your EDR, around the clock. You get 24/7 coverage for a fraction of what staffing it yourself costs, and they see attacks across many customers. They don't know your systems, so they escalate anything ambiguous, and containment in your cloud still needs your engineers.
- **Managed security service provider (MSSP):** broader and usually shallower: monitoring, device management, compliance reporting. Fine for the plumbing; check whether anyone actually investigates.
- **In-house SOC:** your own analysts and detection engineers. Round-the-clock coverage takes a team of several people before vacations and attrition, which is why it's rare below enterprise size.

My default: **MDR plus an internal owner.** The provider watches the endpoints and the cloud control plane around the clock; a named engineer owns the detections specific to your product (abuse of your API, admin actions in your [support tooling](/docs/security/support-access), anomalies in your [audit trail](/docs/building-blocks/audit-trails)) and the relationship with the provider. Bring the SOC in-house when the provider's escalations are mostly about your own systems and your team is answering them anyway.

Whoever runs it, a detection is code: version it, test it (an atomic test per rule is the cheapest regression suite there is), and review changes. [Security Logging & Detection](/docs/security/detection) covers what to log and alert on.

## AI on Both Sides

**AI red teaming is its own discipline.** Testing an LLM application means probing for prompt injection, data leakage through retrieval, tool misuse and harmful output, not just the hosts underneath. Microsoft's guidance notes that the term "has extended beyond traditional cybersecurity" for LLMs, and that "both benign and adversarial usage can produce potentially harmful outputs," so it recommends red teamers with security-testing experience alongside domain experts and ordinary users of the application ([Microsoft Learn: Planning red teaming for LLMs](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/red-teaming)). OWASP's [GenAI Red Teaming Guide](https://genai.owasp.org/resource/genai-red-teaming-guide/) (January 2025) covers model evaluation, implementation testing, infrastructure and runtime behavior. A traditional pen test firm won't cover this unless you ask, so scope it separately; what to defend against is in [AI & LLM Security](/docs/security/ai-security).

**AI-assisted offense is faster, for red teams and real attackers alike.** In November 2025 Anthropic reported a campaign, which it assessed with high confidence to be Chinese state-sponsored, that used its coding agent against roughly thirty organizations and succeeded in a small number of cases, with AI performing an estimated 80 to 90 percent of the work and humans stepping in at perhaps four to six decision points per campaign; at its peak it made "thousands of requests, often multiple per second" ([Anthropic: Disrupting the first reported AI-orchestrated cyber espionage campaign](https://www.anthropic.com/news/disrupting-AI-espionage)). The same report notes the agent hallucinated credentials and overstated its findings, which slowed it down.

The lesson for defenders isn't a new kind of team. It's that the time between an attacker's first foothold and their objective is shrinking, so the purple loop has to be continuous and the response has to be automated where it can be: credentials revoked by a rule, not a ticket. Red teams will use the same tools to cover more ground per engagement; ask vendors how they do, and what a person still checks.

## References

**Reference**

- [NIST CSRC Glossary: red team](https://csrc.nist.gov/glossary/term/red_team), the CNSSI 4009-2022 definition and the red team's objective
- [NIST CSRC Glossary: blue team](https://csrc.nist.gov/glossary/term/blue_team), the defending group
- [NIST CSRC Glossary: white team](https://csrc.nist.gov/glossary/term/white_team), judges who enforce the rules and know about unannounced red team activity
- [NIST SP 800-115: Technical Guide to Information Security Testing and Assessment](https://csrc.nist.gov/pubs/sp/800/115/final), planning and conducting technical tests (2008)
- [MITRE ATT&CK](https://attack.mitre.org/), the knowledge base of adversary tactics and techniques
- [MITRE Center for Threat-Informed Defense](https://ctid.mitre.org/), the home of threat-informed defense research and tooling

**Tools**

- [CTID: Adversary Emulation Library](https://github.com/center-for-threat-informed-defense/adversary_emulation_library), full and micro emulation plans for named threat groups
- [Red Canary: Atomic Red Team](https://github.com/redcanaryco/atomic-red-team), small detection tests mapped to ATT&CK
- [MITRE Caldera](https://caldera.mitre.org/), open-source automated adversary emulation

**AI**

- [Microsoft Learn: Planning red teaming for large language models](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/red-teaming), how red teaming extends to LLM harms and who should do it
- [Microsoft AI Red Team](https://learn.microsoft.com/en-us/security/ai-red-team/), guidance, PyRIT and lessons from red teaming generative AI products
- [OWASP: GenAI Red Teaming Guide](https://genai.owasp.org/resource/genai-red-teaming-guide/), the components of red teaming generative AI systems (January 2025)
- [Anthropic: Disrupting the first reported AI-orchestrated cyber espionage campaign](https://www.anthropic.com/news/disrupting-AI-espionage), an attack largely executed by an AI agent, and its limits (November 2025)
