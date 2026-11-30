+++
title = "Product Is More Than a Backlog"
date = 2026-11-29T00:00:00Z
description = "We hire engineers to solve problems, then hand them tickets with the answer filled in. Product's job is the problem, and the whole company owns the fix."
categories = ["Software Engineering", "Engineering Leadership"]
tags = ["Engineering Leadership", "Product Management", "Agile"]
layout = "feature"
hero = "waterfall"
+++

When I interview an engineer, I ask about the last problem they solved with technology. It doesn't have to be from work: maybe it was a home media server, maybe they're deep into 3D printing. Nobody handed them a ticket for it. I want to hear what the problem was, what they tried, and how they landed on the solution they did. That's how I learn the way they think. Whether they can balance a binary search tree on a whiteboard only tells me they did their LeetCode homework, and any LLM will do that part in seconds.

Then we hire them, and plenty of companies build years of workflow and process to keep them as far from a real problem as they can get. By the time work reaches an engineer, somebody has decided what it is, how it behaves, what it looks like and what "done" means. The engineer gets one question: how long will it take?

Not every company works like this, and the good ones never did. But over the last five years I've watched it spread: where I've worked, in what friends elsewhere tell me, and all over what people write online.

This isn't a post about bad PMs, either. Leadership built most of it, product inherited it, and engineers asked for the rest. It runs downhill, so I'll start at the top.

## Leaders decide what should exist

Somewhere along the way, a lot of leaders came to see their job as picking what should exist. The CEO wants a feature. The VP of sales promised one to close a deal. A board member saw it at a competitor and wants to know why we don't have it. Each one lands on the roadmap already decided, with a name on it nobody below wants to argue with. With two founders in a garage, that is the job. At five thousand people, it's micromanagement, from far enough up the org chart that everyone calls it strategy. Molly Graham's rule for scaling is to [give away your Legos](https://review.firstround.com/give-away-your-legos-and-other-commandments-for-scaling-startups/): "you have to give away your job every couple months." Deciding what gets built is one of those jobs.

The competitor version is the most common, and 37signals built a company on the opposite instinct. Rework tells you to underdo your competition, and Getting Real puts it flat out: "[Do less than your competitors to beat them.](https://basecamp.com/gettingreal/02.1-build-less)" Picking which problems you'll be better at than anyone is the leadership call. Copying a competitor's feature list hands that call to the competitor.

By the time an engineer sees one of these features, it's been on the roadmap for months. A VP who last wrote production code in 2009 said it shouldn't be that hard, a date got set, a deck got presented, and an idea became a commitment. Nobody in that room could build it, and everybody was comfortable promising it. Then engineering gets asked for an estimate, after the date was announced. Some dates are real (a contract, a regulator, a launch event someone else scheduled), and those are fine. Most are a slide. When it turns out harder than anyone thought, there are two levers, owned by different people: solving less of the problem is product's call, and solving the same problem more cheaply is engineering's. Mix them up and you get a solution degraded to hit the date, with nobody deciding whether it still solves anything.

AI made all of it cheaper. Describe the feature you already want to a model and it'll call it a great idea and guess a few weeks; OpenAI [rolled back a GPT-4o update](https://openai.com/index/sycophancy-in-gpt-4o/) in 2025 for being "overly flattering or agreeable." Then a weekend demo looks like the product, nobody counts the [last mile](/posts/building-it-isnt-owning-it), and strategy moves on the demo: teams reorganized around a tool nobody has run in production, headcount cut ahead of productivity that hasn't shown up.

