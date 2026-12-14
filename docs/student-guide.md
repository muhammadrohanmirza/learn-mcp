# Build and Sell MCP Apps: Student Guide

This guide is for students who take the bootcamp [Build and Sell MCP Apps: The CCDV-F Bootcamp Part I](../README.md) in a class with an instructor. It explains how the bootcamp and the classes work, then lists all 15 classes: what you will be able to do, what you build, what happens in class and at home, and what to read before the next class. You learn by building: in every class you add something real to one remote MCP server for Stockroom, the bootcamp's client, deploy it, and prove it works in Claude and ChatGPT.

## Competence first; the certificate follows

> [!IMPORTANT]
> **This class's greatest achievement: preparation for the CCDV-F certification is a consequence of developing professional competence, rather than a substitute for it.**

Many developer courses teach you to get code out of an AI. This bootcamp teaches you to **direct, check and govern** the code an AI writes for you: plan before it builds, test what it built against what the server really returns, keep every company's data apart, and commit only what you have read. That is the skill clients pay a Forward Deployed Engineer for, and it is exactly what the exam's scenarios test.

The exam practice is still extensive. Every step ends with **scenario-based multiple-choice questions** in the CCDV-F 1.1 style (fifteen in each of steps 1 to 21, ten in each of steps 22 to 24), 345 in all, each with an explanation of why every wrong choice is wrong. Class 15 adds the book's Connector sample exam and the bootcamp's two full 70-question mocks. You prepare for the exam by building the server, and the questions show you whether you can explain what you built.

**Which exam?** This bootcamp prepares you for **PCDV-F Exam 3, the Connector Exam** (Panaversity), which covers chapters 12 to 20 of the book. Anthropic's **CCDV-F** also tests what [Part II](https://github.com/panaversity/learn-self-improving-workers) teaches, so book it after Part II. Class 15 explains both.

## Where you are heading: four levels

The 15 classes take you through the README's four completion levels, so you can show something useful long before the end. They are this bootcamp's own markers of progress, not extra certifications.

| Level | Reached after | What you can show |
| --- | --- | --- |
| 1. Foundation | Class 3 (steps 1 to 4) | A signed-in remote MCP server with companies and roles, working in Claude and ChatGPT |
| 2. Professional | Class 8 (steps 1 to 10) | A multi-tenant server with forced row-level security, cited search, MCP Apps widgets and skills |
| 3. Advanced | Class 14 (steps 1 to 21) | A tested, deployed, chargeable MCP app and a complete capstone for a client |
| 4. Exam ready | Class 15 (steps 1 to 24) | All of Advanced, plus a measured score in every exam domain and the readiness gate met. With an honest plan to meet the gate but not yet met, the steps pass and you have **finished exam prep**: you are exam ready on the day the gate is met |

**Track your own progress.** Copy this list into your Step 00 `NOTES.md` and tick each class when its steps are tagged and pushed. A ticked class is your own record: a level is reached only when its steps have passed.

```text
- [ ] Class 1: Get set up and ship your first MCP server
- [ ] Class 2: Tools the model calls correctly
- [ ] Class 3: Sign-in, companies and roles (defence)
      Level 1 reached: Foundation
- [ ] Class 4: A real business database
- [ ] Class 5: Production data and row-level security
- [ ] Class 6: Many companies, one server
- [ ] Class 7: Search by meaning that cites or abstains (defence)
- [ ] Class 8: Screens in the chat and skills from the server (defence)
      Level 2 reached: Professional
- [ ] Class 9: Per-user state and background imports
- [ ] Class 10: Durable jobs, Tasks and Events (defence)
- [ ] Class 11: Harden the server
- [ ] Class 12: Test, evaluate, observe and release (defence)
- [ ] Class 13: An intent-driven dashboard you can charge for
- [ ] Class 14: Capstone: a complete MCP app for a client (defence)
      Level 3 reached: Advanced
- [ ] Class 15: Get exam-ready
      Exam prep finished (steps 22 to 24 passed)
      Level 4 reached: Exam ready (readiness gate met)
```

## Start here

You don't need to read this whole guide now. Do these five things, and come back to the guide one class at a time.

