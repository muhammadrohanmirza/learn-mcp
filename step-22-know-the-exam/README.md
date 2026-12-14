# Step 22: Know the Exam

The first of three exam-preparation steps, which come after the capstone. Building the server was the foundation, but an exam also needs a second skill: reading a short scenario about someone else's server, pipeline or coding session and choosing the *best* next step, fast, with no AI and no code open. In this step you learn the exams this bootcamp prepares you for (Panaversity's PCDV-F Exam 3, the Connector Exam, and Anthropic's CCDV-F), map the official exam guide's 24 objectives to evidence in your own fork, build a small TypeScript scorer that turns the practice questions in every step into a score for each exam domain, learn the five patterns behind the right answers, and sit the book's [PCDV-F Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/) once to find out where you stand. Step 23 revises what this step finds, and step 24 takes you to the readiness gate and a booking decision.

> 🏬 **Stockroom's ask:** Stockroom will pay for one exam attempt for its FDE, so it wants you to book only when you are ready. Before you revise anything, it wants the facts: what the exam tests, what your fork already proves, and a measured starting score in every domain.

> ⏱️ **About 8 to 10 hours**, including two hours for the sample exam and up to five hours if you still have to answer most of the practice questions in steps 1 to 21. Good places to pause: after instruction 3, after instruction 5, and before instruction 8. Sit the sample exam in one sitting, against the clock.

