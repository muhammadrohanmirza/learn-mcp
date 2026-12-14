# Step 19: Generative UI: An Intent-Driven Sales Dashboard

Put the bootcamp's north star to work on the sales server. A user asks in plain language, for example "show me last quarter's sales forecast", and the model chooses and fills the right widget with live Neon data, in both Claude and ChatGPT.

> 🏬 **Stockroom's ask:** Stockroom's customers' managers don't want to learn a dashboard. They want to ask "how did we do last quarter?" and get the right screen. This is the feature Stockroom will sell on.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

- [20.10 Should the AI design the screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/screens-the-ai-designs/). Fixed, approved-parts and open screens. This is the core of generative UI.
- [20.15 How do the pieces fit together?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/). Core MCP plus extensions as one connector, and common mistakes.
- [20.4 Who does a click act as?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/who-a-click-acts-as/). Who a widget action runs as.
- [20.7 What if the data holds page code?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/untrusted-text-on-the-screen/). Handling text you didn't write safely in a widget.
- [Lab 20b, a full interactive app](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/lab-review-workspace/). A worked example the size of this step.

**Official docs.** Keep these open while you build:

- [MCP Apps overview](https://modelcontextprotocol.io/extensions/apps/overview). The standard behind every widget.
- [MCP Apps: build an app](https://modelcontextprotocol.io/extensions/apps/build). Tool-to-UI linking and widget messaging.
- [Extensions client support matrix](https://modelcontextprotocol.io/extensions/client-matrix). What renders where.

**Optional viewing.** Not required, and it adds nothing to the submission checklist:

- [Generative UI for any agent, anywhere: A2UI, AG-UI, MCP Apps, and more](https://www.youtube.com/watch?v=UsMDkEsR-ok) (Google Cloud Tech, a Google Cloud Next 2026 session; the speakers include Ido Salomon, a co-creator of MCP Apps). Watch it as background on generative UI beyond this bootcamp, especially the MCP Apps part and the comparison of approaches. The talk also covers A2UI and AG-UI, which need a chat front end you host yourself, so this bootcamp leaves them out on purpose and your dashboard stays an MCP App that works in Claude and ChatGPT. See the note in [step 9](../step-09-generative-ui-mcp-apps/README.md#learn-first).

## Why this step matters

This is the bootcamp's north star, Generative UI + MCP: an app built around intent instead of navigation. The interface comes out of the user's request, and MCP supplies the tools, data, skills and governance behind it. It is also the last feature the sales server gets: step 20 puts a price on it, and in the step 21 capstone you build a new product from the same parts.

## Why this technology in an MCP server: Generative UI

- **What it is.** Generative UI means the model chooses which screen to show, and fills it, from what the user asks, instead of the user navigating menus. Your server supplies a library of well-described widgets and the data behind them.
- **Why an MCP server uses it.** MCP is how the model reaches your tools, data and widgets, and MCP Apps is how the chosen screen reaches the chat. The server's job is to make the right screen easy to choose and safe to show.
- **What it solves.** Fixed dashboards that never quite match the question, and one-widget-per-tool designs that can't combine views.
- **Alternatives.** A fixed dashboard app, one fixed widget per tool (step 9), or letting the model generate its own HTML ("open screens" in book lesson 20.10), which is harder to keep safe.

**In the Agent Factory Stack.** The dashboard is the connector-native idea in full: the model chooses the screen, and your server supplies the capabilities and data. See [From a traditional app to a connector-native app](../docs/agent-factory-stack.md#from-a-traditional-app-to-a-connector-native-app) in the stack guide.

## What you will learn

- Design a widget library that the model can compose from
- Map user intents to tools, skills and widgets
- Feed widgets from everything the server already has: Neon data, the draft order in each user's Durable Object, import status from the queue, and report runs from the Workflow
- Evaluate the result with real prompts in Claude and ChatGPT
- Reflect on where generative UI helps, and where a fixed UI is better

## What you will build

A complete, deployed sales-insights server where the dashboard is generated from the user's intent.

## Key concepts

- **Intent over navigation**: No menus. The request drives the interface.
- **Composable widgets**: Small, well-described components the model can choose from.
- **Governance**: Auth, annotations and confirmations keep generative UI safe.

## Outline

1. The dashboard brief and architecture
2. Building the widget library
3. Intent-to-UI mapping with tools and skills
4. Putting it together
5. Evaluation in Claude and ChatGPT
6. Retrospective: where generative UI helps, and where a fixed UI is better

## Prerequisites

- [Step 18](../step-18-deploy-and-test/)
- The tools and accounts listed in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)).

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 18 code into `step-19-generative-ui-dashboard/`.**

```text
Copy my step-18 code into step-19-generative-ui-dashboard/ and set it up as a new step by following "Copying a step" in AGENTS.md, so it deploys as learn-mcp-step-19 with its own resources and my earlier steps keep working while they are graded. Before you create anything, list what you will copy, rename and create, and tell me anything I have to do by hand.
```

**2. Switch to plan mode and design the dashboard.**

```text
Design the dashboard: an intent-driven sales dashboard where the user asks in plain language and the model chooses and fills the right widgets with live Neon data. Map ten example intents to the tools, skills and widgets each one needs.
```

**3. Build the widget library.**

```text
Refactor the widgets into a small composable library (KPI card, table, chart, form, report) with consistent props and theming, and descriptions that help the model pick between them.
```

**4. Wire intents to the UI.**

```text
Update the tools and the monthly-sales-review skill so each example intent produces the right combination of widgets. Add any missing tools.
```

**5. Evaluate.**

```text
Write an evaluation script of 20 realistic prompts with the expected tool and widget for each. Help me run them in Claude and ChatGPT and record the results.
```

**6. Reflect and polish.**

```text
Summarize where generative UI worked well and where a fixed UI would have been better, then write it up in step-19-generative-ui-dashboard/NOTES.md (leave the bootcamp's README.md unchanged).
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A manager asks "how did we do last quarter?". The server has a sales chart, a KPI card and an orders table. Which design lets the model build the right screen safely? *Choose one.*

- **A.** Let the model write a new HTML page for each answer, so every screen is unique
- **B.** A single KPI card for every question, since it sums up the quarter best
- **C.** A library of approved, well-described widgets the model can choose and combine
- **D.** A menu inside the chat where the manager picks and orders the widgets before asking

**2.** The dashboard widget asks the server for "sales for company 42" when a user clicks a filter. What should the server do? *Choose one.*

- **A.** Return company 42's sales, because the widget was rendered for that company
- **B.** Return company 42's sales, if the widget's request arrived through the host
- **C.** Ask the model to confirm the company before answering the widget
- **D.** Ignore the company in the request, using the signed-in user's company instead

**3.** A product name like `<script>…</script>` appears in a dashboard KPI card and runs. What is the right fix in the widget? *Choose one.*

- **A.** Render names as text with React, never as raw HTML
- **B.** Escape angle brackets in names when they are saved
- **C.** Limit product names to 40 characters when they are imported
- **D.** Strip script tags from names with a regex first

**4.** The dashboard works well in Claude. In ChatGPT, the model uses one widget for every question. What should the team do first? *Choose one.*

- **A.** Rewrite every tool description at once to name ChatGPT's widget style
- **B.** Switch the widgets to ChatGPT's own Apps SDK calls in that client
- **C.** Add a note to each tool result telling ChatGPT which widget fits best
- **D.** Run the eval prompts in ChatGPT, then fix descriptions where it fails

**5.** A teammate wants the dashboard's order-entry widget to submit orders without any server check, because the model only shows it to managers. What is wrong? *Choose one.*

- **A.** Nothing, because only managers are ever shown the widget
- **B.** The widget should check the user's role in its own code before it submits
- **C.** Visibility is not a permission; the server must check the role
- **D.** Orders should be submitted by the model, not by a widget

**6.** A user asks for "pending imports and my draft order". Which sources should the composed screen draw on? *Choose one.*

- **A.** Only Neon, because every screen must come from the business database
- **B.** The import status in Neon and the draft in the user's Durable Object
- **C.** The import queue's pending messages, and the draft copied into KV
- **D.** Neon for both, after the tool copies the draft from the Durable Object

**7.** A dashboard result includes every order for the quarter so the widget can draw a chart. The chat slows down. What is the fix? *Choose one.*

- **A.** Total on the server, and send only what the chart needs
- **B.** Send the orders in pages, and let the widget fetch more
- **C.** Draw the chart as an image on the server and send the image
- **D.** Send the orders with only their date and amount fields

**8.** This bootcamp's `CLAUDE.md` holds a single line, `@AGENTS.md`. What does that line do when Claude Code starts a session in the repo? *Choose one.*

- **A.** It asks Claude to hand step work to a subagent named AGENTS defined in the repo
- **B.** It imports the contents of `AGENTS.md` into the instructions Claude Code loads
- **C.** It links `AGENTS.md`, which Claude opens only when a prompt asks it to read it
- **D.** It marks `AGENTS.md` as protected, so Claude Code asks before it edits the file

**9.** A teammate asks what the model knows about a dashboard it just showed. Which statement is right? *Choose one.*

- **A.** It sees the rendered pixels and can describe them to the user
- **B.** Only what it remembers from its own earlier answers in the chat
- **C.** It knows everything the user clicks, as soon as it happens
- **D.** Only what the tool result and the widget's updates tell it

**10.** A designer sends a screenshot of how the sales dashboard should look. The developer wants Claude Code to match it in the React widget. What is the best way to give Claude the design? *Choose one.*

- **A.** Attach the screenshot to the prompt, and ask for a plan that maps it to components
- **B.** Upload it to an image host first, then paste its link so Claude can open it later
- **C.** Ask Claude to generate the widget, then attach the screenshot to review it after
- **D.** Save it in the repo and mention its file name, without asking for a plan first

**11.** Clerks enter orders hundreds of times a day, always with the same fields. Should this be a generative screen? *Choose one.*

- **A.** Yes: the model should build the order form fresh each time, so it fits the clerk's request
- **B.** Yes: generative UI is quicker for users than a fixed screen, as the model picks only the fields needed
- **C.** No: a fixed screen suits a frequent, known task; generative UI suits managers' varied questions
- **D.** No: order entry belongs outside the chat, and nothing about it should appear in a widget

**12.** "How did we do last quarter?" should reliably produce the same kind of screen. How should the team connect this intent to the building blocks? *Choose one.*

- **A.** Map the intent to a skill naming the tools to call with the widgets to use, tested in the eval
- **B.** Add the phrase to every widget's description, so the model links it to all of them
- **C.** Hard-code the question in the server, so that exact phrase returns a saved dashboard every time
- **D.** Let the model decide each time, as generative UI means that no fixed mapping is needed at all

**13.** The model composes a dashboard by sending a layout of widget types and their data. What should the server accept? *Choose one.*

- **A.** Any layout the model sends, as the widgets all run in a sandbox and can't cause any harm there
- **B.** Any widget type, as long as its name starts with `ui://`, which proves the server made it
- **C.** Raw HTML from the model, so that it can add a widget the library doesn't have yet
- **D.** Only approved widget types, checked against a Zod schema, with anything else falling back to text

**14.** A margin column should be visible only to admins, but members see it in the dashboard. Where should the fix go? *Choose one.*

- **A.** In the widget, which hides the margin column when the user's role is `member`
- **B.** In the server's tool, which leaves margin out unless the caller's role allows it
- **C.** In the skill, which tells the model not to show the margin column to users with the member role
- **D.** In the widget's CSS, which makes the margin column invisible for everyone but admins

**15.** A user changes a filter in the dashboard from March to April. When they then ask, "why did it drop?", the model answers about March. What should the widget do? *Choose one.*

- **A.** Nothing: the model reads the screen after each change, so it already knows what the widget shows
- **B.** Report the new filter to the host as model context, so the model's next answer uses it
- **C.** Send a chat message in the user's name saying that the filter has changed from March to April
- **D.** Refresh the whole conversation, so that the model starts again from scratch with the April data

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. C.** Composing from approved parts keeps the screen safe while following intent. (A) is open generation, (B) ignores intent, and (D) brings back navigation. *Domain 8, Tools and MCP (8.3 Capability Mechanism Selection). Read:* [20.10 Should the AI design the screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/screens-the-ai-designs/)

**2. D.** The company comes from the verified token, never from what the widget sends. (A) trusts the widget, (B) still lets the widget choose the company, and (C) asks the model to authorise. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [20.4 Who does a click act as?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/who-a-click-acts-as/)

**3. A.** Text you didn't write is rendered as text. (B) fixes the wrong layer and changes stored data, (C) still leaves room for a short script, and (D) is a filter that misses other ways to run code, such as event attributes. *Domain 7, Security and Safety (7.1 Prompt Injection and Jailbreak Defense). Read:* [20.7 What if the data holds page code?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/untrusted-text-on-the-screen/)

**4. D.** Evaluate in each client and fix what the evidence shows. (A) rewrites everything before knowing which tools fail, (B) swaps the standard API for a client-only one, and (C) stuffs guidance into results instead of measuring and fixing descriptions. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [20.15 How do the pieces fit together?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/)

**5. C.** Hidden or shown, the server decides who may act. (A) trusts the UI, (B) checks in code that runs on the user's side, and (D) doesn't add a check. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [20.5 Does hiding a tool protect it?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/hidden-is-not-protected/)

**6. B.** Feed each widget from the store that holds that piece. (A) misses the draft, (C) reads a queue that isn't a queryable record and a KV copy that can be stale, and (D) makes a second copy of the draft that can drift from the Durable Object. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [20.15 How do the pieces fit together?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/)

**7. A.** Send what the screen needs. (B) spreads the same orders over several calls, (C) loses interactivity and theming, and (D) trims each order but still sends every one when the chart needs only totals. *Domain 6, Prompt and Context Engineering (6.1 Context Management for Long-Running Sessions). Read:* [20.8 What does the model know about the screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/what-the-model-knows-about-the-screen/)

**8. B.** An `@path` line in `CLAUDE.md` imports that file, so the rules in `AGENTS.md` load at the start of every session. (A) confuses it with subagents, (C) understates it, and (D) is a job for permission rules, not imports. *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [12.4 Rules the agent reads](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/rules-the-agent-reads/)

**9. D.** The model sees the tool result and what the app explicitly shares, not the screen itself. (A) and (C) overstate it, and (B) understates it. *Domain 2, Applications and Integration (2.2 Application Boundary and Surface Behavior). Read:* [20.8 What does the model know about the screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/what-the-model-knows-about-the-screen/)

**10. A.** Claude Code accepts images, and a plan checks its reading before code is written. (B) adds a step and may not be reachable, (C) shows the design only after the code is written, and (D) gives the image but skips the plan that catches a misreading. *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.3 Permissions, and plan before you act](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/permissions-and-plan/)

**11. C.** Generative UI helps when needs vary; for a repeated task, a fixed screen is faster and more predictable. (A) adds variation where users want the same thing every time; (B) overstates it; and (D) goes too far; a fixed widget in the chat can serve it well. *Domain 1, Agents and Workflows (1.1 Architecture and Runtime Selection). Read:* [20.10 Should the AI design the screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/screens-the-ai-designs/)

**12. A.** Intent over navigation still needs a plan: a skill gives the steps, and the eval checks them. (B) makes every widget match, (C) breaks on any other wording, and (D) leaves the result to chance. *Domain 8, Tools and MCP (8.3 Capability Mechanism Selection). Read:* [20.15 How do the pieces fit together?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/)

**13. D.** Composing from approved parts keeps screens safe and predictable, and a schema enforces the list. (A) trusts the sandbox for everything, (B) accepts any name, and (C) moves to open screens, which this step doesn't use. *Domain 6, Prompt and Context Engineering (6.3 Structured Output and Defensive Parsing). Read:* [20.10 Should the AI design the screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/screens-the-ai-designs/)

**14. B.** Data a user may not see is never sent to them; the server decides by role. (A) sends the data and trusts the page to hide it, (C) asks the model to enforce a rule, and (D) still sends the data. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [20.4 Who does a click act as?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/who-a-click-acts-as/)

**15. B.** The model knows only what the widget tells it, so a widget reports state that matters to the conversation. (A) is the mistake: the model doesn't see the screen; (C) puts words in the user's mouth; and (D) throws away the conversation. *Domain 6, Prompt and Context Engineering (6.1 Context Management for Long-Running Sessions). Read:* [20.8 What does the model know about the screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/what-the-model-knows-about-the-screen/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-19-generative-ui-dashboard/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] Tenant isolation: every dashboard intent and widget is scoped to the caller's company
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing two different intents producing two different dashboard widgets in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-19-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [Generative UI + MCP: The New Stack for AI-Native Applications (ODSC)](https://odsc.medium.com/generative-ui-mcp-the-new-stack-for-ai-native-applications-b62af183f2aa)
- [MCP Apps overview](https://modelcontextprotocol.io/extensions/apps/overview)

---

← [Step 18: Deploying and Testing on claude.ai, Claude Desktop and ChatGPT](../step-18-deploy-and-test/) · [Roadmap](../README.md#roadmap) · [Step 20: Billing and Distribution: Charging for Your Server and Listing It](../step-20-billing-and-distribution/) →
