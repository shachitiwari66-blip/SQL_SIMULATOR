# SQL Office Simulator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:executing-plans (Claude builds every task itself in this session, then one fresh reviewer checks the whole app). Steps use checkbox syntax.

## Context (plain language)

You want a website where students practise SQL (the language for asking a database questions) as if it were their first job, at a made-up shop called NovaMart. The project folder is empty, so this is a new build. Result: an app that runs on your laptop and can go online for free on Vercel.

**What you will see:** offer letter, then your ID card and a login, a manager's welcome, then a work dashboard where colleagues send you requests. You write SQL, the app checks it, you earn XP and get promoted through 4 levels.

**Decisions I made for you**
- The whole database lives inside the student's browser. No server, no cost.
- "Today" inside NovaMart is fixed at **15 Dec 2026**, so "last quarter" always has the same answer. Data runs from 1 Jan 2025 to 14 Dec 2026.
- 44 tickets (11 per level). Three are open at a time; closing one brings a new message.
- Students can only read data, never delete it. A query that runs over 8 seconds is stopped.
- The login is pretend (part of the story), not real security.
- I will save versions on your laptop with Git (a history tool). Nothing is uploaded or deployed without asking you.
- One skipped Superpowers step: the question-and-answer design talk, because you told me to decide.

## Global Constraints

- 100% free: no paid API, database or hosting. No backend, no environment variables.
- Next.js (App Router, TypeScript) + Tailwind. SQL runs with sql.js in the browser. Progress in localStorage. Deploys on Vercel as is.
- Dependencies, only these: `next react react-dom tailwindcss @tailwindcss/postcss typescript sql.js codemirror @codemirror/lang-sql vitest` (plus the `@types` packages).
- Windows: npm scripts must be cross-platform (Node scripts, no shell commands).
- Ponytail: minimal code, every listed feature kept, each shortcut marked `// ponytail: <limit>`.
- Company date constant `SIM_TODAY = '2026-12-15'`. No query or ticket may use `date('now')`.
- Works on laptop and mobile (360px wide: sidebar becomes a bottom bar, tables scroll sideways).

## Review Focus

1. A runaway query (table joined to itself with no condition, endless recursive CTE): stopped after 8s with a plain message, app keeps working.
2. `DROP`, `DELETE`, `PRAGMA`, or two statements at once: refused, data unchanged.
3. Empty or comment-only editor: "Type a query first".
4. Broken or old saved progress, or storage blocked: app starts fresh or runs without saving, never a blank screen.
5. Very large result: first 500 rows shown, the full result is still checked.

## File structure

```
CLAUDE.md                     architecture, folders, tickets, checking, rules
README.md                     run + deploy steps in plain words
scripts/copy-wasm.mjs         copies sql-wasm.wasm into public/ (postinstall)
src/lib/seed.ts               seeded random generator + database builder
src/lib/schema.ts             CREATE TABLE statements, table links, SIM_TODAY
src/lib/sql.ts                run one read-only query
src/lib/sql.worker.ts         browser worker holding the database
src/lib/useDb.ts              talks to the worker, 8s timeout, restart
src/lib/check.ts              compare result sets
src/lib/errors.ts             database error -> plain English
src/lib/progress.ts           XP, unlocking, saving
src/tickets/{types,level1,level2,level3,level4,index}.ts
src/app/{layout.tsx,page.tsx,globals.css}
src/components/               Onboarding, Shell, Inbox, SchemaExplorer, Console,
                              ResultsTable, SqlEditor, Progress, Settings
tests/{seed,sql,check,progress,tickets}.test.ts, tests/checkQueries.ts
docs/superpowers/plans/       copy of this plan
```

## Phase 1: Project setup and database

### Task 1: Scaffold and CLAUDE.md
- [ ] Write `CLAUDE.md` first: architecture, folder structure above, ticket format, checking rules, coding rules (Global Constraints).
- [ ] `git init`, copy this plan to `docs/superpowers/plans/2026-12-13-sql-office-simulator.md`.
- [ ] Add `package.json` (scripts `dev`, `build`, `test` = `vitest run`, `postinstall` = copy-wasm), Next, Tailwind and TS config, placeholder page. Install latest stable versions.
- [ ] Verify `npm run build` succeeds. Commit.

### Task 2: NovaMart data
**Produces:** `buildDatabase(SQL: SqlJsStatic): Database`, `TABLE_LINKS: {from: string; to: string}[]`, `SIM_TODAY`.

10 tables: `departments, employees (manager_id), categories, products, customers, marketing_campaigns, orders (campaign_id may be NULL), order_items, payments, returns`. About 800 customers, 3,000 orders, 7,000 order items. Seeded generator (mulberry32), no `Math.random`.

Deliberate mess: NULL emails, phones and campaign ids; duplicate customers (same email, different case, new id); duplicated payment rows; mixed-case `city` and payment `method`; cancelled orders; some customers with no orders; orders in every month of 2025-2026.

- [ ] Failing tests: two builds give identical row dumps; 10 tables; total rows > 5,000; each kind of mess exists (count > 0); no foreign key points to a missing row; no date after `2026-12-14`; refunds never exceed the amount paid.
- [ ] Implement, run tests, commit.

## Phase 2: Query engine and answer checking

### Task 3: Safe query runner and plain-English errors
**Produces:** `runQuery(db, sql): {columns: string[]; rows: (string|number|null)[][]}` (throws `Error`); `explainError(message): string`; hook `useDb(): {ready, run(sql): Promise<Result>, schema(): Promise<TableInfo[]>}`.

`runQuery` allows exactly one statement starting with `SELECT` or `WITH` (after comments) and sets `PRAGMA query_only = ON`. The worker is terminated and rebuilt on timeout.

