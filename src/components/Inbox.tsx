import { currentLevel, isClosed, openTickets, stats, type Progress } from '../lib/progress';
import { LEVELS, PEOPLE, TICKETS, type Ticket } from '../tickets';

export default function Inbox({ progress, openTicket }: { progress: Progress; openTicket: (id: string) => void }) {
  const level = currentLevel(progress);
  const open = openTickets(progress);
  const done = TICKETS.filter((t) => isClosed(progress, t.id)).reverse();
  const inLevel = TICKETS.filter((t) => t.level === level);
  const queued = inLevel.filter((t) => !isClosed(progress, t.id)).length - open.length;

  const message = (t: Ticket, status: 'New' | 'Open' | 'Closed') => (
    <button key={t.id} onClick={() => openTicket(t.id)} className="card flex w-full cursor-pointer gap-3 text-left hover:border-indigo-400">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-indigo-100 font-bold text-indigo-700">{PEOPLE[t.from].name[0]}</span>
      <span className="min-w-0 flex-1">
        <span className="flex justify-between gap-2 text-sm">
          <span><b>{PEOPLE[t.from].name}</b> <span className="text-slate-500">{PEOPLE[t.from].role}</span></span>
          <span className={`h-fit rounded-full px-2 text-xs ${status === 'New' ? 'bg-indigo-600 text-white' : status === 'Closed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{status}</span>
        </span>
        <span className="block font-medium">{t.id} · {t.title}</span>
        <span className="line-clamp-2 text-sm text-slate-600">{t.body}</span>
      </span>
    </button>
  );

  return (
    <div className="space-y-3">
      <h1 className="h">Inbox · Level {level}: {LEVELS[level - 1]}</h1>
      {open.map((t) => message(t, stats(progress, t.id).seen ? 'Open' : 'New'))}
      {open.length === 0 && <p className="card">All tickets closed. Check My Progress for your performance review.</p>}
      {queued > 0 && <p className="text-sm text-slate-500">{queued} more will arrive as you close tickets.</p>}
      {done.length > 0 && <h2 className="pt-2 font-semibold text-slate-500">Closed</h2>}
      {done.map((t) => message(t, 'Closed'))}
    </div>
  );
}
