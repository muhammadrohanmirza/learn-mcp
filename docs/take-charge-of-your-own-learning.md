# Take charge of your own learning

This bootcamp's deepest aim is to make you a **self-directed learner**. Singapore's Ministry of Education names this as one of its [Desired Outcomes of Education](https://www.moe.gov.sg/education-in-sg/desired-outcomes), the qualities it wants every student to have by the end of school:

> Self-directed learners who take responsibility for their own learning, are curious, reflective, and persevering in the lifelong pursuit of learning, driven by their passion and purpose.

The ministry's framework of [21st Century Competencies](https://www.moe.gov.sg/education-in-sg/21st-century-competencies), with values such as responsibility and resilience at its core, is how it helps students get there. We make it our aim too, because AI changes faster than any book or bootcamp. Many of the tools in these steps will change within months. A learner who can teach themselves the next version keeps their value. A learner who waits to be taught falls behind. The book makes the same case in [Take charge of your own learning](https://agentfactory.panaversity.org/how-to-use-this-book/#take-charge-of-your-own-learning).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/self-directed-learning-loop-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/self-directed-learning-loop-light.png">
  <img src="../assets/self-directed-learning-loop-light.png" alt="The loop in every step. Four stages go round in a circle: before the step, set your own goal (responsible, with purpose); during the step, make the AI teach you (curious); when you are stuck, find the answer yourself (persevering); after the step, reflect in three lines (reflective). In the middle: your Next on my own line becomes the next step's goal. Below: you own what you submit; if you can't explain it, you haven't learned it yet." width="100%">
</picture>

This page shows how to practise it in every step. It isn't extra reading: after the first table, each section asks you to do something.

## Contents

- [What a self-directed learner does](#what-a-self-directed-learner-does)
- [Before each step: set your own goal](#before-each-step-set-your-own-goal)
- [During the step: make the AI teach you](#during-the-step-make-the-ai-teach-you)
- [When you are stuck: find the answer yourself](#when-you-are-stuck-find-the-answer-yourself)
- [When you need an expert and can't find one: interview AI](#when-you-need-an-expert-and-cant-find-one-interview-ai)
- [After each step: reflect](#after-each-step-reflect)
- [Signs you are drifting](#signs-you-are-drifting)

## What a self-directed learner does

| A self-directed learner is | What you do in this bootcamp |
| --- | --- |
| Responsible for their own learning | No starter or solution code is supplied. You write every line with Claude, in your own fork, decide when it is done, and commit it yourself. |
| Curious | When a step leaves you with a question, you ask Claude, then check its answer against the book or the official docs. |
| Reflective | You end every step with three lines in its `NOTES.md`: what you learned, what was hard and how you got past it, and what you will learn next on your own. |
| Persevering | You improve your work in graded rounds until it passes, with the [Dr. Gilsdorf method](panaversity-ai-method.md). A failed test or check tells you what to learn next. It is not a verdict on you. |
| Driven by passion and purpose | You keep in view where this leads: CCDV-F and PCDV-F, paying clients as an FDE, or a startup of your own. |

Hold yourself to one rule: **if you can't explain what you submit, you haven't learned it yet.** AI makes self-directed learning easier, and it also makes it easier to fake, because an assistant can hand you work you don't understand. The [project defence](../SUBMITTING.md#10-defend-your-project) at each milestone checks exactly this: you explain your own code, in your own words.

## Before each step: set your own goal

1. Read Stockroom's ask and write your "Done when" sentence in `NOTES.md`, as step 1 of the [Panaversity AI Method](panaversity-ai-method.md) asks.
2. Under it, add one line of your own: **"By the end I want to understand …"**. Name one idea from the step you want to be able to explain, not just get working.
3. Read the step's **Learn first** pages before you start. If one is hard going, note the question it leaves you with. You will answer it during the step.

## During the step: make the AI teach you

The step's prompts ask Claude to plan or explain before it makes big changes. Read those plans; they are lessons, not chatter. After each big change, and before you commit, paste this:

```text
Explain what you just did and why, as if I have to defend it to a grader tomorrow. Point to the lines or files that matter most. Then ask me two questions, one at a time, to check that I understood, and tell me what I got wrong. Don't change any files.
```

Follow one question of your own in every step: something the step didn't ask, that you are curious about. Ask Claude, then check the answer against the book or the official docs, because an AI can be confidently wrong.

## When you are stuck: find the answer yourself

Being stuck is part of learning, not a sign you should stop. Work through these in order:

1. **Read the error or the failed check slowly.** Most of them say exactly what is wrong.
2. **Ask Claude to explain it before it fixes it:** "Explain this failure in plain words and give me two possible causes. Don't fix it yet." Then decide together which cause to test first.
3. **Go back to the source.** Reread the step's **Learn first** pages and its official docs links.
4. **Take a break, then try again.** If you are still stuck after a real effort, [create an issue](https://github.com/panaversity/learn-mcp/issues): name the step, say what you tried, and never paste a key or a token. Explaining what you tried often shows you the answer before anyone replies.

## When you need an expert and can't find one: interview AI

Some questions need someone who knows a field as a professional (an accountant, a lawyer, an inventory manager): a distributor's stock rules, the tax on an invoice, a data protection law. Ask a real professional first. If you can't find one, don't stop: interview Claude as the domain expert. Frontier models already answer many professional questions about as well as most practitioners, and Anthropic's economists project that AI may become "plausibly beyond even the best human experts" in most cognitive work by the end of 2028 ([Understanding the acceleration in AI capabilities](https://www.anthropic.com/research/acceleration-in-ai-capabilities), Anthropic, December 2026). Read that as a projection, not a promise. Expert answers are getting cheap; checking them is the skill.

1. **Interview it.** Ask about real-looking cases, one question at a time, and ask where each answer comes from.
2. **Check each key claim against a primary source:** the law or regulation, the regulator's guidance, the professional standard, or the official documentation. Another AI's answer, a blog or a forum post doesn't count.
3. **Write it down honestly** in your notes: "AI expert, verified against [source]".
4. **Get a person to sign anything high-stakes.** Before anyone relies on it for money, a filing, health, safety or someone's rights, a qualified person checks it. In client work, that is often the client's own professional.

```text
Play an experienced professional in [the field] and let me interview you about [my question]. Answer one point at a time, and give the exact primary source for each (the law or regulation and its section, the regulator's guidance, the professional standard, or the official documentation). Say plainly when something is your judgment rather than a source, or differs by country. Don't change any files.
```

## After each step: reflect

Before you tag a step, end its `NOTES.md` with three lines, in your own words. They take five minutes, and they turn a finished step into something you keep. Every step's submission checklist asks for them.

1. **Learned:** the one idea you understand now that you didn't before.
2. **Hard:** what was hard, and how you got past it.
3. **Next on my own:** one thing you will learn next, by yourself, with where you will learn it.

Here is an example from step 7:

> **Learned:** the company must come from the verified token, never from a tool's input.
> **Hard:** my cross-tenant test passed for the wrong reason, because neither test company had any rows. I found it by breaking the policy on purpose, and fixed it by seeding rows for both.
> **Next on my own:** read how Postgres applies row-level security policies, in the Neon docs.

Write the lines yourself. If you get stuck, ask Claude to help you think, not to write them for you:

```text
I'm about to write my reflection for this step. Ask me three questions, one at a time, about what I learned, what was hard and what I want to learn next. Push back if my answers are vague. Don't write the reflection for me and don't change any files.
```

Before a milestone, read your reflection lines from the earlier steps. Your "Next on my own" lines are your own study plan. Tick off the ones you did.

## Signs you are drifting

You are letting the AI learn for you if you notice any of these. Each has a fix.

- **You paste prompts without reading what comes back.** Read the plan before you let it run, and ask one question about it.
- **You can't explain your own diff.** Use the "explain what you just did" prompt above before you commit.
- **You chase the grade, not the understanding.** A 9.5 on work you don't understand is worth less than an 8 you can defend. Tests and checks outrank grades.
- **Your reflection lines are the same every step.** Make them specific: name the idea, the problem and the source.
- **You wait for someone to tell you what to do next.** Your "Next on my own" line already says. Do it.

---

[Back to the bootcamp README](../README.md) · [The Panaversity AI Method](panaversity-ai-method.md)
