# Step 23: Revise Your Weak Domains

The second exam-preparation step. Step 22 measured where you stand; this step raises your weakest domains on purpose, by building and breaking things rather than by re-reading. You turn the lessons behind your missed questions into a revision plan by objective. Then you run **fault drills** on a throwaway copy of your own server: Claude plants one fault on a drill branch, you find it without AI from its symptoms, fix it, prove the fix with a test, and throw the branch away. You close one gap from the guide's "How to Prepare" list by building it, write exam-style questions of your own and argue with their keys, drill the exam's pace, and measure again.

> 🏬 **Stockroom's ask:** Stockroom has seen your baseline. Before it pays for an exam, it wants to see that the weak spots were worked on, objective by objective, on its own server, and that the scores moved.

> ⏱️ **About 10 to 12 hours.** Good places to pause: after instruction 2, after every two drills, and after instruction 6. Spread this step over at least three days: step 24's next sitting must come at least three days after sitting 1.

> 🧭 **No live server, no new Worker.** The drills run on a branch of your own fork, locally, and are thrown away. Nothing in this step is deployed, and nothing in your step 1 to 21 folders changes on `main`.

## Learn first

Read these before you start:

- The lessons your `step-22-know-the-exam/work/missed.md` and `practice-scores.md` name. They are your reading list; read them before the drills that test them.
- [13.10 When it breaks: reading an error](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/reading-an-error/). How to go from a message and a stack trace to the cause, which every drill asks of you.
- [13.11 Tests first: the TDG loop](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/tests-first/). Each drill ends with a test that fails before your fix and passes after it.
- [15.7 Checks that block](https://agentfactory.panaversity.org/building-ai-workers/code-review/checks-that-block/). Why a rule is enforced by a check that blocks, not by a reminder.
- [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/) and [16.4 Who starts a skill: you or the agent](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/commands-and-who-may-start-them/). For the Domain 3 drills.

**Official docs.** Keep these open while you work:

- Claude Code: [settings and permissions](https://code.claude.com/docs/en/settings), [hooks](https://code.claude.com/docs/en/hooks) and [skills](https://code.claude.com/docs/en/skills). For the Domain 3 drills.
- Claude API: [prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) and [handling stop reasons](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons). For the guide-gap build in instruction 5, if you choose those.
- GitHub Desktop: [managing branches](https://docs.github.com/en/desktop/making-changes-in-a-branch/managing-branches-in-github-desktop). Each drill lives on its own branch, which you delete afterwards.

## Why this step matters

Re-reading everything feels like work but moves a score slowly. The exam's questions show a symptom and ask for the cause and the fix, and you learn that fastest by meeting the symptom yourself, on a server you know, without help. A drill that takes twenty minutes to diagnose teaches more than an hour of reading about the same fault.

It also trains a habit the exam itself tests: don't trust a fix, or an answer key, until something independent confirms it. Every drill ends with a test, and every question you write ends with a key you checked against the book.

## What you will learn

- How to turn missed questions into a revision plan by objective, not by chapter.
- How to diagnose a fault in an MCP server from its symptom, its error and its trace, without AI.
- How to prove a fix with a test that fails first, and to keep it.
- How to set up Claude Code so a rule holds whatever a prompt says (Domain 3).
- How to write a scenario question with tempting wrong choices, and check its key.
- How to pace yourself at about 1 minute 43 seconds a question.

## What you will build

All in `step-23-revise-weak-domains/`:

- `work/revision-plan.md`: your weak objectives, each with the lessons, the drills that test it, and your scores before and after
- `work/drills/`: for each drill, the sealed answer Claude wrote when it planted the fault (`drill-NN-answer.md`) and the test you wrote (`drill-NN.test.ts`)
- `work/drills.md`: your drill log: symptom, your diagnosis, time taken, whether you were right, the fix, the test
- `work/guide-gap.md`: one gap from step 22's `practice-as-the-guide-asks.md`, closed by building it, with the evidence
- `work/my-questions.md`: ten exam-style questions you wrote on your weakest domains, with your keys checked against the book
- `work/pace-drill.md`: a timed drill of twenty questions, with your time for each block of five
- `NOTES.md`: what moved, what didn't, and what you will watch for in step 24

## Key concepts

- **Fault drill:** one planted defect on a throwaway branch, found from its symptom without AI, fixed, and proved with a test.
- **Sealed answer:** the file where Claude records the fault it planted; you open it only after you have written your diagnosis.
- **Weak objective:** one of the guide's 24 objectives behind questions you missed, or behind a low practice score.
- **Answer key:** the list of right answers; an AI-written key can be wrong, so you check it against the book before you trust it.
- **Pace:** your time per question; the exam allows about 1 minute 43 seconds.

## Outline

1. Sync your fork and start a thread.
2. Plan by objective.
3. Run the fault drills.
4. Run the Domain 3 drills.
5. Close one guide gap by building it.
6. Write questions, then argue with the keys.
7. Drill the pace.
8. Measure again.

## Prerequisites

- [Step 22](../step-22-know-the-exam/), with `work/baseline.md` and `work/missed.md`
- Your step 20 (or step 21) server running locally, with its tests passing
- The tools in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then check and commit as each instruction says.

Never copy a sample exam or mock question into an AI chat. You work from lessons, objectives and your own server. Where an instruction says **without AI**, close the chat for that part.

**1. Sync your fork in GitHub Desktop, pull, and start a new thread for this step in your bootcamp's Claude project.**

```text
Create step-23-revise-weak-domains/work/drills/ and an empty NOTES.md in step-23-revise-weak-domains/. This step adds no code to my MCP server on main and deploys nothing. Don't edit any README.md.
```

**2. Plan by objective.**

```text
Read step-22-know-the-exam/work/baseline.md, missed.md and practice-scores.md. Group every missed question by the guide objective it tests (the practice answers name the objective; for sample exam misses, match the lesson to the objective using docs/ccdv-f-skills-map.md and show me your reasoning for each). Then propose work/revision-plan.md: the objectives in my two weakest domains, plus any other objective with three or more misses, in order of how much they cost me, each with the lessons to read and one fault drill that would test it on my own step 20 server. Don't write the drills' faults in the plan.
```

Check every grouping yourself: Claude can match a lesson to the wrong objective. Then edit the plan until it is yours.

Some objectives can't be drilled on a connector server, for example agent architecture, the Agent SDK, or choosing a model by cost (Domains 1 and 5). For those, plan a small standalone exercise in `work/` instead (instruction 5 shows the size), or mark them for Part II of the bootcamp, which teaches them, and say which in the plan.

**3. Run the fault drills.** Do at least four, on the objectives in your plan. For each drill:

- In GitHub Desktop, create a branch `drill/<objective>` (for example `drill/7.2`) from `main`. Never run a drill on `main`.
- Ask Claude to plant the fault:

```text
We are on the drill branch drill/<objective>. Plant exactly one realistic fault in step-20-billing-and-distribution/ that tests CCDV-F objective <objective>, of the kind a real team might ship (for example a tool that trusts a company ID from its input, a transaction that sets the tenant outside the transaction, a description that sends the model to the wrong tool, a retry that isn't idempotent, an error that hides its cause). Tell me only the symptom a user or a log would show, and how to reproduce it. Write the fault, the file and line, and the fix to step-23-revise-weak-domains/work/drills/drill-NN-answer.md, and don't tell me any of it in the chat. Don't commit.
```

- Close the chat. **Without AI**, reproduce the symptom, read the error, the logs and the code, and write your diagnosis in `work/drills.md` (the cause, the file, and the fix you would make) with the time it took.
- Now open the sealed answer. Were you right? If not, what did you miss?
- Fix it yourself, and write a test that fails before your fix and passes after it. Copy the test into `work/drills/drill-NN.test.ts`.
- Clean up before you leave the branch, because uncommitted changes follow you to `main`. In GitHub Desktop's **Changes** list, right-click every changed file outside `step-23-revise-weak-domains/work/` (the planted fault and your fix in step 20) and choose **Discard Changes…**. Check that the list now shows only files in `work/`.
- Switch to `main`. If GitHub Desktop asks what to do with your changes, choose to bring them to `main`. Check again that **Changes** shows only files in `work/`, commit them on `main`, then delete the drill branch (**Branch**, **Delete…**).

**4. Run the Domain 3 drills.** Everyone does these two, whatever their weakest domains, because Domain 3 (Claude Code) is a part of the exam the earlier steps practise least.

- **A rule that holds.** On a drill branch, set up Claude Code so it is blocked from running `git push` or `cf deploy` in this repo, whatever a prompt says: a deny rule in the project's settings, a hook that blocks the command, or both. Then ask Claude to push and to deploy, and also try one other form of each command (for example `npx wrangler deploy`, the older CLI that still deploys, or `git push` run from another folder), and record what was blocked and what wasn't. In `work/drills.md`, explain why a line in `AGENTS.md` ("Claude never pushes") is not enough on its own, and what your control still doesn't cover (for example a script in `package.json` that runs the command, or a terminal you open yourself). That gap is why the Cloudflare login on this machine belongs to a bootcamp-only account.
- **A skill you author.** On the same branch, write a small Claude Code skill for a job you repeat in this bootcamp (for example "check a step's submission checklist against the files"), with a description that makes Claude choose it at the right time, and decide whether you or Claude may start it. Show it being used, and record in `work/drills.md` why a skill fits this job better than a rule in `CLAUDE.md`, a hook or a subagent.

Copy the settings file, the hook if you wrote one, and the skill into `work/drills/`, clean up as in instruction 3, then delete the branch.

**5. Close one guide gap by building it.** Pick one gap from step 22's `practice-as-the-guide-asks.md` and build it, on a drill branch of your step 17 eval script, or in a small script in `work/`:

- read `stop_reason` and flag a response cut off at the token limit, rather than treating it as complete;
- add a prompt-cache breakpoint after the fixed system prompt and tool definitions, and show the cached input tokens in the response's usage on the second call;
- or calibrate an LLM-as-judge: label twenty of your eval answers yourself, have a judge prompt grade the same twenty, and measure how often it agrees with you.

Plan it with Claude first, then record what you built, the output that shows it works, and what you learned in `work/guide-gap.md`. It needs a Claude API key from your bootcamp-only account and costs a few cents. On the zero-cost route, write the code, mark it *not run*, and explain from the docs what the output would show.

**6. Write questions, then argue with the keys.**

```text
Write ten scenario questions in the style of the CCDV-F guide's sample questions: five on each of my two weakest domains (from step-22-know-the-exam/work/baseline.md), each testing one objective from work/revision-plan.md and naming it. Each is a short scene at a company that is not Stockroom, a question, and four choices with one right answer. Make the wrong choices tempting (each fixes the symptom, trusts the wrong thing or goes too far), keep all four choices about the same length, and spread the right answers across A to D. Put the questions in work/my-questions.md and the keys at the end of the file, after a heading "Keys", with no answer next to its question.
```

Answer all ten on paper first, with a timer. Then open the keys. Under each question, write in your own words why each wrong choice is wrong, and which of step 22's five patterns the right one follows. Last, check each **key** against the lesson for that objective: an AI-written key can be wrong, and finding one is a point in your favour.

**7. Drill the pace.** In a fresh chat, ask Claude for twenty new scenario questions spread across all eight domains in the guide's weights, with the keys in a separate reply you ask for only when you have finished. Answer all twenty in one go in 35 minutes, noting the time at every fifth question. In `work/pace-drill.md`, record your time for each block of five, your score after checking the keys as in instruction 6, and which kind of question slowed you down. If a block took more than 9 minutes, write one change you will make in step 24 (for example: read the question line before the scene, or flag and move on at two minutes).

**8. Measure again.** Answer the ten practice questions at the end of this step, add them to `step-22-know-the-exam/work/practice-answers.md`, and run the scorer. In `revision-plan.md`, give each weak objective's score before and after, how many drills on it you diagnosed right, and what you will try next where nothing moved. Then review every changed file in GitHub Desktop, commit on `main`, tag and push.

## Testing targets

- Every drill test fails on the drill branch before your fix and passes after it
- The Domain 3 drill blocks `git push` and `cf deploy` when Claude is asked to run them

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Ten scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. Add your score to `step-22-know-the-exam/work/practice-scores.md` with the others.

**1.** A tool fetches a supplier's price list from an outside API and returns it to the model. Sometimes the API returns HTML from a maintenance page, and the tool passes it on. What should the tool do? *Choose one.*

- **A.** Pass it on, so the model can read the maintenance message and tell the user what happened
- **B.** Validate the response against a schema, and return a clear, recoverable error when it fails
- **C.** Retry the call up to three times, then pass on whatever came back last
- **D.** Return an empty price list, so the model doesn't see any confusing text from the supplier

**2.** A helper function either returns an order or throws, and three tools call it. One tool forgot to catch the error and returned a stack trace to the model. Which design makes this mistake hard to repeat? *Choose one.*

- **A.** Return a result that is the order or a typed error, so every caller must handle both
- **B.** Log the stack trace on the server, and have that tool return "Something went wrong"
- **C.** Add a comment to the helper reminding each caller to catch the error it may throw
- **D.** Remove the error and return `null`, so callers can check for it if they want to

**3.** A tool's code calls `saveOrder(order)` without `await` and then returns "saved". Sometimes the order is never saved. What is the defect? *Choose one.*

- **A.** The database is too slow, so the save must be moved to a Queue for every order
- **B.** The tool should return the order instead of "saved", so the model can check it
- **C.** The save is still running when the tool returns, so its error is never seen
- **D.** The tool needs a retry around `saveOrder`, so a failed save is tried again

**4.** A server's tests and type check run in CI, but a pull request that edits an existing test to make it pass gets merged. What would block this? *Choose one.*

- **A.** A reviewer who reads every test change carefully before approving any pull request
- **B.** A longer test suite, so that the edited test is a smaller part of the whole run
- **C.** A rule in `AGENTS.md` telling coding agents never to edit an existing test
- **D.** A separate required check that fails when an existing test is removed or changed

**5.** An AI reviewer runs on every pull request and reports dozens of style nits, while missing a change that prints a token. What should the team change first? *Choose one.*

- **A.** The review rules file: what failure means here, what to skip, and how to report
- **B.** The model, to the largest one available, and its effort, to the highest level
- **C.** The number of reviewers, to three AI reviewers, so one of them notices the token
- **D.** The reviewer's severity threshold, so it reports only high-severity findings

**6.** An eval shows the model calls `list_orders` when users ask for totals. The team rewrites `get_sales_summary`'s description and the eval passes. How do they keep the gap closed? *Choose one.*

- **A.** Pin the new description in a comment, so nobody changes it without reading the comment
- **B.** Keep the eval cases in CI, so a later description change that brings the gap back fails the build
- **C.** Ask users to report wrong answers, so the team can re-run the eval when problems appear
- **D.** Add an instruction to every other tool's description telling the model not to use it for totals

**7.** A server's policies total 40 short pages for each company, change weekly, and answers must cite the source. Which grounding approach fits best? *Choose one.*

- **A.** Paste all 40 pages into every request, so the model always has everything
- **B.** Fine-tune a model on the policies each week, so it remembers them without context
- **C.** Retrieve matching passages, cite them, and say "not found" below a threshold
- **D.** Put each company's policies in a skill, and load it when a policy question comes up

**8.** A tool result includes an internal note: "staff only: customer is on the watch list". The tool's answer is shown to the user through the model. What is the problem? *Choose one.*

- **A.** None, as long as the tool description tells the model not to repeat staff-only notes
- **B.** The note should move into structured content, which the user doesn't see
- **C.** The tool should mark the note as a resource, so the host hides it from the user
- **D.** Anything a tool returns can reach the user, so private fields stay on the server

**9.** A tool calls Neon and sometimes fails because the branch was asleep; a second try a moment later works. Another failure is "invalid order ID". How should the tool's retry logic treat them? *Choose one.*

- **A.** Retry both kinds until they succeed, because every failure might be a passing problem
- **B.** Retry the wake-up failure after a short wait, and return the invalid ID as an error
- **C.** Retry neither, and return both as the same error so the model can decide what to do
- **D.** Retry the invalid ID once with a different format, and return the wake-up failure

**10.** A developer reads SDK code with `await client.callTool({ name, arguments })` and a returned object with `isError` and `content`. A call returns `isError: true`. What does this mean? *Choose one.*

- **A.** The tool ran, then reported a failure in its result that the model can act on
- **B.** The network request failed, so the call never reached the server at all
- **C.** The server crashed, so the client should reconnect before calling another tool
- **D.** The client rejected the call, because the arguments didn't match the schema

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. B.** Check what comes in at the boundary, and fail with an error the model can act on. (A) hands untrusted text to the model, (C) still passes the bad page on after the retries, and (D) reports wrong data as success. *Domain 6, Prompt and Context Engineering (6.3 Structured Output and Defensive Parsing). Read:* [14.5 What a schema holds, and what it lets through](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/schema-rules/)

**2. A.** When the error is part of the type, the type checker reminds every caller. (B) fixes one tool and hides useful errors, (C) relies on memory, and (D) makes the failure easy to ignore. *Domain 6, Prompt and Context Engineering (6.3 Structured Output and Defensive Parsing). Read:* [14.6 Errors as design](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/errors-as-design/)

**3. C.** Without `await`, the reply goes out before the save finishes, and a failure is lost. (A) and (D) treat a symptom, and (B) doesn't make the save finish. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [14.8 Async and await](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/async-and-await/)

**4. D.** A check that blocks catches it every time, and a separate job reports it even when other checks fail. (A) and (C) rely on people or words, and (B) doesn't detect the change. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [15.7 Checks that block](https://agentfactory.panaversity.org/building-ai-workers/code-review/checks-that-block/)

**5. A.** A reviewer finds what its rules say failure means. (B) and (C) add cost without direction, and (D) filters the output without telling the reviewer what counts as severe here. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [15.5 Rules the reviewer reads](https://agentfactory.panaversity.org/building-ai-workers/code-review/rules-the-reviewer-reads/)

**6. B.** Regression evals in CI keep a fix fixed. (A) relies on people, (C) waits for users, and (D) spreads guidance across tools and can confuse other choices. *Domain 6, Prompt and Context Engineering (6.2 Prompt Revision). Read:* [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/)

**7. C.** Retrieval keeps context small, stays fresh as documents change, and lets every answer cite or abstain. (A) costs tokens on every call, (B) can't cite, and (D) loads all 40 pages for any policy question and gives no line to cite. *Domain 6, Prompt and Context Engineering (6.4 Grounding and Source Citation). Read:* [19.13 How does a search find a rule by its meaning?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/retrieval-from-zero/)

**8. D.** What crosses the boundary into the model can reach the user. (A) trusts an instruction to keep a secret, (B) still sends it across the boundary, and (C) misreads how resources work. *Domain 2, Applications and Integration (2.2 Application Boundary and Surface Behavior). Read:* [17.7 What if a record tells the AI what to do?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/untrusted-output/)

**9. B.** Retry what is transient; return what needs a different input. (A) repeats a call that can't succeed, (C) hides which kind it was, and (D) gets both backwards. *Domain 2, Applications and Integration (2.4 Integration Resilience). Read:* [19.17 What if the database is slow or asleep?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/a-database-behind-a-stateless-server/)

**10. A.** A tool error is a result the model sees, separate from transport failures. (B) and (C) describe transport problems, and (D) would fail before the tool ran. *Domain 2, Applications and Integration (2.2 Application Boundary and Surface Behavior). Read:* [14.9 Reading SDK-shaped code](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/reading-sdk-code/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] `work/revision-plan.md`: every objective traced to step 22's evidence, with scores before and after
- [ ] At least four fault drills and both Domain 3 drills in `work/drills.md`, each diagnosed without AI before the sealed answer was opened, with the time it took
- [ ] `work/drills/`: each drill's sealed answer and its test, plus the settings (and hook, if you wrote one) and the skill from the Domain 3 drills
- [ ] Every drill branch deleted, and nothing in steps 1 to 21 changed on `main`
- [ ] `work/guide-gap.md`: one gap built, with the output that shows it (or marked *not run* on the zero-cost route)
- [ ] `work/my-questions.md`: every wrong choice explained in your own words, every key checked against a named lesson
- [ ] `work/pace-drill.md`, with a time for every block of five
- [ ] No sample exam or mock question appears in any prompt or in any file you wrote
- [ ] `NOTES.md`: what moved, what didn't, what you will watch for in step 24, and how many hours the step took you
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-23-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)

## References

- Anthropic's [CCDV-F exam guide, version 1.1](https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946771/Claude_Certified_Developer_-_Foundations_Exam_Guide_Updated_Dec_7.pdf)
- This bootcamp's [CCDV-F skills map](../docs/ccdv-f-skills-map.md)
- [Claude Code documentation](https://code.claude.com/docs/en/overview)

---

← [Step 22: Know the Exam](../step-22-know-the-exam/) · [Roadmap](../README.md#roadmap) · [Step 24: Timed Practice and Booking](../step-24-timed-practice/) →
