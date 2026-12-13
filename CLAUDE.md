# SQL Office Simulator

Students practise SQL as if on their first job at NovaMart, a made-up shop.
Everything runs in the browser. No backend, no paid services.

## Commands
- `npm install` then `npm run dev` -> http://localhost:3000
- `npm test` (Vitest), `npm run build`, `npm start` (serves the build)

## Architecture
- Next.js (App Router, TypeScript) + Tailwind. One client page; views switch by React state.
- `src/lib/seed.ts` builds the SQLite database (sql.js) from a fixed seed, so every student sees the same data.
- The database lives in a Web Worker (`sql.worker.ts`). `useDb.ts` kills and rebuilds it if a query runs over 8s.
- Progress is in localStorage only (`progress.ts`).

## Folders
- `src/lib/`        data, query runner, answer checker, errors, progress
- `src/tickets/`    one file per level
- `src/components/` screens
- `tests/`          Vitest; `checkQueries.ts` holds a second, independent answer per ticket
- `docs/superpowers/plans/` the build plan

## Tickets
Type in `src/tickets/types.ts`. Fields: `solution` (expected SQL), `alternates` (other accepted readings),
`orderedBy` (sort-key column indexes; set only when the ticket asks for an order), `assumption` (vague tickets),
`traps` (common wrong queries with a specific hint), `hints` (exactly 3), `explanation`, `colleagueQuery`.
Every ticket body names the columns wanted and the rounding. Ids look like `L2-07`; never reuse an id
(saved progress refers to them).

Adding a ticket: add it to the level file, add its independent query to `tests/checkQueries.ts`, run `npm test`.

## Answer checking (`src/lib/check.ts`)
Student and expected result sets are compared:
- column names ignored, column order ignored
- numbers compared at 2 decimals; NULL differs from '' and 0; duplicate rows count
- row order matters only when the ticket has `orderedBy`
- a match with any `alternates` passes; a match with a `traps` query returns that hint

Only a single `SELECT` / `WITH` statement runs, with `PRAGMA query_only = ON`.

## Data
10 tables: departments, employees, categories, products, customers, marketing_campaigns,
orders, order_items, payments, returns. "Today" is `SIM_TODAY = '2026-12-15'`; data runs
2025-01-01 to 2026-12-14. Never use `date('now')`.
Deliberate mess: NULLs, duplicate customers and payments, mixed-case city and payment method,
cancelled orders. Changing `seed.ts` changes expected answers: run `npm test` after.

## Coding rules
- Minimal and simple. Mark every shortcut with `// ponytail: <limit>`.
- No new dependencies beyond package.json without a strong reason.
- npm scripts must work on Windows (Node scripts, no shell commands).
- Mobile first: must work at 360px wide.

## Screens
`page.tsx` holds the progress object and shows `Onboarding` (offer -> ID card -> login -> welcome)
or `Shell` (Inbox, Console, Schema Explorer, Progress, Settings). Components change progress only through
`change(p => ...)` using the helpers in `progress.ts`. The schema diagram boxes are hand-placed in
`SchemaExplorer.tsx` (`BOX`): a new table needs a position there.

## XP and unlocking
Base 100/150/200/250 by level, -20% per hint, 10% if the solution was shown. Three tickets are open at a time.
The next level opens when every ticket of the current one is closed.
