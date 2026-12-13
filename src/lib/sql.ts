import type { Database } from 'sql.js';

export type Cell = string | number | null;
export type Result = { columns: string[]; rows: Cell[][] };

// ponytail: 100k-row cap protects browser memory; no ticket needs more.
const MAX_ROWS = 100_000;
const LEADING_NOISE = /^(?:\s|;|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))+/;

/** Runs one read-only query. */
export function runQuery(db: Database, sql: string): Result {
  const code = sql.replace(LEADING_NOISE, '');
  if (!code) throw new Error('Type a query first');
  if (!/^(select|with)\b/i.test(code)) throw new Error('Only SELECT queries are allowed (they can start with SELECT or WITH)');
  db.run('PRAGMA query_only = ON');
  const statements = db.iterateStatements(sql);
  const stmt = statements.next().value;
  if (!stmt) throw new Error('Type a query first');
  if (statements.getRemainingSQL().replace(LEADING_NOISE, '')) throw new Error('Run one query at a time');
  const columns = stmt.getColumnNames();
  const rows: Cell[][] = [];
  while (stmt.step()) {
    if (rows.length === MAX_ROWS) throw new Error('That returns too many rows. Check your join conditions, or add a LIMIT.');
    rows.push(stmt.get() as Cell[]);
  }
  statements.next(); // frees the statement
  return { columns, rows };
}
