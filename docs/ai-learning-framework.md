# The Panaversity AI Learning Framework: Read, Build, Defend

This bootcamp is taught with the **Panaversity AI Learning Framework (PALF): Read, Build, Defend**, Panaversity's framework for learning in the AI era. It is how *The AI Agent Factory* and every Panaversity program work together. The book gives you understanding, this bootcamp gives you skill, and defending your server gives you proof that someone else can check. Each stage serves a different purpose. The book is the source, the bootcamp is the practice, and the defence is the proof. The book sets the framework out in [The Panaversity AI Learning Framework: Read, Build, Defend](https://agentfactory.panaversity.org/how-to-use-this-book/#the-panaversity-ai-learning-framework-read-build-defend).

**What PALF is.** A competency-based framework for learning in the AI era. It combines structured learning, practical work with AI, and showing your own competence, in three recurring stages: Read, Build and Defend. What you could not explain or demonstrate in a defence tells you what to study, practise and improve next. It aims for self-directed learners who can use AI well and still have the knowledge, judgment and responsibility to direct and check its work. The book and Panaversity's programs are its current implementations.

**Words on this page.** *Fork*: your own copy of the project on GitHub. *Commit*: save a recorded version of your work. *Push*: send your saved work to GitHub. *Defence*: explaining your own work and the decisions you made. *Rubric*: the published list of what the grader checks. *Milestone*: an important stage in the project. *Gate*: a requirement you must pass before moving on. *Competence*: being able to do the work correctly.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/ai-learning-framework-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/ai-learning-framework-light.png">
  <img src="../assets/ai-learning-framework-light.png" alt="The Panaversity AI Learning Framework in three stages. 1, Read: the book, at home; read the pages the step names and check what you understood; it gives you understanding. 2, Build: a bootcamp step, in your own fork; do real work with AI, check it, then commit and push it; it gives you skill. 3, Defend: reviewed by a grader; explain your work with AI closed, and be graded on a public rubric, then sit the exam; it gives you proof. A dashed arrow runs from Defend back to Read: what you could not explain or show is what you study next. Below: competence first; the certificate follows." width="100%">
</picture>

## The three stages

| Stage | Where it happens | What you do | What it gives you |
| --- | --- | --- | --- |
| **Read** | *The AI Agent Factory*, chapters 12 to 20, at home | Read the lessons each step's **Learn first** section names, then check that you understood them | **Understanding:** the ideas, the words and the reasons behind them |
| **Build** | Steps 1 to 21, in your own fork, in class or on your own | Build one remote MCP server for Stockroom with Claude, test it, and commit it yourself | **Skill:** you can do the work, not only describe it |
| **Defend** | Your fork, your live server and your defence videos, reviewed by a grader | Explain your own code in project defences, reason about your server with AI closed, and pass the rubric | **Proof:** evidence that someone else can check |

## Read: the book, at home

- Each step's **Learn first** section links the book lessons to read before you build, all from chapters 12 to 20 of [*The AI Agent Factory*](https://agentfactory.panaversity.org/), and the official docs for anything the book doesn't cover yet.
- In a class, the [Student Guide](student-guide.md) lists the reading at the end of the class before, under **Read before class N**, with the lesson to read first if you are short of time.
- Check that you understood before you build: say each idea back in your own words, try the lesson's quiz, or work through it with Zia Tutor AI. The book explains; it doesn't make you able to build.

## Build: the steps, in your fork

- Steps 1 to 21 build **one remote MCP server** for Stockroom, your client. Each step adds to the same server, deploys as its own Worker, and is tested in Claude and ChatGPT.
- You work in a Claude project on a local clone of your fork, following the [Panaversity AI Method](panaversity-ai-method.md): plan with Claude, read the plan before you approve it, build, test against what the server really returns, and improve in graded rounds.
- There is no starter or solution code. Claude writes most of the code; you direct it, check it, and commit, tag and push it yourself in GitHub Desktop.
- In class, a classmate tries to break your deployed server before you commit. Each class ends with a check of your work: finish, check, commit and push it before the class ends where you can, and if you need more time, agree a completion plan with your instructor.

## Defend: proof that someone else can check