- [ ] Failing tests: select works; `DROP TABLE orders`, `WITH x AS (SELECT 1) DELETE FROM orders`, `SELECT 1; DELETE FROM orders` all throw and row count is unchanged; empty and comment-only give "Type a query first"; `explainError` covers no such table, no such column, syntax error, ambiguous column, misuse of aggregate, misuse of window function, incomplete input, unknown function (unknown messages pass through with a generic tip).
- [ ] Implement, run tests, commit.

### Task 4: Checker
**Produces:** `checkAnswer(actual, expected, orderedBy?: number[]): {ok: true} | {ok: false; reason: 'columns'|'rowsMore'|'rowsFewer'|'values'|'order'; hint: string}`; `checkTicket(db, ticket, actual): same`.

Rules: column names ignored; column order ignored (find a matching column mapping); numbers compared at 2 decimals; NULL differs from empty text and 0; duplicates count; row order matters only when the ticket has `orderedBy`. `checkTicket` accepts `solution` or any `alternates`; if the result equals a `traps` query, it returns that trap's hint.

- [ ] Failing tests, one per rule above plus one per reason code and one trap case.
- [ ] Implement, run tests, commit.

## Phase 3: Tickets

### Task 5: 44 tickets
**Produces:** `TICKETS: Ticket[]`
```ts
type Ticket = {
  id: string; level: 1|2|3|4; from: 'manager'|'marketing'|'finance'|'ops';
  title: string; body: string; skills: string[];
  solution: string; alternates?: string[]; orderedBy?: number[];
  assumption?: string; colleagueQuery?: string;
  traps?: { sql: string; hint: string }[];
  hints: [string, string, string]; explanation: string;
};
```
Every body names the columns wanted and the rounding. At least 2 per level are slightly vague, with `assumption` shown in hint 1 and `alternates` for other sensible readings.

| Level | Skills that must each appear |
|---|---|
| 1 Intern | select, where, order-by, limit, distinct, filters (IN, BETWEEN, LIKE, IS NULL) |
| 2 Analyst I | group-by, having, aggregates, inner join, left join, case, date functions |
| 3 Analyst II | subquery, CTE, row_number, rank, lag, running total, self join |
| 4 Senior | cleanup, dedup, cohort retention, funnel, month-over-month, debug a colleague's query (3+) |

- [ ] Failing test `tickets.test.ts`, for every ticket: solution and alternates run; result is not empty; matches an independently written second query in `tests/checkQueries.ts`; every trap gives a different result and its hint; ordered tickets have no tied sort keys, including at the LIMIT cut-off; no `date('now')`; 10-12 per level; every skill in the table appears.
- [ ] Write Level 1, then 2, 3, 4, running the test and committing after each.
- [ ] Read each ticket next to its printed first rows and confirm the answer fits the wording.

## Phase 4: The experience

### Task 6: Progress
**Produces:** `loadProgress()`, `saveProgress(p)`, `resetProgress()`, `openTickets(p): Ticket[]`, `currentLevel(p)`, `closeTicket(p, id): Progress`, `xpFor(ticket, hintsUsed, sawSolution): number`.

XP: base 100/150/200/250 by level, minus 20% per hint; 10% of base if the solution was shown. A level unlocks when all tickets of the one before are closed. Three tickets open at once.

- [ ] Failing tests: XP values, unlock rules, closing twice adds no XP, corrupted JSON and throwing storage give fresh progress.
- [ ] Implement, run tests, commit.

### Task 7: Onboarding
- [ ] Offer letter with name entry (blank refused; any language accepted, username falls back to `analyst`), ID card, credentials (employee ID, DB host `db.novamart.internal`, username, temporary password) with copy buttons, DB console login that rejects wrong values, manager's message explaining company, database, `SIM_TODAY` and tickets.
- [ ] Verify in browser; refresh resumes at the same step. Commit.

### Task 8: Dashboard
- [ ] Shell: sidebar (Inbox/Tickets, Schema Explorer, Query Console, My Progress, Settings), bottom bar on mobile.
- [ ] Inbox: chat-style messages from named colleagues, status (new/open/closed), new-message notice.
- [ ] Console: CodeMirror SQL highlighting, Run button and Ctrl+Enter, "Submit answer" button, results table, plain-English errors, "Load colleague's query", "Ticket closed ✅" or specific hint, 3 hints in order, then solution with explanation. Draft query saved per ticket.
- [ ] Schema Explorer: every table with columns, types, 5 sample rows, and a hand-placed SVG diagram of `TABLE_LINKS`.
- [ ] Promotion screen on finishing a level; My Progress with XP, level and a performance review (tickets closed, attempts, hints, solutions viewed, strongest and weakest skills, rating), final version after level 4.
- [ ] Settings: Reset progress with a confirm step.
- [ ] Verify each in the browser at laptop and 360px widths. Commit.

## Phase 5: Final checks

### Task 9: Verify and hand over
- [ ] `npm test` and `npm run build` pass; record the output.
- [ ] Browser run: full onboarding, solve a ticket, fail one and use hints, run a runaway query, refresh, finish Level 1 to see the promotion, reset.
- [ ] One fresh reviewer checks the whole app; fix what it finds.
- [ ] Update `CLAUDE.md`, write `README.md` with run and free Vercel deploy steps (the free plan is for non-commercial use).

After each phase: a 2-3 line update on what got done and what is next.

## How you will run it

```
cd C:\Users\Adira\Desktop\sql-office-simulator
npm install
npm run dev
```
Then open http://localhost:3000. Your laptop already has Node 24, npm and Git.
