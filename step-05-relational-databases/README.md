# Step 05: Relational Databases and Normal Forms with Neon

Give your remote MCP server a real business database, and learn to design one well while you do it. The server connects to Neon Postgres, its migrations create a sales schema that you take from a messy spreadsheet through the first three normal forms (1NF, 2NF and 3NF), and new read-only tools let Claude and ChatGPT explore the schema, answer business questions from it and show why normalization matters. Auth stays in D1, and the KV notes tools from steps 2 to 4 are replaced by sales data.

> 🏬 **Stockroom's ask:** Notes aren't enough. Stockroom's customers want to ask about their sales ("who bought the most last month?"), and their history arrives as a messy spreadsheet. You design a proper sales database in Neon that the model can answer from.

## Learn first

This bootcamp is the hands-on companion to [The AI Agent Factory](https://agentfactory.panaversity.org/). Study these lessons from the book **before** you start building this step:

- [19.1 Why move the data out of the code?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/why-a-database-now/). Why business data moves into a database server, separate from the sign-in data.
- [19.2 What are tables, rows and keys?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/tables-rows-and-keys-from-zero/). Tables, columns, primary and foreign keys, and the three shapes of query.
- [19.3 How do you read SQL an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/reading-sql/). Reading SQL before you trust it, including SQL a coding agent writes.
- [19.5 Where does each fact belong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/third-normal-form-in-detail/). Normal forms from zero, then 3NF in detail, and when to keep a copy on purpose.
- [Field guide F5, The SQL in detail](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f5-the-sql-in-detail). The SQL reference, with first, second and third normal form side by side.
- [Field guide F1, Postgres from zero](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f1-postgres-from-zero) and [F2, Neon from zero](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f2-neon-from-zero). Setting up Postgres on Neon.
- [19.6 How do you change tables that are in use?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/). Numbered migrations, applied once and in order.
- *Optional:* [18.8 How do you read the sign-in server's records?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/tables-rows-and-relationships/). The same ideas at reading depth, if you want a gentler start.

**Official docs.** Keep these open while you build:

- [Neon: architecture overview](https://neon.com/docs/introduction/architecture-overview). What serverless Postgres is.
- [Neon: branching](https://neon.com/docs/introduction/branching). A throwaway copy of your database for trying designs and migrations.
- [Neon: roles](https://neon.com/docs/manage/roles). The database users the server connects as.
- [Neon: connect from Cloudflare Workers](https://neon.com/docs/guides/cloudflare-workers). Why node-postgres with Hyperdrive is the recommended way to reach Neon from a Worker.
- [Cloudflare Workers: secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Keeping the Neon connection string out of git.
- [PostgreSQL: data definition](https://www.postgresql.org/docs/current/ddl.html). Tables, constraints and keys in Postgres itself.
- [PostgreSQL: queries](https://www.postgresql.org/docs/current/queries.html). `SELECT`, joins and grouping.

## Why this step matters

Almost every client server you build as an FDE has a database behind it, and a badly designed one causes bugs no tool description can fix: a customer's city that differs between orders, a product renamed in one place but not another, totals that don't add up. Normal forms are the simple rules that keep each fact in one place. Designing the schema inside your MCP server, and watching the model answer questions from it, shows you exactly how the design shapes what your tools can do.

## Why this technology in an MCP server: A relational database (Neon Postgres) and normal forms

- **What it is.** A relational database stores data in tables linked by keys and answers questions with SQL. Neon is serverless Postgres with database branching and a driver that works from Workers. Normal forms are the design rules that keep each fact in one place.
- **Why an MCP server uses it.** Most client servers exist to let a model work with a business's data. The questions users ask ("top products last quarter", "best customers") are joins, filters and totals, which SQL answers exactly. A normalized schema means every tool returns the same, consistent answer, and fixed SQL behind each tool keeps the model from running queries you didn't write.
- **What it solves.** A flat spreadsheet repeats facts, so the same customer can have two addresses and totals drift. Normalization removes those contradictions before a model ever reads the data.
- **Alternatives.** D1 (SQLite) works for smaller data, and we keep it for sign-in. Supabase or another hosted Postgres works the same way. Document databases are weaker at the joins and totals business questions need.

**In the Agent Factory Stack.** Neon Postgres becomes the stack's system of record here. See [Why these foundations](../docs/agent-factory-stack.md#why-these-foundations) in the stack guide.

## What you will learn

- Explain tables, rows, primary keys and foreign keys, and how tables relate (one-to-many, many-to-many)
- Connect your Worker to Neon with a driver that works on Cloudflare, with the connection string as a Worker secret
- Apply **first normal form** (one value per cell, no repeating groups)
- Apply **second normal form** (every fact depends on the whole key)
- Apply **third normal form** (no fact depends on another non-key column)
- Know when to keep a copy on purpose, such as the price at the time of sale
- Write the design as numbered migrations, with constraints that enforce the rules, run from the server project
- Expose the schema through safe, read-only tools with fixed SQL, never SQL written by the model

## What you will build

The step 4 server, now backed by Neon. Its migrations load a flat spreadsheet of a year's sales (one row per order line, repeating the customer's details and the product's name, category and price) into a `staging` schema, then create the normalized 3NF design: `customers`, `categories`, `products`, `orders` and `order_items`, each row owned by a company (`org_id`, the tenant from step 4). Three read-only tools sit on top:

- `describe_schema`: the tables, columns and keys, so the model can explain the design.
- `answer_business_question`: one of ten named questions (monthly revenue, top products, best customers and so on), each a fixed, parameterized query scoped to the signed-in user's company.
- `compare_designs`: runs the same question against the flat table and the normalized tables, and shows the anomalies the flat design causes.

## Key concepts

- **Primary key**: The column (or columns) that identifies one row, such as `order_id`.
- **Foreign key**: A column that points to a row in another table, such as `orders.customer_id`.
- **First normal form (1NF)**: Each cell holds one value, and there are no repeating groups like "product1, product2".
- **Second normal form (2NF)**: In a table with a composite key, every other column depends on the whole key, not part of it.
- **Third normal form (3NF)**: No column depends on another non-key column, so each fact is stored once, in the table it describes.
- **A copy on purpose**: Storing `unit_price` on each order line breaks 3NF deliberately, because the sale price must not change when the catalog price does.
- **Migrations**: Numbered SQL files that change the schema once, in order, so every database ends up the same.
- **Fixed SQL behind tools**: Tools run queries you wrote and reviewed, with parameters, so the model can never run arbitrary SQL.

## Outline

1. Why a relational database, and connecting the Worker to Neon
2. Tables, rows and keys
3. The flat sales spreadsheet and its anomalies
4. First, second and third normal form
5. The copy we keep on purpose
6. Constraints, migrations and seed data
7. Read-only tools over the schema
8. Testing in Claude and ChatGPT

## Prerequisites

- [Step 4](../step-04-auth/)
- The tools and accounts listed in the [main README](../README.md#prerequisites), including a Neon account

## Build it with Claude Code

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read Stockroom's ask and the submission checklist first, paste the prompts below as your brief, then improve, check and commit with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

Every step is built with **Claude in a thread of your bootcamp's Claude project**, working on your local clone (see [How we work](../README.md#how-we-work-local-first-human-in-the-loop)). Follow the instructions in order and paste each prompt into the thread. Read what Claude proposes before you approve it, because understanding the code is the point. Claude never commits or pushes: you review the changes, then commit and push them in GitHub Desktop. The prompts use Anthropic's `build-mcp-server` and `build-mcp-app` skills (see [Built-in skills](../README.md#built-in-skills)). In this step, ask Claude to explain every SQL statement, and predict each result before you run it.

**1. Start a new thread for this step in your bootcamp's Claude project, then copy your step 4 code into `step-05-relational-databases/`.**

```text
Copy my step-04 code into step-05-relational-databases/ and set it up as a new step by following "Copying a step" in AGENTS.md, so it deploys as learn-mcp-step-05 with its own resources and my earlier steps keep working while they are graded. Before you create anything, list what you will copy, rename and create, and tell me anything I have to do by hand.
```

**2. In the Neon console (or with the [`neonctl`](https://neon.com/docs/reference/neon-cli) command-line tool), create a Neon project, a branch named `step-05` and a dev branch from it, then switch to plan mode and plan the change.** Claude may not have access to your Neon account, so you make the branches yourself.

```text
Plan how to add Neon Postgres to this MCP server as its business database, keeping D1 for auth only and replacing the KV notes tools (and the NOTES binding) with sales data. Use node-postgres (pg), the driver Neon recommends with Hyperdrive, which step 6 adds, and plan a simple migration runner that lives in this project; explain why. I have created a Neon branch named step-05 for this step and a dev branch from it to experiment on, so each later step can get its own branch and never break this one while it is graded. Plan tests that run against a test database the test run owns (a local Postgres or a Neon branch made for the run), not a mock, because a mock can't catch a wrong SQL statement.
```

**3. Connect the server to Neon.**

```text
Give me the cf workers secrets update command for the Neon connection string, which I run in my own terminal and paste the value into (it also goes in .dev.vars for local runs), connect to Neon from the Worker with pg (attach an error listener to every Client, so a dropped connection is logged instead of crashing the request as an unhandled error), and add an npm script that applies the numbered SQL files in db/migrations/ in order and records which ones ran. Explain tables, rows, primary keys and foreign keys using what we create.
```

**4. Load the flat spreadsheet.**

```text
Write the first migration: a staging.flat_sales table with a year of realistic sales, one row per order line, repeating the customer's name, email and city and the product's name, category and price on every row, with a few rows that put several products in one cell. Run it on my dev branch, then show me, with queries, an update anomaly, an insert anomaly and a delete anomaly in this table.
```

**5. Normalize to 1NF, 2NF and 3NF.**

```text
Walk me through normalizing the flat table one form at a time. For 1NF, 2NF and 3NF in turn: state the rule, point to the exact columns that break it, and write the next migration that creates the new tables and moves the data. Keep unit_price on order_items as a copy on purpose and explain why. End with customers, categories, products, orders and order_items, each row owned by an org_id (the company from step 4), with the company in every key, as book lesson 19.7 teaches (for example a primary key of (org_id, order_id) and foreign keys that include org_id, so no row can point at another company's row), plus NOT NULL, CHECK and UNIQUE constraints. Load the sample data into a demo company, and add a small seed script that copies it into my own company so my signed-in account sees it. Record the walkthrough and a Mermaid ER diagram in step-05-relational-databases/NOTES.md.
```

**6. Add the read-only tools.**

```text
Add three read-only tools, each scoped to the signed-in user's company: describe_schema (tables, columns and keys), answer_business_question (an enum of ten named questions such as monthly_revenue and top_products, each a fixed parameterized query) and compare_designs (runs one question against staging.flat_sales and the normalized tables and reports the differences and anomalies). Never accept SQL from the model. Set readOnlyHint and write descriptions that tell the model when to use each tool.
```

**7. Deploy and test.**

```text
Apply the migrations to a fresh Neon branch, set the secret, deploy, and give me prompts to try in Claude and ChatGPT: one that asks the model to explain the schema, three business questions, and one that asks why the old spreadsheet gave a customer two different cities.
```

## Testing targets

- claude.ai and Claude Desktop (primary)
- ChatGPT (custom MCP server)

## Practice questions

> 📝 **Practice in the CCDV-F 1.1 style.** Fifteen scenario questions, written like the exam's: each has four options and one right answer. Answer them on your own, without AI and without your code open, in about two minutes each. Write your answers on one line in this step's `NOTES.md` (for example `Practice: 1 B, 2 D, 3 A, …`) before you open the answers, then mark them. They were written for this bootcamp, so they are not the exam's own questions, and they aren't graded: they add nothing to this step's submission checklist. If you miss one, read the book section its answer names. [Step 22](../step-22-know-the-exam/) brings your scores together by exam domain.

**1.** A spreadsheet of orders has one row per order line, with the customer's name, city and phone repeated on every line. When a customer moves, half of their rows still show the old city. Which design change removes this problem? *Choose one.*

- **A.** Add a `last_updated` column to every row, so reports can pick the newest city for each customer
- **B.** Keep one row per order line, and run a nightly job that copies the newest city onto every row
- **C.** Move customer details into a `customers` table with one row each, and point orders to it by key
- **D.** Store the city in a JSON column on each order line, so each row can hold the full history of moves

**2.** An `order_items` table has the key `(order_id, product_id)` and also a `product_name` column. Which normal form does this break, and why? *Choose one.*

- **A.** Second normal form, because `product_name` depends on only part of the key, the product
- **B.** First normal form, because `product_name` holds more than one value in each cell
- **C.** Third normal form, because `product_name` depends on `order_id`, which is a non-key column
- **D.** None, as long as the code that renames a product also updates `product_name` in every order line

**3.** A learner edits the project instructions to add a rule about migrations while a thread is already building step 5. What happens to that running thread? *Choose one.*

- **A.** It restarts at once with the new instructions and loses the work it has done so far
- **B.** It picks up the change on its next turn, because instructions are reread every turn
- **C.** It stops and waits for the learner to approve the new instructions inside the thread
- **D.** It keeps its old instructions, so the learner tells it the new rule in its own thread

**4.** A team wants Claude to answer questions such as "who were our top customers last month?" from Neon. One proposal is a tool that runs any SQL the model writes. Which design is safer and still useful? *Choose one.*

- **A.** Allow any SQL, but run it inside a transaction that is always rolled back, so nothing is ever changed
- **B.** A tool that takes one of several named questions and runs a fixed, reviewed, parameterized query
- **C.** Allow only `SELECT` statements, checked with a regular expression before the query is sent
- **D.** Let the model write SQL, and show it to the user to approve before the server runs each query

**5.** A developer's tool builds SQL like `"SELECT * FROM orders WHERE customer_name = '" + name + "'"`. A customer's name includes a single quote, and the tool fails. What is the root problem and fix? *Choose one.*

- **A.** The query concatenates input into SQL; pass `name` as a query parameter so the driver handles it
- **B.** The column is too short for some names; widen it so names with quotes can be stored and matched
- **C.** The driver doesn't support Unicode names; switch to a driver that encodes names before sending them
- **D.** Names should be stored without punctuation; strip quotes from every name before inserting it

**6.** A developer changes a table's shape by editing the original `001_create_tables.sql` file and re-running it on their database. Teammates' databases and production now differ. What should they have done? *Choose one.*

- **A.** Edited the file in place, and asked every teammate to drop their database and run all files again
- **B.** Changed the production database by hand first, then copied the change into the original file
- **C.** Added a new numbered migration that makes the change, so every database applies it once in order
- **D.** Edited the original file, then run a script that compares each database's schema and fixes any drift

**7.** A Neon connection string with the database password must reach the Worker. Where should it go for production? *Choose one.*

- **A.** In `cloudflare.config.ts` as a text binding, with that file listed in `.gitignore`
- **B.** In a Worker secret, with a local `.dev.vars` file that git ignores for development
- **C.** In a git-ignored `.dev.vars` file, which `cf` uploads with each deploy
- **D.** In a KV value the Worker reads on each request, keyed by the environment's name

**8.** A developer wants every new SQL migration reviewed for a missing `org_id` and a missing down step. The review reads many files, and they don't want its output to fill the main session's context. What fits best? *Choose one.*

- **A.** A longer `CLAUDE.md` listing every migration rule, read at the start of each session
- **B.** A `/review` command run in the main session after each migration is written
- **C.** A skill with the review rules, loaded into the main session when needed
- **D.** A reviewer subagent with read-only tools that returns a short verdict for each file

**9.** A `describe_schema` tool returns every table with every column, every index and sample rows. The model's answers about the design get vaguer as the schema grows. What should change? *Choose one.*

- **A.** Return each table's columns, keys and links, with no sample rows, so the result stays small
- **B.** Return the raw `pg_catalog` rows for each table, so the model sees exactly what Postgres stores
- **C.** Split it into one tool per table, so each call returns one table's columns, indexes and sample rows
- **D.** Return the text of the migration files instead, since they describe the design the team intended

**10.** A learner asks Claude Code to write a query for "revenue by month". The query runs and returns numbers. Before trusting it, what should the learner do? *Choose one.*

- **A.** Ask a second model to review the SQL, and accept it if both models agree that it is correct
- **B.** Check that the totals look reasonable against last year's monthly revenue figures
- **C.** Read the SQL, and check its result against a total worked out another way on a small sample
- **D.** Add a Vitest snapshot test that records the query's current output as expected

**11.** A product can belong to many categories, and each category holds many products. How should the tables represent this? *Choose one.*

- **A.** A `category_ids` text column on `products` holding a comma-separated list of category IDs
- **B.** A `category_id` column on `products`, with one extra copy of the product row for each category
- **C.** A `product_ids` array column on `categories`, updated whenever a product is added to a category
- **D.** A junction table `product_categories` keyed by `(product_id, category_id)`, both of them foreign keys

**12.** A `customers` table has a `phones` column holding values like "0300-1234567, 0321-7654321". Which normal form does this break, and what is the fix? *Choose one.*

- **A.** Third normal form: move the column to a new table keyed by the customer's city
- **B.** None: a comma-separated list is fine, as the tools can split the text when they read it
- **C.** First normal form: put the numbers in a `customer_phones` table, one row per number
- **D.** Second normal form: add `phone2` and `phone3` columns so each cell holds one number

**13.** `order_items` stores only `product_id`, and each invoice reads the price from `products`. When the catalog price rises, last year's invoices change. What is the fix? *Choose one.*

- **A.** Never change prices in `products`; insert a new product row with a new ID each time a price goes up
- **B.** Store `unit_price` on each order line when the sale happens, as a copy kept on purpose
- **C.** Recompute old invoices each night from a price-history table, so they show the price on the day of sale
- **D.** Store each day's catalog prices in Workers KV, and have invoices read the value from the sale date

**14.** The tools check with Zod that `quantity` is above zero, but an import script inserted an order line with a quantity of -3. What should the migration add? *Choose one.*

- **A.** Nothing: add the same Zod check to the import script, because the tools are the only other way rows get in
- **B.** A `CHECK (quantity > 0)` and `NOT NULL` in the schema, so the database refuses any bad row
- **C.** A nightly job that finds lines with a bad quantity and deletes them before the morning's reports run
- **D.** A rule in `ARCHITECTURE.md` saying every writer must validate quantities, checked during code review

**15.** A developer deletes a customer, and their orders now point to a `customer_id` that no longer exists. Which change stops this while keeping the order history? *Choose one.*

- **A.** A foreign key from `orders.customer_id` to `customers`, so the delete is refused while the customer still has orders
- **B.** A check in the `delete_customer` tool that looks for orders first, with no constraint in the database
- **C.** A foreign key with `ON DELETE CASCADE`, so deleting a customer also deletes all of their order history
- **D.** A nightly job that finds orders pointing to missing customers and sets their `customer_id` to null

### Answers

<details>
<summary>Open the answers only after you have answered all fifteen</summary>

**1. C.** Each fact belongs in the table it describes, stored once, so an update happens in one place. (A) and (B) keep the duplicates and try to patch them, and (D) makes the data harder to query without removing the copies. *Domain 6, Prompt and Context Engineering (6.3 Structured Output and Defensive Parsing). Read:* [19.5 Where does each fact belong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/third-normal-form-in-detail/)

**2. A.** With a composite key, every other column must depend on the whole key; the product's name depends on the product alone. (B) misreads the column, (C) gets the dependency wrong, and (D) relies on code to repeat every rename, which is the update anomaly normalization removes. *Domain 6, Prompt and Context Engineering (6.3 Structured Output and Defensive Parsing). Read:* [19.5 Where does each fact belong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/third-normal-form-in-detail/)

**3. D.** Changes to project instructions reach new threads, not running ones, so a running thread has to be told in its own message box. (A), (B) and (C) describe behaviour projects don't have. *These app details were checked against Anthropic's docs in December 2026, and the app's names may change.* *Domain 3, Claude Code (3.1 Claude Code Operation). Read:* [12.6 Many sessions at once: a coordinator, threads and side chats](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/many-sessions/)

**4. B.** Fixed, parameterized queries mean the model never writes SQL, so it can't read another company's rows or run something expensive. (A) and (C) still let it read anything, and (D) asks users to review SQL they can't judge. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [19.3 How do you read SQL an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/reading-sql/)

**5. A.** String-built SQL breaks on quotes and opens the door to SQL injection; parameters keep data separate from the query. (B) and (C) misdiagnose, and (D) damages the data to hide the bug. *Domain 7, Security and Safety (7.1 Prompt Injection and Jailbreak Defense). Read:* [19.3 How do you read SQL an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/reading-sql/)

**6. C.** Numbered migrations, applied once and in order, keep every database the same. (A) destroys data, (B) lets environments drift, and (D) repairs drift after it happens instead of recording each change once, in order. *Domain 2, Applications and Integration (2.3 Configuration and SDLC Integration). Read:* [19.6 How do you change tables that are in use?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/)

**7. B.** Production secrets go into Worker secrets, with a git-ignored `.dev.vars` for local work. (A) still uploads the value as a plain-text variable visible in the dashboard, (C) is wrong because `.dev.vars` is read only in local development and never deployed, and (D) stores it as ordinary data that anyone with the binding or dashboard access can read. *Domain 7, Security and Safety (7.3 API Key and Credential Handling). Read:* [Field guide F6, Deploying to Cloudflare Workers](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#f6-deploying-to-cloudflare-workers)

**8. D.** A subagent works in its own context with limited tools and hands back only the result. (A) loads rules but doesn't review, and (B) and (C) run the review in the main session, so reading every file still fills its context. *Domain 3, Claude Code (3.2 Claude Code Customization and Extension). Read:* [16.2 Choosing the right piece](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/choosing-the-right-piece/)

**9. A.** A shaped, minimal result gives the model what it needs to explain the design. (B) is noisy internals rather than a design, (C) multiplies the tools and calls the model must manage and keeps the sample rows, and (D) shows the history of changes, which may not match the live schema and is long. *Domain 8, Tools and MCP (8.1 Tool Design and Response Shaping). Read:* [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/)

**10. C.** Read the SQL and verify the result independently on data you know. (A) swaps a check against data for a second opinion, (B) checks only that the numbers look plausible, not that they are right, and (D) records whatever the query returns now as the expected answer. *Domain 4, Eval, Testing, and Debugging (4.1 Evaluation Design). Read:* [19.3 How do you read SQL an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/reading-sql/)

**11. D.** Many-to-many links get their own table, one row per pair, so the database can check both sides. (A) breaks first normal form and can't be checked with foreign keys, (B) copies every product fact once per category, so updates miss rows, and (C) keeps a list in a cell that no foreign key protects. *Domain 6, Prompt and Context Engineering (6.3 Structured Output and Defensive Parsing). Read:* [19.2 What are tables, rows and keys?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/tables-rows-and-keys-from-zero/)

**12. C.** 1NF means one value per cell and no repeating groups, so each number becomes its own row. (A) names the wrong rule and moves the data to a key that has nothing to do with phones, (B) pushes the problem into code, where searching and checking numbers gets hard, and (D) names the wrong rule, and numbered columns are the repeating group 1NF forbids. *Domain 6, Prompt and Context Engineering (6.3 Structured Output and Defensive Parsing). Read:* [19.5 Where does each fact belong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/third-normal-form-in-detail/)

**13. B.** The price at the time of sale is its own fact about the sale, so the order line keeps it, a deliberate break from 3NF. (A) turns one product into many and breaks every link to it, (C) rebuilds a fact the order line should simply have kept, and (D) moves business records into a cache that can be stale. *Domain 6, Prompt and Context Engineering (6.3 Structured Output and Defensive Parsing). Read:* [19.5 Where does each fact belong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/third-normal-form-in-detail/)

**14. B.** Constraints in the schema protect the data from every writer, including scripts written later. (A) patches one path and leaves the next new writer unprotected, (C) lets bad rows exist and deletes order data without asking, and (D) relies on people remembering a rule the database could enforce. *Domain 7, Security and Safety (7.2 Deterministic Guardrails and Least Privilege). Read:* [Field guide F5, The SQL in detail](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f5-the-sql-in-detail)

**15. A.** A foreign key makes the database keep the link valid, whatever code runs the delete. (B) guards only one path and can race with a new order, (C) keeps the links valid by destroying business records, and (D) repairs the damage after the fact and loses who the customer was. *Domain 6, Prompt and Context Engineering (6.3 Structured Output and Defensive Parsing). Read:* [19.2 What are tables, rows and keys?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/tables-rows-and-keys-from-zero/)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the bootcamp repo.

- [ ] Your fork is synced with the bootcamp repo
- [ ] All code for this step is in `step-05-relational-databases/` and pushed to your fork
- [ ] No secrets are committed (`.dev.vars.example` only, and no Neon connection string)
- [ ] The server is deployed to your own Cloudflare account and the `/mcp` URL works
- [ ] The migrations run cleanly on a fresh Neon branch
- [ ] NOTES.md has the 1NF, 2NF and 3NF walkthrough and the ER diagram
- [ ] It works in claude.ai or Claude Desktop
- [ ] It works in ChatGPT (custom MCP server)
- [ ] Screenshots are committed in this step's folder as `claude.png` and `chatgpt.png` (add more files if you need them, and crop out anything private), showing the model explaining your schema and answering a business question in **Claude** and **ChatGPT**
- [ ] NOTES.md starts with this step's live `/mcp` URL
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-05-done` and pushed (in GitHub Desktop: **History**, right-click the commit, **Create Tag…**, then **Push origin**)
- [ ] Submitted once through the [form](https://forms.gle/u1m8F7UjDJxk3J9M6), or your response there updated: fork URL, the last step you completed and its live server URL (see [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work))

## References

- [Neon documentation](https://neon.com/docs)
- [PostgreSQL documentation](https://www.postgresql.org/docs/current/)

---

← [Step 04: Adding Authorization with Better Auth and D1](../step-04-auth/) · [Roadmap](../README.md#roadmap) · [Step 06: Production Data Tools on Neon: Hyperdrive, Writes and Row-Level Security](../step-06-neon-production/) →
