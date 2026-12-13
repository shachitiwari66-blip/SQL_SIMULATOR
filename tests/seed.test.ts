import { beforeAll, describe, expect, it } from 'vitest';
import type { Database } from 'sql.js';
import { newDb } from './db';

let db: Database;
beforeAll(async () => { db = await newDb(); });
const rows = (sql: string) => db.exec(sql)[0]?.values ?? [];
const num = (sql: string) => Number(rows(sql)[0][0]);
const tables = () => rows("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").map((r) => String(r[0]));

describe('NovaMart data', () => {
  it('is identical on every build', async () => {
    const other = await newDb();
    for (const t of tables()) expect(other.exec(`SELECT * FROM ${t}`)).toEqual(db.exec(`SELECT * FROM ${t}`));
  });
  it('has 10 tables and thousands of rows', () => {
    expect(tables()).toHaveLength(10);
    expect(tables().reduce((n, t) => n + num(`SELECT COUNT(*) FROM ${t}`), 0)).toBeGreaterThan(5000);
  });
  it.each([
    ['NULL email', 'SELECT COUNT(*) FROM customers WHERE email IS NULL'],
    ['NULL phone', 'SELECT COUNT(*) FROM customers WHERE phone IS NULL'],
    ['NULL campaign', 'SELECT COUNT(*) FROM orders WHERE campaign_id IS NULL'],
    ['duplicate customers', 'SELECT COUNT(*) FROM (SELECT 1 FROM customers WHERE email IS NOT NULL GROUP BY LOWER(email) HAVING COUNT(*)>1)'],
    ['duplicate payments', 'SELECT COUNT(*) FROM (SELECT 1 FROM payments GROUP BY order_id, method, amount, status, paid_at HAVING COUNT(*)>1)'],
    ['mixed-case city', 'SELECT COUNT(DISTINCT city) - COUNT(DISTINCT LOWER(city)) FROM customers'],
    ['mixed-case method', 'SELECT COUNT(DISTINCT method) - COUNT(DISTINCT LOWER(method)) FROM payments'],
    ['cancelled orders', "SELECT COUNT(*) FROM orders WHERE status='cancelled'"],
    ['customers without orders', 'SELECT COUNT(*) FROM customers WHERE customer_id NOT IN (SELECT customer_id FROM orders)'],
  ])('contains %s', (_, sql) => expect(num(sql)).toBeGreaterThan(0));
  it('has orders in all 24 months and nothing after 2026-12-14', () => {
    expect(num('SELECT COUNT(DISTINCT substr(order_date,1,7)) FROM orders')).toBe(24);
    for (const [t, c] of [['orders', 'order_date'], ['customers', 'signup_date'], ['payments', 'paid_at'], ['returns', 'return_date']])
      expect(num(`SELECT COUNT(*) FROM ${t} WHERE ${c} > '2026-12-14'`)).toBe(0);
  });
  it('has no broken links', () => {
    expect(rows('PRAGMA foreign_key_check')).toEqual([]);
    expect(num('SELECT COUNT(*) FROM orders o JOIN customers c USING(customer_id) WHERE o.order_date < c.signup_date')).toBe(0);
  });
  it('never refunds more than the line cost', () => {
    expect(num('SELECT COUNT(*) FROM returns r JOIN order_items i USING(order_item_id) WHERE r.refund_amount > i.quantity*i.unit_price')).toBe(0);
  });
  it('keeps double-logged payments away from returned orders', () => {
    expect(num(`SELECT COUNT(*) FROM returns r JOIN order_items i USING(order_item_id) WHERE i.order_id IN
      (SELECT order_id FROM payments WHERE status='success' GROUP BY order_id HAVING COUNT(*)>1)`)).toBe(0);
  });
});
