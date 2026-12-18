+++
title = "Red, Blue & Purple Teams"
nav_title = "Red & Blue Teams"
description = "What red, blue and purple teams do, how a red team differs from a pen test or a scan, rules of engagement, ATT&CK emulation, and when to build or buy."
category = "Security"
order = 724
tags = ["security", "red-team", "blue-team", "purple-team", "detection"]
+++

One side attacks, the other defends, and someone keeps it fair. The terms come from military exercises and are used so loosely that "red team" can mean anything from a scripted scan to a months-long covert operation. This page pins them down and says what each exercise is for and when to pay for one. Running a single test (a pen test, a bug bounty, a tabletop) is [Pen Tests, Bounties & Tabletops](/docs/security/security-testing); owning the whole program is [Security Programs & the CISO](/docs/security/security-program).

## The Teams

| Team | Job | Measured by |
| ---- | --- | ----------- |
| **Red** | Emulate a real adversary against an objective: reach the payment database, get domain admin, exfiltrate a named dataset | Whether the objective was reached, and what defenders saw on the way |
| **Blue** | Defend, detect and respond: running detections, triaging alerts and handling incidents, often called the SOC | Time to detect, time to contain, coverage of the techniques that matter |
| **Purple** | Red and blue side by side: run a technique, check whether it was detected, fix the detection, run it again | Detections added or fixed per session |
| **White** | Referees: set the rules, know what red is doing, stop the exercise if it goes wrong | A safe, fair exercise with a clean record |

The US government's glossary defines a red team as a group "authorized and organized to emulate a potential adversary's attack or exploitation capabilities," which improves security "by demonstrating the impacts of successful attacks" and what works for defenders ([NIST CSRC: red team](https://csrc.nist.gov/glossary/term/red_team), from CNSSI 4009-2022). The blue team is "the group responsible for defending an enterprise's use of information systems" ([NIST CSRC: blue team](https://csrc.nist.gov/glossary/term/blue_team)); the white team "acts as the judges, enforces the rules of the exercise," and is the small group with prior knowledge of unannounced red team activity ([NIST CSRC: white team](https://csrc.nist.gov/glossary/term/white_team)).

The key word for red is **objective**. A red team doesn't list every vulnerability; it answers "could someone with these goals and this skill get *that*, and would anyone notice?" A report full of medium-severity findings is a pen test wearing a red team's name.

Purple isn't a third group but a way of working, and for most companies the most useful: the attacker explains each step, the defender watches the logs live, and every gap becomes a detection that afternoon. A covert red team tells you that you missed something three weeks ago; a purple session fixes it before lunch.

### The Color Wheel

You'll also meet yellow (the builders who write the software), and orange and green (builders working with red or blue, to teach attacker thinking or to make systems produce the logs defenders need). These come from conference talks and blog posts, not a standard, and are used inconsistently: a fair reminder that engineers are part of defense, but I don't build an org chart on them.

## Red Team, Pen Test, Scan

Contracts and budgets mix these up, but they answer different questions:

| | Vulnerability scan | Penetration test | Red team |
| - | ------------------ | ---------------- | -------- |
| **Goal** | Find known weaknesses | Find as many exploitable weaknesses as possible in a scope | Reach an objective as a real adversary would, and test detection and response |
| **Scope** | Every host, image and dependency, automatically | A named application, network or environment | The organization: people, endpoints, cloud, code, whatever the adversary would use |
| **Who knows** | Everyone | Engineering and security; often a heads-up to the SOC | Only the white team; defenders shouldn't know |
| **Output** | A list of findings with severities | Exploitable findings with evidence and fixes | A narrative of the attack path, what was detected, what wasn't |
| **Cadence** | Continuous, in CI and on a schedule | Yearly, and after major changes | Yearly at most, once the basics are in place |
| **Cost tier** | Low: tooling, mostly free | Medium: days to weeks of a specialist's time | High: weeks of a team's time, plus your team's time responding |

The scan is the floor ([Vulnerability Management](/docs/security/vulnerability-management)). A pen test is how most companies meet customer and compliance expectations. A red team pays off only once you have defenders and detections worth testing; hiring one before logging pays someone to tell you nobody was watching.

## Rules of Engagement

A red team deliberately looks exactly like a breach. Without written rules, a successful exercise can be indistinguishable from an incident, and a careless one can cause one. Before anything runs, the white team and testers sign off on:

- **Objectives and scope:** the crown jewels to target, the systems and techniques in scope, and what's explicitly out (production databases written to, customer accounts, third parties you don't own).
- **Authorization in writing,** signed by someone who can authorize it (the get-out-of-jail letter), carried by the tester and naming who to call to confirm it. Testing a cloud provider, SaaS vendor or host also means following that provider's testing policy; you can authorize your accounts, not their platform.
- **Safety limits:** no destructive actions, no real exfiltration of customer data (prove access with a planted file or a hash), no denial of service, working hours if production stability matters.
- **Deconfliction:** how the white team tells a real intrusion from the exercise without tipping off defenders. If the SOC escalates, the white team answers within minutes, and a real attacker found mid-exercise stops the exercise.
- **Social engineering limits:** who may be phished or called, and what's off limits. Pretexts exploiting layoffs, medical news or family emergencies cause harm that outlasts the exercise. See [Social Engineering](/docs/security/social-engineering).
- **Data handling:** where captured credentials and evidence live, who can see them, and when they're destroyed.
- **A stop word** and who may use it.

NIST's [SP 800-115](https://csrc.nist.gov/pubs/sp/800/115/final) (2008) is still the government reference for planning and running technical security tests; it predates cloud, so use it as a checklist of decisions, not a method.

