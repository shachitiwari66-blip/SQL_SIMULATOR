import { describe, expect, it } from 'vitest';
import { checkAnswer, checkTicket } from '../src/lib/check';
import type { Result } from '../src/lib/sql';

const r = (rows: Result['rows'], columns = rows[0]?.map((_, i) => `c${i}`) ?? ['c0']): Result => ({ columns, rows });
const reason = (a: Result, b: Result, order?: number[]) => {
  const v = checkAnswer(a, b, order);
  return v.ok ? 'ok' : v.reason;
};

describe('checkAnswer', () => {
  it('ignores column names, column order and row order', () => {
    expect(reason(r([['b', 2], ['a', 1]], ['x', 'y']), r([[1, 'a'], [2, 'b']], ['id', 'name']))).toBe('ok');
  });
  it('compares numbers at 2 decimals', () => {
    expect(reason(r([[10.004999]]), r([[10]]))).toBe('ok');
    expect(reason(r([[10.01]]), r([[10]]))).toBe('values');
  });
  it('keeps NULL, empty text, 0 and "0" apart', () => {
    for (const other of ['', 0, '0']) expect(reason(r([[null]]), r([[other]]))).toBe('values');
    expect(reason(r([[0]]), r([['0']]))).toBe('values');
  });
  it('counts duplicate rows', () => {
    expect(reason(r([[1], [1], [2]]), r([[1], [2], [2]]))).toBe('values');
  });
  it('does not let columns mix between rows', () => {
    expect(reason(r([[1, 'b'], [2, 'a']]), r([[1, 'a'], [2, 'b']]))).toBe('values');
  });
  it('finds the right mapping when columns hold the same values', () => {
    expect(reason(r([[2, 1], [1, 2]]), r([[1, 2], [2, 1]]))).toBe('ok');
  });
  it('checks order only when asked', () => {
    const a = r([[2], [1]]);
    const b = r([[1], [2]]);
    expect(reason(a, b)).toBe('ok');
    expect(reason(a, b, [0])).toBe('order');
  });
  it('reports column and row count problems', () => {
    expect(reason(r([[1, 2]]), r([[1]]))).toBe('columns');
    expect(reason(r([[1], [2]]), r([[1]]))).toBe('rowsMore');
    expect(reason(r([]), r([[1]]))).toBe('rowsFewer');
  });
});

describe('checkTicket', () => {
  const fake: Record<string, Result> = { good: r([[1]]), alt: r([[2]]), trap: r([[3]]) };
  const run = async (sql: string) => fake[sql];
  const ticket = { solution: 'good', alternates: ['alt'], traps: [{ sql: 'trap', hint: 'You fell for it' }] };
  it('accepts the solution and alternates', async () => {
    expect((await checkTicket(run, ticket, r([[1]]))).ok).toBe(true);
    expect((await checkTicket(run, ticket, r([[2]]))).ok).toBe(true);
  });
  it('gives the trap hint', async () => {
    expect(await checkTicket(run, ticket, r([[3]]))).toMatchObject({ ok: false, hint: 'You fell for it' });
  });
  it('otherwise says what differs', async () => {
    expect(await checkTicket(run, ticket, r([[4]]))).toMatchObject({ ok: false, reason: 'values' });
  });
});

it('tells the student when a vague ticket was read differently', async () => {
  const run = async () => r([[1]]);
  const vague = await checkTicket(run, { solution: 's', assumption: 'x' }, r([[2]]));
  expect(vague).toMatchObject({ ok: false, hint: expect.stringContaining('hint 1') });
});
