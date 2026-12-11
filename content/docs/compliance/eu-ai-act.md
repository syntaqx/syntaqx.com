+++
title = "EU AI Act"
description = "The EU AI Act for teams building on LLMs: roles, risk tiers, Article 50 transparency, GPAI models, the Digital Omnibus timeline, fines and a checklist."
category = "Compliance"
order = 911
tags = ["compliance", "ai", "llm", "eu", "regulation"]
+++

The EU AI Act (Regulation (EU) 2024/1689) regulates AI the way the EU regulates products: by what a system is used for, not by how it works. Most of its weight falls on a short list of prohibited practices and on high-risk uses such as hiring, credit and education. Everything else gets a light layer of transparency duties. For a typical SaaS company putting LLM features into its product, the Act is mostly about telling people when they're dealing with an AI, marking generated content, training staff, and making sure no feature quietly drifts into a high-risk use.

It's also a moving target. The Digital Omnibus on AI, Regulation (EU) 2026/1744, rewrote the timeline in July 2026, so anything written about the Act before then probably has the wrong dates. Dates below are as of December 2026.

I'm not a lawyer, and this is the shape of the obligations as they reach engineering, not legal advice. Whether a use case is high-risk, and which role you hold for a given system, are questions for counsel.

## Who It Applies To

The Act assigns duties by role, and one company can hold several roles for different systems:

| Role | Who (Article 3) | Typical example |
| --- | --- | --- |
| **Provider** | Develops an AI system or general-purpose AI model, or has one developed, and places it on the market or puts it into service under its own name or trademark | A model lab; also a SaaS company shipping an AI feature under its own brand |
| **Deployer** | Uses an AI system under its authority, other than for a personal non-professional activity | A business using an AI hiring screen or a support chatbot it bought |
| **Importer** | EU-established, places on the EU market a system bearing a non-EU company's name or trademark | An EU reseller of a US vendor's system |
| **Distributor** | Anyone else in the supply chain who makes a system available on the EU market | A marketplace or integrator |

The reach is extraterritorial. Article 2(1) covers providers placing systems on the EU market wherever they're established, deployers established or located in the EU, and providers and deployers in third countries where the system's output is used in the EU. A US company with EU customers is in scope the same way it is under [GDPR](/docs/compliance/gdpr).

An **AI system** (Article 3(1)) is a machine-based system designed to operate with varying levels of autonomy that infers from its inputs how to generate outputs such as predictions, content, recommendations or decisions. Anything built on an LLM qualifies. A deterministic rules engine generally doesn't, because it doesn't infer.

Roles can change. Under Article 25(1), a deployer or distributor becomes the provider of a high-risk system if it puts its own name on one, substantially modifies one, or changes the intended purpose of a non-high-risk system so that it becomes high-risk. Pointing a general-purpose chatbot at CV screening is the classic way to do that by accident.

## The Risk Tiers

### Prohibited Practices

Article 5 bans a short list outright, applied from 2 February 2025: manipulative or deceptive techniques that cause significant harm, exploiting vulnerabilities of age, disability or social situation, social scoring, predicting criminal risk solely from profiling, untargeted scraping of facial images to build recognition databases, inferring emotions in workplaces and schools, biometric categorisation to infer sensitive traits, and most real-time remote biometric identification by law enforcement. The Omnibus added two more from 2 December 2026: systems that generate non-consensual intimate imagery of identifiable people ("nudification") and systems that generate child sexual abuse material. For deployers, the new bans bite when the system is used for that purpose; for providers, when it's the intended purpose or a reasonably foreseeable outcome without adequate safeguards.

