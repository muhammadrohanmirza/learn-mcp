# Submitting Your Work

This bootcamp is also an assignment. You do all your work in **your own fork** of this repository, and you submit your fork once through the [submission form](https://forms.gle/u1m8F7UjDJxk3J9M6). The grader reads everything else from your fork: your code, your step tags, your notes and your screenshots.

> ⛔ **Do not open pull requests to this repository.** Pull requests to `panaversity/learn-mcp` are not how you submit, and they will be closed without review. Your work stays in your fork. If you have a question, [create an issue](https://github.com/panaversity/learn-mcp/issues) instead (see [Getting help](#getting-help)).

## 1. Fork the repository

1. Sign in to GitHub and open https://github.com/panaversity/learn-mcp.
2. Click **Fork**, then choose your own account as the owner.
3. Keep the repository name `learn-mcp`, and leave **Copy the `main` branch only** checked.

Your fork is public, like the original. Never commit secrets (see [Keep secrets out of git](#7-keep-secrets-out-of-git)).

## 2. Clone your fork

Clone **your fork**, not the original. This bootcamp uses [GitHub Desktop](https://desktop.github.com/download/) for your own Git work, beside Claude, and Claude never commits or pushes for you.

In [GitHub Desktop](https://desktop.github.com/download/), signed in to your GitHub account, choose **File → Clone Repository**, pick `<your-username>/learn-mcp` on the **GitHub.com** tab, choose where to save it, and click **Clone**. When GitHub Desktop asks how you plan to use this fork, choose **For my own purposes**, because you never send work back to the bootcamp repo.

<details>
<summary>Prefer the command line?</summary>

```bash
git clone https://github.com/<your-username>/learn-mcp.git
cd learn-mcp
git remote add upstream https://github.com/panaversity/learn-mcp.git
git remote -v   # origin = your fork, upstream = the bootcamp repo
```

</details>

Then set up your Claude project: add your cloned `learn-mcp` folder (the repo root) and your GitHub fork to it, and tell it never to commit or push. [How we work](README.md#how-we-work-local-first-human-in-the-loop) in the main README has the steps.

## 3. Keep your fork in sync

New steps and fixes are added to the bootcamp repo over time. Pull them into your fork before starting each step.

1. **On GitHub:** open your fork and click **Sync fork → Update branch**.
2. **In GitHub Desktop:** click **Fetch origin**, then **Pull origin**, to bring the update to your computer.

<details>
<summary>Prefer the command line?</summary>

```bash
git checkout main
git fetch upstream
git merge upstream/main
git push origin main
```

</details>

To avoid merge conflicts when you sync:

- **Don't edit the bootcamp's own files**: `README.md`, `AGENTS.md`, `SUBMITTING.md`, `.claude/skills/`, and the `README.md` inside each step folder.
- Put your own notes in a `NOTES.md` inside the step folder instead.

## 4. Do the work in each step folder

- Start with the readiness check in [`step-00-readiness-check/`](step-00-readiness-check/). It isn't graded, but it tells you which book lessons to read before you build.
- Then work through the steps in order, starting with [`step-01-hello-world/`](step-01-hello-world/).
- Follow the **Build it with Claude Code** section in each step's README, working in a thread of your bootcamp's Claude project.
- All your code for a step goes inside that step's folder. Each step starts from a copy of your previous step's code.
- Commit often, with clear messages. In GitHub Desktop, read the diff in the **Changes** tab, write a summary such as `step-01: add greet and get_time tools`, click **Commit to main**, then **Push origin**. Claude doesn't commit for you (your project's instructions tell it not to), so every commit is one you have read.

## 5. Deploy to your own accounts

Every student deploys to **their own** accounts:

- **Cloudflare:** your own Workers deployment (`*.workers.dev` or your own domain). Each step is its own Worker named `learn-mcp-step-NN`, so deploying step 2 doesn't replace step 1
- **Neon:** your own project, from step 5, with one branch per step (`step-05`, `step-06` …). Each step's first prompt creates its branch, so a later step's migrations never break an earlier step that is still being graded. Once a step's grade is in you may delete its branch, which you'll need to do on Neon's Free plan (see [Costs and cleanup](docs/costs-and-cleanup.md))
- **Claude and ChatGPT:** connect your deployed server as a custom connector in claude.ai or Claude Desktop, and in ChatGPT as a custom MCP server

Keep each step's server running until it has been graded, and write its live `/mcp` URL at the top of that step's `NOTES.md`, so the grader can find the server for every step, not only the last one.

## 6. Tag each finished step

When a step is finished, deployed and tested, and its screenshots are committed (see [section 8](#8-submit-your-work)), tag the commit and push the tag in GitHub Desktop:

1. Open the **History** tab, right-click the step's last commit, and choose **Create Tag…**.
2. Name it `step-01-done` and click **Create Tag**.
3. Click **Push origin**. It sends the tag to your fork with any unpushed commits.

Check the tag appears under **Tags** on your fork's GitHub page.

Use the tag names `step-01-done`, `step-02-done` … `step-24-done`. The grader reviews the code at your tag, so make sure everything for the step is committed before you tag.

Tags are final: never move or delete a tag you have pushed, because the grader may already be reviewing it. If you need to fix something after tagging, commit the fix, add a new tag with a version suffix (for example `step-01-done-v2`) the same way, and push it. The grader reads the highest version of each step's tag.

## 7. Keep secrets out of git

- Store secrets with `cf workers secrets update`, and keep local values in `.dev.vars`. The repo's `.gitignore` already keeps `.dev.vars`, `node_modules/`, `.cloudflare/` and `.wrangler/` out of git, so don't remove those lines.
- Never commit `.dev.vars`, API keys, database connection strings or tokens. Commit a `.dev.vars.example` with placeholder values instead.
- If you commit a secret by accident, **rotate it right away** (create a new key or password). Deleting the commit isn't enough, because your fork is public.

## 8. Submit your work

You submit **once**, through the form, and your work is judged from your fork. So push everything first, then fill in the form.

**📝 Submission form: [https://forms.gle/u1m8F7UjDJxk3J9M6](https://forms.gle/u1m8F7UjDJxk3J9M6)**

Taking part in the [FDE Hackathon](docs/fde-hackathon.md)? This is the same form. Submissions close on **Sunday 17 January 2027, 11:59 PM (PKT)**.

**Before you submit, for every step you finished, your fork has:**

- the step's code, committed and pushed, with its `step-NN-done` tag;
- the step's screenshots, saved in the step's folder as **`claude.png`** (the step working in claude.ai or Claude Desktop) and **`chatgpt.png`** (the same thing in ChatGPT). The step's submission checklist says what they must show. If a step needs more than one picture for a client, add more files with clear names, such as `claude-2.png`. Crop out anything private (email addresses, other chats, keys) before you commit them, because your fork is public. Commit them before you tag the step;
- the step's `NOTES.md`, with its live `/mcp` URL at the top and, for a milestone step, the link to its defence video (see [Defend your project](#10-defend-your-project)).

The exam-preparation steps 22 to 24 are different: they deploy nothing, so they need no screenshots and no live URL, only the files their submission checklists list, in their `work/` folders. If you finished them, enter `24` as the last step you completed, and give the live URL of your step 21 server (or your latest server step).

**The form asks for:**

| Field | Example |
| --- | --- |
| Your name and contact details, where you study and your roll number or student ID | |
| Your fork's URL | `https://github.com/<your-username>/learn-mcp` |
| The last step you completed | `8` |
| Live MCP server URL of that step | `https://learn-mcp-step-08.<your-subdomain>.workers.dev/mcp` |
| Link to your project defence video (optional) | Your latest defence, if you have reached a milestone (steps 4, 8, 10, 15, 18 or 21) |

The form states its own deadline, and you can edit your response until then, so submit when your fork is ready and update your answers if you finish more steps. The form has no place to upload files: screenshots, tags and notes all come from your fork.

Each step's README ends with a **Submission checklist** listing exactly what that step needs.

## 9. How each step is graded

Each step is graded out of 10. A step passes at 7, and the grader reviews the code at your `step-NN-done` tag, the screenshots in the step's folder and the step's live server (the URL in the form for your last step, and the one in `NOTES.md` for earlier steps).

| Criterion | Points | What the grader checks |
| --- | --- | --- |
| Works in Claude | 2 | The step's tools (and widgets, from step 9) work in claude.ai or Claude Desktop, as `claude.png` in the step's folder shows |
| Works in ChatGPT | 2 | The same in ChatGPT as a custom MCP server, as `chatgpt.png` shows. For an extension a client doesn't support yet, your NOTES.md records the support status and the fallback works |
| Builds what the step asks | 2 | Everything in the step's **What you will build** and **Submission checklist** is there, inside the remote MCP server |
| Design and code quality | 1 | Clear tool names, descriptions and schemas, correct annotations, recoverable errors, no state kept in the Worker's memory, readable code |
| Security and tenant isolation | 2 | No secrets in git, inputs validated, every data access scoped to the signed-in user and their company (from step 4), and from step 7 the cross-tenant suite passes and the step's tenant-isolation checklist item is met |
| NOTES.md | 1 | A short explanation, in your own words, of what you built, the choices you made and how to run it, plus the three [reflection](docs/take-charge-of-your-own-learning.md#after-each-step-reflect) lines: what you learned, what was hard and how you got past it, and what you will learn next on your own |

**Project defence (steps 4, 8, 10, 15, 18 and 21):** these steps end a milestone, and each needs a recorded defence (section 10) as well as the points above. The defence is pass or fail. A step that needs one doesn't pass without it, however many points it scores, and it doesn't pass if the defence shows you can't explain your own code. A failed defence can be re-recorded once.

**Automatic fail for the step:** any way for one company to reach another company's data (or, from step 20, to change another company's plan or usage), a committed secret that wasn't rotated, a server that can't be reached at the URL you gave for it, or code copied from another student.

**Exam preparation (steps 22 to 24)** is graded pass or fail, not out of 10, and is not part of the hackathon judging. A step passes when every item in its submission checklist is in its folder, done honestly: the work marked "without AI" written by you, every score matching its screenshot or scorer output, and the step 22 scorer's tests passing. Meeting the readiness gate is not required to pass step 24; an honest plan to meet it is. A step fails if you copy a question from the book's sample exam or from the mocks into a file you wrote (your `work/` files or `NOTES.md`) or into an AI chat, or if a score is invented. The mock files that come with the bootcamp in `step-24-timed-practice/` don't count. These steps don't change how steps 1 to 21 are graded, and the practice questions at the end of every step are not graded at all.

**Capstone (step 21)** is graded out of 20: the 10 points above, plus up to 10 more: every Core row of the requirements table (3), extras that are justified and kept simple, with no technology added without a client need (2), the evaluation results (2), CLIENT.md with the client's acceptance tests (1), the architecture and handover notes (1) and the demo video (1). It passes at **14 of 20**, with at least 7 of the first 10. The automatic fails above apply to the capstone too, whatever its total: a cross-tenant leak, an unrotated committed secret, an unreachable server, copied code, or (if you built billing) a way for one company to get another's plan or be charged for another's usage. The capstone also needs its project defence, which is separate from the three-minute demo video: the demo shows the product to a client, and the defence explains the code to the grader. The capstone is complete only when `NOTES.md` also has the required-reading paragraph: after reading [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/) and the three pages after it, which service you would sell first, to whom, and at what price per result. It earns no points, but a capstone without it is returned as incomplete.

**The ranking.** Graded forks are listed, by grade out of 1000, in the **[Official All Pakistan FDE and AI-Native Startup Founders Ranking](RANKING.md)**, with the date each was graded. The detailed feedback from The AI Examination Board stays private to you.

## 10. Defend your project

Claude Code writes much of your code, so the bootcamp checks that you understand what it wrote. At the end of each milestone (steps 4, 8, 10, 15, 18 and the step 21 capstone) you record a short **project defence**: a screen recording, with your voice, of you walking through your own code. It is the same conversation a client or an interviewer will have with you.

**Length:** up to five minutes (up to ten for the capstone). **Where:** any link the grader can open without signing in, such as an unlisted YouTube video or a shared Loom or Google Drive file. Put the link in that step's `NOTES.md`, and give the link to your latest defence in the form.

Cover these four things, in your own words:

1. **It works.** Show the step running in Claude or ChatGPT, in under a minute.
2. **One tool, end to end.** Open the code at your tag and follow one tool call from its input schema through auth and tenant context to the data it reads or writes, and back to what the model sees.
3. **One tenant-isolation decision.** Pick one decision that keeps one company's data away from another's, and explain where the company comes from (never from tool input), what stops another company's data from coming back, and which test proves it. In step 4, this is how a user's company is chosen and how it scopes their notes' keys.
4. **One change you made.** Something Claude proposed that you changed, refused or fixed, and why.

Talk, don't read: a script written by an AI and read aloud doesn't count as a defence. The grader may also ask any student for a short live defence on a call, at random or when the code and the recording don't match.

## Getting help

- Re-read the step's README and ask Claude (in a thread of your Claude project) to explain whatever is unclear.
- Still stuck, or found a prompt or a link that doesn't work? [Create an issue in the bootcamp repo](https://github.com/panaversity/learn-mcp/issues). Search the open issues first, name the step in the title, say what you tried, and never paste a key, a token or a connection string.
- Issues are for questions only. Your work is still submitted from your fork, once, through the [submission form](https://forms.gle/u1m8F7UjDJxk3J9M6), never as a pull request and never as an issue.