## Adversary Emulation with ATT&CK

"Act like an attacker" is too vague to measure. [MITRE ATT&CK](https://attack.mitre.org/), "a globally-accessible knowledge base of adversary tactics and techniques based on real-world observations," gives both sides a shared vocabulary: red says which technique it ran (credential dumping, a scheduled task for persistence, exfiltration over a web service), and blue records whether it prevented, detected or missed it. Coverage becomes a grid, not an opinion.

That's **threat-informed defense**: test and detect what real adversaries against your industry do, not what's easiest to demonstrate. The building blocks are free:

- **[MITRE Center for Threat-Informed Defense: Adversary Emulation Library](https://github.com/center-for-threat-informed-defense/adversary_emulation_library),** full emulation plans for named groups such as APT29, FIN6 and Wizard Spider, plus micro plans for single behaviors like web shells.
- **[Atomic Red Team](https://github.com/redcanaryco/atomic-red-team),** "small and highly portable detection tests" mapped to ATT&CK, one technique at a time. The natural tool for a purple session.
- **[MITRE Caldera](https://caldera.mitre.org/),** "an open-source cybersecurity platform for automated adversary emulation," for chaining techniques without a person driving every step.

My default for a first exercise: pick the five to ten techniques most used against companies like yours, run each as an atomic test with blue watching, and fix what wasn't seen. It costs days, not weeks, and yields detections instead of a report.

### Breach and Attack Simulation

Commercial breach and attack simulation (BAS) products run that loop continuously: agents on endpoints and in the cloud replay ATT&CK techniques on a schedule and report which your controls stopped or alerted on. They catch drift, like a loosened EDR policy or a log source that quietly stopped shipping. They don't think: known techniques against known paths won't find the misconfigured trust between two accounts that a human would. Buy one when you have detections worth protecting from regression.

## When You Need Each

| Stage | What to do |
| ----- | ---------- |
| **Early (no security team)** | Scanning in CI, a [vulnerability disclosure channel](/docs/security/vulnerability-management#receiving-reports), and a yearly pen test when customers ask. No red team. |
| **Scale-up (SOC 2 customers, first security hires)** | Pen tests yearly and before risky launches; centralized [logging and detection](/docs/security/detection); a first purple exercise with Atomic Red Team once alerts go to a person. |
| **Enterprise or regulated** | A blue team or MDR running 24/7, quarterly purple sessions against current threat intelligence, a yearly red team with an objective the board cares about, BAS for regression. |

Order matters: detection before testing detection, testing before red teaming. A red team against no detections always succeeds and teaches nothing new.

## Building a Blue Team or Buying One

Someone has to look at alerts at 3am:

- **Managed detection and response (MDR):** a provider runs detection and first response on your telemetry, usually through their agent or your EDR, around the clock. It's 24/7 coverage for a fraction of the cost of staffing it yourself, informed by attacks across many customers. They don't know your systems, so they escalate anything ambiguous, and containment in your cloud still needs your engineers.
- **Managed security service provider (MSSP):** broader and usually shallower: monitoring, device management, compliance reporting. Fine for the plumbing; check whether anyone actually investigates.
- **In-house SOC:** your own analysts and detection engineers. Round-the-clock coverage takes several people before vacations and attrition, so it's rare below enterprise size.

My default: **MDR plus an internal owner.** The provider watches endpoints and the cloud control plane around the clock; a named engineer owns the detections specific to your product (abuse of your API, admin actions in your [support tooling](/docs/security/support-access), anomalies in your [audit trail](/docs/building-blocks/audit-trails)) and the provider relationship. Bring the SOC in-house when the provider's escalations are mostly about your own systems and your team answers them anyway.

Whoever runs it, a detection is code: version it, test it (an atomic test per rule is the cheapest regression suite there is), and review changes. [Security Logging & Detection](/docs/security/detection) covers what to log and alert on.

## AI on Both Sides

**AI red teaming is its own discipline.** Testing an LLM application means probing prompt injection, data leakage through retrieval, tool misuse and harmful output, not just the hosts. Microsoft notes the term "has extended beyond traditional cybersecurity" for LLMs and that "both benign and adversarial usage can produce potentially harmful outputs," so it recommends red teamers with security-testing experience alongside domain experts and ordinary users ([Microsoft Learn: Planning red teaming for LLMs](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/red-teaming)). OWASP's [GenAI Red Teaming Guide](https://genai.owasp.org/resource/genai-red-teaming-guide/) (January 2025) covers model evaluation, implementation testing, infrastructure and runtime behavior. Traditional pen test firms won't cover this unless asked, so scope it separately; what to defend against is in [AI & LLM Security](/docs/security/ai-security).

**AI-assisted offense is faster, for red teams and real attackers alike.** In November 2025 Anthropic reported a campaign, assessed with high confidence as Chinese state-sponsored, that used its coding agent against roughly thirty organizations and succeeded in a small number of cases, with AI doing an estimated 80 to 90 percent of the work and humans stepping in at perhaps four to six decision points per campaign; at its peak it made "thousands of requests, often multiple per second" ([Anthropic: Disrupting the first reported AI-orchestrated cyber espionage campaign](https://www.anthropic.com/news/disrupting-AI-espionage)). The agent also hallucinated credentials and overstated its findings, which slowed it down.

Defenders don't need a new kind of team. The time from first foothold to objective is shrinking, so the purple loop must be continuous and response automated where possible: credentials revoked by a rule, not a ticket. Red teams will use the same tools to cover more ground; ask vendors how, and what a person still checks.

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