- **Project defences** at the end of each milestone (steps 4, 8, 10, 15, 18 and 21): a short recording in which you explain one tool end to end and one tenant-isolation decision in your own words. Each is pass or fail ([SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project)).
- **Reasoning without AI:** the AI-free challenges in classes 3, 7, 8, 10, 12 and 14, step 23's fault drills on your own server, and the practice questions at the end of every step.
- **Grading** by The AI Examination Board against the public rubric in [SUBMITTING.md, section 9](../SUBMITTING.md#9-how-each-step-is-graded): your code, your live server and screenshots from both clients. A cross-tenant leak fails a step outright.
- **The exam:** steps 22 to 24 measure you against the exam's domains and end with a readiness gate. Then sit Panaversity's PCDV-F, and Anthropic's CCDV-F after Part II, booked under Anthropic's own requirements.

What you couldn't explain or show in a defence, a challenge or a practice question tells you what to study, practise and improve next, so the three stages turn into a loop.

A finished project shows what was produced; a defence helps show what you understand. No single defence catches everything, which is why there is one at each milestone and an exam at the end.

**What if you can't defend your work?** Your grader tells you what to improve. Go back to the reading your grader recommends and revise your work before you try again. The goal is to learn, not to pass on the first attempt.

## Why Panaversity teaches this way

We teach this way for nine reasons, in three groups.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/ai-learning-framework-reasons-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/ai-learning-framework-reasons-light.png">
  <img src="../assets/ai-learning-framework-reasons-light.png" alt="Why Panaversity teaches this way: nine reasons, in three groups. Why practise, not only read: 1, the book and labs weren't enough; 2, the exams test applied judgment; 3, more of the work now means deciding and checking. Why defend, not only build: 4, AI makes finished work harder to judge; 5, competence, not a certificate; 6, your work becomes your portfolio. Why it works in class or alone: 7, it is built to scale across classes; 8, it trains self-directed learners; 9, the same path works in class and on your own. Below: competence first; the certificate follows." width="100%">
</picture>


**Why practise, not only read**

1. **Reading the book wasn't enough, even with labs.** In our classes, learners finished the book and its labs and still struggled to use AI on a real job. The skill needs far more practice than a chapter's lab can give.
2. **The exams test applied judgment, not just recall.** Anthropic's Claude certification exams, and Panaversity's exams written in their style, ask what you would do in a realistic situation. Practical work builds that judgment; the practice questions prepare you for the exam's format.
3. **More of the work now means deciding and checking.** Coding agents and AI Workers now do much of the doing, so more of what clients pay for is deciding what to build, checking the result and answering for it. Practice on realistic tasks is how you learn it.

**Why defend, not only build**

4. **AI makes finished work harder to judge.** An assistant can produce convincing work even when the learner doesn't understand it. A defence gives you the chance to show your own reasoning without AI (see [Defend](#defend-proof-that-someone-else-can-check)).
5. **The goal is competence, not a certificate.** Passing an exam without the skill is of no use to you or to a client, so the exam should follow from the skill, not replace it (see [Competence first](#competence-first-the-certificate-follows)).
6. **Your work becomes your portfolio.** Your fork holds your decisions, tests, evaluation results and feedback, which you can show clients and employers. Keep passwords, keys, customer data and private information out of it.

**Why it works in class or alone**

7. **It is built to scale across classes and institutes.** Shared steps, deliverables and rubrics make it easier to teach the same way everywhere; instructors still prepare and compare their grading (see [Why classes teach the steps, not the book](#why-classes-teach-the-steps-not-the-book)).
8. **It trains self-directed learners.** Reading before class, building on your own and explaining your work build the habit of taking charge of your own learning, the first of the four desired outcomes Panaversity aims for.
9. **The same path works in class and on your own.** We have seen self-learners complete our programs with no class or instructor. Classroom learners also get instructor and peer feedback; both work to the same published criteria.

## Why have both the book and the bootcamp?

Because they teach different things, and each is weaker without the other.

- **The book alone may leave you with understanding but too little practice.** You can explain an idea and still struggle to apply it to real work, and you forget what you don't practise. You don't learn to drive by reading about driving.
- **This bootcamp alone may leave gaps in your understanding.** It follows one client, one set of tools and one path. You could finish every step and still be stuck when a new client, a new product or an exam scenario changes the situation. The book gives the reasons behind each step, the principles that outlast this year's products, both AI vendors and open source side by side, and the chapters no single program covers.

So every step names the pages to read first, and the exam tests the book's ideas in situations the steps never showed you. Reading makes the building make sense; building makes the reading stick.

**What about the book's labs?** Labs are drills; this bootcamp is the match. A lab gives you focused practice with one idea. This bootcamp connects many ideas in one larger project, where decisions you make in one step affect later steps, so you come back and improve earlier work. Both matter: labs build the separate skills, and this bootcamp tests how well you combine them. We saw learners finish the labs and still struggle on a real job, which is why we don't stop there.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/ai-learning-framework-labs-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/ai-learning-framework-labs-light.png">
  <img src="../assets/ai-learning-framework-labs-light.png" alt="Book, labs, bootcamp, defence: what each gives you. The book: ideas and the reasons behind them; it gives you understanding. The labs: focused practice with one idea; a drill. The bootcamp: many chapters joined, in one project that builds on itself; it gives you skill. The defence: explain your own work, with AI closed; it gives you proof. Below: labs are drills; the bootcamp is the match." width="100%">
</picture>

## Why classes teach the steps, not the book

Panaversity's classes follow this bootcamp's steps, not the book's chapters. You read the book at home, before class. Class time goes to building, because that is where a teacher helps most: reading your plan before you approve it, showing you how to check what the AI made, and asking the question that shows whether you really understand it. Teachers call this a *flipped classroom*: the reading that used to be the lecture moves home, and the practice that used to be homework moves into the room.

Teaching from the steps also makes classes easier to run the same way. Every class uses the same steps, deliverables and rubric. Instructors still need preparation, and graders should compare their grading regularly so the rubric is applied the same way. The [Student Guide](student-guide.md) shows how the classes run.

**On your own?** The framework stays the same. Read the pages a step names, build the step in your fork at your own pace, and defend your server at each milestone. The step's checks and the grader do the checking that a teacher would do in class.

## Competence first; the certificate follows

Preparing for CCDV-F is a consequence of building and defending a real server, not a substitute for it. The 345 practice questions and the two mocks prepare you for the exam's format; the judgment its scenarios test is the judgment you built in the steps.

## Three rules that make it work

1. **Read before you build.** Building without the ideas turns the AI into the one who understands. Come to each step, and each class, having read.
2. **Build it yourself, with AI.** Direct the AI, check what it made against the evidence, and commit only what you have checked. No starter or solution code is supplied.
3. **Defend it in your own words.** If you can't explain what you submit, you haven't learned it yet ([Take charge of your own learning](take-charge-of-your-own-learning.md)).

---

[Back to the README](../README.md) · [Student Guide](student-guide.md) · [Desired outcomes](desired-outcomes.md) · [Take charge of your own learning](take-charge-of-your-own-learning.md)
