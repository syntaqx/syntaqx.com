+++
title = "Discovery & User Research"
nav_title = "Discovery & Research"
description = "Finding problems worth solving before a problem statement: weekly customer contact, interviews about past behavior, assumption tests and small usability tests."
category = "Product"
order = 111
tags = ["product", "discovery", "user-research", "usability"]
+++

Discovery is the work before a [problem statement](/docs/product/problem-statements) exists: finding which problems are real, which matter, and whether a solution would get used, before anyone pays to build it. Most teams skip it because delivery always has something more urgent, then learn what customers needed from the post-launch usage graph.

My default is small and continuous: someone who builds the product talks to a customer every week, interviews ask what people did rather than what they would do, ideas get broken into assumptions tested one at a time, and findings land where the next person can find them. None of it needs a research department.

## Continuous, Not a Phase

The old shape is a research project at the start of a big initiative: a few weeks of interviews, a deck, then a year of building on the deck. By launch, the deck describes customers who've moved on.

I use Teresa Torres' definition of continuous discovery: "weekly touch points with customers by the team building the product," where the team conducts "small research activities in pursuit of a desired outcome" ([Product Talk](https://www.producttalk.org/glossary-discovery-continuous-discovery/)). Every word is load-bearing:

- **Weekly.** A cadence, not a project. One conversation a week keeps the team's picture of the customer current and is cheap enough to survive a busy sprint.
- **The team building the product.** Not a research team handing over a summary. Findings lose most of their force in the handoff; the engineer who watched a customer fail at a task doesn't need convincing it's broken.
- **Small activities.** An interview, a five-person usability test, last week's support tickets. Not a study with a kickoff.
- **A desired outcome.** Discovery without a target is tourism. The outcome (a metric the team is trying to move, from [Roadmaps](/docs/product/roadmaps)) decides which conversations to have.

The cost: an hour or two a week from people who'd otherwise be building, plus someone keeping recruiting full. The alternative, months on work nobody uses, costs far more.

## Interviews: Past Behavior Over Hypotheticals

