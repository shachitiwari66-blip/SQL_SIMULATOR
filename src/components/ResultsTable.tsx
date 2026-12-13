import { formatCell, type Result } from '../lib/sql';

// ponytail: shows the first 500 rows; checking still uses all of them.
const SHOWN = 500;

export default function ResultsTable({ result }: { result: Result }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-slate-500">
        {result.rows.length} row(s){result.rows.length > SHOWN && `, showing the first ${SHOWN}`}
      </p>
      <div className="max-h-80 overflow-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="sticky top-0 bg-slate-50">
            <tr>{result.columns.map((c, i) => <th key={i} className="border-b px-3 py-1.5 font-semibold">{c}</th>)}</tr>
          </thead>
          <tbody>
            {result.rows.slice(0, SHOWN).map((row, i) => (
              <tr key={i} className="odd:bg-white even:bg-slate-50/60">
                {row.map((cell, j) => <td key={j} className="px-3 py-1 font-mono">{cell === null ? <span className="text-slate-400 italic">NULL</span> : formatCell(cell)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
