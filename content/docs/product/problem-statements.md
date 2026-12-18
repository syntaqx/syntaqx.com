+++
title = "Problem Statements & Acceptance Criteria"
nav_title = "Problem Statements"
description = "Problem statements that set the frame, acceptance criteria that state outcomes and leave room for the solution, and hearing the pain behind a request."
category = "Product"
order = 112
tags = ["product", "requirements", "acceptance-criteria", "planning"]
+++

A problem statement decides most of a project before anyone picks a solution: who it's for, what they're trying to get done, and what "better" means. Get it right and a hundred small decisions make themselves. Get it wrong and the team ships exactly what was asked, on time, and watches people go back to their spreadsheet. The evidence for one comes from [discovery](/docs/product/discovery).

## What a Problem Statement Holds

Too little and nobody knows what the work is. Too much and whoever wrote the ticket has already done the work, badly. Shape Up names both failures: "When a project is defined in a few words, nobody knows what it means", and leaders who go straight to mockups "define too much detail too early", which "leaves designers no room for creativity" ([Principles of Shaping](https://basecamp.com/shapeup/1.1-chapter-02)).

A useful one fits on a page and answers:

| Question | What it pins down |
| --- | --- |
| **Who has the problem?** | A specific group, by what they do, not "the users". If several groups touch the same thing, all of them: a solution defined by one usually breaks the others' assumptions |
| **What are they trying to get done?** | The job, in their words, and where they do it today (a spreadsheet, a second tool, a support ticket) |
| **Why does it matter?** | What it costs them now: time, money, errors, a stalled deal |
| **How will anyone know it's better?** | An observable outcome: a task that takes minutes instead of an afternoon, a support category that shrinks, a workaround that stops being used |
| **What's out?** | The non-goals. Shape Up's third property of shaped work: "shaped work indicates what not to do" |
| **How much is it worth?** | An appetite, not an estimate. "An appetite is completely different from an estimate" ([Set Boundaries](https://basecamp.com/shapeup/1.2-chapter-03)): it's how much time the problem deserves, and the solution is shaped to fit |

The balance I use is Shape Up's: "the roughness leaves room for the team to resolve all the details, while the solution and boundaries act like guard rails."

## Acceptance Criteria Are Outcomes

Acceptance criteria say how everyone will know the work is done, as behavior the user can observe, not implementation.

The oldest description is still the best, Ron Jeffries' [Card, Conversation, Confirmation](https://ronjeffries.com/xprog/articles/expcardconversationconfirmation/): the card is "a token representing the requirement", the requirement "is communicated from customer to programmers through conversation", and the customer "defines the acceptance tests that will be used to show that the story has been implemented correctly." Bill Wake's [INVEST](https://xp123.com/invest-in-good-stories-and-smart-tasks/) comes at it from the other side: a good story is negotiable, "not an explicit contract for features", and "A good story captures the essence, not the details."

Given/When/Then, from [Dan North's BDD](https://dannorth.net/blog/introducing-bdd/), is a good shape because it forces a starting state, an event and an outcome: "A story's behaviour is simply its acceptance criteria." Write them so a test can check them ([GivenWhenThen](https://martinfowler.com/bliki/GivenWhenThen.html)) and they become the change's regression tests.

```gherkin
Given a report built from last month's invoices
When the account manager shares it with a client
Then the client sees the same totals without needing an account
And the totals match the invoices to the cent
```

Nothing says "button", "modal" or "top-right". The team can use a share link, a scheduled email or a PDF, and the criteria still say whether it worked.

## Waterfall in Disguise

Plenty of "agile" teams still hand engineering a finished design with a ticket number. The tell: the criteria can only be met one way.

| Waterfall in disguise | Leaves room |
| --- | --- |
| "Add a descending sort toggle in the top-right of the orders table" | "Account managers can find their most recent orders first on every list where orders appear" |
| "Add a CSV export button to the report page" | "An account manager can get this month's report into the client's finance system without retyping it" |
| "Show a red banner when the card fails" | "A customer whose payment failed knows before their service is interrupted, and can fix it in one step" |
| Pixel-perfect mockup attached as the spec | A rough sketch attached as an illustration, with the criteria as the spec |

The left column isn't wrong because it's detailed. It's wrong because the detail arrived before the problem, so when a second screen needs the same thing for the same reason, there's no frame to hang it on. Mockups are fine: Shape Up's [fat marker sketches and breadboards](https://basecamp.com/shapeup/1.3-chapter-04) show an idea "without visual styling", and "By leaving details out", they "give room to designers in subsequent phases of the project." Attach the picture; make the criteria the contract.

Leaving room isn't leaving a void. Details are welcome (what it looks like, which edge cases matter, how many is too many) inside a frame everyone shares. What fails is a detail that sets the frame from outside, one pinned requirement at a time.

## Customers Name Problems, Not Solutions

Ship every feature players ask for and you ship a worse game. Mark Rosewater's lesson from twenty years of designing Magic: The Gathering is "Your audience is good at recognizing problems and bad at solving them" ([Twenty Years, Twenty Lessons, Part 3](https://magic.wizards.com/en/news/making-magic/twenty-years-twenty-lessons-part-3-2016-06-13)). His metaphor is a doctor's appointment: you know where it hurts, but the doctor doesn't ask you to write the prescription. Players "are excellent at identifying problems, but they're not as equipped to solve the problems", because "They don't know the restrictions you're under or what needs you have to fulfill." His conclusion: "use your audience as a resource to help figure out what is wrong with your game, but take it with a grain of salt when they offer you solutions."

Every feature request bundles a pain, which is real and valuable, with a proposed solution, which is usually too narrow or wrong. The work is pulling them apart.

- **Ask about the moment it hurt.** What were they trying to do, how often, and what do they do instead today? The workaround is the best evidence: it shows the real job and what the solution has to beat.
- **Count the pain, not the votes.** Ten customers asking for ten different buttons may be one problem. Link each request to the problem it's evidence for, so the count goes on the problem.
- **Write the problem statement around the pain.** The request goes in as evidence, quoted, with the customer's name on it, not as the spec.
- **Watch for convergence.** Sometimes the customer's solution is right. The signal is several unrelated customers independently arriving at the same shape, with different workarounds pointing at it. That's evidence, not a vote.

## Saying No

Most requests get some version of no; how it's said decides whether the customer keeps telling you where it hurts.

- **No to the solution, yes to the problem.** "We're not adding an export button to that screen, but you shouldn't have to rebuild this report by hand every month, and here's what we're doing about that." The customer cares about the pain going away, rarely their particular fix.
- **A plain no when it's out of scope.** Some real pain isn't yours to solve: it serves too few people, pulls the product somewhere you've decided not to go, or another tool does it better. Say so, and why. A clear no lets them plan around it.
- **Never a fake "it's on the roadmap."** A request filed and never touched is a no the customer discovers a year late. Close it honestly ([Backlogs](/docs/product/backlogs)); if the pain keeps coming back, that reopens it.
- **Close the loop when it ships.** When a reported problem gets solved, even differently than asked, tell them. It's the cheapest way to get the next report.

## References

**Reference**

- [Principles of Shaping](https://basecamp.com/shapeup/1.1-chapter-02), Shape Up (Basecamp): rough, solved and bounded work
- [Set Boundaries](https://basecamp.com/shapeup/1.2-chapter-03), Shape Up: appetite versus estimate
- [Find the Elements](https://basecamp.com/shapeup/1.3-chapter-04), Shape Up: breadboards and fat marker sketches
- [Essential XP: Card, Conversation, Confirmation](https://ronjeffries.com/xprog/articles/expcardconversationconfirmation/), Ron Jeffries (2001)
- [INVEST in Good Stories, and SMART Tasks](https://xp123.com/invest-in-good-stories-and-smart-tasks/), Bill Wake (2003)
- [Introducing BDD](https://dannorth.net/blog/introducing-bdd/), Dan North (2006)
- [GivenWhenThen](https://martinfowler.com/bliki/GivenWhenThen.html), Martin Fowler (2013)
- [Twenty Years, Twenty Lessons, Part 3](https://magic.wizards.com/en/news/making-magic/twenty-years-twenty-lessons-part-3-2016-06-13), Mark Rosewater (2016)
