import { beforeAll, describe, expect, it } from 'vitest';
import type { Database } from 'sql.js';
import { newDb } from './db';
import { CHECKS } from './checkQueries';
import { runQuery } from '../src/lib/sql';
import { checkAnswer, checkTicket } from '../src/lib/check';
import { TICKETS } from '../src/tickets';

let db: Database;
beforeAll(async () => { db = await newDb(); });
const run = async (sql: string) => runQuery(db, sql);

const SKILLS = {
  1: ['select', 'where', 'order-by', 'limit', 'distinct', 'in', 'between', 'like', 'is-null'],
  2: ['group-by', 'having', 'aggregates', 'inner-join', 'left-join', 'case', 'date-functions'],
  3: ['subquery', 'cte', 'row-number', 'rank', 'lag', 'running-total', 'self-join'],
  4: ['cleanup', 'dedup', 'cohort', 'funnel', 'month-over-month', 'debug'],
} as const;

describe('ticket set', () => {
  it('has unique ids and 10-12 tickets per level', () => {
    expect(new Set(TICKETS.map((t) => t.id)).size).toBe(TICKETS.length);
    for (const level of [1, 2, 3, 4]) {
      const n = TICKETS.filter((t) => t.level === level).length;
      expect(n).toBeGreaterThanOrEqual(10);
      expect(n).toBeLessThanOrEqual(12);
    }
  });
  it.each([1, 2, 3, 4] as const)('level %i covers every required skill', (level) => {
    const covered = new Set(TICKETS.filter((t) => t.level === level).flatMap((t) => t.skills));
    for (const skill of SKILLS[level]) expect(covered).toContain(skill);
  });
  it('has 3+ debugging tickets and 2+ vague tickets per level', () => {
    expect(TICKETS.filter((t) => t.colleagueQuery).length).toBeGreaterThanOrEqual(3);
    for (const level of [1, 2, 3, 4])
      expect(TICKETS.filter((t) => t.level === level && t.assumption).length).toBeGreaterThanOrEqual(2);
  });
});

describe.each(TICKETS)('$id $title', (ticket) => {
  it('has a correct, non-empty answer that matches the independent query', async () => {
    const result = await run(ticket.solution);
    expect(result.rows.length).toBeGreaterThan(0);
    expect(checkAnswer(await run(CHECKS[ticket.id]), result, ticket.orderedBy)).toEqual({ ok: true });
    for (const sql of [ticket.solution, ...(ticket.alternates ?? [])]) {
      expect(sql).not.toMatch(/'now'/i);
      expect((await checkTicket(run, ticket, await run(sql))).ok).toBe(true);
    }
  });
  it('rejects each trap with its own hint', async () => {
    for (const trap of ticket.traps ?? [])
      expect(await checkTicket(run, ticket, await run(trap.sql))).toMatchObject({ ok: false, hint: trap.hint });
  });
  it('rejects the colleague’s buggy query', async () => {
    if (ticket.colleagueQuery) expect((await checkTicket(run, ticket, await run(ticket.colleagueQuery))).ok).toBe(false);
  });
  it('has no ties that would make the order a coin toss', async () => {
    if (!ticket.orderedBy) return;
    for (const sql of [ticket.solution, ...(ticket.alternates ?? [])]) {
      const limit = Number(sql.match(/LIMIT (\d+)\s*$/i)?.[1] ?? 0);
      const { rows } = await run(limit ? sql.replace(/LIMIT \d+\s*$/i, `LIMIT ${limit + 1}`) : sql);
      const columns = ticket.orderedBy.filter((i) => i < rows[0].length);
      const keys = rows.map((r) => JSON.stringify(columns.map((i) => r[i])));
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});

it('asks for the same number of rows its answer returns', () => {
  for (const t of TICKETS) {
    const limit = t.solution.match(/LIMIT (\d+)\s*$/i)?.[1];
    if (limit && !t.assumption) expect(t.body, t.id).toContain(limit);
  }
});

// Other sensible readings of a ticket that a student must not be marked wrong for.
const ALSO_RIGHT: [string, string][] = [
  ['L2-08', "SELECT substr(order_date, 1, 7) AS m, COUNT(*) FROM orders WHERE order_date >= '2026-01-01' GROUP BY m ORDER BY m"],
  ['L2-10', 'SELECT m.name, COUNT(*) FROM marketing_campaigns m JOIN orders o ON o.campaign_id = m.campaign_id GROUP BY m.name'],
  ['L3-04', `SELECT customer_id, full_name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM customers d JOIN orders o ON o.customer_id = d.customer_id
    WHERE d.customer_id = c.customer_id OR LOWER(d.email) = LOWER(c.email))`],
  ['L3-10', `SELECT department, full_name, salary FROM (SELECT d.name AS department, e.full_name, e.salary,
    RANK() OVER (PARTITION BY d.name ORDER BY e.salary DESC) AS r FROM departments d LEFT JOIN employees e USING (department_id)) WHERE r = 1`],
  ['L4-07', `SELECT CAST(substr(c.signup_date, 1, 4) AS INTEGER) AS y, COUNT(*), SUM(n >= 2), ROUND(100.0 * SUM(n >= 2) / COUNT(*), 2)
    FROM customers c LEFT JOIN (SELECT customer_id, COUNT(*) AS n FROM orders WHERE status <> 'cancelled' GROUP BY customer_id) x USING (customer_id)
    GROUP BY y`],
];

it.each(ALSO_RIGHT)('%s also accepts another sensible reading', async (id, sql) => {
  const ticket = TICKETS.find((t) => t.id === id)!;
  expect(await checkTicket(run, ticket, await run(sql))).toEqual({ ok: true });
});