> 🧭 **No live server, no new Worker.** Steps 22 to 24 add no code to your MCP server and deploy nothing. They are graded pass or fail on the evidence in their `work/` folders (see [SUBMITTING.md](../SUBMITTING.md#9-how-each-step-is-graded)), they are not part of the hackathon judging, and you may do them after you submit steps 1 to 21.

## Learn first

Read these before you start:

- [The FDE 2027 Master Plan: Exam 3, PCDV-F Connectors](https://agentfactory.panaversity.org/fde-2027-master-plan/#exam-3-pcdv-f-connectors). What the Connector Exam tests (chapters 12 to 20), who can take it, and what comes after it. Read [Exam 4, PCDV-F Full](https://agentfactory.panaversity.org/fde-2027-master-plan/#exam-4-pcdv-f-full) too: it adds chapters 21 to 31, which [Part II](https://github.com/panaversity/learn-self-improving-workers) of this bootcamp covers, and it is the one that prepares you for CCDV-F.
- [Developer foundations exams](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/), the book's page for the PCDV-F sample exams, and on it the [PCDV-F Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/). 70 questions on chapters 12 to 20 in 120 minutes, in the CCDV-F guide's eight domains, with a score for each domain and the book lesson behind every question you miss. You sit it for the first time here.
- [12.3 Permissions, and plan before you act](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/permissions-and-plan/) and [12.5 Context, sessions and choosing the effort](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/context-sessions-effort/). Domain 3 (Claude Code) asks about these more than this bootcamp's steps do.
- [16.2 Choosing the right piece](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/choosing-the-right-piece/). Skill, plugin, hook, subagent or command: the choice the guide's objective 3.2 tests.

**Official docs.** Keep these open while you work:

- Anthropic's [Claude Certified Developer: Foundations exam guide, version 1.1](https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946771/Claude_Certified_Developer_-_Foundations_Exam_Guide_Updated_Dec_7.pdf) (effective 7 December 2026). Read its exam details, its blueprint (eight domains, 24 objectives), section 6 "How to Prepare" and its three sample questions with their answers.
- This bootcamp's [CCDV-F skills map](../docs/ccdv-f-skills-map.md). Which objectives the bootcamp practises, in which steps, and what is left to study.
- [Vitest](https://vitest.dev/guide/) and [Zod](https://zod.dev/). For the scorer you build in instruction 4.

## Why this step matters

The exam doesn't ask you to build a server. It shows you someone else's server at the moment something goes wrong, and asks what they should do next. Three of the four choices are tempting, because each sounds like good practice: retry it, tell the model in the prompt, give it more access, switch to a bigger model. The right answer is usually the one that fixes the cause, in the place where it is enforced or read, and no more. You have made that choice many times in this bootcamp on Stockroom's server. This step teaches you to recognise it in a stranger's story.

It also makes your preparation honest. A score is evidence, like a passing test. Before you revise, you measure where you are, from two sources: the 315 practice questions in steps 1 to 21, scored by your own tool, and the book's sample exam. Revising on a feeling wastes time on what you already know.

## What you will learn

- What the Connector Exam and CCDV-F each test, how long they take, how they are scored, and how to register.
- Which of the guide's 24 objectives your fork already proves, which it proves only partly, and which you must study for Part II.
- How the exam's questions are built, and the five patterns behind the right answers.
- How to turn many small practice scores into a score for each domain, with a tool you wrote and tested.
- How to read a sample exam's results by domain, and find your weakest domains from evidence.

## What you will build

All in `step-22-know-the-exam/`:

- `work/exam-facts.md`: the facts of the Connector Exam and CCDV-F in your own words, checked against the guide and the FDE plan
- `work/blueprint.md`: the guide's 24 objectives, each with the step and file in your fork that shows it, or what you will study instead
- `work/practice-answers.md`: your answers to the practice questions in steps 1 to 21, one line per step
- `scorer/`: a small TypeScript command-line tool, with tests, that marks `practice-answers.md` against the answer keys in the step READMEs and prints a score for each domain and objective
- `work/practice-scores.md`: the scorer's output, which steps 23 and 24 add to
- `work/practice-as-the-guide-asks.md`: the guide's "How to Prepare" list, each item with your evidence, or what is left for Part II
- `work/patterns.md`: the five patterns, each with a moment from your own bootcamp work
- `work/sitting-1.png` and `work/missed.md`: the results page of your first sample exam, and the book lesson and domain of every question you missed (never the questions themselves)
- `work/baseline.md`: your starting point in every domain, and your two weakest domains
- `NOTES.md`: your sample exam score by domain, and your two weakest domains

## Key concepts

- **Scenario question:** a short situation, a question about it and four choices, of which one is right.
- **Distractor:** a wrong choice written to look right, usually because it fixes the symptom, trusts the wrong thing, or goes too far.
- **Blueprint:** the guide's list of domains and objectives, with the weight of each domain on the exam.
- **Domain score:** your percentage correct in one of the eight domains; the sample exam and the CCDV-F score report both show it.
- **Baseline:** your measured starting score in each domain, taken before you revise, so you can tell later whether revision worked.
- **Scaled score:** the CCDV-F result, from 100 to 1,000; 720 passes. It can't be worked out from a sample exam's percentage, which is why step 24 uses the sample exam's readiness gate instead.

## Outline

1. Sync your fork and start a thread.
2. Know the exams.
3. Map the blueprint to your fork.
4. Build the practice scorer.
5. Answer and score the practice questions.
6. Check the practice the guide asks for.
7. Learn how the questions think.
8. Sit the Connector sample exam.
9. Find your starting point.

## Prerequisites

- [Step 21](../step-21-capstone-mcp-app/), or at least steps 1 to 18 (the exam covers every chapter the steps draw on)
- The tools in the [main README](../README.md#prerequisites); a free account on the book's site, so your sample exam attempts are saved

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then check and commit as each instruction says.

Claude helps you prepare and builds the scorer with you, but it never sees a sample exam or a mock question. During the sitting, close every AI app, and never copy a sample exam question into an AI chat, now or later: record only the book lesson and the domain. Where an instruction says **without AI**, do it on your own.

**1. Sync your fork in GitHub Desktop, pull, and start a new thread for this step in your bootcamp's Claude project.**

```text
Create step-22-know-the-exam/work/ and an empty NOTES.md in step-22-know-the-exam/. This step adds no code to my MCP server and deploys nothing. Don't copy any earlier step. Don't edit any README.md.
```

**2. Know the exams.** Read the FDE plan's Exam 3 and Exam 4 sections, the Connector sample exam page, and the guide's exam details, retake policy and registration sections. Then, **without AI**, write `work/exam-facts.md`: a table with one row each for the Connector sample exam, PCDV-F Exam 3 and CCDV-F, and columns for what it tests, the number of questions, the time, the time per question, and how it is passed; for CCDV-F, also how many items are unscored, the fee, the retake waits and limit, how long the credential lasts, and how to register; and which exams you will take, in what order. Then check it:

```text
Read my step-22-know-the-exam/work/exam-facts.md. Check every figure against the CCDV-F exam guide v1.1 (I will paste its exam details, retake and registration sections) and the FDE 2027 Master Plan's Exam 3 and Exam 4 sections (https://agentfactory.panaversity.org/fde-2027-master-plan/). List anything I got wrong or left out, quoting the line it comes from. Don't edit the file: I will fix it myself.
```

Fix it yourself, and check each correction against the source.

**3. Map the blueprint to your fork.**

```text
Build step-22-know-the-exam/work/blueprint.md: one row for each of the 24 objectives in the CCDV-F guide v1.1 (I will paste its blueprint), with the domain and its weight, then columns "Evidence in my fork" (the step folder and file that shows it, from docs/ccdv-f-skills-map.md and my own step folders), "Live or read" (whether I built it or only read about it) and "If none: what I will study". Open every file you name to be sure it exists and shows what you claim; where nothing in my fork shows an objective, say so plainly and name the book chapter or Part II step that covers it. Don't invent evidence.
```

Check five rows yourself by opening the files. The guide is wider than this bootcamp: objectives such as 1.2 (Agent SDK) or 5.1 (generation mechanics) are honestly "Part II".

**4. Build the practice scorer.** Plan first, in plan mode:

```text
In step-22-know-the-exam/scorer/, build a small TypeScript command-line tool that marks my practice answers. Inputs: ../work/practice-answers.md, with one line per step such as "05: 1 B, 2 D, 3 A, ..." (a missing number means unanswered), and the "### Answers" section of every step README from step-01 to step-21, where each answer starts "**N. K.**" and names "Domain d" and an objective such as "(8.1 ...)". Output: ../work/practice-scores.md with a table by step, a table by domain (answered, right, percent, and the guide's weight), and a table by objective, plus a list of every missed question as "step, number, objective, book link" (never the question text). Use TypeScript strict mode, Zod 4 to parse and validate each answer line (reject a letter outside A to D or a number outside 1 to 10 with a clear message naming the line), no other dependencies beyond Vitest and tsx, and a package.json with "score" and "test" scripts. Write the Vitest tests first, from a small fixture README and answer file: a right answer, a wrong one, an unanswered one, a malformed line. Show me the plan before you write code.
```

Then run `npm test` and `npm run score` yourself. Mark one step by hand and check the tool agrees with you. A tool that miscounts would mislead every later decision.

**5. Answer and score the practice questions.** Every step from 1 to 21 ends with fifteen practice questions. If you wrote your answers in a step's `NOTES.md` when you did it, copy them into `work/practice-answers.md`. For every step you haven't answered, answer now, **without AI and without opening the answers**, in sittings of two steps (thirty questions, about an hour), and write the line before you open anything. Then run the scorer. In `NOTES.md`, write your three lowest domains and the objectives behind most of your misses.

**6. Check the practice the guide asks for.** The guide's section 6, "How to Prepare", asks you to build a tool-using Claude agent or workflow with custom tools or an MCP server, structured outputs, prompt caching, an evaluation against a golden set and deterministic guardrails, and to practise eight Foundations competencies. Make `work/practice-as-the-guide-asks.md`, **without AI**: one row for each element and each competency, the step and file where you did it (your MCP server, step 17's eval script, step 16's guardrails), whether you did it **live** or only **read** about it, and, for each gap, the Part II step or book chapter that covers it. Expect gaps: the Agent SDK, prompt caching, streaming and LLM-as-judge calibration are mostly Part II. Step 23 closes one gap by building it.

**7. Learn how the questions think.** Read the guide's three sample questions and their answers. Then, **without AI**, write `work/patterns.md`: for each of the five patterns below, one sentence on what it means and one moment from your own bootcamp work where you did it, with the step and file.

- **Fix the cause, not the symptom.** A retry, a bigger model or a longer timeout hides a defect that a change in the right place removes.
- **Put the fix where it is read.** The model reads tool names, descriptions, schemas and errors, so that is where tool-choice fixes go, not in a far-away system prompt.
- **Enforce in code what must always hold.** Row-level security, scopes, hooks and validation hold whatever the model is told; a sentence in a prompt does not.
- **Measure before and after.** An eval set, a test or a trace decides whether a change worked, not one good-looking run.
- **Least privilege, and identity from a trusted source.** The tenant, the user and their rights come from the verified token and the database, never from tool input, a widget or the model.

**8. Sitting 1 of the Connector sample exam.** On a day you can give it two quiet hours, close every AI app, sign in on the book's site and sit the [PCDV-F Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/) in one sitting, against its 120-minute clock. Pace yourself: at question 35, about 60 minutes should have passed. Flag a question you are unsure of and come back to it at the end, rather than stalling. Save the results page as `work/sitting-1.png` and copy your score in each domain into `NOTES.md`. The results page names the lesson behind each question you missed: list those in `work/missed.md`, with the domain of each, but not the questions themselves. The book's practice target is 51 of 70 (73 percent): a study guide, not a pass mark. If you took the optional early sitting at the end of [step 10](../step-10-skills-over-mcp/#check-your-progress-the-connector-sample-exam), put its domain scores beside today's in `NOTES.md`: which domains did steps 11 to 21 move, and which didn't they? (That early sitting doesn't count toward step 24's readiness gate, which uses the sittings from this step on.)

**9. Find your starting point.**

```text
Read step-22-know-the-exam/work/practice-scores.md and the sitting 1 domain scores in step-22-know-the-exam/NOTES.md. Build work/baseline.md: one row per domain with the guide's weight, my practice-question percentage, my sitting 1 percentage, and the number of questions behind each (say "too few to judge" under five). Quote only figures that appear in those files, and don't choose my weakest domains: leave a heading "My two weakest domains" for me.
```

Under that heading, in your own words, name your **two weakest domains** and say why, where the sources disagree. A heavily weighted domain that is a little weak (Domain 2 is 20 percent) can matter more than a light one that is very weak. Step 23 starts from this file. Then review every changed file in GitHub Desktop, commit, tag and push.

## Testing targets

- The scorer's tests pass, and its result for one step matches your hand marking
- The sample exam results page, saved as `work/sitting-1.png`

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Ten scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. Add your score to `step-22-know-the-exam/work/practice-scores.md` with the others.

**1.** A team's `AGENTS.md` says "Never edit files in `data/`." Late in a long session, Claude Code edits one anyway. The team wants this rule to hold every time. What should they add? *Choose one.*

- **A.** A second copy of the rule in `CLAUDE.md`, so the agent reads it twice at the start of each session
- **B.** The rule again in capital letters at the top of `AGENTS.md`, with an example of a forbidden edit
- **C.** A `PostToolUse` hook that warns in the chat after any edit to `data/`
- **D.** A permission setting that denies edits to `data/`, keeping the line in `AGENTS.md` to explain why

**2.** Two hours into a session, Claude Code repeats a mistake you corrected at the start and edits a file as if an old version were current. What is the best move? *Choose one.*

- **A.** Correct it again, and add the fix to `CLAUDE.md` so it doesn't slip in this session
- **B.** Write down the goal, decisions and next step, then start a fresh session from that handover
- **C.** Switch to the highest effort level, so the agent pays more attention to its early instructions
- **D.** Paste the whole rules file into the chat again, so the corrected rule is the newest message

**3.** A developer makes routine edits in a repository under git and reviews every diff before committing. Which permission setting fits this work? *Choose one.*

- **A.** Bypass approvals, because git can undo anything the agent does to the files in the folder
- **B.** Plan mode for every task, switching to edits only after each plan is approved
- **C.** Accept edits inside the folder, and ask before other commands such as pushing or installing
- **D.** Ask before every edit and command, so each diff is seen before it lands

**4.** A coordinator session splits a job into three threads. Two threads edit the same file at the same time and undo each other's work. What went wrong? *Choose one.*

- **A.** The job was split into parts that can't run on their own; split only work that won't collide
- **B.** Threads can't edit files at all, so the coordinator should have done the editing itself
- **C.** The threads used different models, so each one formatted the file in its own way
- **D.** The coordinator gave each thread too short a brief, so each one guessed which file to use

**5.** A team wants Claude Code to review every pull request in CI, with nobody watching while it runs. What should they decide before the first run? *Choose one.*

- **A.** A longer prompt describing the repo's conventions, so the review matches the team's style
- **B.** To give it the developer's personal settings, so it behaves exactly as it does on a laptop
- **C.** To let it push fixes straight to `main`, because a review that can't fix things wastes time
- **D.** Exactly what it may do, with narrow permissions, because an unwatched run can't ask anyone

**6.** A skill schedules supplier payments. Someone asks, "remind me how the payment run works," and the agent starts the skill and runs the payments. What should change? *Choose one.*

- **A.** Rename the skill, so that its name no longer sounds like the user's question about payments
- **B.** Set it so only a person can start it, because it acts outside the session
- **C.** Add a second skill that explains the payment run, so questions match that one
- **D.** Add "don't run unless asked" to the skill's first line, so the agent reads it before starting

**7.** A team has four skills, a connector config and a hook that every developer must use. How should they share them? *Choose one.*

- **A.** As one plugin with a manifest and a version, which people install and update as one thing
- **B.** As four separate skill folders, which each developer copies and updates by hand
- **C.** As a long section in `AGENTS.md`, which the agent reads at the start of every session
- **D.** As a shared chat thread, where developers paste the skills whenever they need them

**8.** A plugin's business rule for overdue invoices changes, so the same invoice can now land in a different pile. Which version change fits? *Choose one.*

- **A.** A patch, such as 1.2.0 to 1.2.1, because only one rule changed
- **B.** No change, because the plugin's files are updated in the catalog folder
- **C.** A minor version, because something was added to the plugin's rules
- **D.** A major version, because something people rely on has changed

**9.** A developer finds a plugin online that promises "faster AP lookups". It includes a hook that runs when a session starts. What should they do before installing it? *Choose one.*

- **A.** Install it in a test project first, and remove it if anything looks wrong after a week
- **B.** Check its download count and stars, because popular plugins have been reviewed by many people
- **C.** Have the agent read every file and report what runs, then check the hooks and scripts themselves
- **D.** Trust the description, because plugins are checked by the catalog before they're listed

**10.** A learner asks Claude Code to commit and push its own changes at the end of each task, to save time. Why does the bootcamp keep these steps with the learner? *Choose one.*

- **A.** Because commit messages written by an agent don't follow the repo's style
- **B.** Because pushing is hard to undo, so a person reviews the diff first
- **C.** Because a pushed commit can't be reverted, unlike a local edit in the thread
- **D.** Because GitHub doesn't count an agent's commits toward the learner's graph

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. D.** Words guide; a setting enforces. A rule that must always hold gets a setting, and the rules file says why. (A) and (B) are more words the agent can still miss, and (C) reports the edit only after it has happened. *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.4 Rules the agent reads](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/rules-the-agent-reads/)

**2. B.** These are signs of context rot; a clean start from a written handover is often the quickest fix. (A) and (D) keep the cluttered context, and (C) doesn't remove what is confusing it. *Domain 6, Prompt and Context Engineering (6.1 Context Management for Long-Running Sessions). Read:* [12.5 Context, sessions and choosing the effort](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/context-sessions-effort/)

**3. C.** Choose the rung by how hard a mistake is to undo: edits under git are easy to undo, pushes and installs are not. (A) belongs only in a throwaway sandbox, and (B) and (D) slow routine work for no gain, since every diff is already reviewed before the commit. *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.3 Permissions, and plan before you act](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/permissions-and-plan/)

**4. A.** Parallel work saves time only when the parts run on their own. (B) is false, (C) isn't the cause, and (D) misses that both threads needed the same file. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [12.6 Many sessions at once: a coordinator, threads and side chats](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/many-sessions/)

**5. D.** A seat with nobody watching needs its limits set before it starts. (A) improves the review's content but sets no limits, (B) brings in personal access, and (C) gives an unwatched run the power to change `main`. *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.7 The same agent outside the app](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/outside-the-app/)

**6. B.** A skill that acts waits for a person to start it; starting a skill is not permission to act. (A), (C) and (D) still rely on matching words. *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [16.4 Who starts a skill: you or the agent](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/commands-and-who-may-start-them/)

**7. A.** A plugin bundles the pieces with a name and a version so a team installs and updates them together. (B) drifts, (C) loads it all every session, and (D) isn't a distribution method. *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [16.5 What a plugin bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/what-a-plugin-bundles/)

**8. D.** A changed rule is never a patch, and a change people rely on is major, with a changelog entry. (A) promises nothing changed, (B) may never reach users, and (C) promises what worked still works. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [16.6 Shipping a version](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/shipping-a-version/)

**9. C.** Installing is a trust decision: a plugin runs as you, and a start hook runs before you type. (A) runs it first, (B) and (D) trust signals that don't show what the code does. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [16.9 Installing is a trust decision](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/installing-is-a-trust-decision/)

**10. B.** A push leaves the machine and is hard to take back, so it waits for a person who has read the diff. (A) is a style matter a prompt could fix, (C) overstates it, since a pushed commit can be reverted, and (D) is false, since commits count by their author. *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [15.1 Git through the agent](https://agentfactory.panaversity.org/building-ai-workers/code-review/git-through-the-agent/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] `work/exam-facts.md`, written without AI and checked against the guide and the FDE plan
- [ ] `work/blueprint.md`: all 24 objectives, every named file opened and real, and every gap named honestly
- [ ] `scorer/` with passing tests, and `work/practice-answers.md` and `work/practice-scores.md` covering all 21 steps
- [ ] **Checked:** the scorer's result for one step matches your hand marking
- [ ] `work/practice-as-the-guide-asks.md` and `work/patterns.md`, written without AI, each pattern with a real step and file from your work
- [ ] `work/sitting-1.png` and `work/missed.md` (lessons and domains only, no questions)
- [ ] `work/baseline.md`, with your two weakest domains named and explained
- [ ] No sample exam question appears in any file you wrote or in any prompt
- [ ] `NOTES.md`: your sample exam score by domain, your two weakest domains, and how many hours the step took you
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-22-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)

## References

- Anthropic's [CCDV-F exam guide, version 1.1](https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946771/Claude_Certified_Developer_-_Foundations_Exam_Guide_Updated_Dec_7.pdf)
- The book's [Developer foundations exams](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/) and its [PCDV-F Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/)
- [The FDE 2027 Master Plan](https://agentfactory.panaversity.org/fde-2027-master-plan/)
- This bootcamp's [CCDV-F skills map](../docs/ccdv-f-skills-map.md)

---

← [Step 21: Capstone: A Complete MCP App for a Real Client](../step-21-capstone-mcp-app/) · [Roadmap](../README.md#roadmap) · [Step 23: Revise Your Weak Domains](../step-23-revise-weak-domains/) →
