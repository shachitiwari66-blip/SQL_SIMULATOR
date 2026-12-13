'use client';

import { useEffect, useState } from 'react';
import { TABLE_LINKS } from '../lib/schema';
import type { Result } from '../lib/sql';
import { run } from '../lib/useDb';
import ResultsTable from './ResultsTable';

type Table = { name: string; columns: { name: string; type: string }[]; sample: Result };

async function loadTables(): Promise<Table[]> {
  const names = (await run("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")).rows.map((r) => String(r[0]));
  const tables: Table[] = [];
  for (const name of names) {
    const info = await run(`SELECT name, type FROM pragma_table_info('${name}')`);
    tables.push({ name, columns: info.rows.map(([n, t]) => ({ name: String(n), type: String(t) })), sample: await run(`SELECT * FROM ${name} LIMIT 5`) });
  }
  return tables;
}

export default function SchemaExplorer() {
  const [tables, setTables] = useState<Table[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    loadTables().then(setTables, (e) => setError(e.message));
  }, []);

  return (
    <div className="space-y-3">
      <h1 className="h">Schema Explorer</h1>
      <Diagram />
      {error && <p className="card text-red-700">{error}</p>}
      {!tables.length && !error && <p className="text-slate-500">Loading tables…</p>}
      {tables.map((t) => (
        <details key={t.name} className="card">
          <summary className="cursor-pointer font-mono font-semibold">{t.name}</summary>
          <ul className="my-3 flex flex-wrap gap-2 text-xs">
            {t.columns.map((c) => (
              <li key={c.name} className="rounded-md bg-slate-100 px-2 py-1 font-mono">{c.name} <span className="text-slate-500">{c.type}</span></li>
            ))}
          </ul>
          <p className="text-sm font-medium">Sample rows</p>
          <ResultsTable result={t.sample} />
        </details>
      ))}
    </div>
  );
}

// ponytail: hand-placed boxes; add a table and you place it here. Linked boxes share a row or column.
const BOX: Record<string, [number, number]> = {
  categories: [10, 20], products: [210, 20], order_items: [410, 20], returns: [610, 20],
  customers: [210, 130], orders: [410, 130], payments: [610, 130],
  departments: [10, 240], employees: [210, 240], marketing_campaigns: [410, 240],
};
const W = 160;
const H = 44;

function Diagram() {
  return (
    <div className="card space-y-2">
      <div className="overflow-x-auto">
        <svg viewBox="0 0 780 310" className="w-full min-w-[640px]" role="img" aria-label="How the tables connect">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0L10 5L0 10z" fill="#6366f1" />
            </marker>
          </defs>
          {TABLE_LINKS.map(({ from, to }) => {
            const a = BOX[from.split('.')[0]];
            const b = BOX[to.split('.')[0]];
            const line = { stroke: '#6366f1', strokeWidth: 2, fill: 'none', markerEnd: 'url(#arrow)' };
            if (a === b) return <path key={from} d={`M${a[0] + 40} ${a[1] + H}v22h80v-20`} {...line} />;
            const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
            const edge = (box: [number, number], sign: number) =>
              [box[0] + W / 2 + Math.sign(dx) * sign * (W / 2), box[1] + H / 2 + Math.sign(dy) * sign * (H / 2)];
            const [x1, y1] = edge(a, 1);
            const [x2, y2] = edge(b, -1);
            return <line key={from} x1={x1} y1={y1} x2={x2} y2={y2} {...line} />;
          })}
          {Object.entries(BOX).map(([name, [x, y]]) => (
            <g key={name}>
              <rect x={x} y={y} width={W} height={H} rx="8" fill="#eef2ff" stroke="#a5b4fc" />
              <text x={x + W / 2} y={y + 27} textAnchor="middle" fontSize="14" fontFamily="monospace">{name}</text>
            </g>
          ))}
        </svg>
      </div>
      <p className="text-xs text-slate-500">Arrows point from a table to the one it refers to. The matching columns:</p>
      <ul className="grid gap-x-4 font-mono text-xs sm:grid-cols-2">
        {TABLE_LINKS.map((l) => <li key={l.from}>{l.from} → {l.to}</li>)}
      </ul>
    </div>
  );
}
