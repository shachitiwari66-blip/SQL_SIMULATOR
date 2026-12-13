import type { Cell, Result } from './sql';

export type Verdict =
  | { ok: true }
  | { ok: false; reason: 'columns' | 'rowsMore' | 'rowsFewer' | 'values' | 'order'; hint: string };

const fail = (reason: Exclude<Verdict, { ok: true }>['reason'], hint: string): Verdict => ({ ok: false, reason, hint });
const norm = (v: Cell) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
const key = (row: Cell[]) => JSON.stringify(row);
const sorted = (list: string[]) => [...list].sort().join('\n');

export function checkAnswer(actual: Result, expected: Result, orderedBy?: number[]): Verdict {
  const width = expected.columns.length;
  if (actual.columns.length !== width)
    return fail('columns', `The ticket needs ${width} column(s), you returned ${actual.columns.length}.`);
  if (actual.rows.length > expected.rows.length)
    return fail('rowsMore', `Too many rows: you returned ${actual.rows.length}, expected ${expected.rows.length}. Is a filter or group missing?`);
  if (actual.rows.length < expected.rows.length)
    return fail('rowsFewer', `Too few rows: you returned ${actual.rows.length}, expected ${expected.rows.length}. Is a filter or join too strict?`);

  const got = actual.rows.map((r) => r.map(norm));
  const want = expected.rows.map((r) => r.map(norm));
  const column = (rows: Cell[][], i: number) => sorted(rows.map((r) => JSON.stringify(r[i])));
  const gotColumns = Array.from({ length: width }, (_, i) => column(got, i));
  // Which of the student's columns could stand for each expected column?
  const options = Array.from({ length: width }, (_, i) => {
    const target = column(want, i);
    return gotColumns.flatMap((c, j) => (c === target ? [j] : []));
  });
  const wantExact = want.map(key);
  const wantAnyOrder = sorted(wantExact);
  let sameRows = false;
  const search = (mapping: number[]): boolean => {
    if (mapping.length === width) {
      const rows = got.map((r) => key(mapping.map((j) => r[j])));
      if (sorted(rows) !== wantAnyOrder) return false;
      sameRows = true;
      return !orderedBy || rows.every((row, n) => row === wantExact[n]);
    }
    return options[mapping.length].some((j) => !mapping.includes(j) && search([...mapping, j]));
  };
  if (search([])) return { ok: true };
  return sameRows
    ? fail('order', 'Right rows, wrong order. Re-read how the ticket wants them sorted.')
    : fail('values', 'The row count is right but some values differ. Check which columns, filters and calculations the ticket asks for.');
}

type Checkable = { solution: string; alternates?: string[]; orderedBy?: number[]; traps?: { sql: string; hint: string }[]; assumption?: string };

export async function checkTicket(run: (sql: string) => Promise<Result>, ticket: Checkable, actual: Result): Promise<Verdict> {
  const verdict = checkAnswer(actual, await run(ticket.solution), ticket.orderedBy);
  if (verdict.ok) return verdict;
  for (const sql of ticket.alternates ?? [])
    if (checkAnswer(actual, await run(sql), ticket.orderedBy).ok) return { ok: true };
  for (const trap of ticket.traps ?? [])
    if (checkAnswer(actual, await run(trap.sql), ticket.orderedBy).ok) return { ...verdict, hint: trap.hint };
  if (ticket.assumption && verdict.reason !== 'order')
    return { ...verdict, hint: `${verdict.hint} This request can be read more than one way; hint 1 shows the assumption used.` };
  return verdict;
}