The leaders worth copying spend their time on the vision instead: which problems the company is solving, for whom, and why, said clearly enough that every team can make good calls without asking. Netflix writes it into its culture memo as [context not control](https://jobs.netflix.com/culture), giving teams "the context and clarity needed to make good decisions instead of trying to control everything themselves." Marty Cagan's test for a [product team](https://www.svpg.com/product-vs-feature-teams/) asks the same thing from below: are you handed "prioritized features and dates," or "problems to solve with business outcomes"?

A CEO can still say "we need this feature." They see customers, deals and markets nobody else does, and sometimes they're right. It just shouldn't be how most work gets decided. Which problems to solve should come out of product's research. When every quarter opens with a list of features from the top instead, product is left scheduling them.

## Product became a backlog

I don't blame product managers for that. If leadership grades you on getting engineering to ship features, managing engineering delivery is the rational move. So look at a PM's calendar. Standup. Refinement. Sprint planning. A delivery update. A dependency sync. A stakeholder meeting about the dependency sync. A whole week can go by without them learning one new thing about the people using the product.

It doesn't help that product management and project management share an abbreviation nobody has ever fixed, or that engineering management gets left out of the conversation entirely. They're three different jobs. Product owns the problem: discovery, strategy, which problems come first, and whether the result moved anything. Engineering management owns the team: its capacity, its execution, its delivery. Project management, when you need it, coordinates whatever crosses teams: dependencies, milestones, the vendor who hasn't replied. The solution belongs to none of them alone.

When product gets absorbed into project management, discovery stops, and the team ships a well-coordinated version of the wrong thing. When it goes the other way, scope and schedule become one conversation, and neither gets managed honestly. And if a product manager is running a team's day to day, my first question is why the engineering manager isn't.

## Waterfall with a standup

The process follows the org chart. Many companies call themselves agile and decide in a straight line: product picks a solution, design mocks it up, engineering estimates it and builds it, product checks it against the spec. We do it in two-week increments, so apparently that's agile.

The tell is the design. If the mockups are finished before an engineer has heard the problem, that's waterfall, however short the sprints are. When's the last time an engineer built a page that did everything it needed to, knew it wasn't beautiful, and asked a designer for a visual pass? Or shipped something beautiful with no pass at all, because the [design system](/docs/frontend/design-tokens) made it work like a dozen other pages? On a team that shares the problem, both are a normal Tuesday. On too many teams, neither ever happens, because the mockup always comes first.

The [Agile Manifesto](https://agilemanifesto.org/) has four values, and one of them is "Responding to change over following a plan." Try that mid-sprint. The engineer who finds something that changes what we should build gets treated as a disruption. That's well-organized resistance to change, with a burndown chart.

## We asked for this

Engineers, before you forward this to your PM: a lot of it is on us.

For years the loudest complaint in every retro was the ticket. No acceptance criteria. Vague requirements. What does "make it easier" even mean? I've left [that comment](/posts/weve-been-vibe-coding-this-whole-time) myself. We wanted to be told exactly what done looked like, so nobody could move the goalposts.

Product heard us. Acceptance criteria went from "customers can reschedule without calling us" to "a 44px button, top right, `#6B4FBB`, opening a modal that says 'Are you sure?'" Every complaint about ambiguity got answered with more specification, until the ticket left nothing to decide. The hypothesis got lost somewhere between the third revision and the Figma link.

Both sides paid for it. Engineers traded the problem for a spec and became code monkeys: take the ticket, type the ticket, close the ticket. Product picked up the same spec and became micromanagers, on the hook for the exact shade of purple, because anything they left out came back as a complaint. Nobody chose it. Each side kept asking the other for a little more certainty.

Ambiguity was never the bug. It's the thing I interview for. But it belongs in the solution, not the problem: I want to know exactly who's stuck and why, and have room to work out what to build about it. Somewhere along the way we started handing out the inverse, a problem nobody wrote down and a solution pinned to the pixel. And if product holds the line on the problem but engineering won't step up and own the solution, nothing gets designed, and both sides blame each other for it. Owning the solution doesn't mean taking the problem, either. I've [done that](/posts/control-isnt-success), and it broke more than it fixed.

## The agent builds the ticket

Agents sit on both sides of this now. The PRD used to be two pages, because writing is work. Now it's four thousand words, generated in a minute, with an appendix nobody will open. ~~TL;DR~~ <abbr title="AI wrote it; didn't read">AI;DR</abbr>. Prompt a model toward the answer you already wanted and you get a long, confident case for it. It reads like alignment. It's advocacy. Another agent splits it into fifty tickets, and the engineer who picks up number thirty-one can't tell you who it's for. That's a bad product team, however polished the document looks. When the engineer pastes ticket thirty-one into their own agent, the models reach perfect alignment with each other.

On the build side, take an ordinary ticket: let customers reschedule appointments online, with a button, a calendar of open slots, a confirmation modal and an email. An agent will have it done before standup ends. Next month it builds "let customers cancel online," then "change your delivery window," each with its own page, its own modal and its own idea of what an appointment is. The problem was one thing all along: a customer needs to change something we promised them, without calling us. That doesn't call for a framework on day one, but somebody with the context should notice when the second ticket is the first one again.

Engineers used to get that context for free, from weeks spent in the code, and those weeks were also when somebody noticed the idea was wrong. The build takes an afternoon now. Now that context has to be learned on purpose, starting in the room where the problem gets picked, and engineers need to be in it more than ever.

## Hand over the problem

Ask a company what problem it's solving right now. Not the feature list: the problem. A surprising number can't answer in a paragraph. You get the roadmap read aloud, or "well, it's complicated." If the people at the top can't say it, nobody under them can either, and every team fills the gap with features.

I should be able to read one page and come away feeling the problem: who has it, how often, what it costs them, what they do today instead. If I don't care by the end of it, no feature is going to move the needle. Feature X is an answer to a question nobody wrote down. Amazon made a process of that page. [Working Backwards](https://www.allthingsdistributed.com/2006/11/working_backwards.html), as Werner Vogels described it, starts "with your customer" and has you write the launch press release before anything else. If nobody can write one a customer would care about, there's nothing to build yet.

At the company level, that page comes from leadership. For each problem under it, it's product's most important deliverable, and it's [shorter than any spec](/docs/product/problem-statements). Product holds the pen, and the people building the thing help write it.

Back to the rescheduling ticket. Maybe customers hate calling support to move an appointment. Maybe no-shows are wrecking the schedule. An engineer who knows the system might know that exposing open availability is an operational mess and suggest texting three good alternatives instead, or notice that a reminder three days earlier would make half these reschedules unnecessary. With only the ticket, they can only build the ticket.

PostHog is built the other way around. On a PostHog [small team](https://posthog.com/handbook/company/small-teams), engineers "should be the experts of the product they are building and their customers," and the team is "responsible for talking to users." There are a few PMs, and then this: "having product managers doesn't mean that the engineers can abdicate these responsibilities."

Most of the fight is one overloaded word. "What are we building?" has two answers: what must become true, and what we build to make it true. The first is product's. The second is the team's. Who types the ticket matters less than who made the decisions in it. Product declares the problem, gets everyone to agree it's the right one, and sets the [outcome](/docs/product/problem-statements#acceptance-criteria-are-outcomes) that says it's solved. The team, engineers and design included, works out the solution with them, and the tickets record what the team decided. Linear goes as far as calling user stories ["an anti-pattern in product development"](https://linear.app/method/write-issues-not-user-stories).

Product keeps the right to reject: "the criterion said customers finish in under a minute, and in testing they're taking three, so it fails." Product can suggest the button, too, with the research behind it. What it can't do is make "add a button here" the requirement before the team has looked at the problem, unless a contract or a regulation really does dictate the button. A criterion only one implementation can pass is a solution wearing a criterion's costume.

## Did it work?

Acceptance criteria tell you whether the software works. They don't tell you whether it was worth building, and most teams only ever ask the first question.

| The software works | The problem got smaller |
| --- | --- |
| Customers can pick an open appointment | Rescheduling calls to support go down |
| Customers get a confirmation | More customers finish rescheduling on their own |
| Scheduling rules are respected | Missed appointments don't go up |

A team can pass every row on the left and move nothing on the right. So write the right side down before anyone builds: how many of those calls come in today, what they cost, what a real improvement would look like. After it ships, go look. If calls dropped and no-shows climbed, the pain just moved. Some of it won't measure cleanly, and some of it takes months to show up. That's what judgment is for. A closed ticket still isn't an outcome, and a roadmap of features can't tell the difference: it moves on the day the feature ships. A roadmap of problems stays on the problem until it's smaller.

## You can't fix this at the end

All of this breaks at the start, when somebody names a solution before anyone understands the problem. Most companies try to fix it at the end. Another ticket template. Another approval gate. A definition of ready, a definition of done, a refinement meeting to prepare for refinement. None of it touches the culture that skipped the problem in the first place.

Change what people get credit for instead. Leaders, for a company that knows which problems it's solving. PMs, for outcomes and what they learned getting there: a wrong hypothesis, tested cheaply, is a win, and shipping everything on time, moving nothing and never asking why is the failure.

A product team that owns the problem can finally say the most useful word in its vocabulary, the one a PM graded on delivery can't afford. Getting Real has a whole chapter on it, [Start With No](https://basecamp.com/gettingreal/05.3-start-with-no), and the line that stuck with me: "Each time you say yes to a feature, you're adopting a child." Cheap building doesn't make the child any cheaper to raise. So when a PM pulls three months of work off the roadmap because it wouldn't have done anything, throw a party. Where delivery is the measure, it looks like nothing got done. I'd promote them.

I think these roles are converging anyway. Engineers talk to customers, PMs build prototypes, designers ship code, and the lines blur a little more every year. That's fine, as long as everyone converges on the problem instead of the backlog. On most teams, writing the code used to eat the calendar. It doesn't anymore, and that time should go to the part we always skipped: sitting down together with a problem and a handful of possible solutions, and picking the simplest one that works. Not shoveling more out the door because we finally can.

Product is more than a backlog. Leaders, set the vision and name the problems, and let the research decide which ones come first. Product, write the one-pager. And engineers, the next time a ticket shows up without acceptance criteria, don't ask for a better ticket. Ask what it's for, and walk away knowing what you're solving. Which button to add is the easy part.
