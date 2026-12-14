# Step 24: Timed Practice and Booking

The last exam-preparation step, and the last step of the bootcamp. You plan exam day, sit the book's [PCDV-F Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/) again against the clock, and keep going until you meet its readiness gate: two sittings in a row at 85 percent or better overall, with no domain below 75 percent. Because those sittings reuse the same questions, you then sit two final rehearsals: two fixed 70-question mocks in this step's folder, in the CCDV-F 1.1 style, on questions you have never seen. You mark them with the scorer you built in step 22. Then you decide, from the evidence, which exam to book and when.

> 🏬 **Stockroom's ask:** Stockroom will book your exam when your scores say you are ready, not before. It wants a short note it can act on: your last two sittings, whether you met the gate, your two mock scores, and the exam and date you want.

> ⏱️ **About 10 to 12 hours** if you meet the gate in this step's first sitting, including two hours for that sitting and two for each mock. Each extra sitting adds about three hours with its revision. Good places to pause: after instruction 3, between sittings (at least three days apart), and between the two mocks.

> 🧭 **No live server, no new Worker.** Nothing in this step is deployed. It is graded pass or fail on its evidence, and not meeting the gate yet does not fail it: an honest plan does not fail.

## Learn first

Read these before you start:

- [PCDV-F Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/). The timed exam you sit in this step, with its readiness gate on the results page.
- [The FDE 2027 Master Plan: Exam 3](https://agentfactory.panaversity.org/fde-2027-master-plan/#exam-3-pcdv-f-connectors) and [Exam 4](https://agentfactory.panaversity.org/fde-2027-master-plan/#exam-4-pcdv-f-full). Which exam this bootcamp prepares you for now, and which comes after Part II.
- [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/) Specify, generate, verify: the same habit you apply to your own exam plan and to any key you disagree with.
- Your own `step-22-know-the-exam/work/baseline.md` and `step-23-revise-weak-domains/NOTES.md`: what you will watch for.

**Official docs.** Keep this open while you work:

- Anthropic's [CCDV-F exam guide, version 1.1](https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946771/Claude_Certified_Developer_-_Foundations_Exam_Guide_Updated_Dec_7.pdf). Its registration, exam-day, retake and renewal sections, for the booking decision.

## Why this step matters

One good score can be luck, or memory of the questions. Two in a row, days apart, with no weak domain, is evidence. That is why the gate asks for both, and why the sittings are spaced: the sample exam shuffles the same questions, so a gap of three days or more makes you answer from understanding rather than memory. The two mocks then test you on questions you have never seen.

A booking is also a decision with a cost, and this bootcamp has taught you to make those from evidence and to write down why, the way you would for a client. This step ends the bootcamp the way it began: a whole job, done, checked and kept.

## What you will learn

- How to plan exam day: pace, flags and reading the question line first.
- How to read a trend across sittings, not a single score.
- Why a score on questions you have seen before can mislead, and how to test yourself on unseen ones.
- How to check a disputed answer key against its source.
- When you are ready to book, and which exam.

## What you will build

All in `step-24-timed-practice/`:

- `work/exam-plan.md`: your plan for exam day, in your own words
- `work/sitting-2.png` (and `sitting-3.png` and so on, if you need more): the results page of each sitting in this step
- `work/trend.md`: every sitting's score overall and in each domain, from sitting 1 on, with what you revised between them, and both mocks
- `work/mock/` and `work/mock-b/`: your answers to each mock (`my-answers.md`) and your `review.md`: the scorer's marking, your score in each domain, and any key you disagree with
- `NOTES.md`: the note for Stockroom, with your booking decision

## Key concepts

- **Readiness gate:** the sample exam's own test of readiness: two sittings in a row at 85 percent or better overall, with no domain below 75 percent.
- **Trend:** how your scores move across sittings; a rising weak domain matters more than one high total.
- **Unseen mock:** a full-length practice exam on questions you have never seen, so your score shows understanding rather than memory.
- **Flag and return:** marking a question you are unsure of, moving on, and coming back at the end, so one hard question doesn't cost you three easy ones.

## Outline

1. Sync your fork and start a thread.
2. Plan exam day.
3. Sitting 2.
4. Check the gate, and sit again if you need to.
5. Teach the scorer to mark a mock.
6. Mock A, then Mock B.
7. Read the trend.
8. Decide and book.

## Prerequisites

- [Step 23](../step-23-revise-weak-domains/), at least three days after your step 22 sitting
- The scorer from [step 22](../step-22-know-the-exam/), with its tests passing

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then check and commit as each instruction says.

Claude helps you plan, extend your scorer and read your results, but it never sees a sample exam or a mock question. During every sitting, close every AI app and your code.

**1. Sync your fork in GitHub Desktop, pull, and start a new thread for this step in your bootcamp's Claude project.**

```text
Create step-24-timed-practice/work/mock/, step-24-timed-practice/work/mock-b/ and an empty NOTES.md in step-24-timed-practice/. Don't open, read or summarize step-24-timed-practice/mock/ or mock-b/ at any point in this thread: those are exams I haven't sat yet. Don't edit any README.md.
```

**2. Plan exam day.** Write `work/exam-plan.md` yourself, **without AI**: your time checkpoints (for example, question 35 at about 60 minutes), when you flag and move on, how you read a question (the question line, then the scene, then the choices), step 22's five patterns as a one-line checklist, and what you watch for from step 23's `pace-drill.md` and `NOTES.md`. Then:

```text
Read step-24-timed-practice/work/exam-plan.md, step-23-revise-weak-domains/work/pace-drill.md and step-23-revise-weak-domains/NOTES.md. Point out anything in my plan that is vague, missing or contradicted by my own pace drill. Don't rewrite it: I will decide what to change.
```

**3. Sitting 2.** At least three days after sitting 1, close every AI app, sign in on the book's site and sit the [Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/) in one sitting, against its 120-minute clock, following your plan. Save the results page as `work/sitting-2.png`, and add the scores, overall and by domain, to `work/trend.md` below sitting 1's. Note how closely you kept to your time checkpoints.

**4. Check the gate, and sit again if you need to.** Look at your two latest sittings. If both are 85 percent or better overall and no domain is below 75 percent, you have met the gate: go on to instruction 5. If not, find the domain that held you back and the lessons the results page names, revise them as in [step 23](../step-23-revise-weak-domains/) (a fault drill on each weak objective), write what you revised in `trend.md`, wait at least three days, and sit again (`sitting-3.png`, and so on). Never copy an exam question into an AI chat.

**5. Teach the scorer to mark a mock.** Before you sit a mock, extend your step 22 scorer so it can mark one without you or Claude reading its keys:

```text
Extend step-22-know-the-exam/scorer/ with a "mock" command: given a folder such as step-24-timed-practice/mock/ and an answer file such as step-24-timed-practice/work/mock/my-answers.md (one line per question, such as "12. B"), it reads the folder's answers.md (each answer starts "**N. K.**" and names "Domain d"), and writes the given review.md with my score overall, a table by domain, and the numbers and book links of the questions I missed, without printing any question or key text. Write the tests first, with a small fixture of your own; don't open the real mock files to build or test it. Show me the plan first.
```

Run its tests yourself.

**6. Mock A, then Mock B.** The sample exam shuffles the same questions each time, so familiarity can lift your score. Before you book, sit the bootcamp's two fixed mocks: Mock A in this step's [`mock/`](mock/) folder, then Mock B in [`mock-b/`](mock-b/). Each has 70 questions in the CCDV-F guide's eight domains, in the same numbers as the Connector sample exam (2 on domain 1, 16 on domain 2, 9 on domain 3, 10 on domain 4, 2 on domain 5, 5 on domain 6, 13 on domain 7 and 13 on domain 8), and none of them is taken from the book's sample exam, from the other mock or from the practice questions. Every learner sits the same mocks, so scores can be compared.

Don't open a mock's files until you sit it. For Mock A, close every AI app, open only [`mock/questions.md`](mock/questions.md), and answer all 70 in 120 minutes, writing your answers in `work/mock/my-answers.md`. Then run your scorer's `mock` command to write `work/mock/review.md`. Now open [`mock/answers.md`](mock/answers.md): under the scorer's table, for every question you missed, write in one line, in your own words, why the right answer is right. If you think a key is wrong, check it against the lesson it names and say what you found: a well-argued disagreement counts in your favour. Record your score overall and by domain in `trend.md`. If a domain falls short, revise it as in step 23. At least three days later, sit Mock B the same way, from [`mock-b/questions.md`](mock-b/questions.md), with your work in `work/mock-b/`. Mock B is your last unseen test before you book. Aim for **80 percent or better on Mock B, with no domain under 70 percent** (judge domains 1 and 5 together, as its answers page says). Never paste either mock's questions into an AI chat: once seen, a mock can't measure you again.

**7. Read the trend.**

```text
Read step-24-timed-practice/work/trend.md. For each domain, describe how it moved across my sittings and both mocks, and which revision in the file came before each rise. Quote only figures that appear in the file. Don't judge whether I am ready: I will.
```

Check every figure it quotes against your screenshots and `review.md` files. In your own words under the table: which domain moved most, which still needs care on exam day, and whether your time checkpoints held.

**8. Decide and book.** In `NOTES.md`, write the note for Stockroom, in five lines or fewer: your two latest sittings, whether you met the gate, your two mock scores, which exam you will book and when. Use the FDE plan to choose. This bootcamp prepares you for **PCDV-F Exam 3, the Connector Exam**: book it when you have met the gate and Mock B's target. **CCDV-F** also tests what Part II teaches (the Agent SDK, the Messages API in depth, caching, model choice and agent architecture), so book it after [Part II](https://github.com/panaversity/learn-self-improving-workers) and Exam 4, using the guide's registration section; your blueprint from step 22 shows the gaps. If you haven't met the gate yet, the note gives the domain you are working on and your next sitting date instead. Then review every changed file in GitHub Desktop, commit, tag and push.

## Testing targets

- The scorer's `mock` command passes its tests, built without opening the real mock files
- Every sitting's results page, saved in `work/`

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Ten scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. Add your score to `step-22-know-the-exam/work/practice-scores.md` with the others.

**1.** A year-end report runs the same five stages in the same order every time, and an auditor must see each stage. A teammate suggests an agent that decides its own steps. Which architecture fits? *Choose one.*

- **A.** An agent loop, because it can recover from errors and choose a different path
- **B.** A fixed workflow of named steps, because the path is known and must be auditable
- **C.** A set of subagents, one per stage, each deciding what its stage should do
- **D.** A single tool call, because one call is easier to audit than many steps

**2.** A coding session spends half its context reading search results while hunting for one function. Which pattern keeps the main context clean? *Choose one.*

- **A.** A subagent that searches in its own context, then hands back a short summary
- **B.** A larger context window, so the search results fit with room to spare
- **C.** A rule in the rules file telling the agent not to read search results
- **D.** A second session that edits the same files while the first one searches

**3.** A developer uses the highest effort level for every task, including renaming a variable, and work feels slow and costly. What does the book suggest? *Choose one.*

- **A.** Use medium effort for everything, as a fixed balance of speed and quality
- **B.** Keep high effort, and batch small edits into larger tasks to spread the cost
- **C.** Choose effort by task: low for small, clear edits, higher for plans and hard bugs
- **D.** Leave effort as it is, but run fewer tasks each day to keep the cost down

**4.** An eval prompt picks the right tool in four of five runs with the same model and the same prompt. A teammate calls the eval broken. What is the better reading? *Choose one.*

- **A.** Set temperature to 0, so that the eval gives the same result every run
- **B.** Drop this prompt from the set, since an unstable case can't be scored
- **C.** Count the eval as passed, since the model chose right most of the time
- **D.** Outputs vary between runs, so run each case several times, reporting a pass rate

**5.** A server re-embeds every policy passage for every company on each deploy, and the embedding bill grows each month. What is the fix? *Choose one.*

- **A.** Switch to a cheaper embedding model, and keep re-embedding on each deploy
- **B.** Embed only new or changed passages, keyed by their text, and keep the rest
- **C.** Re-embed once a month on a schedule, instead of on each deploy
- **D.** Store embeddings in KV instead of Neon, so the deploys no longer touch them

**6.** A new model version is released, and the team wants to switch the eval pipeline and their recommended client model to it. What should they do first? *Choose one.*

- **A.** Switch in staging first, and watch the error rate for a week
- **B.** Read the release notes, and switch if no breaks are listed
- **C.** Pin the old model's ID, and skip the new release for now
- **D.** Run the regression eval set on the new model and compare

**7.** A user says, "the assistant said there are no orders this month". The trace shows `list_orders` returned 14 orders. Where is the failure? *Choose one.*

- **A.** In the integration: the tool returned bad data, so fix the query
- **B.** In the network: the result was lost on its way to the client
- **C.** In how the model read a correct result; check the output shape
- **D.** In the database: row-level security hid this month's orders

**8.** A retrieval question set has 12 questions, all of which the policies answer. The search never abstains in CI. What is missing from the set? *Choose one.*

- **A.** Questions the policies don't answer, which should come back as `abstain`
- **B.** Longer questions, so the search has more words to match on
- **C.** Questions in a second language, so the embeddings are tested more
- **D.** Questions copied from the policies word for word, to test exact matches

**9.** A test fails with a long stack trace. A learner pastes all of it into Claude and asks it to "fix everything". What should they read first? *Choose one.*

- **A.** The last line of the trace, because it shows the oldest call that started the problem
- **B.** The error message plus the first frame in their own code, to see what failed where
- **C.** The full trace from top to bottom, so nothing in it is missed
- **D.** The test's name only, because it says which feature is broken

**10.** A learner wants Claude Code to add a discount rule. What does the tests-first loop ask them to do before Claude writes the code? *Choose one.*

- **A.** Write a failing test that states the rule, and have the agent pass it
- **B.** Ask Claude Code to write both the code and its tests, then read the tests
- **C.** Write the code by hand first, then ask the agent to add tests for it
- **D.** Deploy the change to staging first, then test it by hand in the chat

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. B.** When the steps are known and must be audited, a workflow fits better than an agent choosing its own path. (A) and (C) add freedom the job doesn't need, and (D) runs long work in one call. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [20.14 How does a program sign in with no person?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/)

**2. A.** A subagent works in its own context and returns a summary. (B) delays the problem, (C) stops the search, and (D) risks two sessions editing the same files. *Domain 1, Agents and Workflows (1.3 Agent Pattern Diagnosis). Read:* [12.6 Many sessions at once: a coordinator, threads and side chats](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/many-sessions/)

**3. C.** Effort is chosen per task. (A) still uses one level for every task, (B) keeps paying for the highest effort and makes changes harder to review, and (D) gives up work to avoid choosing. *Domain 5, Model Selection and Optimization (5.1 Generation Mechanics and Model Options). Read:* [12.5 Context, sessions and choosing the effort](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/context-sessions-effort/)

**4. D.** Generation is not deterministic, so evals report rates over repeated runs. (A) assumes a setting makes output fully repeatable, which it doesn't, (B) throws away a case that shows real variation, and (C) hides the failure rate instead of reporting it. *Domain 5, Model Selection and Optimization (5.1 Generation Mechanics and Model Options). Read:* [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/)

**5. B.** Find the cost driver and remove the repeated work. (A) lowers the price but keeps the repeated work, (C) cuts the repeats but leaves new policies unsearchable for weeks, and (D) moves the vectors without stopping the re-embedding. *Domain 5, Model Selection and Optimization (5.3 Cost Diagnosis and Optimization). Read:* [19.14 Where does a search by meaning go wrong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/embeddings-and-pgvector-in-depth/)

**6. D.** Plan for behaviour change across releases with regression evals. (A) watches errors, which miss changes in tool choice, (B) trusts notes over measurement, and (C) delays without evidence. *Domain 5, Model Selection and Optimization (5.2 Model Tier Selection and Release Planning). Read:* [15.9 After the merge](https://agentfactory.panaversity.org/building-ai-workers/code-review/after-the-merge/)

**7. C.** The trace shows the tool returned the right data, so the failure is in how the model read it. (A), (B) and (D) blame layers the trace clears. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [17.10 How do you see what a connector did?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/watching-a-connector/)

**8. A.** A golden set must test the not-found case too. (B), (C) and (D) may help, but none tests abstaining. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [19.16 How do you know the search still works?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/measuring-retrieval/)

**9. B.** Read what failed and where, in your own code, before asking for a fix. (A) misreads the order, (C) spends time on framework frames before finding the cause, and (D) says nothing about the cause. *Domain 4, Eval, Testing, and Debugging (4.2 Failure-Mode Diagnosis). Read:* [13.10 When it breaks: reading an error](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/reading-an-error/)

**10. A.** A failing test written first states what "done" means, and the agent works to it. (B) lets the author grade itself, (C) and (D) test after the fact. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [13.11 Tests first: the TDG loop](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/tests-first/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] `work/exam-plan.md`, written without AI
- [ ] `work/sitting-2.png`, and any later sittings, each at least three days after the one before
- [ ] `work/trend.md`: every sitting from sitting 1 on, with what you revised between them, and both mocks
- [ ] The scorer's `mock` command, with passing tests, in `step-22-know-the-exam/scorer/`
- [ ] `work/mock/` and `work/mock-b/`: `my-answers.md` and `review.md` for each, every missed question explained in your own words
- [ ] **Checked:** every score in `trend.md` against its screenshot or `review.md`, and the gate against your two latest sittings
- [ ] No sample exam or mock question appears in any prompt or file you wrote
- [ ] `NOTES.md`: the note for Stockroom (your gate result, both mock scores, and the exam you will book and when, or what you will revise first), and how many hours the step took you, with how many sittings
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-24-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)

## References

- The book's [Developer foundations exams](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/) and its [PCDV-F Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/)
- [The FDE 2027 Master Plan](https://agentfactory.panaversity.org/fde-2027-master-plan/)
- Anthropic's [CCDV-F exam guide, version 1.1](https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946771/Claude_Certified_Developer_-_Foundations_Exam_Guide_Updated_Dec_7.pdf)

---

← [Step 23: Revise Your Weak Domains](../step-23-revise-weak-domains/) · [Roadmap](../README.md#roadmap)
