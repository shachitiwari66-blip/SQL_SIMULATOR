const EXPLAIN: [RegExp, (name: string) => string][] = [
  [/no such table: (.+)/, (n) => `There is no table called "${n}". Check the spelling in Schema Explorer.`],
  [/no such column: (.+)/, (n) => `There is no column called "${n}". Check the Schema Explorer. Text values need 'single quotes'.`],
  [/no such function: (.+)/, (n) => `There is no function called "${n}". This database is SQLite: use strftime() for dates.`],
  [/ambiguous column name: (.+)/, (n) => `"${n}" exists in more than one table. Put the table name in front, like orders.${n}.`],
  [/misuse of aggregate/, () => 'Totals like COUNT or SUM cannot go in WHERE. Group first, then filter with HAVING.'],
  [/misuse of window function/, () => 'A window function cannot be used in WHERE. Calculate it in a CTE or subquery, then filter outside.'],
  [/near "(.*)": syntax error/, (n) => `SQL got confused near "${n}". Look at that word and the one before it: spelling, commas, order of clauses.`],
  [/readonly database/, () => 'Only reading data is allowed here. Remove DELETE, UPDATE or INSERT.'],
  [/incomplete input|unrecognized token/, () => 'The query looks unfinished. Check for a missing bracket or quote.'],
];

export function explainError(message: string): string {
  for (const [pattern, explain] of EXPLAIN) {
    const match = message.match(pattern);
    if (match) return explain(match[1] ?? '');
  }
  // Our own messages are already plain English.
  if (/^(Type a query|Only SELECT|Run one query|That returns|Stopped)/.test(message)) return message;
  return 'The database could not run this. Check spelling, brackets and commas.';
}