Interviewees try to be helpful: ask "would you use a feature that did X?" and they say yes, because it's polite and free. Rob Fitzpatrick's *The Mom Test* is built on this: "The world's most deadly fluff is: 'I would definitely buy that'", because "folks are wildly optimistic about what they would do in the future" ([quotes](https://www.goodreads.com/work/quotes/26235307-the-mom-test-is-a-quick-practical-guide-that-will-save-you-time-money)). His three rules are the core of every interview I run:

- "Talk about their life instead of your idea"
- "Ask about specifics in the past instead of generics or opinions about the future"
- "Talk less and listen more"

Jakob Nielsen's first rule of usability agrees: "Watch what people actually do. Do not believe what people say they do" ([NN/g](https://www.nngroup.com/articles/first-rule-of-usability-dont-listen-to-users/)). The last time something happened is a fact; how often it "usually" happens is a guess with an agenda.

So anchor every question on a specific recent event:

| Ask this | Not this |
| --- | --- |
| "Tell me about the last time you had to send a client their monthly report." | "How do you usually handle reporting?" |
| "What did you do when the numbers didn't match?" | "Would it help if the numbers were reconciled automatically?" |
| "What did that cost you, roughly, in time?" | "How painful is reconciliation, on a scale of one to ten?" |
| "Have you looked for something to fix this? What did you try?" | "Would you pay for a tool that fixed this?" |

The last row is the strongest signal. Someone who has already spent money, time or political capital on a workaround has a real problem. Someone who'd "definitely" use a fix but never looked for one probably doesn't.

A guide keeps a 30-minute interview on track without turning it into a survey read aloud:

```text
Interview guide (30 min)

Before: who they are, why they were picked, what the team wants to learn.
Consent: confirm recording is OK, say what it's for and who sees it.

1. Context (5 min)
   - What's your role? What does a normal week look like?
2. The last time (15 min)
   - Tell me about the last time you [did the job being researched].
   - What happened right before? What did you do next?
   - Where did it get slow, annoying or risky?
   - What do you do about that today? (tools, spreadsheets, people)
   - What has that workaround cost you?
3. Prior attempts (5 min)
   - Have you tried to fix this? What did you try, and why did you stop?
4. Close (5 min)
   - Anything I should have asked and didn't?
   - Who else deals with this that I should talk to?

After (same day): top three findings, quotes verbatim, link to recording.
```

Two people per interview when possible: one asks, one takes notes. The asker listens better without typing, and two people remember the conversation differently, which helps when comparing notes.

## Jobs to Be Done

Interviews produce a pile of stories; jobs to be done is how I sort them. The Christensen Institute describes the job as "the progress they're trying to make as they strive toward a goal or aspiration within particular circumstances", because "People don't simply buy or pick products or services; they pull them into their lives to make progress" ([Jobs to Be Done](https://www.christenseninstitute.org/theory/jobs-to-be-done/)).

Its value is the competition it reveals. In their milkshake example, morning buyers hired a milkshake to curb hunger and make a long drive less dull, so its real competitors were bananas and bagels, not other milkshakes. For software the competitor is usually a spreadsheet, an email thread, or a person doing the task by hand. That's what the solution has to beat, and why [Problem Statements](/docs/product/problem-statements#customers-name-problems-not-solutions) treats the workaround as the best evidence there is.

I write a job as one sentence with the circumstance in it ("when a client asks why this month's bill went up, the account manager needs to explain it on the call, without looking it up afterwards") and attach the supporting interviews. Jobs are stable; the features serving them change.

## Opportunity Solution Trees

The trap after a few interviews is jumping from one vivid story to one solution. An opportunity solution tree, also from Torres, is "a simple way of visually representing the paths you might take to reach a desired outcome" ([Product Talk](https://www.producttalk.org/opportunity-solution-trees/)). The outcome is the root. Under it, opportunities: "the customer needs, pain points, and desires that, if addressed, will drive your desired outcome." Under those, solutions, and under each solution, the assumption tests that would show whether it works.

![An opportunity solution tree read top to bottom: the outcome "more teams invite a colleague" at the root; three opportunities under it ("don't know who to invite", "afraid of spamming them", "invite lost in the inbox"); two solutions under the first opportunity, each with an assumption test ("domain match in the data", "5 usability sessions"); and the accented path from "afraid of spamming them" to the solution "preview what they'll get" and its test "prototype with 5 users"](/diagrams/opportunity-solution-tree.svg "An opportunity solution tree: every solution traces up to an opportunity a customer actually has, and down to the test that will show whether it works. The team works one opportunity at a time.")

Three things make it more than a diagram:

- **Every solution traces up to an opportunity.** A feature idea with no customer need above it shows up as an orphan.
- **Several solutions per opportunity.** Comparing three options keeps you from falling for the first. One solution means nobody has looked hard yet.
- **One target opportunity at a time.** The tree holds many; the team works one, which keeps weekly interviews and tests focused.

It lives in a shared doc or whiteboard, changes weekly, and is a thinking tool, not a deliverable.

## Test Assumptions, Not Whole Ideas

An idea fails for one of a handful of reasons. Marty Cagan's four big risks: value ("whether customers will buy it or users will choose to use it"), usability ("whether users can figure out how to use it"), feasibility ("whether our engineers can build what we need with the time, skills and technology we have") and business viability ("whether this solution also works for the various aspects of our business") ([SVPG](https://www.svpg.com/four-big-risks/)). Torres adds a fifth, ethical: "whether building the solution could cause harm."

Her key point: "stop testing whole ideas, and to start testing the underlying assumptions that your ideas depend upon" ([Assumption Testing](https://www.producttalk.org/2023/10/assumption-testing/)). A failed idea tells you almost nothing about why; a failed assumption tells you exactly which part to change.

So for each candidate solution I list its assumptions by type, pick the ones that are most important and least known, and test those first:

| Type | Example assumption | Cheapest test I'd reach for |
| --- | --- | --- |
| Desirability | Account managers send the report to clients every month | Ask about the last three months in interviews; check how often the current export runs in [product analytics](/docs/telemetry/product-analytics) |
| Usability | They'll find the share option without being told | Five-person usability test on a clickable prototype |
| Feasibility | The totals can be computed from existing invoice data in under a second | An engineer spikes the query against production-shaped data |
| Viability | Sharing doesn't need a seat license, so it won't cannibalize sales | A conversation with whoever owns pricing, before building |
| Ethical | Clients won't see data they shouldn't | Walk the permission model with the team that owns access control |

Most assumption tests take a day or less. Longer ones usually mean the assumption should be split.

## Prototypes and Fake Doors

A prototype is the cheapest thing that answers a specific question. For usability, often a clickable mockup; for desirability, sometimes just a description and a question about the last time they needed it. Build the least that still gets behavior instead of opinion.

A fake door (or painted door) goes furthest for desirability: a real entry point in the live product (a menu item, a button, a pricing tier) for a feature that doesn't exist yet, measuring how many people try it. It produces behavior at scale, which interviews can't. It also deceives the people who click, and that has costs:

- **Tell them immediately and plainly.** The page behind the door says the feature isn't built yet, that their click helps decide whether to build it, and offers a way to hear when it ships. No fake loading screen, no error pretending to be a bug.
- **Never charge, and never collect anything you wouldn't otherwise.** A fake door on a paid upgrade that takes card details is a dark pattern, not a test.
- **Small exposure, short duration.** A sample, for days, not everyone for a quarter. The same [experimentation](/docs/telemetry/experimentation#ethics-and-consent) rules apply as for any test on live users.
- **Clicks are not commitment.** A click says the label was interesting. Follow up with a few clickers before reading demand into it.

The closest independent standard is research ethics on deception, not product practice. The American Psychological Association's Ethics Code (Standard 8.07) allows a deceptive study only when its value justifies it and "effective nondeceptive alternative procedures are not feasible," and requires explaining the deception to participants "as early as is feasible" and letting them withdraw their data. A fake door is not a study under that code, but the same tests apply: is there an honest way to learn this, and does the person find out right away. I don't know of a standard written for fake-door tests specifically; the published guidance is mostly from vendors who sell experimentation tools, so the rules above are my own floor. <!-- source-gap: fake-door-ethics | missing | no independent standard or research on fake-door test ethics specifically, only vendor guidance; nearest is general research-deception ethics (APA 8.07) | closes with: an academic, regulator or professional-body publication on painted-door tests | checked: 2026-12-14 -->

## Usability Testing: Small and Often

Watching people try to use the thing is the best-return research method for a small team. Nielsen's 2000 argument still holds: one user reveals about 31% of usability problems on average, five find about 85%, and "After the fifth user, you are wasting your time by observing the same findings repeatedly" ([Why You Only Need to Test with 5 Users](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/)). He recommends spending a fifteen-participant budget as "3 studies with 5 users each", fixing problems between rounds, because the fixes need testing too.

NN/g's later guidance adds the caveats ([How Many Test Users](https://www.nngroup.com/articles/how-many-test-users/)): five is for qualitative studies of one user group. Distinct groups need their own participants (3 to 4 each with two groups), and quantitative studies that report a number need at least 20 users. Five people can tell you a flow is confusing, not what share of your users will fail it.

My default round: five participants, 30 to 45 minutes each, one tester and one note-taker, three to five realistic tasks phrased as goals ("send this month's report to Acme") rather than instructions ("click Share"), think-aloud, no helping. Findings go to the team the same week, ranked by severity, and the next round tests the fixes.

## Surveys and Their Limits

Surveys are cheap and produce numbers, and the numbers are the problem. Surveys are attitudinal research, and NN/g says attitudinal methods are "limited by what people are aware of and willing to report" ([When to Use Which UX Research Methods](https://www.nngroup.com/articles/which-ux-research-methods/)). A survey tells you what people say about themselves, filtered through who bothered to answer.

What I use them for:

- **Sizing something interviews already found.** Ten interviews surfaced three workarounds; a survey asks a few hundred people which they use.
- **Tracking a stated attitude over time,** with the same questions asked the same way.
- **Recruiting.** The most useful question on many surveys is "can we talk to you about this?"

What I don't: asking people to predict their behavior ("would you use...?"), to rank features they haven't used, or treating a satisfaction score as an explanation. A survey can't ask a follow-up, which is where most interview learning happens.

## Support Tickets and Analytics as Inputs

The cheapest discovery is reading what customers already wrote and did.

- **Support tickets** are unprompted problem reports in the customer's own words. Tagged consistently ([Customer Support](/docs/operations/customer-support#classify-route-answer)), they show which problems recur, for whom, and how often. Read a week of raw tickets now and then, not just tag counts; counts flatten the stories.
- **[Product analytics](/docs/telemetry/product-analytics)** shows behavior at scale: where people drop out of a [funnel](/docs/telemetry/product-analytics#funnels), which features retained cohorts use, which nobody touches. It says what and where, never why.

Let each point at the other. Analytics shows most people abandon a setup step; interviews with a few find out why; a ticket count says how many complained; an [experiment](/docs/telemetry/experimentation) checks whether the fix moved the number. Any one alone misleads.

## Research Ops on a Small Team

A small team doesn't need a research operations function, but it needs what one would do, or the weekly interview quietly stops.

- **Recruiting on autopilot.** The hardest part of continuous discovery is having someone to talk to next week. Keep a standing pool: an in-product opt-in ("happy to talk to the team?"), a question at the end of support conversations, a list from sales and success. Ask for 30 minutes and offer something for their time where appropriate.
- **Consent, every time.** Before any session, tell the participant what you're recording, why, who will see it and how long it's kept, and get a clear yes. GDPR's standard is a useful floor anywhere: consent is "freely given, specific, informed and unambiguous" ([GDPR Art. 4](https://gdpr-info.eu/art-4-gdpr/)).
- **Recordings are personal data.** A video of a person's face and voice relates to "an identified or identifiable natural person", GDPR's definition of personal data (same article), with the same obligations as any other personal data ([GDPR](/docs/compliance/gdpr)). Store recordings in one access-controlled place, set a retention period and delete on schedule, and never put them in a public channel or a link-shared drive. Share clips and quotes; lock down the raw sessions.
- **A findings repository.** NN/g describes a research repository as "a central place where user-research artifacts and outputs are stored" for others to access ([Research Repositories](https://www.nngroup.com/articles/research-repositories/)). On a small team that's a folder or database with one page per session (who, when, what was learned, verbatim quotes, recording link) and one page per insight, linked to its supporting sessions. Their advice to start small with a few broad tags is right; an unused taxonomy is worse than a used folder.

The repository turns interviews into evidence. When a [backlog](/docs/product/backlogs) item says "customers need this", it should link to the sessions that say so.

## Engineers in Discovery

Torres' unit for discovery is the product trio, "a product manager, a designer, and a software engineer" ([Product Talk](https://www.producttalk.org/2021/08/product-trio/)), and the engineer's seat is the one teams most often leave empty. Her description of the handoff model is the failure I see most: "the product manager doesn't know what's possible and the engineers can't implement the requirements as written."

Engineers belong in discovery for three reasons:

- **Feasibility is an assumption like any other.** An engineer in the room can say "that's a week" or "that's a quarter" while the solution is a sketch, and propose a cheaper one that solves the same problem.
- **They see solutions others don't.** Knowing what the system already does (data that's already there, a half-built integration) changes which options are on the tree.
- **It changes how they build.** An engineer who watched three customers struggle with a step makes better calls on edge cases and error states than one reading a ticket, without every detail written down.

My default is one engineer per trio, rotating quarterly, with an open invitation for anyone to sit in. The cost is an hour a week; the return is a team that argues about the customer's problem instead of the ticket's wording.

## When Discovery Is Done

Discovery doesn't end; the tree keeps changing. But an opportunity is ready to leave discovery when the team can write its [problem statement](/docs/product/problem-statements) with evidence behind every line: who has the problem (interviews), what they do today (observed workarounds), what it costs them (their own numbers), and how you'll know it's better (an outcome analytics can see). A line that's still a guess is the next assumption to test.


## References

**Research**

- [Why You Only Need to Test with 5 Users](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/), Jakob Nielsen (2000): five users find about 85% of usability problems; run several small rounds
- [How Many Test Users in a Usability Study?](https://www.nngroup.com/articles/how-many-test-users/), NN/g: when five is right, and when you need more
- [First Rule of Usability? Don't Listen to Users](https://www.nngroup.com/articles/first-rule-of-usability-dont-listen-to-users/), Jakob Nielsen (2001): watch behavior, distrust self-report
- [When to Use Which User-Experience Research Methods](https://www.nngroup.com/articles/which-ux-research-methods/), NN/g: attitudinal versus behavioral methods and what surveys measure
- [APA: Ethical Principles of Psychologists and Code of Conduct](https://www.apa.org/ethics/code), Standard 8.07 on when deception is justified and debriefing as early as feasible

**Reference**

- [Continuous Discovery](https://www.producttalk.org/glossary-discovery-continuous-discovery/), Teresa Torres: weekly touch points by the team building the product
- [Opportunity Solution Trees](https://www.producttalk.org/opportunity-solution-trees/), Teresa Torres: outcome, opportunities, solutions and assumption tests
- [Assumption Testing](https://www.producttalk.org/2023/10/assumption-testing/), Teresa Torres: the five assumption types and testing assumptions rather than ideas
- [Product Trio](https://www.producttalk.org/2021/08/product-trio/), Teresa Torres: product, design and engineering doing discovery together
- [The Four Big Risks](https://www.svpg.com/four-big-risks/), Marty Cagan (SVPG): value, usability, feasibility and viability
- [Jobs to Be Done](https://www.christenseninstitute.org/theory/jobs-to-be-done/), Christensen Institute: progress in a circumstance, and the milkshake example
- [The Mom Test quotes](https://www.goodreads.com/work/quotes/26235307-the-mom-test-is-a-quick-practical-guide-that-will-save-you-time-money), Rob Fitzpatrick: the three rules for customer conversations

**In practice**

- [Research Repositories](https://www.nngroup.com/articles/research-repositories/), NN/g: what to store and how to start small
- [GDPR Article 4](https://gdpr-info.eu/art-4-gdpr/), the definitions of personal data and consent that cover research recordings
