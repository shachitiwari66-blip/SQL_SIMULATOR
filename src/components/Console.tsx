'use client';

import { useState } from 'react';
import { checkTicket } from '../lib/check';
import { explainError } from '../lib/errors';
import { closeTicket, isClosed, openTickets, stats, update, type Progress } from '../lib/progress';
import type { Result } from '../lib/sql';
import { run } from '../lib/useDb';
import { PEOPLE, type Ticket } from '../tickets';
import ResultsTable from './ResultsTable';
import SqlEditor from './SqlEditor';

type Props = { ticket?: Ticket; progress: Progress; change: (next: (p: Progress) => Progress) => void; openTicket: (id?: string) => void };
type Feedback = { ok: boolean; text: string; next?: string };

export default function Console({ ticket, progress, change, openTicket }: Props) {
  const id = ticket?.id ?? 'free';
  const s = stats(progress, id);
  const closed = !!ticket && isClosed(progress, id);
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState<Feedback>();
  const [busy, setBusy] = useState(false);
  const patch = (changes: Parameters<typeof update>[2]) => change((p) => update(p, id, changes));

  async function execute(submit: boolean) {
    if (busy) return;
    setBusy(true);
    setError('');
    setFeedback(undefined);
    try {
      const actual = await run(s.draft);
      setResult(actual);
      if (submit && ticket) await grade(ticket, actual);
    } catch (e) {
      const message = (e as Error).message;
      setResult(undefined);
      const plain = explainError(message);
      setError(plain === message ? message : `${plain}\n\nDatabase said: ${message}`);
    }
    setBusy(false);
  }

  async function grade(t: Ticket, actual: Result) {
    const verdict = await checkTicket(run, t, actual);
    patch({ attempts: s.attempts + 1 });
    if (!verdict.ok) return setFeedback({ ok: false, text: verdict.hint });
    const after = closeTicket(progress, t.id);
    const before = openTickets(progress).map((x) => x.id);
    const arrived = openTickets(after).find((x) => !before.includes(x.id));
    change((p) => closeTicket(p, t.id));
    setFeedback({ ok: true, text: 'Ticket closed ✅', next: arrived && `📨 New message from ${PEOPLE[arrived.from].name}: ${arrived.title}` });
  }

  return (
    <div className="space-y-3">
      {ticket ? (
        <section className="card space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-slate-500">{ticket.id} · {PEOPLE[ticket.from].name}, {PEOPLE[ticket.from].role}</p>
              <h2 className="h">{ticket.title}</h2>
            </div>
            <button className="btn px-2 py-1 text-xs" onClick={() => openTicket(undefined)}>Free practice</button>
          </div>
          <p>{ticket.body}</p>
          {ticket.colleagueQuery && (
            <div className="space-y-2">
              <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">{ticket.colleagueQuery}</pre>
              <button className="btn" onClick={() => patch({ draft: ticket.colleagueQuery! })}>Load colleague&apos;s query</button>
            </div>
          )}
        </section>
      ) : (
        <section className="card">
          <h2 className="h">Query Console</h2>
          <p className="text-sm text-slate-500">Free practice: explore anything. Pick a ticket from the Inbox to get it checked.</p>
        </section>
      )}

      <SqlEditor key={id} value={s.draft} onChange={(draft) => patch({ draft })} onRun={() => execute(false)} />
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn" disabled={busy} onClick={() => execute(false)}>▶ Run <span className="hidden text-slate-400 sm:inline">Ctrl+Enter</span></button>
        {ticket && <button className="btn btn-primary" disabled={busy} onClick={() => execute(true)}>Submit answer</button>}
        {busy && <span className="text-sm text-slate-500">Running…</span>}
      </div>

      {feedback && (
        <div role="status" className={`card ${feedback.ok ? 'border-emerald-300 bg-emerald-50' : 'border-amber-300 bg-amber-50'}`}>
          <p className="font-medium">{feedback.text}</p>
          {feedback.next && <p className="mt-1 text-sm">{feedback.next}</p>}
          {feedback.ok && openTickets(progress)[0] && (
            <button className="btn mt-2" onClick={() => openTicket(openTickets(progress)[0].id)}>Next ticket →</button>
          )}
        </div>
      )}
      {error && <div role="alert" className="card border-red-300 bg-red-50 text-sm whitespace-pre-line">{error}</div>}
      {result && <ResultsTable result={result} />}
      {ticket && <Help ticket={ticket} closed={closed} hints={s.hints} sawSolution={s.sawSolution} patch={patch} />}
    </div>
  );
}

type HelpProps = { ticket: Ticket; closed: boolean; hints: number; sawSolution: boolean; patch: (c: { hints?: number; sawSolution?: boolean; draft?: string }) => void };

function Help({ ticket, closed, hints, sawSolution, patch }: HelpProps) {
  const showSolution = closed || sawSolution;
  return (
    <section className="card space-y-2 text-sm">
      {ticket.hints.slice(0, hints).map((hint, i) => (
        <p key={i}><b>Hint {i + 1}:</b> {hint} {i === 0 && ticket.assumption && <i>Assumption: {ticket.assumption}</i>}</p>
      ))}
      {!closed && hints < 3 && (
        <button className="btn" onClick={() => patch({ hints: hints + 1 })}>Get hint {hints + 1} of 3 (−20% XP)</button>
      )}
      {!showSolution && hints === 3 && (
        <button className="btn" onClick={() => patch({ sawSolution: true })}>Show solution (earn 10% XP)</button>
      )}
      {showSolution && (
        <div className="space-y-2">
          <p className="font-semibold">Solution</p>
          <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">{ticket.solution}</pre>
          <p>{ticket.explanation}</p>
          {ticket.assumption && <p><i>Assumption: {ticket.assumption}</i></p>}
          {!closed && <button className="btn" onClick={() => patch({ draft: ticket.solution })}>Put it in the editor</button>}
        </div>
      )}
    </section>
  );
}
