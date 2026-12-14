# Step 08: Search by Meaning with pgvector: Answers That Cite or Abstain

Clients' questions are often about their documents, not their tables: "can I give a 15% discount to a new customer?", "what's our returns rule for opened items?", "do we sell anything for cold storage?". Searching for the same words misses most of these, because people don't use the policy's exact words. In this step your MCP server searches by **meaning** with **pgvector**, the Postgres add-on for embeddings, inside the same Neon database, the same tables and the same row-level security as the rest of the business data. Every answer cites the document and line it came from, the search **abstains** when nothing is close enough, and a fixed question set measures retrieval so a change that makes it worse fails the build.

> 🏬 **Stockroom's ask:** Customers keep asking questions their tables can't answer: discount rules, return policies, what the catalog says about cold storage. Stockroom wants answers from each customer's own documents, with the source cited, and an honest "not covered" when nothing fits.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

- [19.13 How does a search find a rule by its meaning?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/retrieval-from-zero/). Passages, embeddings, vectors, similarity search and an index, with every search kept inside one company.
- [19.14 Where does a search by meaning go wrong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/embeddings-and-pgvector-in-depth/). Cosine distance, what embeddings miss, search by words beside search by meaning, and what a vector costs.
- [19.15 What if the policies do not answer the question?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/answers-that-cite-or-abstain/). Citations, a threshold, and saying plainly when the documents don't answer.
- [19.16 How do you know the search still works?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/measuring-retrieval/). A fixed question set that fails the build before a user sees a wrong citation.
- [Field guide F4, Embeddings and vectors from zero](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f4-embeddings-and-vectors-from-zero). The book's model (`bge-m3` on Workers AI, 1,024 dimensions), its free allowance, and a test embedder for CI.
- *Refresh:* [19.8 What if a query forgets its company filter?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/row-level-security/) and [19.9 What if the last call's company is still set?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/one-company-per-transaction/). Passages and embeddings live under the same rules as every other row.

**Official docs.** Keep these open while you build:

- [Neon: the pgvector extension](https://neon.com/docs/extensions/pgvector). Enabling pgvector, the `vector` type, distance operators and indexes on Neon.
- [Cloudflare Workers AI: bge-m3](https://developers.cloudflare.com/workers-ai/models/bge-m3/). The embeddings model the book uses, called from the Worker.
- [Cloudflare Workers AI: bindings](https://developers.cloudflare.com/workers-ai/configuration/bindings/). The `AI` binding your Worker uses to embed text.
- [Cloudflare Workers AI: pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/). The daily free allowance and what embedding costs beyond it.
- [PostgreSQL: full-text search](https://www.postgresql.org/docs/current/textsearch.html). Search by words, for codes and names that embeddings miss.

## Why this step matters

A model that answers a policy question from memory, or from the closest wrong rule, can cost a client real money: a discount that wasn't allowed, a refund that shouldn't have been given. Retrieval that cites its source lets a person check the answer in seconds, and abstaining when nothing fits turns "a confident wrong answer" into "the policies don't cover this, ask your manager". Doing it inside Postgres, under the same row-level security, means search by meaning adds no new way for one company to see another's documents. This is the most-requested feature in client MCP work, and the one most often built unsafely.

## Why this technology in an MCP server: pgvector and retrieval on Neon

- **What it is.** An embeddings model turns text into a list of numbers (a vector) so that texts with similar meaning get similar numbers. pgvector stores those vectors in a Postgres column and finds the nearest ones by cosine distance (`<=>`), with an index once the table grows. Retrieval splits documents into short passages, embeds each one, and returns the passages closest to the question.
- **Why an MCP server uses it.** The model can only answer from what your tools return. A search tool that returns the right passages, with their document and line, lets the model answer from the client's own documents and cite them, in Claude and ChatGPT alike.
- **What it solves.** Questions phrased in the user's words rather than the document's ("PO" for "purchase order"), answers no one can check, confident answers to questions the documents don't cover, and a separate vector database with its own copy of every company's data.
- **Alternatives.** A dedicated vector database (another service, another copy of the data and another place to enforce tenancy), search by words only (misses meaning), or putting whole documents in the prompt (costly, and the citation points at nothing). The book keeps vectors in Postgres with pgvector, so one database and one set of rules covers both.

**In the Agent Factory Stack.** pgvector is the stack's search by meaning, kept inside the system of record instead of a separate vector database such as Vectorize. See [Why these foundations](../docs/agent-factory-stack.md#why-these-foundations) in the stack guide.

## What you will learn

- Explain passages, embeddings, dimensions, cosine distance and nearest-neighbour search, and predict what a search returns before you run it
- Split documents into one passage per rule, each stored with its document and line number, so every answer can cite exactly where it came from
- Embed passages and questions with the same model (`bge-m3` on Workers AI), and check every vector has the expected 1,024 dimensions
- Store passages and their embeddings in Neon under the same forced row-level security as every other table, and search only the signed-in company's passages
- Return cited passages, and abstain below a similarity threshold instead of offering the closest wrong passage
- Measure retrieval with a fixed question set ("found in the top three", and abstains where it should), and fail the build when it gets worse
- Know when to add search by words (codes, SKUs, names) beside search by meaning, and when to add a vector index, using `EXPLAIN`

## What you will build

The step 7 multi-tenant sales server, now with search by meaning:

- A migration that enables pgvector and adds `policy_documents` and `policy_passages` (`org_id`, document, line, text, `embedding vector(1024)`), plus an embedding column on `products` for their descriptions, all with forced row-level security and the company in every key.
- Sales policies for two companies (discounts, returns, credit terms, each a short list of numbered rules, with one company's discount limit lower than the other's), loaded by `npm run embed`.
- `search_sales_policy` (read-only): returns up to three passages with document, line and similarity, or `abstained: true` with a message telling the model to say the policies don't cover it.
- `find_products` (read-only): finds products by meaning from their descriptions ("something for keeping vaccines cold"), scoped to the company.
- `add_policy_document` (admin only): splits a new document into one passage per rule, embeds it through the Worker's `AI` binding and stores it, replacing the previous version of that document.
- `evals/retrieval.json`: twelve questions, six per company (five the policies answer and one they don't), each with the expected document and line or `abstain`. `npm run eval:retrieval` reports found-in-top-three and abstention, and CI fails if either drops.
- A deterministic test embedder for unit tests and CI, so tests need no network, and the real model for the measured run.

## Key concepts

- **Passage**: One short piece of a document, such as one rule, stored as one row with its document and line number.
- **Embedding**: A list of numbers a model makes from text, so that texts with similar meaning get similar numbers. Stored in a `vector` column.
- **Dimensions**: The length of that list. The column type must match the model, here `vector(1024)`.
- **Cosine distance**: How far apart two embeddings point, written `<=>` in pgvector. Smaller means closer in meaning.
- **Threshold and abstain**: The lowest similarity the search accepts. Below it, the tool says it found nothing close enough.
- **Citation**: The document and line returned with every passage, so a person can check the answer.
- **Question set**: A fixed list of questions with the passage that should come back, or `abstain`, run on every change.
- **Hybrid search**: Search by words and by meaning, merged. Worth adding only when the question set shows it helps, for example with product codes.
- **Vector index (HNSW)**: An index that finds near neighbours fast on large tables, at the cost of exactness. Check with `EXPLAIN` whether it is used.

## Outline

1. Search by words versus search by meaning
2. Passages, embeddings and pgvector on Neon
3. Embedding with Workers AI, and a test embedder
4. Tenant-scoped search under row-level security
5. Citations, the threshold and abstaining
6. Products by meaning, and when to add search by words
7. Measuring retrieval with a question set in CI
8. Indexes, `EXPLAIN` and cost
9. Testing in Claude and ChatGPT

## Prerequisites

- [Step 7](../step-07-multi-tenancy/)
- The tools and accounts listed in the [main README](../README.md#prerequisites)

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)). As in step 5, predict what each query and search returns before you run it.

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 7 code into `step-08-semantic-search-pgvector/`.**

```text
Copy my step-07 code into step-08-semantic-search-pgvector/ and set it up as a new step by following "Copying a step" in AGENTS.md, so it deploys as learn-mcp-step-08 with its own resources and my earlier steps keep working while they are graded. Before you create anything, list what you will copy, rename and create, and tell me anything I have to do by hand.
```

**2. Switch to plan mode and plan retrieval.**

```text
Read the book lessons 19.13 to 19.16 and field guide F4 linked in this step, and the Neon pgvector docs. Explain passages, embeddings, cosine distance, the threshold and abstaining in plain words. Then plan search by meaning for this server: the tables and migration, one passage per rule, the embeddings model (bge-m3 on Workers AI, 1,024 dimensions), how every search stays inside the signed-in company under row-level security (including the dedicated-tier company from step 7), the tools, and the question set. Don't write code yet.
```

**3. Add pgvector and the passages.**

```text
Write a migration that enables the vector extension and creates policy_documents and policy_passages (org_id, document_id, line, content, embedding vector(1024)) with the company in every key, and adds a description column to products (one plain sentence per sample product, written in the migration) and a description_embedding column for it. Force row-level security on the new tables with USING and WITH CHECK policies, exactly like step 6. Apply it to every tenant database with the step 7 migration script.
```

**4. Embed the documents.**

```text
Add the AI binding to cloudflare.config.ts and an embed() helper that calls @cf/baai/bge-m3 and fails loudly unless every vector has 1,024 numbers. Add a deterministic test embedder selected by an environment variable, and turn remote bindings off in the test config (remoteBindings: false), so unit tests and CI need no network and no Cloudflare login. Write short sales policies for two companies (discounts, returns, credit terms, as numbered rules, with a lower discount limit for one company), and an npm run embed script that splits them into one passage per rule, embeds them and loads them for each company. The embed script runs on my machine and calls Workers AI with an API token: keep the token in a git-ignored file and name it something cf doesn't read, such as WORKERS_AI_API_TOKEN, because cf uses a CLOUDFLARE_API_TOKEN it finds (in the environment or a .env file) for deploys too. Explain why the question and the passages must use the same model.
```

**5. Search that cites or abstains.**

```text
Add search_sales_policy: embed the question, find the three nearest passages for the signed-in company only (inside the step 6 transaction with the company set, never from tool input), and return each with document, line and similarity. Below a threshold, return no passages, abstained: true and a message telling the model to say the policies don't cover it. Add find_products, which searches product descriptions by meaning for the company. Both read-only, with descriptions that tell the model to cite what it uses. Add a test that one company's search never returns another company's passage.
```

**6. Let admins add documents.**

```text
Add an admin-only add_policy_document tool that splits a document into one passage per rule, embeds the passages through the AI binding, and replaces the previous version of that document for the company in one transaction. Set the right annotations, and return a clear error for members and for documents that are too large.
```

**7. Measure retrieval.**

```text
Create evals/retrieval.json with twelve questions, six per company: five that the policies answer and one off-topic question, each with the expected document and line or "abstain". Add npm run eval:retrieval to report found-in-the-top-three and correct abstentions, run it with the real model, and tune the threshold. Make CI run it with the test embedder and fail if either number drops. Then try search by words beside search by meaning for three product-code questions, and add hybrid search only if the question set shows it helps.
```

**8. Indexes, cost, deploy and test.**

```text
Show me with EXPLAIN whether a search uses a vector index at this size, add an HNSW index and explain when it starts to matter, and estimate the storage and Workers AI cost per thousand passages. Then deploy and give me prompts to try in Claude and ChatGPT as users of two companies: a policy question in the user's own words, a question the policies don't answer (it must abstain), a product search by meaning, and the same question asked by each company getting each company's own rule.
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)
- The retrieval question set, in CI

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A policy search tool embeds passages with one model and embeds questions with another model that produces vectors of the same length. Results look random. Why? *Choose one.*

- **A.** Vectors from different models aren't comparable; embed both sides with the same model
- **B.** The vector index needs rebuilding after each new question, because questions change the space
- **C.** Cosine distance only works for short texts, so long passages must be split into single words
- **D.** The threshold is too low, so the search returns passages that are close but not the closest

**2.** A user asks, "Can I give a 40% discount to a new customer?" The company's policies don't cover discounts for new customers. What should a well-built search tool return? *Choose one.*

- **A.** The closest passage it found, with its similarity score, so the model can decide what to say
- **B.** A generic answer written by the model from its training, labelled as general guidance
- **C.** The full text of every discount passage, so the model can reason about the gap itself
- **D.** An abstain result, so that the model says plainly the company's policies don't cover it

**3.** A team changes how policy documents are split into passages. Answers in the demo still look fine. How should they know whether retrieval got worse? *Choose one.*

- **A.** Ask Claude to rate twenty answers on a scale of one to ten, and compare the averages
- **B.** Run the fixed question set, with its expected sources, and fail the build on a drop
- **C.** Check that the number of passages after the change is close to the number before it
- **D.** Read a few answers before and after, and keep the change if the new ones read better

**4.** Passages for every company live in one `policy_passages` table with forced row-level security. A search for company A returns a passage from company B. Which bug most likely caused this? *Choose one.*

- **A.** The embedding model returns vectors that are too similar, so similar policies are mixed up
- **B.** The HNSW index is approximate, so it sometimes returns rows from other companies by design
- **C.** The search query runs outside the tenant transaction, or as a role that skips the policies
- **D.** The threshold is too low, so passages from other companies pass it when the text is similar

**5.** Users search products by codes such as `SKU-4471-B`, and search by meaning ranks the right product low. What does the book suggest? *Choose one.*

- **A.** Raise the vector dimensions from 1,024 to 4,096, so codes get more room in the vector
- **B.** Add search by words beside it, and keep it only if the question set shows it helps
- **C.** Drop the threshold, so more results come back and the right product appears somewhere
- **D.** Re-embed each product with its code repeated several times, so the vector leans toward the code

**6.** Each search returns the passage text but no source. A manager can't check where an answer came from. What should every result carry? *Choose one.*

- **A.** The document and line number of each passage, so a person can check the source
- **B.** The passage's embedding vector, so the model can show how close the match was
- **C.** The full document the passage came from, and its title, so the model can quote more context
- **D.** The passage's similarity score, so the manager can see how well it matched

**7.** A learner wants `npm run typecheck` to run every time Claude Code edits a TypeScript file in the step, whatever the prompt says, so that Claude sees any errors straight away. What should they set up? *Choose one.*

- **A.** A line in `CLAUDE.md` telling Claude to run the typecheck after each file it edits
- **B.** A skill named `typecheck` that Claude loads whenever it decides the step needs it
- **C.** A GitHub Action that runs the typecheck once the learner pushes the step's commit
- **D.** A `PostToolUse` hook on file edits, in the project's settings, that runs the check

**8.** A migration creates `embedding vector(768)`, but the model the server uses returns 1,024 numbers. What happens, and what is the fix? *Choose one.*

- **A.** Postgres truncates each vector to 768 numbers, which slightly lowers the quality of search
- **B.** Inserts fail on the mismatch; make the column `vector(1024)` to match the model
- **C.** pgvector pads shorter columns automatically, so nothing needs to change in the migration
- **D.** The index quietly ignores the extra numbers, so only searches are affected, not inserts

**9.** A table has 2,000 passages and an HNSW index. `EXPLAIN` shows the planner doing a sequential scan, and searches take 8 ms. A teammate wants to force the index. What is the best advice? *Choose one.*

- **A.** Force the index with a planner setting, because the table will grow and the plan should be ready
- **B.** Raise `ef_search` on the index, so the planner trusts it enough to choose it
- **C.** Leave it: at this size a scan is fast and exact, so the index can wait for now
- **D.** Split the table into one table per company, so that each scan reads fewer rows

**10.** A model answers a policy question, cites document `returns.md` line 4, but line 4 says something different from the answer. Which check would catch this in the eval? *Choose one.*

- **A.** Check that every answer includes a citation, whatever the citation says
- **B.** Check that the cited document's title shares key words with the question
- **C.** Ask the model to confirm its own citation after it answers, and count its confirmations
- **D.** Compare each cited line with the expected document and line in the question set

**11.** Policy documents are split every 2,000 characters. Answers often cite a passage that mixes three different rules, and the model blends them. What should change? *Choose one.*

- **A.** Make the passages larger, about 8,000 characters, so each one gives the model more context around the rules
- **B.** Embed each whole document as one vector, so a search returns the full policy and the model picks the rule
- **C.** Keep the 2,000-character split, with half of each passage overlapping the next, so no rule is cut in two
- **D.** One rule per passage, each with its document and line number, so a match is a rule you can cite

**12.** pgvector's cosine distance (`<=>`) gives 0.12 for passage A and 0.47 for passage B against the same question. Which passage is closer in meaning? *Choose one.*

- **A.** Passage B, as a larger number is a higher score for how much the passage matches the question
- **B.** Neither can be said without knowing how many dimensions the embedding model uses
- **C.** Passage A, as a smaller cosine distance means the two vectors point in more similar directions
- **D.** Passage A, but only if the tool normalised both vectors before it stored them

**13.** The abstain threshold was chosen by trying three questions. Now the tool abstains on questions the policies do answer. How should the team set the threshold? *Choose one.*

- **A.** Lower it until the tool never abstains, so users always receive the nearest passage the search can find
- **B.** Let the model decide on each call whether the passage is close enough, and drop the fixed threshold
- **C.** Try several thresholds on the question set, keeping the one that finds answers yet abstains rightly
- **D.** Let each user set their own threshold in the company's settings, as each person wants a different balance

**14.** Where does this bootcamp's server get the embeddings for passages and for users' questions? *Choose one.*

- **A.** From Workers AI through the `AI` binding, running `@cf/baai/bge-m3`, with no outside API key needed
- **B.** From Neon, which turns text into vectors itself when a row is inserted into a `vector` column
- **C.** From a small embedding model loaded into the Worker's memory once and kept there between requests
- **D.** From the client's model, which sends the vector for each question as an argument to the search tool

**15.** The team adds search by words beside search by meaning, so codes such as `SKU-4471-B` are found. Before merging, how should they show the change helped and broke nothing? *Choose one.*

- **A.** Add code and name questions to the question set, run the whole set and compare with the last run
- **B.** Try a few SKU searches in Claude, and merge if the right products now come back first in the results
- **C.** Check that `EXPLAIN` shows the new text index is used, which proves the search returns the right rows
- **D.** Ask the model to rate the new results out of 10, and merge if the average is higher than before

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. A.** Similarity only means something when both sides come from the same model. (B) and (C) are false, and (D) wouldn't make every result random. *Domain 6, Prompt and Context Engineering (6.4 Grounding and Source Citation). Read:* [19.14 Where does a search by meaning go wrong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/embeddings-and-pgvector-in-depth/)

**2. D.** Below the threshold, the tool abstains, so the model doesn't present the nearest wrong rule as an answer. (A) invites a wrong citation, (B) answers without the documents, and (C) floods context without a source. *Domain 6, Prompt and Context Engineering (6.4 Grounding and Source Citation). Read:* [19.15 What if the policies do not answer the question?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/answers-that-cite-or-abstain/)

**3. B.** A fixed question set with expected results measures retrieval on every change. (A) is an uncalibrated judge, (C) measures the wrong thing, and (D) is a feeling, not a measurement. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [19.16 How do you know the search still works?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/measuring-retrieval/)

**4. C.** With forced RLS, another company's row can only appear if the query ran without the company set, or as a role that bypasses policies. (A), (B) and (D) affect ranking, not visibility. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [19.8 What if a query forgets its company filter?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/row-level-security/)

**5. B.** Exact codes are what search by words does well, and the question set decides whether hybrid search earns its place. (A) doesn't match the model, (C) hides the problem, and (D) is a workaround nobody has measured, and embeddings still blur exact codes. *Domain 6, Prompt and Context Engineering (6.4 Grounding and Source Citation). Read:* [19.14 Where does a search by meaning go wrong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/embeddings-and-pgvector-in-depth/)

**6. A.** A citation is the document and line. (B) is meaningless to people, (C) bloats context, and (D) shows how close a match was, not where it came from. *Domain 6, Prompt and Context Engineering (6.4 Grounding and Source Citation). Read:* [19.15 What if the policies do not answer the question?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/answers-that-cite-or-abstain/)

**7. D.** A hook runs every time its event fires, so the check can't be skipped, and its output goes back to Claude. (A) and (B) depend on the model choosing to do it, and (C) runs only after the push, too late to guide the edit. *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [16.2 Choosing the right piece](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/choosing-the-right-piece/)

**8. B.** The column must match the model's dimensions. (A), (C) and (D) describe behaviour pgvector doesn't have. *Domain 6, Prompt and Context Engineering (6.4 Grounding and Source Citation). Read:* [Field guide F4, Embeddings and vectors from zero](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f4-embeddings-and-vectors-from-zero)

**9. C.** Small tables scan quickly and exactly; an index trades exactness for speed at scale. (A) and (B) push for an index the planner rightly skips at this size, and (D) breaks the shared-table design. *Domain 5, Model Selection and Optimization (5.1 Generation Mechanics and Model Options). Read:* [19.14 Where does a search by meaning go wrong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/embeddings-and-pgvector-in-depth/)

**10. D.** Grounding is checked against expected sources. (A) only checks the format, (B) checks the topic, not whether the line supports the answer, and (C) asks the model to grade itself. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [19.16 How do you know the search still works?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/measuring-retrieval/)

**11. D.** A passage that holds one rule makes the match, the citation and the answer all about the same thing. (A) mixes even more rules into each match, (B) returns whole documents, which can't be cited to a line, and (C) still splits by size, not by rule, so passages keep mixing rules. *Domain 6, Prompt and Context Engineering (6.4 Grounding and Source Citation). Read:* [19.13 How does a search find a rule by its meaning?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/retrieval-from-zero/)

**12. C.** Distance is the opposite of similarity: 0 means the same direction, so the lower number is the closer match. (A) reads a distance as a similarity score; (B) doesn't matter here: both distances come from the same model and are compared directly; and (D) adds a condition that cosine distance doesn't need, since it compares directions. *Domain 5, Model Selection and Optimization (5.1 Generation Mechanics and Model Options). Read:* [Field guide F4, Embeddings and vectors from zero](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f4-embeddings-and-vectors-from-zero)

**13. C.** A threshold is a measured trade-off, so it is tuned on the question set and kept in CI. (A) removes abstaining, so wrong passages come back as answers, (B) swaps a measured rule for a judgement that changes from call to call, and (D) makes results depend on who asks, with nothing measured. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [19.16 How do you know the search still works?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/measuring-retrieval/)

**14. A.** The `AI` binding runs bge-m3 on Cloudflare, beside the Worker, and the same model embeds passages and questions. (B) gives Postgres a job it doesn't do in this stack: it stores and compares vectors; (C) keeps state in memory and doesn't fit a Worker's limits; and (D) lets the client choose the model, so vectors wouldn't match the stored ones. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [Field guide F4, Embeddings and vectors from zero](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f4-embeddings-and-vectors-from-zero)

**15. A.** The question set measures both kinds of question with the same rules every time, so a gain and a loss both show. (B) tests only the new case by hand, so a loss on meaning questions goes unseen, (C) checks speed and plan, not whether the answers are right, and (D) trusts an unmeasured opinion over a fixed set. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [19.16 How do you know the search still works?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/measuring-retrieval/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-08-semantic-search-pgvector/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only, and no Neon connection strings or API tokens)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] `evals/retrieval.json` runs in CI, and NOTES.md records found-in-the-top-three, abstentions and the threshold you chose
- [ ] Tenant isolation: passages and embeddings are under forced row-level security, and a test proves one company's search never returns another company's passage
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Project defence recorded (up to five minutes: it works, one tool end to end, one tenant-isolation decision, one change you made; see [SUBMITTING.md](../SUBMITTING.md#10-defend-your-project)) and its link added to this step's NOTES.md
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing a cited policy answer and an abstention in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-08-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [Neon: the pgvector extension](https://neon.com/docs/extensions/pgvector)
- [pgvector on GitHub](https://github.com/pgvector/pgvector)
- [Cloudflare Workers AI: bge-m3](https://developers.cloudflare.com/workers-ai/models/bge-m3/)

---

← [Step 07: Multi-Tenant MCP Servers and Databases](../step-07-multi-tenancy/) · [Roadmap](../README.md#roadmap) · [Step 09: Generative UI with MCP Apps](../step-09-generative-ui-mcp-apps/) →