Ordinary SaaS products rarely come near these, with two exceptions worth checking: emotion inference on employees or students (a sentiment feature on support calls is fine; scoring your own agents' emotions at work is not), and image generation without safeguards against intimate imagery of real people.

### High-Risk Systems

There are two routes to high-risk (Article 6):

- **Annex I:** the AI is a safety component of, or is itself, a product already covered by EU product-safety law, such as medical devices, machinery or toys.
- **Annex III:** the AI is used in one of eight sensitive areas: biometrics; critical infrastructure; education and vocational training; employment, workers' management and access to self-employment; access to essential private and public services and benefits; law enforcement; migration and border control; and the administration of justice and democratic processes.

The Annex III entries a SaaS product is most likely to hit are recruitment or selection of candidates and decisions on promotion, termination or task allocation (point 4), admission, assessment and proctoring in education (point 3), and creditworthiness, credit scoring (fraud detection excepted) and risk pricing for life and health insurance (point 5). Article 6(3) lets an Annex III system out of high-risk when it doesn't pose a significant risk, for example when it performs a narrow procedural task or prepares a human assessment, but a system that profiles natural persons is always high-risk.

High-risk providers carry the heavy obligations: risk management, data governance, technical documentation, logging, human oversight, accuracy and robustness, conformity assessment and registration. Deployers of high-risk systems (Article 26) must use them according to the provider's instructions, assign human oversight to people with the competence and authority to exercise it, monitor operation and report risks and serious incidents, keep the logs under their control for at least six months, tell workers' representatives and affected workers before using one at work, and tell people when an Annex III system makes or assists decisions about them. Public bodies, private entities providing public services, and deployers doing credit scoring or life and health insurance pricing also owe a fundamental rights impact assessment (Article 27).

### Transparency Obligations (Article 50)

These apply to systems regardless of risk tier, and they're the part most LLM products actually live under:

- **Providers of systems that interact with people** must design them so people are told they're interacting with an AI, unless that's obvious to a reasonably well-informed person (50(1)).
- **Providers of systems that generate synthetic audio, image, video or text** must mark the output in a machine-readable format and make it detectable as artificially generated, as far as technically feasible. Assistive editing that doesn't substantially alter the input is exempt (50(2)).
- **Deployers of emotion recognition or biometric categorisation** must inform the people exposed to it (50(3)).
- **Deployers who publish deepfakes** must disclose that the content is artificial, with a lighter duty for evidently artistic, satirical or fictional work. Deployers who publish AI-generated text to inform the public on matters of public interest must disclose it too, unless it went through human review and someone holds editorial responsibility (50(4)).
- The information must be clear and distinguishable, meet accessibility requirements, and be given at the latest at the first interaction or exposure (50(5)).

The Commission published a voluntary Code of Practice on transparency of AI-generated content on 10 June 2026, with one section for providers' marking and detection and one for deployers' labelling. Signing it is the easiest way to show compliance with 50(2) and 50(4); anyone who doesn't sign has to show their own measures are adequate.

How this plays out for a conversational agent (disclosure at the start, an honest answer when asked, a log that it happened) is in [AI Agents in the Product](/docs/building-blocks/ai-agents#the-law-at-a-pointer-level).

### General-Purpose AI Models

Obligations for providers of general-purpose AI (GPAI) models have applied since 2 August 2025. Under Article 53 they keep technical documentation for the AI Office, give downstream providers enough information to understand the model's capabilities and limits, adopt a policy for complying with EU copyright law, and publish a summary of training content on the AI Office's template. Open-source models with public weights are exempt from the first two, unless they carry systemic risk. Models placed on the market before 2 August 2025 have until 2 August 2027 (Article 111(3)).

The GPAI Code of Practice, published on 10 July 2025, has chapters on transparency, copyright, and safety and security (the last only for the few models with systemic risk). The Commission and the AI Board treat it as an adequate voluntary means of showing compliance.

These are the model vendors' obligations, not yours, as long as you call a model through an API. The Commission's GPAI guidelines say only "significant modifications" make a downstream modifier the provider of a model; a fine-tune is worth checking against them, an API integration isn't. What you get from the GPAI rules is the right to the Article 53(1)(b) documentation, which is what you need to meet your own obligations.

## The Timeline as It Stands

The Omnibus (signed 8 July 2026, published in the Official Journal on 24 July 2026, in force 27 July 2026) moved the high-risk dates back and added a grace period for marking. Combined with the original Article 113:

| Date | What applies |
| --- | --- |
| 1 August 2024 | The Act enters into force |
| 2 February 2025 | Prohibited practices (Article 5) and AI literacy (Article 4) |
| 2 August 2025 | GPAI model obligations, governance, penalties chapter (except the Commission's GPAI fines in Article 101) |
| 2 August 2026 | General application, including Article 50 transparency |
| 2 December 2026 | New prohibitions on non-consensual intimate imagery and child sexual abuse material; marking deadline (50(2)) for generative systems placed on the market before 2 August 2026 |
| 2 August 2027 | GPAI models placed on the market before 2 August 2025 must comply |
| 2 December 2027 | High-risk obligations for Annex III systems |
| 2 August 2028 | High-risk obligations for Annex I systems (regulated products) |

The Omnibus also softened Article 4: providers and deployers now "take measures to support the development of AI literacy" of their staff, rather than ensure a sufficient level of it. It extended SME-style relief, including lower fine caps, to a new small mid-cap category.

## What a SaaS Company on LLMs Actually Does

The common case: you call a model provider's API and ship features such as a support assistant, summaries, drafting or image generation, to business customers, some of them in the EU. In that setup the model vendor is the GPAI provider; **you're the provider of the AI system you built on it** (it's your product, under your name); your customers are deployers of it; and you're a deployer of every AI tool your own staff use. For a non-high-risk product that adds up to:

1. **Disclose AI interaction.** Any chat or voice feature says it's an AI at the first interaction, unless that's genuinely obvious from the interface. I don't lean on "obvious"; a label costs nothing.
2. **Mark generated content.** Generated images, audio, video and text carry machine-readable marking that is effective, interoperable and robust as far as technically feasible; the Code of Practice sets out the measures. Check what your model provider already marks and fill the gap. If the product shipped before 2 August 2026, that deadline was 2 December 2026.
3. **Give your deployers what they need.** Customers who publish your output as deepfakes or public-interest text owe their own 50(4) disclosures; make labelling easy and document how your marking works.
4. **AI literacy.** Staff who build, sell, support or use AI systems get training proportionate to their role. Record who took what. The [AI governance](/docs/security/security-program#ai-governance-lands-here) work (acceptable use, an approved tool list) is where this naturally lives.
5. **Screen every use case against Annex III.** Keep an inventory of AI features with their intended purpose, and review it whenever a feature or a large customer's use of it changes. The triggers are hiring and HR decisions, credit and insurance pricing, education admission and grading, and access to essential services. A general assistant that a customer configures for candidate screening can turn that customer into a high-risk provider under Article 25, and your terms should say whether that use is allowed.
6. **Check Article 5 at design time,** especially emotion inference on workers or students and image generation of real people.
7. **Contract with model providers** for the Article 53 downstream documentation, the data terms you'd want anyway ([What Goes to the Provider](/docs/building-blocks/llm-features#what-goes-to-the-provider)), and notice of model changes. The AI Act sits alongside GDPR, not instead of it: personal data in prompts still needs a lawful basis and a DPA.

If any feature does land in Annex III, the work changes in kind (documentation, logging, human oversight, conformity assessment), and you have until 2 December 2027 for Annex III systems. Start then with counsel, not this page. The security side of all of it, from prompt injection to agent identity, is in [AI & LLM Security](/docs/security/ai-security).

## Penalties

Article 99 sets maximum fines, whichever is higher of a fixed amount and a share of total worldwide annual turnover for the preceding financial year:

| Infringement | Up to |
| --- | --- |
| Prohibited practices (Article 5) | EUR 35 million or 7% |
| Most other operator obligations, including Article 50 | EUR 15 million or 3% |
| Incorrect, incomplete or misleading information to authorities | EUR 7.5 million or 1% |

For SMEs and start-ups, and since the Omnibus small mid-caps, each cap is whichever is lower. The Commission fines GPAI model providers separately under Article 101, up to EUR 15 million or 3%. Member States enforce the rest through national market surveillance authorities.

## Checklist

| Obligation | Engineering practice |
| --- | --- |
| Know your role per system | An inventory of AI features and tools, each marked provider or deployer, with its intended purpose |
| Stay clear of Article 5 | A design review question for emotion inference on workers or students and for generating images of real people |
| Catch Annex III drift | Review the inventory on every feature change; terms that restrict high-risk uses by customers |
| Disclose AI interaction (50(1)) | A visible AI label at the first interaction in every chat and voice surface, and an honest answer when asked |
| Mark synthetic content (50(2)) | Machine-readable marking on generated images, audio and video, and text where feasible, tested in CI |
| Support deployer labelling (50(4)) | Documentation and an easy label for customers who publish your output |
| AI literacy (Article 4) | Role-based training with a record of completion |
| Model provider contracts | Article 53 documentation, data retention and training terms, and change notice |
| Follow the dates | The timeline above kept as dated rules with sources, rechecked when the Commission updates its pages |

## References

**Specifications**

- [EUR-Lex: Regulation (EU) 2024/1689 (Artificial Intelligence Act)](https://eur-lex.europa.eu/eli/reg/2024/1689/oj), the official text: definitions, scope, Article 5, high-risk rules, deployer duties and Article 50
- [EUR-Lex: Regulation (EU) 2026/1744 (Digital Omnibus on AI)](https://eur-lex.europa.eu/eli/reg/2026/1744/oj), the amended Article 4, the new Article 5 prohibitions, the amended Article 113 dates, the Article 111(4) marking deadline and the small mid-cap fine cap
- [AI Act Explorer: Article 50](https://artificialintelligenceact.eu/article/50/), transparency obligations for providers and deployers
- [AI Act Explorer: Article 53](https://artificialintelligenceact.eu/article/53/), obligations for providers of general-purpose AI models and the open-source exception
- [AI Act Explorer: Article 99](https://artificialintelligenceact.eu/article/99/), the fine tiers and the SME rule
- [AI Act Explorer: Article 101](https://artificialintelligenceact.eu/article/101/), fines for GPAI model providers
- [AI Act Explorer: Article 111](https://artificialintelligenceact.eu/article/111/), the 2 August 2027 deadline for GPAI models already on the market
- [AI Act Explorer: Article 113](https://artificialintelligenceact.eu/article/113/), the original application dates and the Article 101 exception
- [AI Act Explorer: Annex III](https://artificialintelligenceact.eu/annex/3/), the eight high-risk areas

**Reference**

- [European Commission: AI Act](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai), the application timeline, the Omnibus dates and the GPAI Code of Practice
- [European Parliament: Digital Omnibus on AI](https://www.europarl.europa.eu/legislative-train/package-digital-package/file-digital-omnibus-on-ai), the legislative steps and the new high-risk and marking dates
- [European Commission: Code of Practice on transparency of AI-generated content](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content), the final code of 10 June 2026 for Article 50(2) and (4)
- [European Commission: Contents of the GPAI Code of Practice](https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai), publication on 10 July 2025, the three chapters and its status
- [European Commission: Guidelines for providers of GPAI models](https://digital-strategy.ec.europa.eu/en/policies/guidelines-gpai-providers), when modifying a model makes you its provider
- [AI Act Service Desk](https://ai-act-service-desk.ec.europa.eu/en), the Commission's Compliance Checker, AI Act Explorer and FAQ
