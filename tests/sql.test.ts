import { beforeAll, describe, expect, it } from 'vitest';
import type { Database } from 'sql.js';
import { newDb } from './db';
import { formatCell, runQuery } from '../src/lib/sql';
import { explainError } from '../src/lib/errors';

let db: Database;
beforeAll(async () => { db = await newDb(); });
const orders = () => runQuery(db, 'SELECT COUNT(*) FROM orders').rows[0][0];

describe('runQuery', () => {
  it('returns columns and rows', () => {
    expect(runQuery(db, 'SELECT 1 AS a, NULL AS a')).toEqual({ columns: ['a', 'a'], rows: [[1, null]] });
  });
  it('keeps column names when there are no rows', () => {
    expect(runQuery(db, 'SELECT order_id FROM orders WHERE 0')).toEqual({ columns: ['order_id'], rows: [] });
  });
  it('allows comments, a trailing semicolon and WITH', () => {
    expect(runQuery(db, "-- hi\n/* there */ WITH x AS (SELECT 'a;b' AS v) SELECT v FROM x; -- bye").rows).toEqual([['a;b']]);
  });
  it.each([
    'DROP TABLE orders', 'DELETE FROM orders', 'PRAGMA query_only = OFF',
    'WITH x AS (SELECT 1) DELETE FROM orders', 'SELECT 1; DELETE FROM orders',
  ])('refuses %s and leaves data alone', (sql) => {
    const before = orders();
    expect(() => runQuery(db, sql)).toThrow();
    expect(orders()).toBe(before);
  });
  it.each(['', '   ', '-- just a note', '/* x */', ';'])('asks for a query on %j', (sql) => {
    expect(() => runQuery(db, sql)).toThrow('Type a query first');
  });
  it('stops a result that is far too large', () => {
    expect(() => runQuery(db, 'SELECT 1 FROM order_items, orders')).toThrow('too many rows');
  });
});

describe('explainError', () => {
  it.each([
    ['SELECT * FROM nope', /no table called "nope"/i],
    ['SELECT nope FROM orders', /no column called "nope"/i],
    ['SELEC 1', /only SELECT/i],
    ['SELECT * FORM orders', /near "FORM"/],
    ['SELECT order_id FROM orders JOIN payments USING (order_id) WHERE status = 1', /more than one table/i],
    ['SELECT * FROM orders WHERE COUNT(*) > 1', /HAVING/],
    ['SELECT * FROM orders WHERE ROW_NUMBER() OVER () = 1', /window/i],
    ['SELECT (1', /unfinished/i],
    ['SELECT NOPE(1)', /no function called "NOPE"/i],
  ])('explains %s', (sql, expected) => {
    let message = '';
    try { runQuery(db, sql); } catch (e) { message = (e as Error).message; }
    expect(explainError(message)).toMatch(expected);
  });
  it('gives a generic tip for unknown messages', () => {
    expect(explainError('something odd')).toMatch(/check/i);
  });
});

it('explains a blocked write plainly', () => {
  let message = '';
  try { runQuery(db, 'WITH x AS (SELECT 1) DELETE FROM orders'); } catch (e) { message = (e as Error).message; }
  expect(explainError(message)).toMatch(/only reading/i);
});
it('shortens huge cells and names binary ones', () => {
  expect(formatCell('x'.repeat(5000))).toHaveLength(201);
  expect(formatCell(new Uint8Array(4) as never)).toBe('[binary, 4 bytes]');
  expect(formatCell(12.5)).toBe('12.5');
});
