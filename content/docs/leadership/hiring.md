+++
title = "Hiring & Interviews"
description = "Hiring engineers on evidence: define the bar first, structured interviews with rubrics, work samples over puzzles, and independent feedback before debriefs."
category = "Leadership"
order = 2701
tags = ["leadership", "hiring", "interviews", "process"]
+++

Who joins is the most consequential decision a team makes about its people. An interview loop is a measurement instrument, and most are bad ones: interviewers ask different questions, judge against private standards, then argue to a decision in a debrief where the most confident voice wins. The result predicts job performance only slightly better than chance and carries the interviewers' biases. Everything below improves the measurement.

## Define the Bar Before You Meet Anyone

Before the first interview, write down the first year's work, the skills it requires, and what "meets the bar" looks like for each. If the hiring team can't agree on that list, interviewing won't fix it; you'll hire whoever the loudest interviewer liked. The list also says what *not* to test: a backend role that never touches algorithms needs no dynamic programming question, and every slot spent on what the job doesn't need filters out people who'd do the real work well.

## Structured Interviews

A structured interview asks every candidate for the role the same planned questions and scores answers against a written rubric. It's the biggest improvement most loops can make, and the evidence is unusually strong.

Schmidt and Hunter's 1998 meta-analysis put the validity of structured interviews at .51 and unstructured at .38. Sackett and colleagues' 2022 re-analysis found both inflated by overcorrection and revised them to .42 and .19, making [structured interviews the best single predictor of job performance](https://www.siop.org/tip-article/is-cognitive-ability-the-best-predictor-of-job-performance) of the methods covered. The gap roughly doubled: [an unstructured conversation predicts less than half as well](https://master-hr.com/insights/new-study-providing-updated-validity-estimates/) as a structured one.

It works for three reasons. You can't compare candidates asked different things. A rubric written in advance makes "good" mean the same to every interviewer. And interviewers who reuse a question see the range of answers, so their judgment drifts less. Structure isn't a script: follow-ups carry the signal, and they probe the same competency the same way for everyone.

## Work Samples Over Puzzles

The best test of the job is the closest thing to it: reviewing a pull request with real problems, debugging a failing service, extending a small codebase, designing a system the team built. Brain teasers mostly measure whether someone has seen the trick, selecting for interview practice over engineering skill. State the expectations: what you're looking for, how long it should take, and that asking questions is part of it, as on the job.

Before a candidate sees the exercise, have a teammate who didn't write it do it cold. They'll find the unclear instructions, the broken setup and the real time it takes. Let candidates try the environment beforehand too, or you're partly measuring how fast they learn an unfamiliar editor.

### AI in the Interview

I hold this one loosely. The tools change faster than anyone can validate an interview against job performance, and I know of no evidence for AI-assisted interviews like the evidence for structured ones. Good teams disagree, too:

- **Canva** wrote in June 2025 that it [expects backend, machine learning and frontend candidates to use AI](https://www.canva.dev/blog/engineering/yes-you-can-use-ai-in-our-interviews/), and made its questions more ambiguous and realistic to suit. The strongest candidates questioned what the AI gave them.
- **Anthropic**, which makes the AI, [tells candidates not to use it](https://www.anthropic.com/candidate-ai-guidance) in take-homes or live interviews unless told otherwise. One take-home that did allow it [had to be redesigned as each new model caught up](https://www.anthropic.com/engineering/AI-resistant-technical-evaluations), and its author regretted losing the realism.

As of December 2026, I lean toward allowing AI wherever the job does, in a live session where I can see how it's used. What I'd look for is judgment: how they break the problem down, what they check, what they reject, and whether they can explain and change the result. That's the job when [a person owns every change](/docs/development/ai-assisted-development#a-human-owns-every-change).

I'm surer of the parts that don't depend on the tools:

- **Say the rule before the interview,** for each stage, and give everyone the same one. A candidate shouldn't have to guess what counts as cheating.
- **Give everyone the same tools,** or you're partly measuring who pays for the better subscription.
- **Don't build a loop on detection.** Assume a take-home was done with AI, and follow it with a conversation about the choices in it.
- **Try the exercise with a current model first,** and again when a new one ships. If one prompt solves it, it has stopped telling you about the candidate.

Expect to revisit this at least yearly. If your results disagree with me, trust them.

## A Loop With Distinct Signals

Each interview owns specific competencies from the bar; no two measure the same thing. Four interviews probing "can they code?" give one signal four times and four chances for a bad day to sink a candidate. Coding, system design, collaboration on a real problem and the role's domain give four signals.

## Independent Feedback, Then the Debrief

Every interviewer writes feedback and a decision **before** seeing anyone else's or discussing the candidate. Once a senior person says "strong no" in a debrief, the room anchors on it, and the independent signals collapse into one opinion.

The debrief reviews evidence against the rubric: what did the candidate say or do, and which rubric level does it match? "Not a culture fit" and "I just didn't get a good feeling" aren't evidence; ask what was observed, and if nothing can be named, the concern doesn't count.

## Reducing Bias

Structure is the most effective bias reduction, replacing private standards with shared ones. Beyond that: score before discussing, build diverse panels that catch each other's blind spots, distrust the "like me" signal (shared schools, employers or hobbies feel like evidence and aren't), and review outcomes: if pass rates differ sharply by group at one interview, look at that interview.

## Candidate Experience

Candidates evaluate you as hard as you evaluate them, and rejected ones talk to the ones you'll want later. Explain the process up front: how long it takes and what each step measures. Respond within days, not weeks. Give rejected candidates something useful when you can.

**Take-home exercises** shift unpaid hours onto candidates and favor people without children or second jobs. If you use one, time-box it honestly (two to three hours, designed so that's true), consider paying for longer work, and offer a live alternative. Never add one to a full loop that tests the same thing.

## Closing and References

Close on evidence: tell the candidate specifically why you want them, what the first months would look like, and who they'd work with. References help most when specific ("tell me about a time they disagreed with a technical decision") and least as a formality after the decision.

## References

**In practice**

- [SIOP: Is Cognitive Ability the Best Predictor of Job Performance?](https://www.siop.org/tip-article/is-cognitive-ability-the-best-predictor-of-job-performance), Sackett and colleagues' revised validities, with structured interviews highest at .42
- [Master International: New Study Providing Updated Validity Estimates](https://master-hr.com/insights/new-study-providing-updated-validity-estimates/), Schmidt and Hunter's 1998 estimates (.51 and .38) beside the revised ones (.42 and .19)
- [Canva: Yes, You Can Use AI in Our Interviews](https://www.canva.dev/blog/engineering/yes-you-can-use-ai-in-our-interviews/), June 2025, why it expects AI use and how its questions changed
- [Anthropic: Designing AI resistant technical evaluations](https://www.anthropic.com/engineering/AI-resistant-technical-evaluations), January 2026, a take-home redesigned as models caught up
- [Anthropic: Guidance on candidates' AI usage](https://www.anthropic.com/candidate-ai-guidance), the default rules for take-homes and live interviews
