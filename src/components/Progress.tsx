import { currentLevel, isClosed, review, totalXp, type Progress as P } from '../lib/progress';
import { LEVELS, TICKETS } from '../tickets';

export default function Progress({ progress }: { progress: P }) {
  const r = review(progress);
  return (
    <div className="space-y-3">
      <h1 className="h">My Progress</h1>
      <div className="card">
        <p className="text-sm text-slate-500">Current role</p>
        <p className="text-2xl font-bold">{r.finished ? 'Senior Analyst (all levels complete)' : LEVELS[currentLevel(progress) - 1]}</p>
        <p className="font-semibold text-indigo-600">{totalXp(progress)} XP</p>
      </div>
      <div className="card space-y-3">
        {LEVELS.map((name, i) => {
          const tickets = TICKETS.filter((t) => t.level === i + 1);
          const done = tickets.filter((t) => isClosed(progress, t.id)).length;
          return (
            <div key={name}>
              <p className="flex justify-between text-sm"><span>Level {i + 1}: {name}</span><span>{done}/{tickets.length}</span></p>
              <div className="h-2 rounded-full bg-slate-200"><div className="h-2 rounded-full bg-indigo-600" style={{ width: `${(100 * done) / tickets.length}%` }} /></div>
            </div>
          );
        })}
      </div>
      <div className="card space-y-2">
        <h2 className="h">{r.finished ? 'Final performance review' : 'Performance review (so far)'}</h2>
        <p>Employee: <b>{progress.name}</b> · {progress.empId}</p>
        <p>Rating: <b>{r.rating}</b></p>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[['Tickets closed', r.closed], ['Submissions', r.attempts], ['Hints used', r.hints], ['Solutions viewed', r.solutions]].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-slate-50 p-2">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="text-xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        {r.strongest.length > 0 && <p><b>Strengths:</b> {r.strongest.join(', ')}</p>}
        {r.weakest.length > 0 && <p><b>To practise:</b> {r.weakest.join(', ')}</p>}
        {r.finished && <p>&quot;You joined as an intern and you leave this review as someone the team trusts with real questions. Well done.&quot; — Priya</p>}
      </div>
    </div>
  );
}