1. **Before class 1:** work through the checklist in [What you need](#what-you-need): a laptop you can install developer tools on, the accounts, and a decision about Claude Pro. Without Pro, read [The free route, step by step](#the-free-route-step-by-step). Then try [Step 00's seven checks](../step-00-readiness-check) on your own: each has a short test, and the ones you pass need no reading.
2. **Read [How every class works](#how-every-class-works)**, the one page that explains the rhythm of every class.
3. **Find your next class** in the contents below and read only that class: what you will be able to do, what you build, and what happens in class and at home.
4. **Before each class, do its reading.** It is listed at the end of the class before it. If you are short of time, read the lesson marked **If you read only one** first.
5. **When you are stuck,** follow the steps in [If you get stuck or fall behind](#if-you-get-stuck-or-fall-behind): ask Claude in your thread, then your study buddy, then the instructor.

**Every class, in one line:** read at home, then in class plan the step with Claude, build it, check it in the MCP Inspector and in Claude, let a classmate try to break it, and commit and push before you leave. At home, finish the step, test it in ChatGPT, answer the practice questions without AI, and write your reflection in `NOTES.md`.

**Contents**

- [Part 1: The bootcamp and how classes work](#part-1-the-bootcamp-and-how-classes-work)
- [How every class works](#how-every-class-works)
- [Part 2: The 15 classes](#part-2-the-15-classes)
  - [Class 1: Get set up and ship your first MCP server](#class-1-get-set-up-and-ship-your-first-mcp-server)
  - [Class 2: Tools the model calls correctly](#class-2-tools-the-model-calls-correctly)
  - [Class 3: Sign-in, companies and roles](#class-3-sign-in-companies-and-roles)
  - [Class 4: A real business database](#class-4-a-real-business-database)
  - [Class 5: Production data and row-level security](#class-5-production-data-and-row-level-security)
  - [Class 6: Many companies, one server](#class-6-many-companies-one-server)
  - [Class 7: Search by meaning that cites or abstains](#class-7-search-by-meaning-that-cites-or-abstains)
  - [Class 8: Screens in the chat and skills from the server](#class-8-screens-in-the-chat-and-skills-from-the-server)
  - [Class 9: Per-user state and background imports](#class-9-per-user-state-and-background-imports)
  - [Class 10: Durable jobs, Tasks and Events](#class-10-durable-jobs-tasks-and-events)
  - [Class 11: Harden the server](#class-11-harden-the-server)
  - [Class 12: Test, evaluate, observe and release](#class-12-test-evaluate-observe-and-release)
  - [Class 13: An intent-driven dashboard you can charge for](#class-13-an-intent-driven-dashboard-you-can-charge-for)
  - [Class 14: Capstone: a complete MCP app for a client](#class-14-capstone-a-complete-mcp-app-for-a-client)
  - [Class 15: Get exam-ready](#class-15-get-exam-ready)
- [Part 3: Grading, help and rules](#part-3-grading-help-and-rules)
  - [Grading and submission](#grading-and-submission)
  - [If you get stuck or fall behind](#if-you-get-stuck-or-fall-behind)
  - [Rules](#rules)
  - [What you need](#what-you-need)

# Part 1: The bootcamp and how classes work

## The big idea: outcome as a service

Clients don't pay for software. They pay for work that is done, and done right. In a [short keynote](https://www.facebook.com/share/v/1FLUJtzSXp/) in December 2026, the innovation strategist Shawn Kanungo put it this way: "SaaS is dead," and "long live outcome as a service." It is one speaker's view, not proof, but it is the economic theme of *The AI Agent Factory* and of this bootcamp. The book's [outcome as a service](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/#outcome-as-a-service-the-theme-of-this-book) section makes the full case.

> **AI Workers are the means. Trusted outcomes are the value. Human accountability is the foundation.**

In this bootcamp you build the rails that outcomes run on: a headless MCP server that Claude and ChatGPT use for the user, with an MCP App screen only where a person needs to see or decide something. Stockroom sells sales questions answered and orders handled, not another tool to click through. Programming isn't over: Claude writes most of the code, and you specify it, shape its architecture and check it.

## What a bootcamp is

A bootcamp is a hands-on training program in which you learn a practical skill by doing real work, step by step, instead of listening to lectures. A course teaches you *about* a subject; a bootcamp makes you *able to do* it, and asks you to prove it with work you built.

This bootcamp, **Build and Sell MCP Apps**, teaches developers to build **remote MCP servers**: programs on the internet that give AI apps such as Claude and ChatGPT tools, data, screens and know-how, for many client companies at once. Here is how it works:

- **Steps, not lectures.** It has 25 steps: Step 00 (a readiness check), steps 1 to 21 (the build) and steps 22 to 24 (exam preparation). Each step is one folder in the bootcamp's GitHub repository, with what to read, what to build, the prompts to give Claude, practice questions and a submission checklist.
- **One server that grows.** Every step from 1 to 21 adds to the same server: it starts as one tool, becomes account notes, grows into each company's sales data on Neon, and ends as a dashboard that Stockroom charges for. Each step deploys as its own Worker, so earlier steps stay live while they are graded.
- **A client to work for.** Every step is a job for Stockroom, a made-up startup, and you are its Forward Deployed Engineer (FDE).
- **Your own copy.** You make your own copy of the bootcamp on GitHub, called a *fork*, and commit your code to it. There is no starter or solution code: you write every line with Claude. The fork becomes a portfolio you can show clients and employers.
- **A book beside it.** The bootcamp is the hands-on companion to chapters 12 to 20 of [The AI Agent Factory](https://agentfactory.panaversity.org/). The book explains; the bootcamp is where you build.
- **Proof, not attendance.** Each step is graded on the code you commit, the server you deployed and screenshots from both clients. You record short defences of your code at six milestones, build a capstone, and prepare for **PCDV-F** (Panaversity) and Anthropic's **CCDV-F**.

Why a bootcamp, and not just the book? Reading about MCP gives you the words, but not the skill of building a server a client can trust. You learn that only by building, breaking and fixing one.

## How you learn: Read, Build, Defend

This bootcamp is taught with the **Panaversity AI Learning Framework (PALF): Read, Build, Defend**:

- **Read** the book at home, before class, for understanding.
- **Build** the step in class and at home, in your own fork, for skill.
- **Defend** your work, through project defences, AI-free challenges and grading against a public rubric, for proof.

That is why the classes follow the steps, not the book's chapters. The reading moves home, and class time goes to building, where the instructor helps most. Come to class having read, or you will spend it catching up instead of building. [The Panaversity AI Learning Framework](ai-learning-framework.md) explains each stage for this bootcamp.

## Our philosophy: learn by doing

You can't learn to drive by reading about driving; you learn by driving. Building with AI is the same: the book gives you the concepts, but the skill of directing an AI to write a server, and judging whether what it wrote is right, comes only from doing it.

So this class is built on doing:

- **Every class ships something.** You add a real feature to your server in every class, deploy it and see it work in Claude. Nobody leaves with only notes.
- **The book prepares; the class builds.** The book's lessons are read at home. Class time goes to building, with the instructor beside you.
- **Checking is the skill we teach.** Claude can write code that looks right and say it works when it doesn't. The instructor's job in class is to teach you how to check it: read the plan before you approve it, call the server in the MCP Inspector, run the tests, and try to reach another company's data.
- **Mistakes are part of the lesson.** You plant bugs on purpose (step 6), build a bad version of your tools to watch the model pick wrong (step 2), break an architecture rule to see the check stop it (step 17), and diagnose faults on your own server without AI (step 23).
- **You make the decisions.** Claude proposes; you decide, and you must be able to explain why. Each milestone ends with a recorded defence of your own code.
- **Help fades as skill grows.** You first watch the instructor run the prompts, then run them yourself, then challenge and adapt them, and finish working from a brief on your own. The aim is a self-directed learner who can build the next server for a client without a bootcamp.

## Your client: Stockroom

Every class is work for one client, so every feature has a business reason. **Stockroom** is a made-up startup that sells AI-native back-office software to small distributors and retailers, and it has hired you as its Forward Deployed Engineer. Its customers are companies, each with its own staff and data, so everything you build serves many companies at once and keeps them apart.

Each step opens with **🏬 Stockroom's ask**: what the client needs from the step, and why. Read it first, because it is the reason behind every decision you make in the step.

**What you build for Stockroom, class by class:**

| Classes | The work for Stockroom |
| --- | --- |
| 1 to 3 | The first remote MCP server, account notes for sales reps with tools the model calls correctly, then sign-in, companies and roles |
| 4 to 7 | Each customer's sales data on Neon: a schema in third normal form, production tools with row-level security, the multi-tenant architecture, and search by meaning that cites its source or says it doesn't know |
| 8 | Screens in the chat (React widgets through MCP Apps) and know-how shipped as skills, one shared and one per company |
| 9 and 10 | Per-user drafts and rate limits, bulk imports in the background, a year-end report that waits for approval, standard MCP tasks and events |
| 11 and 12 | What the retailer's security team and Stockroom's go-live need: hardening, tests, evals, logs, an architecture check, staging, production and a rollback |
| 13 | The dashboard Stockroom sells: the model composes the right screen from approved parts, with plans and payments through Stripe in test mode |
| 14 | The capstone: Stockroom's next product, an inventory and purchasing app, built from a brief (or a client of your own) |
| 15 | Exam preparation. Stockroom will pay for one attempt, so it wants you to book only when your scores say you are ready |

**Multi-tenancy runs through everything.** From class 3 every user belongs to a company, and from class 6 every step keeps a cross-tenant test suite passing. Any way for one company to reach another's data fails a step outright, however good the rest is.

## How you work: your own fork, on your own computer

You work in your own copy of the bootcamp, on your own computer, with two apps side by side: **Claude Desktop**, where Claude writes and runs the code in a Claude project, and **GitHub Desktop**, where you read every change and keep it. Claude never commits or pushes; you do. Class 1 sets this up together, following [Step 00](../step-00-readiness-check) and the README's [How we work](../README.md#how-we-work-local-first-human-in-the-loop).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-fork-and-step-loop-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-fork-and-step-loop-light.png">
  <img src="../assets/class-fork-and-step-loop-light.png" alt="Set up once, in class 1: the bootcamp, your fork on GitHub, your folder on your computer, and a Claude project on that folder. Then, for every step: sync, copy the previous step and plan with Claude, build and check it in the MCP Inspector and the tests, deploy and test it in Claude and ChatGPT, read the diff and commit and push it yourself in GitHub Desktop, and tag the step." width="100%">
</picture>

The top row is set up once, in class 1. The bottom row repeats for every step, and the commit is always your own.

**Set up once:**

1. **Fork the bootcamp.** Signed in to GitHub, open [panaversity/learn-mcp](https://github.com/panaversity/learn-mcp), click **Fork**, keep your own account as the owner and the name `learn-mcp`, and click **Create fork**.
2. **Clone your fork to your computer.** In GitHub Desktop, choose **File → Clone Repository**, pick `<your-username>/learn-mcp` (yours, not panaversity's), and click **Clone**. If asked how you'll use the fork, choose **For my own purposes**.
3. **Create a Claude project on that folder.** In Claude Desktop, create a project, add your local `learn-mcp` folder (the repo root) and your GitHub fork, and write the project instructions: *Work in my local clone of learn-mcp. Read AGENTS.md first. Never commit or push: I review, commit and push in GitHub Desktop.*
4. **Add the bootcamp's skills to your Claude account,** because project threads don't load a repo's skills: install Anthropic's `mcp-server-dev` plugin under **Customize → Plugins**, or upload the skills under **Customize → Skills** ([Built-in skills](../README.md#built-in-skills)).
5. **Give Claude the least access it needs.** Let routine commands (`npm install`, `npm test`, `npm run dev`) run, and approve anything else yourself. Always refuse a `git push`, and any `cf deploy` or `cf workers secrets` command (or the older `wrangler deploy`) the step's prompt didn't ask for. Use Cloudflare, Neon and Stripe accounts made for the bootcamp.

**Then, for every step:**

1. **Sync.** On your fork's GitHub page click **Sync fork → Update branch**, then **Fetch origin** and **Pull origin** in GitHub Desktop.
2. **Start a new thread** for the step in your Claude project. From step 2, the first prompt copies the previous step's code into the new folder, with its own Worker name, KV namespace, D1 database, Neon branch and Hyperdrive config, as [Copying a step](../AGENTS.md#copying-a-step) says. Read Claude's plan before you let it start.
3. **Build it, prompt by prompt.** Paste the step's prompts in order, and read what Claude proposes before you approve it.
4. **Check it yourself.** Run the typecheck and the tests, call the server in the MCP Inspector, and from step 7 run the cross-tenant suite. Claude saying "it works" is not a check.
5. **Deploy and test in both clients.** Deploy as `learn-mcp-step-NN`, connect it in Claude and ChatGPT, and save `claude.png` and `chatgpt.png` in the step folder. Put the live `/mcp` URL at the top of `NOTES.md`.
6. **Read the diff, commit, tag and push.** In GitHub Desktop read every changed file, commit, then in **History** right-click the commit, choose **Create Tag…**, name it `step-NN-done`, and click **Push origin**.

Your work stays in your own fork. Never open a pull request to the bootcamp's repository; you submit through the form in [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work).

## How every class works

- **Read the book at home, before class.** The reading for each class is listed at the end of the class before it, under **Read before class N**. The links go to the steps' Learn first lessons in the book.
- **Class opens with a recall and a short concept talk.** The instructor asks what you remember from last class, then spends 10 to 15 minutes on the new words and big ideas, with a Stockroom example. If you didn't read, a few **book catch-up** slides give you the minimum, but they are not enough to build the step well: read before you come.
- **In class, you build.** You plan the step with Claude in your own thread, read the plan, build it, and check it in the MCP Inspector and in Claude. The instructor shows how to check: read the schema and the SQL yourself, call the server directly, plant a bug and see a test catch it, and act as another company.
- **Peer check: try to break a classmate's server.** You swap seats: call your classmate's deployed server in the Inspector, try a wrong input, try to reach another company's data, and read their diff. Tell them what you found before they commit.
- **The class works through a few practice questions together.** The instructor picks homework questions that students find hard and explains the deciding clue in each.
- **Every class ends with a check and a commit.** Before the class ends, check, commit and push the work done in class in GitHub Desktop where you can. If you need more time, agree a completion plan with your instructor. Each finished step is tagged `step-NN-done`.
- **The rest is done at home:** what the class didn't finish, the ChatGPT test and screenshots, the step's practice questions without AI, the reflection in `NOTES.md`, and the reading for the next class.
- **Help fades as your skill grows.** In classes 1 to 4 the instructor runs the first prompt of each step and reviews the plan with you on the projector. In classes 5 to 10 you run the prompts and the instructor reviews your plans. In classes 11 to 13 you challenge and adapt the prompts, and in classes 14 and 15 you work on your own, from a brief.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-rhythm-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-rhythm-light.png">
  <img src="../assets/class-rhythm-light.png" alt="One class: read the Learn first lessons at home; in class, plan the step with Claude, build it, check it in the MCP Inspector and in Claude, and let a classmate try to break it; the class ends with a check, a commit and a push, or an agreed completion plan; after class, finish the step, test it in ChatGPT, answer the practice questions without AI and write the reflection. The instructor's help fades: shown prompts in classes 1 to 4, your own runs in 5 to 10, adapted prompts in 11 to 13, on your own in 14 and 15." width="100%">
</picture>

**ChatGPT is required, and usually done at home.** Unlike the first bootcamp, working in ChatGPT is worth 2 of each step's 10 points, because client apps must work in both. Class time tests in Claude; you connect the same server in ChatGPT at home. For an extension a client doesn't support yet, record the support status in `NOTES.md` and show the fallback working.

**Work in each class.** The class length is left open, but the total work is not. These are the bootcamp's own estimates for a learner working with Claude Code, including the reading, in class and at home together. Nobody has measured them in class yet, so record your own hours in `NOTES.md`.

| Class | Steps | Total work |
| --- | --- | --- |
| 1 | 00, 01 | 5 to 7 hours |
| 2 | 02, 03 | 7 to 9 hours |
| 3 | 04 | 6 to 8 hours, plus the defence |
| 4 | 05 | 7 to 9 hours |
| 5 | 06 | 7 to 9 hours |
| 6 | 07 | 8 to 10 hours |
| 7 | 08 | 6 to 8 hours, plus the defence |
| 8 | 09, 10 | 10 to 12 hours, plus the defence |
| 9 | 11, 12 | 7 to 9 hours |
| 10 | 13, 14, 15 | 11 to 15 hours, plus the defence |
| 11 | 16 | 6 to 7 hours |
| 12 | 17, 18 | 10 to 13 hours, plus the defence |
| 13 | 19, 20 | 13 to 18 hours |
| 14 | 21 | 22 to 32 hours, plus the defence and a demo video |
| 15 | 22, 23, 24 | 28 to 34 hours, over at least two weeks |

Classes 14 and 15 carry the most work, and each takes more than a week. Class 1 has the most new tools to install; class 10 has the most new ideas.

**Classes are not weeks.** The 15 classes are units of work, not a timetable. A class can take one meeting or more, and your class can spread the bootcamp over as many weeks as it needs.

### Client role-plays and AI-free challenges

Two short activities run through the classes. Neither is graded; each leaves a short, honest note in your `NOTES.md`.

- **Client role-plays (classes 2, 4, 6, 8, 10 and 13, 10 minutes).** A Forward Deployed Engineer's first job is finding out what the client really needs, and real clients are rarely as clear as Stockroom's asks. Your buddy plays a client with a card from the instructor that you don't see; you ask questions until you know what they need, then swap roles with a different card. Afterwards your buddy tells you, without marks, whether you found the real need, asked open questions, held back technical answers, and said the need back to confirm it. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.
- **AI-free challenges (classes 3, 7, 8, 10, 12 and 14, 20 minutes).** At each milestone, with every AI app closed, you reason about your own server: trace a call, diagnose a failing test, read a failed run, investigate an incident, or size a change request. The point is to know you can still think when the coding agent is wrong or unavailable. Write one line in `NOTES.md` under **AI-free challenge**: what you found, and what you couldn't.

### The business-value sheet

An FDE sells the work, not the software, so in class 13 (for Stockroom's plans, in step 20's `NOTES.md`) and in the capstone (for your client, in `CLIENT.md`) you add one table that says what the product is worth to the client. The numbers below are illustrative, not measured: replace each with the client's own figure and mark it *measured*, *from the client* or *assumed*.

| Line | Example | Where it comes from |
| --- | --- | --- |
| People who use it | 10 | Who and how many, from the client |
| Hours saved per person per week | 3 | From watching the work, not guessed |
| Cost of an hour of their time | $20 | From the client |
| Value of time saved per month | $2,600 | 10 × 3 × $20 × 4.33 weeks |
| Running cost per month | $200 | Cloudflare, Neon, Workers AI, Stripe fees, your support time |
| Net value per month | $2,400 | Value minus running cost |

Two honest caveats belong under the table: time saved is not cash saved unless the client uses that time, and the running cost includes your own support time.

**In the capstone, add a customer adoption plan under it.** A product can pass every acceptance test and still go unused, so add five lines to `CLIENT.md`:

| Line | What you write |
| --- | --- |
| First users | Who uses it first, and why them |
| Onboarding | How they learn it: a 15-minute demo, a one-page guide |
| Success measure | The number from the value sheet the client will watch |
| Support | Who answers questions and fixes failures, and how fast |
| 30-day review | When you meet the client again, and what you will look at |

### Claude Pro, or the free route

The bootcamp is built for **Claude Pro or higher**, because Claude Code in a Claude project, working on your own folder, needs a paid plan. Everything else fits free plans: Cloudflare, Neon, GitHub, Stripe in test mode, and the free plans of claude.ai and ChatGPT for testing (check first that your ChatGPT plan can add a custom MCP server). Two small costs are optional: step 17's automated eval calls the Claude API, and step 23's guide gap costs a few cents. A custom domain in step 18 costs money but isn't required. The README's [What it costs](../README.md#what-it-costs) and [Costs and cleanup](costs-and-cleanup.md) list every service.

### The free route, step by step

If you can't pay for Claude Pro, you can still do every class for $0 of new spending. The first student to complete this bootcamp did exactly that, and wrote down how: **[The Quratulain Zero-Cost AI Workflow](quratulain-zero-cost-ai-workflow.md)**. Read it before class 1. In short:

1. **Use a free AI agent instead of Claude Code.** [OpenCode](https://opencode.ai/docs/) with its free models, or Codex on ChatGPT's free plan, working in your local clone. Set it to ask before running commands and editing files, and give it the same rule: never commit or push. You still fork, clone and use GitHub Desktop exactly as everyone else does.
2. **Never take the free model's word for it.** Free models make more mistakes and often say "done" when it isn't. Your proof is the typecheck, the tests, the MCP Inspector and the cross-tenant suite, never the model's report.
3. **Work in small pieces.** One tool, one widget or one migration per prompt, with a typecheck and a test after each. Keep `NOTES.md` current, because it is how you rebuild context in a new session.
4. **Test in the free plans of claude.ai and ChatGPT.** If your ChatGPT plan can't add a custom MCP server, don't buy one for this: during class, your instructor connects your server in the class's ChatGPT account, which only the instructor signs in to, and tests it with test data. Take `chatgpt.png` there and say so in `NOTES.md`. Claude's Free plan allows only one custom connector, so remove the previous step's connector before you add the next.
5. **Stay inside the free limits.** Delete a graded step's D1 database and Neon branch when you need room (10 of each), and use a stand-in embedder in CI so step 8's searches don't spend the Workers AI daily allowance.
6. **Write down what you couldn't do for free,** and the substitute you used, in that step's `NOTES.md`. Graders accept an honest substitute; they fail a pretend one.

**What you do differently in each class.** Classes not listed need nothing beyond the points above.

| Class | Paid or limited, beyond Claude Code | What you do on the free route |
| --- | --- | --- |
| 1 | Claude Code in a Claude project (Claude Pro or higher); a ChatGPT plan that can add a custom MCP server | Set up OpenCode (or Codex on ChatGPT's free plan) instead of the Claude project, as the Quratulain Zero-Cost AI Workflow describes, and test in the free plans of claude.ai and ChatGPT. |
| 2 | Workers KV is on Cloudflare's free plan | Your free agent and the free plans of claude.ai and ChatGPT. On free claude.ai, remove step 01's connector before you add step 02's. |
| 3 | D1 is on Cloudflare's free plan (10 databases per account; delete a graded step's database when you need room). The optional single sign-on needs a free test identity provider, such as an Okta developer account | This is the hardest step for free models; split it into the four parts the Quratulain Zero-Cost AI Workflow names, and finish each before the next. |
| 4 | Neon's Free plan (10 branches per project: delete a graded step's branch when you need room) and D1 on Cloudflare's free plan | Draw the ER diagram in `NOTES.md` before any SQL, and check every key the free model writes. |
| 5 | Neon's Free plan and Hyperdrive on Cloudflare's free plan | Plant and remove the three bugs exactly as the step says, and write the proof in `NOTES.md`; it is the evidence that your free model's code is safe. |
| 6 | A second Neon database for the dedicated company fits Neon's Free plan | Test that company A's tools against company B's data return the same "not found" as a missing row. |
| 7 | Workers AI's daily free allowance covers small documents | Run the question set in CI with a deterministic stand-in embedder, and save the free allowance for real runs. |
| 8 | Nothing | One prompt per widget, with the host theme through CSS variables and no external requests; test skills in the MCP Inspector (`skills/list`, `skills/get`) where a client doesn't support the extension yet. |
| 9 | Durable Objects and Queues are included in Cloudflare's free plan | Prove idempotency with a test that delivers the same batch twice. |
| 10 | Workflows are included in Cloudflare's free plan, and a waiting run uses no CPU. Tasks is generally available in Claude for Pro and higher plans; check the client support matrix for ChatGPT, and for Events in both | Test task and event delivery in the MCP Inspector where your client doesn't support the extension, and the fallback tools in both clients. |
| 11 | Nothing | Keep the sealed confirmation in every later step, because a free model refactoring may "simplify" it away. |
| 12 | The automated eval calls the Claude API, which costs a little per run. A custom domain must be bought from a registrar | With no API credits, run all 30 eval prompts by hand in both clients, record first-pass and final results, still write the `npm run evals` script, and give the reason in `NOTES.md`. The checklist doesn't require a custom domain, so you may keep the `workers.dev` URL and say so in `NOTES.md`. |
| 13 | Stripe in test mode is free; never use live keys. You don't have to submit to the directories | Prove the usage limit with a local test of concurrent calls (for example 20 calls at once against a limit of 10). |
| 14 | Whatever your chosen extras need (most fit the free plans) | Name every paid feature you leave out and its free substitute in `NOTES.md`, as Quratulain did when she replaced a live broker connection with a CSV import. |
| 15 | Step 23's guide gap calls the Claude API (a few cents) | Build the scorer and run the drills with your free agent; write the guide gap's code, mark it *not run*, and explain from the docs what the output would show. |

**What it costs you.** Time, not points. Quratulain's own estimate is 30 to 40 percent more rounds on the hard steps. Every step is graded the same way on the free route, and every step can still score 10 of 10.

## Exam-style practice: scenario-based MCQs

The exams this bootcamp prepares for are 70 multiple-choice questions in 120 minutes: about 1 minute 43 seconds a question. Almost every question is a **scenario**: a short situation from building or running a server, a question about it, and four choices with one right answer. Every wrong choice sounds reasonable, so the skill being tested is judgment: picking the best answer for that situation, not recalling a definition.

An example, from Step 02's practice questions:

> A notes server has a `delete_note` tool. Claude shows no confirmation before calling it, and a user deletes the wrong note. The tool works as written. Which change helps the host protect users from this mistake? *Choose one.*
>
> - **A.** Rename the tool to `remove_note`, because hosts look for the word "delete" to decide what to block
> - **B.** Set the annotations `destructiveHint: true` and `readOnlyHint: false`, so the host can ask before calling it
> - **C.** Add a sentence to the description asking the model to be careful before it deletes anything
> - **D.** Return the deleted note's full text in the result, so the user can see afterwards what was removed

<details>
<summary>Answer</summary>

**B**. Annotations tell the host about side effects, and hosts use them for confirmation prompts. (A) relies on a word match that hosts don't use, (C) is a request the model may ignore, and (D) shows the damage only after it's done. *Domain 8, Tools and MCP (8.1 Tool Design and Response Shaping). Read:* [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/)

</details>

The Connector Exam spreads its 70 questions over the CCDV-F 1.1 guide's eight domains:

| Domain | Questions |
| --- | --- |
| 1. Agents and Workflows | 2 |
| 2. Applications and Integration | 16 |
| 3. Claude Code | 9 |
| 4. Eval, Testing, and Debugging | 10 |
| 5. Model Selection and Optimization | 2 |
| 6. Prompt and Context Engineering | 5 |
| 7. Security and Safety | 13 |
| 8. Tools and MCP | 13 |

**Every step has practice questions: do them at home.** Steps 1 to 21 each end with fifteen scenario questions in this style, and steps 22 to 24 with ten, 345 in all. After finishing a step's build, answer them all on your own, without AI, in about two minutes each. Then open the answers at the end of the section. Each answer says why every wrong choice is wrong, which domain and objective it tests, and which book lesson to re-read for a miss. The practice questions aren't graded, but class 15's scorer reads your answers, so keep them in each step's `NOTES.md`.

**In class,** the instructor works through a few of the harder homework questions with the class, and you argue them out in pairs before the answer is shown. The timed sittings come later: an optional first look at the book's Connector sample exam after class 8, then in class 15 the sample exam's readiness gate and the bootcamp's two 70-question mocks, Mock A and Mock B.

**One rule:** never paste a sample exam or mock question into an AI chat. The point is to find out what you know.

# Part 2: The 15 classes

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-milestones-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-milestones-light.png">
  <img src="../assets/class-milestones-light.png" alt="The 15 classes in seven milestones: classes 1 to 3, 4 to 7, 8, 9 and 10, 11 and 12, 13 and 14, then 15. Classes 3, 7, 8, 10, 12 and 14 end with a project defence. Class 15 is exam preparation, over at least two weeks." width="100%">
</picture>

Every class uses Claude Pro (Claude Code in your project), or the free route. A defence mark means the class ends a milestone, and its last step needs a recorded defence.

## Milestone 1: A remote MCP server

### Class 1: Get set up and ship your first MCP server

**Bootcamp:** [Step 00: Are You Ready? Readiness Check](../step-00-readiness-check) and [Step 01: Hello World: A Minimal Remote MCP Server on Cloudflare](../step-01-hello-world)

**New words:** **fork, clone, commit, push, tag, sync**, the GitHub words in the table below; **Claude project**, a space in the Claude app that keeps one piece of work together: your local folder, your GitHub fork, its instructions and its threads; **thread**, one conversation inside the project; you start one for each step; **remote MCP server**, a program on the internet, reached by a URL, that offers tools to AI apps such as Claude and ChatGPT; **Worker**, a small program that runs on Cloudflare's network; each step deploys its own, named `learn-mcp-step-NN`; **MCP Inspector**, a free tool that calls your server directly and shows exactly what it returns; **stateless**, the server keeps nothing in memory between requests, so any copy can answer the next call.

**By the end of this class, you can:**

- install and sign in to every tool the bootcamp uses, and set up your fork, your local clone and a Claude project whose instructions say Claude never commits or pushes
- build a two-tool MCP server in TypeScript with Claude, check it in the MCP Inspector, and deploy it to Cloudflare Workers
- connect it to Claude and ChatGPT, then read the diff, commit, tag and push it yourself in GitHub Desktop

**Deliverables:** Node.js 24, Git, GitHub Desktop and Claude Desktop installed, and accounts at GitHub, Claude, Cloudflare, Neon and ChatGPT; your fork cloned with GitHub Desktop; a Claude project on that folder with the rule *never commit or push*, and the bootcamp's skills added to your Claude account; `step-00-readiness-check/NOTES.md` with your tool versions and the seven check results, tagged `step-00-done`; `step-01-hello-world/` with the `greet` and `get_time` tools, deployed as `learn-mcp-step-01`, with `claude.png`, `chatgpt.png` and a `NOTES.md` that starts with the live `/mcp` URL, tagged `step-01-done`; the submission form filled in once.

**Description:** The class starts with the tools everything else runs on. You install them, create the accounts, fork the bootcamp, clone your fork with GitHub Desktop, and create the Claude project that every later step works in, with the rule that Claude never commits or pushes. A short prompt then asks Claude to check your setup and the skills it can use. In the second half you build Stockroom's first ask: the smallest useful remote MCP server, two tools in TypeScript, checked in the MCP Inspector, deployed to Cloudflare and connected to Claude. The checking you learn: the Inspector shows what your server really returns, whatever Claude says it does, and nothing reaches GitHub until you have read the diff.

**In class:** Part A: the installs and accounts, the fork and clone, the Claude project and the skills (Step 00, instructions 1 and 2), and a first commit of `NOTES.md`. Part B: step 01 instructions 1 to 6 (plan, scaffold, the two tools, the Inspector, the stateless test, the deploy) and connecting the server in Claude (instruction 7). This is the heaviest class for setup, and it may be split over two meetings.

**GitHub basics, one word at a time.** If any of these words is new, you learn it by doing it on your own fork:

| Word | What it means | When you do it in class 1 |
| --- | --- | --- |
| Repository (repo) | A project's folder of files, with the full history of every change | You open the bootcamp's repository on GitHub |
| Fork | Your own copy of someone else's repository, on GitHub | You click **Fork** |
| Clone | A copy of your fork on your own computer, linked to GitHub | You clone it in GitHub Desktop |
| Diff | What changed in a file, line by line | You read Claude's first files in GitHub Desktop |
| Commit | Keeping a checked set of changes, with a short summary | You commit `NOTES.md`, then step 01 |
| Push | Sending your commits to your fork on GitHub | You push and see the commit on GitHub |
| Tag | A name on one commit, such as `step-01-done`, that marks a finished step | You tag step 00 and step 01 |
| Sync | Bringing the bootcamp's latest version into your fork, then your computer | You see the **Sync fork** button, used before every step |

**Common setup problems.** If something goes wrong, look here first:

| What you see | Likely cause | Fix |
| --- | --- | --- |
| Push fails with a permission error | You cloned `panaversity/learn-mcp`, not your fork | Clone again, choosing `<your-username>/learn-mcp` |
| The MCP Inspector won't start | Node is older than 24.22.1 | Install the current Node 24 LTS, then reopen the terminal |
| Claude can't see the folder | The folder isn't added to the project, or you added a step folder | Add the repo root `learn-mcp` to the project |
| `/build-mcp-server` isn't listed when you type `/` | The skills aren't on your Claude account | Install the `mcp-server-dev` plugin or upload the skills ([Built-in skills](../README.md#built-in-skills)) |
| Claude suggests `McpAgent` or `@modelcontextprotocol/sdk` | Older tutorials in its training | Follow the step: `createMcpHandler` and SDK v2. Where a skill and a step disagree, follow the step |
| `cf deploy` asks you to sign in | `cf` isn't signed in to Cloudflare (it doesn't reuse a Wrangler login) | Ask Claude to run `npx cf auth login`, then approve it in your browser ([Let Claude Run the Cloudflare CLI](cloudflare-cli-with-your-agent.md)) |
| Claude can't add the connector | The Free plan already has one custom connector | Remove the old connector first, or use a paid plan |
| Push is rejected because the fork is behind | The bootcamp was updated since you cloned | **Sync fork** on GitHub, then **Fetch origin** and **Pull origin**, then push |

**At home:** Step 00's seven checks, each with its own short test, and the reading for any you don't pass; the results in `NOTES.md`, tagged `step-00-done`. Connect step 01 in ChatGPT, take both screenshots, commit, tag `step-01-done` and push, and fill in the submission form once. Then the fifteen practice questions, the reflection lines and the reading for class 2.

**Claude plan:** Claude Pro or higher, for Claude Code in a Claude project. Free accounts at Cloudflare and Neon (Neon is first used in class 4). Check that your ChatGPT plan can add a custom MCP server. **Free route:** set up OpenCode (or Codex on ChatGPT's free plan) instead of the Claude project, as the Quratulain Zero-Cost AI Workflow describes, and test in the free plans of claude.ai and ChatGPT.

**Read before class 2** (at home; class 2 opens with a recall, and its book catch-up slides are only a minimum):

- Step 02: Designing Good Tools: [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/); [17.3 What should a tool say when it fails?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/errors-that-say-what-to-do-next/); [14.5 What a schema holds, and what it lets through](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/schema-rules/); [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/); [17.7 What if a record tells the AI what to do?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/untrusted-output/)
- Step 03: Resources and Prompts: The Other Two MCP Primitives: [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/); [Field guide F8, The protocol in detail](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f8-the-protocol-in-detail); [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/); [20.11 How does a skill travel with the connector?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/skills-that-travel-with-the-server/)

**If you read only one:** [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/), because class 2 is about writing tools the model chooses correctly, and this lesson shows that a tool's description is a prompt.

### Class 2: Tools the model calls correctly

**Bootcamp:** [Step 02: Designing Good Tools](../step-02-tool-design) and [Step 03: Resources and Prompts: The Other Two MCP Primitives](../step-03-resources-and-prompts)

**New words:** **tool description**, the text the model reads to decide whether to call a tool, so it is written as a prompt; **input schema**, the Zod 4 rules for a tool's input: required fields, enums and length limits; **structured output**, a typed result returned beside a short text summary; **annotations**, hints such as `readOnlyHint` and `destructiveHint` that tell the AI app which tools are safe; **Workers KV**, Cloudflare's key-value store, which holds the notes in steps 2 to 4; **resource**, data with a fixed address, such as `note://{id}`, that the AI app can read and attach; **prompt**, a ready-made message template that a person picks, often from a slash menu.

**By the end of this class, you can:**

- design tools with clear names, descriptions written for the model, tight Zod schemas, structured output, correct annotations and errors that say what to do next
- show, with a badly designed and a well-designed version of the same tools, how the design changes which tool the model picks
- publish data as resources and one prompt, and explain when a feature should be a tool, a resource or a prompt

**Deliverables:** `step-02-tool-design/`: the notes toolset (`list_notes`, `get_note`, `create_note`, `delete_note`) in its own KV namespace, with structured output, annotations and recoverable errors, the bad-versus-good comparison in `NOTES.md`, deployed, with both screenshots; `step-03-resources-and-prompts/`: each note as a `note://{id}` resource and the `summarize_notes` prompt, your tool, resource or prompt decisions in `NOTES.md`, deployed, with both screenshots (or a note on how ChatGPT shows resources and prompts today). Both tagged and pushed.

**Description:** Stockroom's first feature is account notes for sales reps, and a wrong tool call in front of a customer's staff costs trust. You copy step 1 as the bootcamp's copying rules say, build the notes toolset in Workers KV, and add structured output, annotations and useful errors. Then you build a deliberately bad version of the same tools and watch the model pick the wrong one. In step 03 the same notes become resources and a prompt. The checking you learn: read every schema and description yourself, and judge a tool by what the model actually calls in Claude and ChatGPT, not by what the code looks like.

**In class:** Step 02 instructions 1 to 6 (copy, review, the toolset, structured output and annotations, errors, the bad-versus-good comparison), and instruction 7's tool-selection test in Claude. Step 03 instructions 1 and 2 (copy and plan).

**Client role-play (10 minutes):** your buddy plays a sales manager at one of Stockroom's customers; ask questions until you know what they need from the notes tools, then compare it with what you built.

**At home:** Step 02's ChatGPT test, screenshots, tag and push; the rest of step 03 (resources, the prompt, the tool, resource or prompt decision, deploy and test in both clients); the practice questions for both steps; the reading for class 3.

**Claude plan:** Claude Pro (Claude Code). Workers KV is on Cloudflare's free plan. **Free route:** your free agent and the free plans of claude.ai and ChatGPT. On free claude.ai, remove step 01's connector before you add step 02's.

**Read before class 3** (at home; class 3 opens with a recall, and its book catch-up slides are only a minimum):

- Step 04: Adding Authorization with Better Auth and D1: [18.1 Who is calling?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-calling/); [18.2 How does signing in become a token?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/sign-in-in-one-picture/); [18.3 Where does the app send you to sign in?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/finding-the-door/); [18.7 What may each person do?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/permission-per-tool/); [18.9 How does one connector serve many companies?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-a-tenant-is/); [Field guide F3, Better Auth from zero](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/field-guide-securing-connectors/#f3-better-auth-from-zero); [20.13 How does a company decide which employees connect?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/employees-through-their-company/)

**If you read only one:** [18.2 How does signing in become a token?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/sign-in-in-one-picture/), because class 3 wires sign-in into the server, and this lesson shows the whole OAuth flow in one picture.

### Class 3: Sign-in, companies and roles

**Bootcamp:** [Step 04: Adding Authorization with Better Auth and D1](../step-04-auth)

**New words:** **OAuth 2.1**, the sign-in standard MCP uses: the AI app sends the person to sign in and gets a token for your server; **token**, proof of who is calling, checked on every request; **Better Auth**, the open-source auth library the bootcamp uses, chosen for its single sign-on plugin; **Cloudflare D1**, Cloudflare's SQL database, used only for sign-in data; **tenant**, a customer company; every user belongs to one, with a role (`member` or `admin`); **single sign-on (SSO)**, signing in with an account the company already has, such as Okta or Microsoft Entra; **project defence**, a recorded walkthrough of your own code at the end of a milestone.

**By the end of this class, you can:**

- protect the server with OAuth sign-in through Better Auth, with users and sessions in D1
- give every user a company and a role, and build every note key from the company and user in the verified token, never from tool input
- sign in from Claude and ChatGPT, run a security review, and defend one tool and one tenant-isolation decision in your own words

**Deliverables:** `step-04-auth/`: Better Auth with its own D1 database, the `/mcp` endpoint behind sign-in, notes keyed `org:<orgId>:user:<userId>:note:<noteId>`, the admin-only `list_company_members` tool, the security review in `NOTES.md`, deployed, with screenshots of signing in and using the notes in both clients; the milestone 1 defence recorded and linked in `NOTES.md`; tagged and pushed.

**Description:** Stockroom sells to companies, so their staff must sign in and see only their own notes, and admins need more rights than members. You add Better Auth with D1, protect the MCP endpoint, give every user a company and a role, and make the notes per user and per company. A security review follows. This class ends milestone 1, so it closes with a rehearsal of the project defence. The checking you learn: sign in as two different people and prove that neither sees the other's notes, and find where the company comes from in the code.

**In class:** Instructions 1 to 6 (copy, plan, the D1 database, Better Auth, protecting `/mcp`, per-user notes), then instruction 7 as far as signing in from Claude on the deployed server. The last part of the class is a defence rehearsal in pairs.

**AI-free challenge (20 minutes, every AI app closed):** On paper, trace one tool call on your own server: from the request's token, through the user and company, to the KV key it reads.

**At home:** Signing in from ChatGPT on the deployed server; the security review (instruction 8); the optional single sign-on (instruction 9); a second AI's review of the step; recording the defence; screenshots, tag and push; practice questions; the reading for class 4.

**Claude plan:** Claude Pro (Claude Code). D1 is on Cloudflare's free plan (10 databases per account; delete a graded step's database when you need room). The optional single sign-on needs a free test identity provider, such as an Okta developer account. **Free route:** this is the hardest step for free models; split it into the four parts the Quratulain Zero-Cost AI Workflow names, and finish each before the next.

**Read before class 4** (at home; class 4 opens with a recall, and its book catch-up slides are only a minimum):

- Step 05: Relational Databases and Normal Forms with Neon: [19.1 Why move the data out of the code?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/why-a-database-now/); [19.2 What are tables, rows and keys?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/tables-rows-and-keys-from-zero/); [19.3 How do you read SQL an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/reading-sql/); [19.5 Where does each fact belong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/third-normal-form-in-detail/); [Field guide F5, The SQL in detail](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f5-the-sql-in-detail); [Field guide F1, Postgres from zero](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f1-postgres-from-zero); [F2, Neon from zero](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f2-neon-from-zero); [19.6 How do you change tables that are in use?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/); [18.8 How do you read the sign-in server's records?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/tables-rows-and-relationships/)

**If you read only one:** [19.5 Where does each fact belong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/third-normal-form-in-detail/), because class 4 takes a messy spreadsheet to third normal form, and this lesson is the reasoning you will explain in your walkthrough.

## Milestone 2: Multi-tenant business data and retrieval

### Class 4: A real business database

**Bootcamp:** [Step 05: Relational Databases and Normal Forms with Neon](../step-05-relational-databases)

**New words:** **primary key and foreign key**, the column that names each row, and a column that points to a row in another table; **1NF, 2NF and 3NF**, the first three normal forms: one value per cell, every column about the whole key, and nothing about anything but the key; **migration**, a committed file that changes the database's tables, run the same way on every branch; **Neon branch**, a copy of a Neon database; from step 5 each step gets its own, named `step-NN`; **fixed SQL behind tools**, the model picks a named question; it never writes or sends SQL itself; **ER diagram**, a drawing of the tables and how their keys connect.

**By the end of this class, you can:**

- connect the server to Neon Postgres and change its tables only through committed migrations
- take a flat sales spreadsheet through 1NF, 2NF and 3NF, explain each move in your own words, and draw the ER diagram
- expose read-only tools whose fixed, parameterized SQL is scoped to the signed-in user's company

**Deliverables:** `step-05-relational-databases/`: a Neon project with a `step-05` branch, a new D1 sign-in database, migrations from `staging.flat_sales` to `customers`, `categories`, `products`, `orders` and `order_items`, each row carrying `org_id`; the read-only tools `describe_schema`, `answer_business_question` and `compare_designs`; the 1NF, 2NF and 3NF walkthrough and the ER diagram in `NOTES.md`; deployed, with both screenshots; tagged and pushed.

**Description:** Stockroom's customers want to ask about their sales, and their history arrives as a messy spreadsheet. You make the Neon branches yourself, connect the server, load the flat spreadsheet, and normalize it step by step to third normal form, writing down why each table exists. Then three read-only tools let Claude and ChatGPT describe the design, answer ten named business questions and show the anomalies the flat design causes. The checking you learn: run every migration on a fresh branch, and check every foreign key and every `org_id` yourself.

**In class:** Instructions 1 to 5 (copy, the Neon branches and the plan, the connection, loading the flat spreadsheet, the three normal forms). Each pair first sketches the normal forms on paper, before Claude writes any SQL.

**Client role-play (10 minutes):** your buddy plays the owner of one of Stockroom's customers; find the three business questions the database must answer before you approve Claude's schema.

**At home:** The read-only tools (instruction 6), deploy and test in both clients (instruction 7), the walkthrough and ER diagram in `NOTES.md`, screenshots, tag and push; practice questions; the reading for class 5.

**Claude plan:** Claude Pro (Claude Code). Neon's Free plan (10 branches per project: delete a graded step's branch when you need room) and D1 on Cloudflare's free plan. **Free route:** draw the ER diagram in `NOTES.md` before any SQL, and check every key the free model writes.

**Read before class 5** (at home; class 5 opens with a recall, and its book catch-up slides are only a minimum):

- Step 06: Production Data Tools on Neon: Hyperdrive, Writes and Row-Level Security: [19.17 What if the database is slow or asleep?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/a-database-behind-a-stateless-server/); [19.8 What if a query forgets its company filter?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/row-level-security/); [19.9 What if the last call's company is still set?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/one-company-per-transaction/); [Field guide F3, Hyperdrive from zero](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f3-hyperdrive-from-zero); [19.10 What can still leak when the rows are safe?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/where-the-guarantee-stops/); [19.12 How do you prove the data stays apart?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/proving-the-data-stays-apart/)

**If you read only one:** [19.8 What if a query forgets its company filter?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/row-level-security/), because class 5 makes the database itself keep companies apart, and this lesson explains forced row-level security.

### Class 5: Production data and row-level security

**Bootcamp:** [Step 06: Production Data Tools on Neon: Hyperdrive, Writes and Row-Level Security](../step-06-neon-production)

**New words:** **Hyperdrive**, Cloudflare's connection pooler between short-lived Workers and Postgres; **least-privilege role**, a database role with only the rights the server needs, and never `BYPASSRLS`; **transaction**, a group of writes that succeed or fail together; **row-level security**, policies in Postgres that decide which rows a query can see or write; **`FORCE`, `USING` and `WITH CHECK`**, forcing the policies on the table's owner too, and checking rows read and rows written; **`set_config(..., true)`**, setting the company for one transaction only, so a pooled connection never carries it over; **data matrix**, a test that acts as one company against every table and tool.

**By the end of this class, you can:**

- reach Neon through Hyperdrive as a least-privilege role, with list tools that page and summarize so results fit the model's context
- write a validated, transactional `create_order` tool scoped to the signed-in user
- force row-level security on every business table, set the company once per transaction, and prove with planted bugs which check catches which mistake

**Deliverables:** `step-06-neon-production/`: a `step-06` Neon branch, a Hyperdrive config and a connector role without `BYPASSRLS`; `list_orders` with cursor pagination, `get_sales_summary` and `create_order`; forced row-level security on every business table through one `forTenant` helper; the data matrix and the query check, with the three planted bugs and which check caught each in `NOTES.md`; deployed, with both screenshots; tagged and pushed.

**Description:** Stockroom's first paying customers will page through thousands of orders and record new ones, and must never see another customer's rows, even if one of your queries has a bug. You move the connection to Hyperdrive and a least-privilege role, build list and summary tools that fit the model's context, and a write tool that runs in a transaction. Then row-level security puts the rule in the database itself. The checking you learn: plant a bug on purpose and confirm a test catches it; a test that has never failed has proved nothing.

**In class:** Instructions 1 to 5 (copy, plan, Hyperdrive and the role, the list and summary tools, the write tool), then instruction 6 started together: read the policy SQL Claude proposes, line by line, before you approve it.

**At home:** The rest of instruction 6 (the gaps from lesson 19.10, the data matrix, the three planted bugs and the query check), then deploy and test (instruction 7), screenshots, tag and push; practice questions; the reading for class 6.

**Claude plan:** Claude Pro (Claude Code). Neon's Free plan and Hyperdrive on Cloudflare's free plan. **Free route:** plant and remove the three bugs exactly as the step says, and write the proof in `NOTES.md`; it is the evidence that your free model's code is safe.

**Read before class 6** (at home; class 6 opens with a recall, and its book catch-up slides are only a minimum):

- Step 07: Multi-Tenant MCP Servers and Databases: [18.9 How does one connector serve many companies?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-a-tenant-is/); [18.10 Which company is this request for?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/where-the-tenant-comes-from/); [18.12 What can still leak after the token is checked?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-else-carries-the-company/); [18.14 How does a company come in, change and leave?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-companys-life/); [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/); [19.9 What if the last call's company is still set?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/one-company-per-transaction/); [19.11 How does each company keep its own rules and data?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/each-companys-own-rules-and-data/); [19.12 How do you prove the data stays apart?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/proving-the-data-stays-apart/); [Field guide F9, The multi-tenant sign-in checklist](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/field-guide-securing-connectors/#f9-the-multi-tenant-sign-in-checklist); [F7, The multi-tenant data checklist](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f7-the-multi-tenant-data-checklist); [18.13 How do you prove companies stay apart?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/proving-the-sign-in-keeps-companies-apart/); [19.10 What can still leak when the rows are safe?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/where-the-guarantee-stops/)

**If you read only one:** [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/), because class 6 starts with choosing an isolation model, and this lesson compares the three.

### Class 6: Many companies, one server

**Bootcamp:** [Step 07: Multi-Tenant MCP Servers and Databases](../step-07-multi-tenancy)

**New words:** **isolation model**, how companies' data is kept apart: shared tables, a schema each, or a database each; **tenant context**, the company, user, role and tier, resolved once per request from the token; **tenant router**, the code that sends shared-tier companies to the shared database and an enterprise company to its own; **tenant-scoped key**, a key that starts with the company, such as `org:<orgId>:...`; **tenant envelope**, the company, user and request ID that every queue message, Workflow run, task and event will carry; **cross-tenant test**, a test that acts as one company and proves it can't reach another's data.

**By the end of this class, you can:**

- compare the three isolation models and record a decision for Stockroom's customers in `TENANCY.md`
- resolve one tenant context per request, route shared and dedicated companies, and re-check membership and role on every call
- prove isolation with a cross-tenant suite for a shared-tier and a dedicated-tier company

**Deliverables:** `step-07-multi-tenancy/`: `TENANCY.md` with the comparison, the decision and the test results; a `tenant` module with `tenantKey()`, `tenantObjectName()` and the `TenantEnvelope` type; a tenant router with a new Hyperdrive config for the shared branch and one for the dedicated company; company settings and members; the cross-tenant suite passing; no tool that accepts a company or user ID; deployed, with screenshots of two users in different companies; tagged and pushed.

**Description:** Stockroom is signing many small distributors on a shared plan and one large retailer that insists on its own database. You write the tenancy decision record first, then make the tenant context the architecture of the server: resolved once per request, checked against the database every time, and carried by helpers that every later step reuses. A dedicated Neon database for the enterprise company sits behind a tenant router. The checking you learn: a cross-tenant suite that acts as each company against every tool, so a leak fails the build, not the client.

**In class:** Instructions 1 to 4 (copy, the decision record, one tenant context per request, the tenant router). The decision record is written and argued in pairs before Claude writes any code.

**Client role-play (10 minutes):** your buddy plays the IT lead of the large retailer that wants its own database; explain the cost and the trade-off of a dedicated database, agree what they really need, and record it in TENANCY.md.

**At home:** Company settings and members (instruction 5), the optional per-company single sign-on (6), the cross-tenant suite (7), deploy and test (8), screenshots, tag and push; practice questions; the reading for class 7.

**Claude plan:** Claude Pro (Claude Code). A second Neon database for the dedicated company fits Neon's Free plan. **Free route:** test that company A's tools against company B's data return the same "not found" as a missing row.

**Read before class 7** (at home; class 7 opens with a recall, and its book catch-up slides are only a minimum):

- Step 08: Search by Meaning with pgvector: Answers That Cite or Abstain: [19.13 How does a search find a rule by its meaning?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/retrieval-from-zero/); [19.14 Where does a search by meaning go wrong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/embeddings-and-pgvector-in-depth/); [19.15 What if the policies do not answer the question?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/answers-that-cite-or-abstain/); [19.16 How do you know the search still works?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/measuring-retrieval/); [Field guide F4, Embeddings and vectors from zero](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f4-embeddings-and-vectors-from-zero); [19.8 What if a query forgets its company filter?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/row-level-security/); [19.9 What if the last call's company is still set?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/one-company-per-transaction/)

**If you read only one:** [19.15 What if the policies do not answer the question?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/answers-that-cite-or-abstain/), because class 7 builds search that cites its source or says it doesn't know, and this lesson explains why abstaining is a feature.

### Class 7: Search by meaning that cites or abstains

**Bootcamp:** [Step 08: Search by Meaning with pgvector: Answers That Cite or Abstain](../step-08-semantic-search-pgvector)

**New words:** **embedding**, a list of numbers that stands for a passage's meaning; `bge-m3` on Workers AI makes 1,024 of them; **pgvector**, the Postgres add-on that stores embeddings and finds the closest ones; **passage**, a short piece of a document, with its document name and line; **cosine distance**, how far apart two meanings are; smaller is closer; **threshold and abstain**, below a chosen closeness, the search returns no answer instead of a weak one; **question set**, fixed questions with known answers that measure retrieval in CI.

**By the end of this class, you can:**

- store passages and embeddings in the same Neon tables, under the same row-level security, as the rest of the business data
- build a search tool that cites document and line, or abstains when nothing is close enough
- measure retrieval with a question set in CI, choose a threshold from the results, and defend one tenant-isolation decision

**Deliverables:** `step-08-semantic-search-pgvector/`: a migration that enables pgvector and adds `policy_documents` and `policy_passages` under forced row-level security; two companies' sales policies loaded by `npm run embed`; `search_sales_policy` with citations or `abstained: true`; an admin tool to add documents; `evals/retrieval.json` running in CI, with found-in-the-top-three, abstentions and your threshold in `NOTES.md`; a test that one company's search never returns another's passage; deployed, with both screenshots; the milestone 2 defence; tagged and pushed.

**Description:** Stockroom's customers ask questions their tables can't answer: discount rules, returns, credit terms. You add pgvector to the same Neon database, embed two companies' policies with `bge-m3`, and build a search that cites the document and line or says it doesn't know. A fixed question set then measures retrieval on every change. This class ends milestone 2, so it closes with a defence rehearsal. The checking you learn: a search is measured, not admired; pick the threshold from the question set's numbers and prove one company's search never returns another's policy.

**In class:** Instructions 1 to 5 (copy, plan, pgvector and the passages, embedding the documents, search that cites or abstains). Then a defence rehearsal in pairs.

**AI-free challenge (20 minutes, every AI app closed):** The instructor shows a failing test's output. Find the cause from the output and your own code alone.

**At home:** Admin documents (instruction 6), the question set in CI (7), indexes, cost, deploy and test (8); a second AI's review; recording the defence; screenshots, tag and push; practice questions; the reading for class 8.

**Claude plan:** Claude Pro (Claude Code). Workers AI's daily free allowance covers small documents. **Free route:** run the question set in CI with a deterministic stand-in embedder, and save the free allowance for real runs.

**Read before class 8** (at home; class 8 opens with a recall, and its book catch-up slides are only a minimum):

- Step 09: Generative UI with MCP Apps: [20.1 What is an MCP extension?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/what-an-mcp-extension-is/); [20.2 When does a screen beat text?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/when-a-screen-beats-text/); [20.3 How does a tool get a screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-an-mcp-app-works/); [20.6 What can the page reach?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/the-sandbox/); [20.9 What if the AI app shows no screens?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/a-text-answer-behind-every-screen/)
- Step 10: Skills over MCP: [16.1 From a prompt you repeat to a skill](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/from-a-prompt-to-a-skill/); [20.11 How does a skill travel with the connector?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/skills-that-travel-with-the-server/); [20.12 Who approves a skill from a server?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/approving-a-skill-from-a-server/); [16.9 Installing is a trust decision](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/installing-is-a-trust-decision/)

**If you read only one:** [20.3 How does a tool get a screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-an-mcp-app-works/), because class 8 returns React widgets from tools, and this lesson shows how a tool and its `ui://` resource fit together.

## Milestone 3: Screens and know-how

### Class 8: Screens in the chat and skills from the server

**Bootcamp:** [Step 09: Generative UI with MCP Apps](../step-09-generative-ui-mcp-apps) and [Step 10: Skills over MCP](../step-10-skills-over-mcp)

**New words:** **MCP App**, an interactive screen, built as a web page, that a tool returns and the AI app shows in the chat; **UI resource (`ui://`)**, the bundled widget the server publishes, linked to the tool that fills it; **sandbox**, the locked frame the widget runs in, which can't reach the page around it; **skill**, packaged instructions that teach the model how to use the server's tools for a task; **Skills over MCP**, the extension that lets a server serve skills, so users install nothing; **per-company skill**, a skill the server builds for one company from its own settings, listed only to that company; **private caching**, marking a result that depends on the caller so no shared cache serves it to someone else.

**By the end of this class, you can:**

- return React widgets (an orders table, a sales chart, an order form) that render in Claude and ChatGPT and show only the signed-in company's data
- let the model choose the widget from the user's request, with a text answer behind every screen
- serve a shared skill and a per-company playbook from your signed-in server, and defend which belongs in a tool and which in a skill

**Deliverables:** `step-09-generative-ui-mcp-apps/`: three React widgets bundled as `ui://` resources, each tool re-checking the caller's company, deployed and tested in both clients; `step-10-skills-over-mcp/`: the shared `monthly-sales-review` skill, the per-company `company-playbook` skill and the admin-only `update_company_playbook` tool, with private caching and the support status in `NOTES.md`; both deployed, with screenshots; the milestone 3 defence; both tagged and pushed.

**Description:** Stockroom's customers find long text tables hard to read in a chat, and every customer sells a little differently. In step 09 your tools return real screens: React widgets that render inside Claude and ChatGPT, with the model choosing which one fits. In step 10 the server ships know-how as well as tools: a shared sales-review playbook and a playbook built for each company. This class ends milestone 3. The checking you learn: test every widget in both clients, and prove a company's playbook is never listed to another company.

**In class:** Step 09 instructions 1 to 6 (copy, plan, the widget build, the first widget, more widgets, letting the model choose), tested in Claude. Step 10 instructions 1 and 2 (copy, check the extension's client support and plan). A short defence rehearsal at the end.

**Client role-play (10 minutes):** your buddy plays a sales rep who has never seen your widgets; watch in silence while they use your widgets in Claude for one real task, note every hesitation, then change one thing.

**AI-free challenge (20 minutes, every AI app closed):** Change one thing in one of your widgets yourself (a label, or what it shows when there is no data), rebuild it and show it in Claude.

**At home:** Step 09's portability test in ChatGPT (instruction 7); the rest of step 10 (the skills, serving them, the per-company skill, tools versus skills, the tests); a second AI's review; recording the defence; screenshots, tags and pushes; practice questions; the reading for class 9. Optional and ungraded: once step 10 is done, a first timed sitting of the book's Connector sample exam, which step 22 compares with.

**Claude plan:** Claude Pro (Claude Code). **Free route:** one prompt per widget, with the host theme through CSS variables and no external requests; test skills in the MCP Inspector (`skills/list`, `skills/get`) where a client doesn't support the extension yet.

**Read before class 9** (at home; class 9 opens with a recall, and its book catch-up slides are only a minimum):

- Step 11: Per-User State with Durable Objects: [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/); [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/); [18.11 Can one company's answer reach another by accident?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/one-order-slip-per-request/); [19.9 What if the last call's company is still set?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/one-company-per-transaction/)
- Step 12: Background Work with Queues: [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/); [17.3 What should a tool say when it fails?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/errors-that-say-what-to-do-next/); [19.17 What if the database is slow or asleep?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/a-database-behind-a-stateless-server/); [19.6 How do you change tables that are in use?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/); [14.8 Async and await](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/async-and-await/)
- The book doesn't cover Durable Objects, Queues, Workflows or the Events extension yet, so read the **Official docs** list in each of these steps' Learn first section too.

**If you read only one:** [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/), because class 9 adds state and background work to a stateless server, and this lesson explains why memory can't hold it.

## Milestone 4: State and long work

### Class 9: Per-user state and background imports

**Bootcamp:** [Step 11: Per-User State with Durable Objects](../step-11-durable-objects) and [Step 12: Background Work with Queues](../step-12-queues)

**New words:** **Durable Object**, one named object with its own storage; every request for that name reaches the same object; **strong consistency per key**, reads always see the latest write for that object; **alarm**, a timer a Durable Object sets to wake itself, for example to clear an old draft; **queue**, a list of messages a tool puts work on, consumed in the background in batches; **at-least-once delivery**, a message may arrive twice, so every write must be safe to repeat; **dead-letter queue**, where messages go after repeated failures, to be looked at by a person; **authority at run time**, re-checking a user's current membership and role right before a background write.

**By the end of this class, you can:**

- keep a draft order and an exact per-user rate limit in a Durable Object named from the company and user, never from tool input
- hand a bulk CSV import to Cloudflare Queues, with batches, retries, idempotent writes and a dead-letter queue
- carry the tenant envelope on every message and refuse the remaining batches when the user is removed mid-import

**Deliverables:** `step-11-durable-objects/`: a `UserState` Durable Object per user with the draft-order tools (`add_to_draft`, `view_draft`, `clear_draft`, `submit_draft`), a rate limit on every write tool and an alarm for old drafts; `step-12-queues/`: `bulk_import_orders` and `get_import_status`, the `learn-mcp-step-12-order-imports` queue with a dead-letter queue, an `imports` table, idempotent consumer writes and the mid-import removal test; both deployed, with screenshots; both tagged and pushed.

**Description:** Reps build an order over several messages, one customer's script once hammered the write tools, and new customers arrive with years of orders in a CSV file. In step 11 a Durable Object per user holds a draft order and an exact rate limit. In step 12 a tool hands a bulk import to a queue and answers straight away, while the same Worker imports the rows in batches. The checking you learn: send the same message twice and prove nothing is written twice, and remove a user mid-import to prove the rest is refused.

**In class:** Step 11 instructions 1 to 5 (copy, plan, the object, the draft tools, the rate limit). Step 12 instructions 1 to 4 (copy, plan, the queues, sending work from a tool).

**At home:** Step 11's alarm (6) and deploy and test (7); step 12's safe consumer (5), status (6) and deploy and test (7), including the removal test; screenshots, tags and pushes; practice questions; the reading for class 10.

**Claude plan:** Claude Pro (Claude Code). Durable Objects and Queues are included in Cloudflare's free plan. **Free route:** prove idempotency with a test that delivers the same batch twice.

**Read before class 10** (at home; class 10 opens with a recall, and its book catch-up slides are only a minimum):

- Step 13: Durable Jobs with Cloudflare Workflows: [17.4 What if a different copy answers the next call?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/); [14.8 Async and await](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/async-and-await/); [20.14 How does a program sign in with no person?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/); [17.3 What should a tool say when it fails?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/errors-that-say-what-to-do-next/)
- Step 14: Long-Running Work with Tasks: [20.14 How does a program sign in with no person?, section "What is the Tasks extension?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/#what-is-the-tasks-extension); [14.8 Async and await](https://agentfactory.panaversity.org/building-ai-workers/structuring-programs/async-and-await/); [20.1 What is an MCP extension?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/what-an-mcp-extension-is/)
- Step 15: Events: [field guide F0](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f0-the-extensions-and-versions-this-chapter-was-checked-against); [Field guide: change notifications (`subscriptions/listen`, `listChanged`)](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#change-notifications); [20.14 How does a program sign in with no person?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/); [17.7 What if a record tells the AI what to do?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/untrusted-output/); [20.1 What is an MCP extension?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/what-an-mcp-extension-is/)
- The book doesn't cover Durable Objects, Queues, Workflows or the Events extension yet, so read the **Official docs** list in each of these steps' Learn first section too.

**If you read only one:** [20.14 How does a program sign in with no person?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/), because class 10 runs long jobs after the request has gone, and this lesson covers the identity they run under and the Tasks extension.

### Class 10: Durable jobs, Tasks and Events

**Bootcamp:** [Step 13: Durable Jobs with Cloudflare Workflows](../step-13-cloudflare-workflows), [Step 14: Long-Running Work with Tasks](../step-14-tasks) and [Step 15: Events](../step-15-events)

**New words:** **Workflow**, a job of ordered, durable steps that survives a crash and picks up where it left off; **`step.do`, `step.sleep`, `step.waitForEvent`**, a saved step, a wait, and a wait for an outside event such as an approval; **task**, the MCP Tasks extension's standard handle for long work the client can track, fetch and cancel; **fallback tools**, plain tools that do the same job for clients without an extension; **event**, a message the server sends when something happens, such as `order.created`; **subscription**, a client's request to hear about events, kept per company; **event ID**, a unique ID on each event, so a client that gets it twice can ignore the copy.

**By the end of this class, you can:**

- run a multi-step sales report as a Cloudflare Workflow that waits for a manager's approval and survives a crash
- expose it as an MCP task with progress and cancellation, keeping plain tools as the fallback
- send events through a queue so a slow client never blocks a write, and refuse every task, run or event that belongs to another company

**Deliverables:** `step-13-cloudflare-workflows/`: the `generate_sales_report` Workflow with `start_sales_report`, `get_report_status` and `approve_report`, and the demotion test; `step-14-tasks/`: the report as an MCP task with progress, cancellation and a `TaskStatus` widget, and the removal test; `step-15-events/`: `order.created` and `sales.threshold_reached`, subscriptions per company, delivery through a queue, event IDs, and `list_recent_events`; each deployed, with screenshots and the support status in `NOTES.md`; the milestone 4 defence; all three tagged and pushed.

**Description:** Year-end reports take minutes and wait for a manager's approval, Stockroom wants its long jobs to appear as standard MCP tasks, and managers want to hear when something happens instead of asking every hour. You build the report as a Cloudflare Workflow, put the Tasks extension on top of it, and add events with a fallback tool. This class carries the most new ideas, so it may run over two meetings, and it ends milestone 4. The checking you learn: demote the approver between approval and publish, and prove the report is not published.

**In class:** Part A: step 13 instructions 1 to 5 (copy, plan, the Workflow, the tools, the approval). Part B: step 14 instructions 1 to 4 (copy, client support and plan, the task, progress and cancellation). Then a defence rehearsal.

**Client role-play (10 minutes):** your buddy plays an admin at one of Stockroom's customers; agree who may approve a year-end report and what happens if the approver leaves mid-run, before you build the approval.

**AI-free challenge (20 minutes, every AI app closed):** The instructor shows a failed Workflow run. Say which step failed, why, and what the retry will and won't repeat.

**At home:** Step 13's deploy and test (6) with the demotion test; step 14's widget (5) and tests (6) with the removal test; all of step 15; a second AI's review; recording the defence; screenshots, tags and pushes; practice questions; the reading for class 11.

**Claude plan:** Claude Pro (Claude Code). Workflows are included in Cloudflare's free plan, and a waiting run uses no CPU. Tasks is generally available in Claude for Pro and higher plans; check the client support matrix for ChatGPT, and for Events in both. **Free route:** test task and event delivery in the MCP Inspector where your client doesn't support the extension, and the fallback tools in both clients.

**Read before class 11** (at home; class 11 opens with a recall, and its book catch-up slides are only a minimum):

- Step 16: Security Hardening for MCP Servers: [17.7 What if a record tells the AI what to do?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/untrusted-output/); [17.8 How do you put a connector online safely?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/securing-a-remote-server/); [18.6 Is this token real, and is it for this connector?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-token-made-for-one-door/); [18.7 What may each person do?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/permission-per-tool/); [18.4 What if someone copies the code?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/two-guards-for-the-code/); [20.5 Does hiding a tool protect it?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/hidden-is-not-protected/); [20.7 What if the data holds page code?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/untrusted-text-on-the-screen/); [Field guide F8, More input during a call](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#more-input-during-a-call); [19.10 What can still leak when the rows are safe?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/where-the-guarantee-stops/)

**If you read only one:** [17.7 What if a record tells the AI what to do?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/untrusted-output/), because class 11 hardens the server, and prompt injection through tool results is the threat specific to MCP.

## Milestone 5: Production

### Class 11: Harden the server

**Bootcamp:** [Step 16: Security Hardening for MCP Servers](../step-16-security-hardening)

**New words:** **threat model**, a written list of who could attack the server, how, and what stops them; **token audience**, the server a token was issued for; a token for another server is refused; **prompt injection**, instructions hidden in data, such as an imported customer name, that try to steer the model; **elicitation**, the server asking the person to confirm, through the AI app, before a costly or irreversible action; **sealed request state**, the confirmation's details, signed with an HMAC and bound to the company, user, tool, arguments and an expiry; **audit log**, a record of who did what, for which company, kept without secrets or row data.

**By the end of this class, you can:**

- write a threat model for the whole server and fix each risk with a test that proves it
- refuse tokens for another audience, cut every tool down to least privilege, and confirm every destructive action through elicitation with a sealed request state and a two-call fallback
- show that injected text can't cause a write, and that secrets never reach logs or tool results

**Deliverables:** `step-16-security-hardening/`: `SECURITY.md` with the threat model, each risk, its fix and the test that proves it; tests for a wrong-audience token, cross-company access, injected text in imported names, oversized or malformed input, and secrets in logs; elicitation confirmations on every destructive tool, with tests that a changed, expired or cross-company confirmation is refused; an audit log; deployed, with screenshots of a refused request; tagged and pushed.

**Description:** A large retailer's security team sends Stockroom a questionnaire before it will connect anything. You write the threat model first, then harden tokens and permissions, add elicitation confirmations to destructive actions, validate input, handle untrusted text safely, and add an audit log. Every fix gets a test. The checking you learn: attack your own server the way the threat model says someone could, and keep the test that shows the attack failing.

**In class:** Instructions 1 to 4 (copy, the threat model, tokens and permissions, elicitation confirmations). The threat model is drafted in pairs before Claude proposes any fix.

**At home:** Input and output (instruction 5), secrets, limits and audit (6), and the tests that prove it (7); deploy, screenshots, tag and push; practice questions; the reading for class 12.

**Claude plan:** Claude Pro (Claude Code). **Free route:** keep the sealed confirmation in every later step, because a free model refactoring may "simplify" it away.

**Read before class 12** (at home; class 12 opens with a recall, and its book catch-up slides are only a minimum):

- Step 17: Testing, Evals and Observability: [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/); [17.10 How do you see what a connector did?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/watching-a-connector/); [Field guide F7, Seeing the server's spans](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f7-seeing-the-servers-spans); [18.13 How do you prove companies stay apart?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/proving-the-sign-in-keeps-companies-apart/); [18.16 Who did what, for which company?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/watching-who-did-what/); [MCP Apps field guide F1, Testing a page](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f1-testing-a-page); [15.10 Architecture is the control](https://agentfactory.panaversity.org/building-ai-workers/code-review/architecture-is-the-control/); [16.8 Watching it run: telemetry](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/watching-it-run/)
- Step 18: Deploying and Testing on claude.ai, Claude Desktop and ChatGPT: [17.8 How do you put a connector online safely?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/securing-a-remote-server/); [Field guide F6, Deploying to Cloudflare Workers](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f6-deploying-to-cloudflare-workers); [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/); [20.16 How do today's products do this?, "How to show your connector's screen in your app"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-todays-tools-realize-it/#how-to-show-your-connectors-screen-in-your-app); [MCP Apps field guide F1, Testing a page](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f1-testing-a-page)

**If you read only one:** [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/), because class 12 builds the tests, evals and release checks that make an agent's code trustworthy.

### Class 12: Test, evaluate, observe and release

**Bootcamp:** [Step 17: Testing, Evals and Observability](../step-17-testing-and-observability) and [Step 18: Deploying and Testing on claude.ai, Claude Desktop and ChatGPT](../step-18-deploy-and-test)

**New words:** **unit and integration tests**, tests of one function, and tests that call the server over MCP, all in the Workers runtime; **eval**, a set of realistic requests with the tool and widget the model should choose; **structured log and trace**, machine-readable records of each tool call, and the path of one request through the server; **architecture check**, a script in CI that fails any change crossing one of the boundaries in `ARCHITECTURE.md`; **environments**, separate staging and production, each with its own data and secrets; **rollback**, returning production to the last good release in one step; **cross-client test plan**, the same checks run in claude.ai, Claude Desktop and ChatGPT before a release.

**By the end of this class, you can:**

- test the server in the Workers runtime, run an eval set of 30 realistic requests, and add structured logs and traces
- write down the server's boundaries in `ARCHITECTURE.md` and block any change that crosses one
- release through staging and production with a CI pipeline, a rollback plan and a cross-client test plan, and defend one tenant-isolation decision

**Deliverables:** `step-17-testing-and-observability/`: unit, integration and isolation tests; `evals/` with 30 prompts and results from the automated run (or a complete manual pass in both clients) and the manual pass; structured logs and traces; `ARCHITECTURE.md` and `scripts/check-architecture.sh` with the failure it printed for your deliberate driver import; `OBSERVABILITY.md`; a CI workflow; `step-18-deploy-and-test/`: staging and production, a CI/CD pipeline that tests before it deploys, a release checklist with rollback steps and a cross-client test plan, with screenshots from production; the milestone 5 defence; both tagged and pushed.

**Description:** Stockroom ships changes every week and is going live with paying customers. In step 17 you add tests that run the Worker the way Cloudflare does, an eval set that checks the model picks the right tool in each client, logs and traces, and an architecture check, because from here on coding agents write most of your changes. In step 18 you set up staging and production, a pipeline that tests before it deploys, and a release you can roll back. This class may run over two meetings, and it ends milestone 5. The checking you learn: break a boundary on purpose and see the check stop it; run the cross-client plan before every release.

**In class:** Part A: step 17 instructions 1 to 4 (copy, plan, the tests, the eval set) and the deliberate boundary break from instruction 6. Part B: step 18 instructions 1 to 3 (copy, plan, the environments). Then a defence rehearsal.

**AI-free challenge (20 minutes, every AI app closed):** The instructor gives you an incident: an excerpt of logs and a trace. Find the request, the tool, the company and the cause.

**At home:** Step 17's observability (5), the rest of the architecture check (6), CI and deploy (7), and the manual eval pass in both clients; step 18's CI/CD (4), the cross-client test plan (5) and the release (6); a second AI's review; recording the defence; screenshots, tags and pushes; practice questions; the reading for class 13.

**Claude plan:** Claude Pro (Claude Code). The automated eval calls the Claude API, which costs a little per run. A custom domain must be bought from a registrar. **Free route:** with no API credits, run all 30 eval prompts by hand in both clients, record first-pass and final results, still write the `npm run evals` script, and give the reason in `NOTES.md`. The checklist doesn't require a custom domain, so you may keep the `workers.dev` URL and say so in `NOTES.md`.

**Read before class 13** (at home; class 13 opens with a recall, and its book catch-up slides are only a minimum):

- Step 19: Generative UI: An Intent-Driven Sales Dashboard: [20.10 Should the AI design the screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/screens-the-ai-designs/); [20.15 How do the pieces fit together?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/); [20.4 Who does a click act as?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/who-a-click-acts-as/); [20.7 What if the data holds page code?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/untrusted-text-on-the-screen/); [Lab 20b, a full interactive app](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/lab-review-workspace/)
- Step 20: Billing and Distribution: Charging for Your Server and Listing It: [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/); [20.15 How do the pieces fit together?, "Where does the check of who has paid go?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/#where-does-the-check-of-who-has-paid-go); [17.5 When is a connector worth writing?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/built-in-custom-skill-or-connector/); [20.16 How do today's products do this?, "Product reference"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-todays-tools-realize-it/#product-reference); [MCP Apps field guide F2, The interactive-connector checklist](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f2-the-interactive-connector-checklist)

**If you read only one:** [20.10 Should the AI design the screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/screens-the-ai-designs/), because class 13 builds a dashboard composed from approved parts, and this lesson explains the three kinds of screen.

## Milestone 6: A product

### Class 13: An intent-driven dashboard you can charge for

**Bootcamp:** [Step 19: Generative UI: An Intent-Driven Sales Dashboard](../step-19-generative-ui-dashboard) and [Step 20: Billing and Distribution: Charging for Your Server and Listing It](../step-20-billing-and-distribution)

**New words:** **intent over navigation**, the user says what they want, and the model chooses and fills the screen; **approved parts**, a library of small widgets the model composes a screen from, each part checked by the server; **plan check on every call**, every tool call checked against the company's plan and usage before it runs; **usage metering**, counting each company's calls, here in a Durable Object named from the company; **webhook**, a call Stripe makes to your server when a payment changes, verified by its signature; **directory review**, what Claude's and ChatGPT's directories check before they list a server.

**By the end of this class, you can:**

- build a dashboard where the model composes the screen from approved widgets and fills it with live Neon data, scoped to the caller's company
- add Stripe plans in test mode, verify webhooks, and check every call against the company's plan and usage
- prove the billing can't be tricked, and prepare the directory submissions for Claude and ChatGPT

**Deliverables:** `step-19-generative-ui-dashboard/`: a widget library, intents wired to the UI, and an evaluation of which parts the model picks, tested in both clients; `step-20-billing-and-distribution/`: three plans in Neon, Stripe Checkout and a verified webhook, per-company limits counted in a Durable Object and checked on every call, `get_my_plan` with its widget, a URL-mode elicitation for upgrades, the billing tests, and `DISTRIBUTION.md`; both deployed, with screenshots; both tagged and pushed.

**Description:** Stockroom's customers' managers don't want to learn a dashboard: they want to ask "how did we do last quarter?" and get the right screen. That is the feature Stockroom will sell on, so you also make it chargeable. In step 19 the model composes a screen from approved parts. In step 20 you add plans and payment with Stripe in test mode, usage limits on every call, and the materials for Claude's and ChatGPT's directories. The checking you learn: try to trick your own billing (a non-admin upgrade, another company's session, a duplicate event, a burst of calls) and prove each attempt fails.

**In class:** Step 19 instructions 1 to 4 (copy, design the dashboard, the widget library, intents to the UI), tested in Claude. Step 20 instructions 1 to 3 (copy, design the plans, Stripe in test mode).

**Client role-play (10 minutes):** your buddy plays the owner of one of Stockroom's customers; present your three plans and their prices, and answer the owner's objections.

**At home:** The [business-value sheet](#the-business-value-sheet) for Stockroom's plans, in step 20's `NOTES.md`. Step 19's evaluation (5) and polish (6) in both clients; step 20's plan check (4), the billing tests (5), the directory materials (6), deploy and test (7); screenshots, tags and pushes; practice questions; the capstone brief and the reading for class 14.

**Claude plan:** Claude Pro (Claude Code). Stripe in test mode is free; never use live keys. You don't have to submit to the directories. **Free route:** prove the usage limit with a local test of concurrent calls (for example 20 calls at once against a limit of 10).

**Read before class 14** (at home; class 14 opens with a recall, and its book catch-up slides are only a minimum):

- Step 21: Capstone: A Complete MCP App for a Real Client: [17.5 When is a connector worth writing?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/built-in-custom-skill-or-connector/); [20.15 How do the pieces fit together?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/); [18.9 How does one connector serve many companies?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-a-tenant-is/); [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/); [Lab 20b, a full interactive app](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/lab-review-workspace/); [17.10 How do you see what a connector did?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/watching-a-connector/)

**If you read only one:** [17.5 When is a connector worth writing?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/built-in-custom-skill-or-connector/), because the capstone grades your judgment, and this lesson is how you decide what is worth building for a client.

### Class 14: Capstone: a complete MCP app for a client

**Bootcamp:** [Step 21: Capstone: A Complete MCP App for a Real Client](../step-21-capstone-mcp-app)

**New words:** **brief to architecture**, turning a client's needs into the simplest design that meets them; **core and extras**, every capstone builds the same core, then adds only the extras the client needs, each justified; **graceful fallback**, a plain-tool way to do the job where a client doesn't support an extension yet; **handover**, the notes, setup steps and demo a client needs to run the product without you; **acceptance test**, the client's own check that the product does what they asked.

**By the end of this class, you can:**

- turn a client's brief into an architecture with the bootcamp's core and only the extras the client needs, each justified with its cost
- build, secure, evaluate and ship a complete multi-tenant MCP app on a clean base
- validate it with a client, price it, hand it over, and defend it

**Deliverables:** `step-21-capstone-mcp-app/`: Stockroom Inventory (or a product for your own client) with every Core row of the requirements table and at least two justified extras; at least two sample companies and the cross-tenant suite; `NOTES.md` with the architecture, evaluation results, setup steps, demo script, price and the required-reading paragraph; `CLIENT.md` with discovery notes, proposal, price, demo feedback and acceptance test results; screenshots of at least three screens; a demo video of up to three minutes; the capstone defence of up to ten minutes; tagged and pushed.

**Description:** This time you don't extend the sales server. You start Stockroom's next product, an AI-native inventory and purchasing app, from a brief instead of ready-made prompts, or you bring a client of your own. You design the architecture first, decide which extras the client really needs and what each costs to run, build on a clean base, ship, evaluate, price it and hand it over. The capstone grades your judgment, not how many technologies you use. The checking you learn: the client's acceptance tests and the cross-tenant suite decide when it is done, not Claude.

**In class:** Instructions 1 and 2 (copy as a skeleton, design the product in plan mode): each student presents the architecture and the extras they chose to a small group, who challenge every extra. Then instruction 3 (a clean base) and the start of 4.

**AI-free challenge (20 minutes, every AI app closed):** The instructor gives you an unexpected client requirement. In 15 minutes, write its impact: the tables, tools, tests and running cost it changes.

**At home:** The [business-value sheet](#the-business-value-sheet) and the customer adoption plan for your client, in `CLIENT.md`. Instructions 4 to 9 (data model and tools, screens, the extras, ship and evaluate, the product and handover, validation with a client), the demo video, the required reading and its paragraph, a second AI's review, the defence, tag and push. The capstone takes more than one week; agree a date with your instructor.

**Claude plan:** Claude Pro (Claude Code), plus whatever your extras need (most fit the free plans). **Free route:** name every paid feature you leave out and its free substitute in `NOTES.md`, as Quratulain did when she replaced a live broker connection with a CSV import.

**Read before class 15** (at home; class 15 opens with a recall, and its book catch-up slides are only a minimum):

- Step 22: Know the Exam: [The FDE 2027 Master Plan: Exam 3, PCDV-F Connectors](https://agentfactory.panaversity.org/fde-2027-master-plan/#exam-3-pcdv-f-connectors); [Exam 4, PCDV-F Full](https://agentfactory.panaversity.org/fde-2027-master-plan/#exam-4-pcdv-f-full); [Developer foundations exams](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/); [PCDV-F Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/); [12.3 Permissions, and plan before you act](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/permissions-and-plan/); [12.5 Context, sessions and choosing the effort](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/context-sessions-effort/); [16.2 Choosing the right piece](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/choosing-the-right-piece/)
- Step 23: Revise Your Weak Domains: [13.10 When it breaks: reading an error](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/reading-an-error/); [13.11 Tests first: the TDG loop](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/tests-first/); [15.7 Checks that block](https://agentfactory.panaversity.org/building-ai-workers/code-review/checks-that-block/); [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/); [16.4 Who starts a skill: you or the agent](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/commands-and-who-may-start-them/)
- Step 24: Timed Practice and Booking: [PCDV-F Connector sample exam](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/connector-sample-exam/); [The FDE 2027 Master Plan: Exam 3](https://agentfactory.panaversity.org/fde-2027-master-plan/#exam-3-pcdv-f-connectors); [Exam 4](https://agentfactory.panaversity.org/fde-2027-master-plan/#exam-4-pcdv-f-full); [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/)

**If you read only one:** [Developer foundations exams](https://agentfactory.panaversity.org/appendices/exams/developer-foundations/), because class 15 prepares you for PCDV-F's Connector Exam, and this page lists its sample exams.

## Milestone 7: Exam ready

### Class 15: Get exam-ready

**Bootcamp:** [Step 22: Know the Exam](../step-22-know-the-exam), [Step 23: Revise Your Weak Domains](../step-23-revise-weak-domains) and [Step 24: Timed Practice and Booking](../step-24-timed-practice)

**New words:** **domain**, one of the exam guide's eight areas, such as Tools and MCP or Security and Safety; **blueprint**, the guide's 24 objectives, each mapped to evidence in your fork; **sitting**, one timed attempt at an exam, with no AI; **fault drill**, Claude plants one fault on a throwaway branch of your server; you diagnose it without AI from its symptoms; **readiness gate**, two sittings in a row at 85 percent or better, with no domain below 75 percent; **mock**, a fixed 70-question practice exam of questions you have never seen.

**By the end of this class, you can:**

- explain what PCDV-F's Connector Exam and CCDV-F test, map the blueprint to your fork, and score your practice answers by domain with a scorer you built
- raise your weakest domains by breaking and fixing your own server in fault drills
- meet the sample exam's readiness gate, sit two mocks, and decide from the evidence which exam to book and when

**Deliverables:** `step-22-know-the-exam/`: `exam-facts.md`, `blueprint.md`, the TypeScript `scorer/` with tests, `practice-answers.md` and `practice-scores.md`, `patterns.md`, `sitting-1.png`, `missed.md` and `baseline.md`; `step-23-revise-weak-domains/`: `revision-plan.md`, at least four fault drills and both Domain 3 drills in `drills.md` with their sealed answers and tests, `guide-gap.md`, `my-questions.md` and `pace-drill.md`; `step-24-timed-practice/`: `exam-plan.md`, later sittings, `trend.md`, both mocks' answers and reviews, and the booking note for Stockroom in `NOTES.md`. All three tagged and pushed.

**Description:** Building the server was the foundation; the exam also needs you to read a short scenario about someone else's server and choose the best next step, fast, with no AI. In class you learn the exams and how their questions think, map the blueprint to your fork, build the scorer, and sit the book's Connector sample exam for the first time. Then the work spreads over at least two weeks at home, because sittings are at least three days apart: fault drills on throwaway branches of your own server, sittings until you meet the readiness gate, and the two mocks. The checking you learn: a score is evidence like a passing test, so every score in `trend.md` matches its screenshot or the scorer's output.

**In class:** Step 22 instructions 1 to 4 and 7 (the exams, the blueprint, the scorer, how the questions think), then sitting 1 of the Connector sample exam (instruction 8), timed, with every AI app closed. A fault drill is demonstrated live on one student's server.

**At home:** The rest of step 22 (scoring the practice answers, the guide's practice list, the baseline); step 23's revision plan, fault drills, Domain 3 drills, one guide gap built, your own questions and the pace drill; step 24's sittings until the gate is met, Mock A, Mock B at least three days later (supervised if your instructor runs a sitting), and the booking decision.

**Claude plan:** Claude Pro (Claude Code) for the scorer and the drills. The guide gap in step 23 needs a Claude API key and costs a few cents. **Free route:** build the scorer and run the drills with your free agent; write the guide gap's code, mark it *not run*, and explain from the docs what the output would show.

**Read before the exam:** no new reading. Re-read the lessons your missed practice, sample-exam and mock questions point to.

# Part 3: Grading, help and rules

## Grading and submission

Each step from 1 to 20 is graded out of 10 and passes at 7 (the capstone, step 21, is out of 20; see below). A grader reviews your fork at the step's tag, the screenshots in the step's folder and the step's live server, against [SUBMITTING.md, section 9](../SUBMITTING.md#9-how-each-step-is-graded):

| Criterion | Points | What the grader checks |
| --- | --- | --- |
| Works in Claude | 2 | The step's tools (and widgets, from step 9) work in claude.ai or Claude Desktop, as `claude.png` shows |
| Works in ChatGPT | 2 | The same in ChatGPT as a custom MCP server, as `chatgpt.png` shows; for an unsupported extension, the support status is recorded and the fallback works |
| Builds what the step asks | 2 | Everything in the step's What you will build and Submission checklist is there, inside the remote MCP server |
| Design and code quality | 1 | Clear tool names, descriptions and schemas, correct annotations, recoverable errors, no state in the Worker's memory, readable code |
| Security and tenant isolation | 2 | No secrets in git, inputs validated, every data access scoped to the signed-in user and their company, and from step 7 the cross-tenant suite passes |
| NOTES.md | 1 | What you built, the choices you made and how to run it, in your own words, plus the three reflection lines |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-step-score-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-step-score-light.png">
  <img src="../assets/class-step-score-light.png" alt="A step is graded out of 10 and passes at 7: Works in Claude 2 points, Works in ChatGPT 2, Builds what the step asks 2, Design and code quality 1, Security and tenant isolation 2, NOTES.md 1." width="100%">
</picture>

**Project defences (classes 3, 7, 8, 10, 12 and 14).** Steps 4, 8, 10, 15, 18 and 21 end a milestone, and each needs a recorded defence: a screen recording, with your voice, of up to five minutes (ten for the capstone). Show it working, follow one tool end to end through auth and tenant context to the data, explain one tenant-isolation decision and the test that proves it, and one change you made to what Claude proposed. Talk, don't read: a script written by an AI and read aloud doesn't count. The defence is pass or fail, and a failed defence can be re-recorded once ([SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project)).

**Automatic fail for a step:** any way for one company to reach another company's data (or, from step 20, its plan or usage), a committed secret that wasn't rotated, a server that can't be reached at the URL you gave, or code copied from another student.

**The capstone (class 14)** is graded out of 20 and passes at 14, with at least 7 of the first 10. It also needs its defence, a three-minute demo video, and a paragraph in `NOTES.md` on the required reading, [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/).

**Exam preparation (class 15)** is pass or fail on the evidence in each step's `work/` folder. Meeting the readiness gate isn't required to pass; an honest plan to meet it is. Copying a sample exam or mock question into your files or into an AI fails the step, and so does an invented score.

**Class rules.** Your instructor sets these for the class; `SUBMITTING.md` doesn't.

- **Keep each step live until it is graded.** Earlier steps are graded from their live servers, so keep each step's Worker, D1 database and Neon branch until its grade is back, and until any resubmission is graded. If you reach a free limit first (10 D1 databases, 10 Neon branches), tell your instructor, who grades your oldest ungraded step first, before you delete anything.
- **Resubmitting.** A failed step can be resubmitted at most twice: fix it, tag the fixed commit `step-NN-done-v2` (then `-v3`), push, and tell your instructor. Tags never move.
- **Appeals.** If you think a grade is wrong, ask for a second grader within 7 days of getting it. The second grade is final.

**Submitting.** You submit **once**, through the [submission form](https://forms.gle/u1m8F7UjDJxk3J9M6): your fork's URL, the last step you completed, its live `/mcp` URL and your latest defence link. You can update your response as you finish more steps. Everything else is judged from your fork: code, tags, `NOTES.md` and screenshots.

## If you get stuck or fall behind

- **Three before me:** ask Claude in your thread, then your study buddy, then the instructor.
- **Study buddies.** You have a buddy for the whole milestone. You try to break each other's servers in class, and message each other first when stuck at home.
- **Catch-up sessions** follow classes 3, 7, 8, 10, 12 and 14: open help time with no new material, for finishing steps, fixing a failed check or rehearsing a defence.
- **Before each new milestone,** check you can do four things on your last step: plan it with Claude and change the plan where it's wrong, prove it works with the Inspector and the tests, show that one company can't reach another's data, and commit and push the checked work yourself. If you can't yet, do one more guided step at the catch-up session.

Finish an unfinished step before the next class: each step starts from a copy of the last one, so a broken step breaks the next. If you are two steps behind, come to the catch-up session after the milestone and agree a plan with the instructor. Don't skip the checks to catch up: a late, tested step is worth more than an on-time, untested one.

**How to ask Claude for help.** When you are stuck, paste this into your thread and fill in the brackets. It asks Claude to teach you, not to do the work for you:

```text
I am working through the Build and Sell MCP Apps bootcamp.

My class and step: [for example, class 5, step 06]
What I am trying to do: [describe the task]
What I have already tried: [what you did]
What happened: [the error message, the test output, or what the Inspector returned]

Help me understand the problem and guide me through fixing it, one step at a time. Explain the cause before you change any code, and don't change files I didn't ask about. Don't commit or push.
```

**Go straight to your instructor, not Claude,** if you think a key, token or connection string has been exposed, if your accounts or setup still fail after a second try, or if something touches grading or the exam rules. A prompt or link in the bootcamp that doesn't work goes in an [issue](https://github.com/panaversity/learn-mcp/issues), with no secrets in it.

## Rules

- **You keep the code, not Claude.** Claude never commits or pushes; you read every change and commit it yourself.
- **No secrets in git.** Keys go in `.dev.vars` (never committed) and Worker secrets (`cf workers secrets update`). If you commit one, rotate it first, then clean it up.
- **Bootcamp accounts only.** Use Cloudflare, Neon and Stripe (test mode) accounts made for the bootcamp, never a client's or an employer's.
- **Never paste a sample exam or mock question into an AI.**
- **Never open a pull request** to the bootcamp's repository. Your work stays in your fork; questions go in an issue.

## What you need

A Mac, Windows or Linux laptop you can install developer tools on, with its charger; an email address; and accounts at GitHub, Claude (Pro, or the free route), Cloudflare, Neon and ChatGPT. You should already know how to work with AI agents and check their work (the book's PCAO-F material, or the first bootcamp).

**Before class 1:**

- [ ] Check you can install apps and run a terminal on your laptop (on a work laptop, ask IT first)
- [ ] Know the password of the email address you will use for all the accounts, and check you can open it on your laptop
- [ ] Read the README's [Your client: Stockroom](../README.md#your-client-stockroom) and [How we work](../README.md#how-we-work-local-first-human-in-the-loop)
- [ ] Try Step 00's seven checks, and note which you didn't pass
- [ ] Decide whether you will buy Claude Pro or take the free route, and tell your instructor
- [ ] Check that your ChatGPT plan can [add a custom MCP server](https://developers.openai.com/api/docs/guides/custom-mcp-server)

The bootcamp: [github.com/panaversity/learn-mcp](https://github.com/panaversity/learn-mcp).
