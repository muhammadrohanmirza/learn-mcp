# How to Become a Forward Deployed Engineer

> 🙏 **Credit.** This guide is based on a talk by **Muhammad Usman Akbar**, CEO and Founder of [FISTA Solutions](https://fistasolutions.com/). The talk was called *How to become a Forward Deployed Engineer in the age of AI*. Usman gave it at The University of Faisalabad on 8 December 2026, and we use it with his permission. The ideas about the role, the job and the seven-step playbook are Usman's. We made three changes. First, every tool we recommend comes from the [Agent Factory Stack](agent-factory-stack.md), the set of tools this bootcamp uses. Second, each idea points to the step where you practise it. Third, numbers from news reports are shown as what those reports say, not as facts we proved.

In this bootcamp, you work as the Forward Deployed Engineer for Stockroom, a made-up company. This guide explains what the job is in the real world, why companies want people who can do it, and how you can go from this bootcamp to your first real project for a real business. At the end there is a short [exercise](#try-it-your-first-fde-map).

## Words to know

| Word | What it means here |
| --- | --- |
| **Forward Deployed Engineer (FDE)** | A software engineer who works closely with one customer, inside that customer's business, to make AI solve a real problem there |
| **Deploy, deployment** | To put software into real use, where real people depend on it. A deployment is one such project |
| **Client, customer** | The business you build for |
| **Workflow** | The steps people follow to get a piece of work done, such as taking an order or checking a form |
| **Outcome** | The business result, such as fewer mistakes or hours saved. Not the code itself |
| **Production** | The real, live system that people use every day, as opposed to a demo or a test |
| **Vertical, industry** | One area of business, such as textile, healthcare or banking |
| **Full-stack** | Able to build every part of an app: the screen, the server and the database |
| **AI-native** | Working with AI tools as a normal part of every task, from the first day |
| **Job posting** | A job advertisement. More postings does not always mean more people were hired |
| **Pilot** | A small first trial of a new system with a few real users |
| **MCP (Model Context Protocol)** | The standard way for AI apps such as Claude and ChatGPT to use your tools and data |

## Why this job matters now

The numbers below come from news reports. We checked that the linked articles say these things. We did not check the data behind them. Also remember that a job advertisement is not the same as a job (see [Be honest about the job market](#be-honest-about-the-job-market)).

- **More job ads.** [Fortune](https://fortune.com/2026/09/03/forward-deployed-engineers-fast-growing-six-figure-silicon-valley-job-integrate-ai-with-customers-tech-careers-palantir/) reported data from Lightcast, a company that tracks job advertisements. From January to August 2026, job ads for FDEs were more than 11 times higher than in the same months of 2025 (an increase of more than 1,000 percent). Job ads for all technology jobs grew by only about 13 percent.
- **Higher pay.** The same report says the middle salary offered for FDE jobs in the United States was about $188,000 a year. For an ordinary software engineer it was about $145,000.
- **Close to home.** An [Indeed India report](https://www.ibtimes.co.in/ai-hiring-boom-pushes-fde-jobs-higher-questions-remain-907488) said that in June 2026, India had nearly 19 times as many FDE job ads as a year before. Usman believes Pakistan will follow.

## Where the job came from

The company Palantir started this job in the 2000s. ([The Pragmatic Engineer](https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers), a well-known newsletter for software engineers, tells the full story.) Palantir sent its engineers to work inside government offices and banks, so that its software would actually work there.

Later, the big AI companies used the same idea. Many businesses tried AI in a small test, liked the demo, and then could not make it work in real life. So OpenAI and Anthropic began sending engineers to help, instead of only sending presentations. By 2026, other technology companies were doing the same.

Usman sees a pattern here. When new software is powerful but hard to use, someone has to go to the customer and help them use it.

**AI models are now cheap and easy to get. What is hard, and valuable, is making them work inside a real business.** Most business AI projects fail after the demo. They meet messy data, work steps that nobody wrote down, and old systems. The FDE is the person who fixes this.

## What an FDE is: the formula

Usman first said an FDE needs three things:

1. Strong full-stack engineering skills, with AI used in every task.
2. Real knowledge of one industry.
3. Building tools that deliver a business result, not just code.

Then he checked this definition the way a customer would, and found three things missing:

- **Where the FDE works.** An FDE works with the customer, on the customer's data and systems.
- **Learning goes both ways.** What the FDE learns at the customer goes back into the product, so it gets better.
- **Trust.** An FDE must be as comfortable in a meeting with the client as in the code.

So his final formula is:

**Build** (full-stack, AI-native engineering) × **Understand** (one industry, deeply) × **Embed** (work inside the customer's world) = **you own the business result**.

> A Forward Deployed Engineer is a full-stack engineer who uses AI in everything they do. They work closely with one customer, learn that customer's industry well, and build and run AI systems inside the customer's real work. They are responsible for the business result, not just for the code.

The × signs mean the parts are multiplied, not added. So if any one part is zero, the whole result is zero.

## How an FDE is different from similar jobs

| Job | Main goal | What they deliver | Responsible for the business result? |
| --- | --- | --- | --- |
| Software engineer | Features that many customers use | Code for the product | For the feature, not the result |
| Solutions or sales engineer | Winning the sale | Demos and early samples | Sometimes |
| IT consultant | Finishing an agreed project | Settings, reports and handover documents | No. They are paid by the hour |
| **Forward Deployed Engineer** | **One customer's result, working for real** | **Live code inside the customer's systems** | **Yes. That is the whole point of the job** |

Usman based this table on job comparisons published in 2026, including a hiring guide from [Paraform](https://www.paraform.com/insights/how-to-hire-a-forward-deployed-engineer), a company that helps businesses hire engineers. Paraform puts it simply: a solutions engineer gives advice and designs the system, while an FDE writes the live code in the customer's systems and is responsible for the result.

## The FDE's job, step by step

The table shows the six stages of the job, and where this bootcamp lets you practise each one.

| Stage | What the FDE does | Where you practise it in this bootcamp |
| --- | --- | --- |
| 1. Discover | Spend time with the people who do the work. Learn how they really work, not how the rule book says they work. | Only partly. Stockroom's ask gives every step a business reason, but Stockroom is not a real company, so you cannot practise real discovery here. Practise it with a real business: use [the seven-step playbook](#the-seven-step-playbook-learn-an-industry-from-the-inside), the [exercise](#try-it-your-first-fde-map) and [your first 90-day project](#your-first-90-day-project) |
| 2. Scope | Choose one result the business can measure. | Step 2 (design tools around what users really do) and step 21 (a required core, plus extras you explain) |
| 3. Build | Make a first version in days, with AI tools, using the customer's real data. | Steps 1 to 15. You build every one into the same MCP server, with Claude |
| 4. Deploy | Make it safe for real use: security, who can see what, tests, and a person who approves important actions. | Steps 4, 6, 7 and 16 (sign-in, data rules for each company, keeping companies apart, security, asking the user to confirm), and step 18 (putting it live) |
| 5. Measure | Show the result with numbers: hours saved, fewer mistakes, more money. | Step 17 (tests, AI evaluations, logs) and step 20 (usage and price plans) |
| 6. Feed back | When the same problem keeps coming back, turn the fix into a product feature. | A small version of it: in each step's `NOTES.md` you write what went wrong and what you would change, and later steps improve what earlier steps built (step 16 makes steps 1 to 15 more secure, and step 17 runs your checks on every change). With a real client, this is how each new project gets faster |

[The Pragmatic Engineer](https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers) reports that Palantir expects its FDEs to spend about a quarter of their time at the customer's site. The rest of the time they build, and make the next project easier.

## The skills you need

An FDE is half engineer and half consultant, and fully responsible for the result.

### Technical skills

All of these use the Agent Factory Stack:

| Skill | What you use | Steps |
| --- | --- | --- |
| Building full apps | TypeScript, with Zod to check every piece of data that comes in ([why TypeScript](why-typescript-and-workers.md)) | All |
| Working with data | The Neon Postgres database and SQL, with rules so each company sees only its own data | 5 to 7 |
| Sign-in and permissions | Better Auth, for users, companies and roles, and for signing in with a company's own login system (single sign-on) | 4, 7 |
| Connecting AI to tools (MCP) | An MCP server on Cloudflare Workers, with tools, resources, skills, long tasks and events | 1 to 3, 10, 14, 15 |
| Searching by meaning in messy documents | pgvector in Neon. It finds text by what it means, not just by exact words | 8 |
| Screens inside the chat | MCP Apps: small screens, built with React, that show up inside Claude or ChatGPT | 9, 19 |
| Long and background jobs | Durable Objects, Queues and Workflows, all part of Cloudflare | 11 to 13 |
| Testing AI and keeping records | Automatic tests, AI evaluations ("evals"), logs, and asking a person before important actions | 16, 17 |
| Going live, security and payments | Putting the server live with the Cloudflare CLI (`cf`), checking for security risks, and Stripe for payments | 16, 18, 20 |

To start, you don't need to pay for an AI model yourself. Your user's AI app (Claude or ChatGPT) provides the model. Your server provides the tools, the data and the rules. You only call the Claude API yourself for evals, in step 17.

### People skills

No tool can teach you these, so practise them on purpose:

- Ask people what they **do**, not what they **want**. What they do tells you more.
- Turn a business problem into a clear written plan.
- Explain things simply, to a company boss or to a worker in the factory or office.
- Be honest about what you can deliver. Say no when people keep adding new requests.
- Learn a new industry in a few weeks.
- Take responsibility for the result, even when nobody tells you how.

## Examples from Pakistan

These are Usman's examples. Each one has a number that shows whether it worked. Each one can be built with this bootcamp's tools, as an MCP server and app that the client's staff use from their own Claude or ChatGPT. Where an example needs something this bootcamp does not teach, the table says so.

| Industry | What the FDE builds | How to measure it |
| --- | --- | --- |
| Textile | Orders from customers are read from their messages, checked and approved by staff in an MCP app, and then entered into the business's main software (its ERP). Taking orders directly from WhatsApp needs extra skills this bootcamp doesn't teach; [The AI-Native Founders Academy](https://github.com/panaversity/learn-ai-native-startup) teaches them | Hours of typing saved |
| Finance | Checking new customers' identity documents (called KYC, "know your customer"), with a person approving each one | Time to accept a new customer |
| Healthcare | Collecting patient details before a clinic visit, and giving the doctor a short summary | Patients seen per day |
| Agriculture | Advice in Urdu about crop diseases from a photo. The client's AI app looks at the photo, and your server provides approved advice that the AI can quote (step 8) | Farmers helped, and less crop lost |
| Delivery | An AI assistant that handles problems with deliveries, such as a wrong address | Fewer late deliveries |
| Your final-year project | One real business, and one work process that causes them pain | Whatever the owner cares about most |

## How FDEs get hired

The interview checks every part of the formula. Usman's description is based on [Paraform's 2026 hiring guide](https://www.paraform.com/insights/how-to-hire-a-forward-deployed-engineer).

1. **Coding test.** Can you build something quickly, with real tools? Using AI to help you code is expected. It is not cheating. Your fork of this bootcamp, with a tagged commit for every step, shows what you can do.
2. **Business problem.** You get a messy business problem. Can you break it into parts and decide what to build first? You practise this in the capstone (step 21), when you choose the core and explain your extras.
3. **Customer role-play.** You talk to someone who acts as a doubtful client. Can you listen, explain clearly and earn their trust? The recorded defences at each milestone are practice for this.

**What gets you hired: one real project for a real business, with a real number, is worth more than ten practice projects.**

## A 12-month plan from student to FDE

This is Usman's suggested plan, linked to the Panaversity programs. The stages overlap. From month 7, you should spend time with a real customer every week.

This plan is fast. It assumes you study full-time. Follow the order, but don't treat the months as deadlines. The bootcamp's own [milestones and pacing](../README.md#milestones-and-pacing) give a better idea of how long each part will take you.

| Months | Stage | What you do |
| --- | --- | --- |
| 1 to 3 | Basics | Learn to work with AI and to check its work ([Put AI Workers to Work: The CCAO-F Bootcamp](https://github.com/panaversity/learn-ai-at-work)). Then do steps 1 to 8 of this bootcamp: a real server on the internet, with sign-in and a database |
| 3 to 5 | Working with AI | Steps 9 to 15: MCP Apps, skills, saving state, and background and long jobs, built with Claude |
| 5 to 7 | AI agents | Steps 16 to 21: security, evals, going live, payments and the capstone. Then AI Workers in [Part II](https://github.com/panaversity/learn-self-improving-workers) |
| 7 to 9 | One industry | Choose one industry and talk to 20 people who work in it (see the playbook below) |
| 9 to 12 | First real project | Build for a real business with the Agent Factory Stack. Measure the result. Write it up as a case study |

## The seven-step playbook: learn an industry from the inside

Knowing one industry is a third of the FDE formula. You can learn a lot in a few weeks if you follow these seven steps. Usman took them from the founder of ContactOut, a company that the founder says now earns tens of millions of dollars a year. That story comes from Usman's talk. We could not find a public source for it, so treat it as an example, not as proof.

1. **Choose a big industry you care about.** Check four things. Is there a lot of money in it (a big company already earns a billion dollars or more)? Are customers unhappy with the tools they have now? (Their unhappiness is your chance.) Do you care enough to work in it for years? Is the problem big? (Big problems leave more room for mistakes.) In Pakistan, good choices include textile, agriculture, delivery and transport, finance, health, and freelancing.
2. **See what investors are paying for.** Investors study the future as their full-time job, so learn from their research. Look at the websites of the investment firms [a16z](https://a16z.com/) and [NFX](https://www.nfx.com/), the [Y Combinator list of companies](https://www.ycombinator.com/companies) (Y Combinator invests in new startups), the technology news site [TechCrunch](https://techcrunch.com/), and the [20VC podcast](https://www.thetwentyminutevc.com/), where investors and founders talk every week.
3. **Study 100 companies in your industry.** Find them in the Y Combinator list, on [Product Hunt](https://www.producthunt.com/) and on [Crunchbase](https://www.crunchbase.com/). Sign up for their products and try every screen. Keep a table with one row per company: how a new user starts, the price, the best feature, the weak point, and your idea for something ten times better.
4. **Learn how they find customers.** Which Google searches bring them customers? What ads do they run? (The [Meta Ad Library](https://www.facebook.com/ads/library/) shows Facebook and Instagram ads.) Which posts get the most likes and comments? Which partners sell their product for them?
5. **Talk to people with experience.** Find people who used to work at these companies on LinkedIn, and free mentors on [ADPList](https://adplist.org/). Ask them what they did, not what you should do. A short, polite message works well: who you are, what you are building and for whom, why their experience matters to you, and a request for 20 minutes at a time that suits them.
6. **Talk to 100 users before you build anything.** This is the most important step. First, learn about their world. Ask: "Walk me through a normal workday." "What is the hardest part of this task?" "What tools do you use now, and what do you dislike about them?" "What does a good result look like for you?" Only at the end, ask about your idea: "Would you pay for this? How much?" "How is it better or worse than what you use now?" Read [The Mom Test](https://www.momtestbook.com/) before your first conversation. It teaches you to ask questions that get honest answers.
7. **Build the smallest thing that is ten times better.** Take two to four weeks. Build one feature that users really need, not twenty features they will ignore. This first small version is often called an MVP (minimum viable product). Build it with the tools below.

### The tools to build with

This table replaces the tools in Usman's original slides, so that what you build for a client uses what this bootcamp teaches:

| Tool | What it does for you | Where you learn it |
| --- | --- | --- |
| Claude, in a Claude project (or the Code tab, or the `claude` command line) | Builds the app with you. You check the work and save it to GitHub yourself | Every step |
| TypeScript and Zod | TypeScript checks your code. Zod checks the data | Every step |
| Cloudflare Workers | Runs your server on the internet. The free plan is enough to start | Steps 1, 18 |
| MCP and MCP Apps | Let the client use your tools, data and screens inside their own Claude or ChatGPT | Steps 1 to 3, 9, 19 |
| Better Auth | Handles sign-in, companies and roles, including signing in with a company's own login system | Steps 4, 7 |
| Neon Postgres, with pgvector | Stores business data, keeps each company's data apart, and searches by meaning | Steps 5 to 8 |
| Stripe (in test mode first) | Collects payments, so you can earn your first money | Step 20 |

[The Agent Factory Stack](agent-factory-stack.md) explains why we chose each tool. Read [When to choose something else](agent-factory-stack.md#when-to-choose-something-else) before you replace one.

## Learn from competitors honestly

| Do | Don't |
| --- | --- |
| Study their public websites, prices, ads and job ads | Pretend to be a different company to see their demos |
| Ask for a demo using your real name, as a student founder | Apply for jobs you don't want, just to learn their secrets |
| Copy good ideas, then make them ten times better | Collect or sell people's personal data without their permission |
| Thank experts for their time, or pay them | Copy their code, designs or written content |

Your good name is the most valuable thing you have. In a small market, everyone talks to everyone. For an FDE, trust is the whole job.

## Your first 90-day project

Start this after the capstone. If a real business agrees, you can start it during the capstone.

| Weeks | What you do | What you will have |
| --- | --- | --- |
| 1 to 2 | Choose one industry. Find three local businesses that are willing to talk to you. | A business ready to work with you |
| 3 to 4 | Spend time at one business and watch how they work. Write down the work process that causes them the most pain. | A real problem, in their own words |
| 5 to 8 | Build an MCP server and app with the Agent Factory Stack and Claude, using their real data. Get their written permission first. Never put their data in your GitHub repository. | A working system |
| 9 to 10 | Put it live, behind sign-in, with a person approving every important action. Measure the work before and after. | A number that shows the result |
| 11 to 12 | Write a one-page case study (a short story of the problem, what you built and the result). Share it online. Apply for jobs. | Proof that you can do the job |

## Be honest about the job market

- **A job ad is not a job.** [A 2026 survey of Indian employers](https://www.digit.in/features/general/fde-hiring-grew-1000-globally-60-of-indian-firms-now-plan-to-hire.html) found that most companies planning to hire FDEs want three to five years of experience. Real projects for real businesses are how you make up for that.
- **Anyone can copy a job title.** Many people now write "Forward Deployed Engineer" on their CV. Few can show a real system working in a real business.
- **The skill will last, even if the name changes.** Whatever this job is called in 2030, companies will pay the person who makes AI really work in their business.

**Don't wait for the job title. Build something real.**

## Try it: your first FDE map

Reading this guide does not make you an FDE. Working with one real business does. Do this exercise once, next to whichever step you are on. It is not graded, and it does not add anything to a submission checklist.

1. Choose one local business you can reach, such as a family shop, a clinic, a factory or a friend's company. If you can, talk to the owner or a worker for 20 minutes first. Use the questions in step 6 of the playbook. Write down their words, not your guesses.
2. Ask Claude to coach you, not to give you the answers:

```text
I'm reading docs/becoming-an-fde.md. Coach me, and don't answer for me. Use simple English. The business I chose is: <what it does, and what the person I spoke to said>. Ask me questions, one at a time, to help me fit its most painful work process into the six stages of an FDE's job (discover, scope, build, deploy, measure, feed back). Then question the one result I choose to measure: does the owner care about it, and can I measure it before and after? Finally, tell me which steps of this bootcamp build what I would need, and what I would still need that the bootcamp does not teach. Don't write any code and don't change any files.
```

3. Write what you decided in the `NOTES.md` of the step you are on, under the heading `## FDE map`. Include the business, the work process in their words, the one result and how you would measure it, the steps that build it, and what is missing. This is the first page of the case study your first real project will need.

## Read next

- [The FDE 2027 Master Plan](https://agentfactory.panaversity.org/fde-2027-master-plan), the book's plan for training FDEs
- [Automating Repeatable Processes with AI](https://agentfactory.panaversity.org/automating-repeatable-processes/overview/), a case study for FDEs and AI-native startup founders: turning a client's process into one its own staff can run, with people in charge of the decisions that matter. Read it before client work
- [The Agent Factory Stack](agent-factory-stack.md), the tools you build with
- [The FDE Hackathon](fde-hackathon.md), your first chance to show what you can build
