'use client';

import { useState } from 'react';
import { openTickets, pendingPromotion, stats, totalXp, update, currentLevel, type Progress as P } from '../lib/progress';
import { LEVELS, TICKETS } from '../tickets';
import Console from './Console';
import Inbox from './Inbox';
import Progress from './Progress';
import SchemaExplorer from './SchemaExplorer';
import Settings from './Settings';

const NAV = [
  ['inbox', '📥', 'Inbox'], ['schema', '🗂️', 'Schema'], ['console', '⌨️', 'Console'], ['progress', '📈', 'Progress'], ['settings', '⚙️', 'Settings'],
] as const;
const LONG: Record<string, string> = { inbox: 'Inbox / Tickets', schema: 'Schema Explorer', console: 'Query Console', progress: 'My Progress', settings: 'Settings' };
type View = (typeof NAV)[number][0];
type Props = { progress: P; change: (next: (p: P) => P) => void; reset: () => void };

export default function Shell({ progress, change, reset }: Props) {
  // ponytail: views are React state, so the browser back button does not switch between them.
  const [view, setView] = useState<View>('inbox');
  const [ticketId, setTicketId] = useState<string>();
  const ticket = TICKETS.find((t) => t.id === ticketId);
  const unread = openTickets(progress).filter((t) => !stats(progress, t.id).seen).length;
  const promotion = pendingPromotion(progress);

  const go = (next: View) => {
    setView(next);
    window.scrollTo(0, 0);
  };
  const openTicket = (id?: string) => {
    setTicketId(id);
    if (id) change((p) => update(p, id, { seen: true }));
    go('console');
  };

  return (
    <div className="min-h-dvh md:flex">
      <nav className="fixed inset-x-0 bottom-0 z-10 flex bg-slate-900 text-slate-300 md:sticky md:top-0 md:h-dvh md:w-56 md:flex-col md:gap-1 md:p-3">
        <div className="hidden px-2 pb-4 md:block">
          <p className="font-bold tracking-widest text-white">NOVAMART</p>
          <p className="truncate text-sm">{progress.name}</p>
          <p className="text-xs text-slate-400">{LEVELS[currentLevel(progress) - 1]} · {totalXp(progress)} XP</p>
        </div>
        {NAV.map(([key, icon, short]) => (
          <button key={key} onClick={() => go(key)} aria-current={view === key}
            className={`relative flex flex-1 cursor-pointer flex-col items-center py-2 text-xs md:flex-none md:flex-row md:gap-2 md:rounded-lg md:px-2 md:text-sm ${view === key ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'}`}>
            <span aria-hidden>{icon}</span>
            <span className="md:hidden">{short}</span>
            <span className="hidden md:inline">{LONG[key]}</span>
            {key === 'inbox' && unread > 0 && (
              <span className="absolute top-1 right-2 rounded-full bg-rose-500 px-1.5 text-xs text-white md:static md:ml-auto">{unread}</span>
            )}
          </button>
        ))}
      </nav>

      <main className="min-w-0 flex-1 p-3 pb-24 md:p-6">
        <div className="mx-auto max-w-4xl">
          {view === 'inbox' && <Inbox progress={progress} openTicket={openTicket} />}
          {view === 'console' && <Console key={ticketId ?? 'free'} ticket={ticket} progress={progress} change={change} openTicket={openTicket} />}
          {view === 'schema' && <SchemaExplorer />}
          {view === 'progress' && <Progress progress={progress} />}
          {view === 'settings' && <Settings reset={reset} />}
        </div>
      </main>

      {promotion && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-20 grid place-items-center bg-slate-900/70 p-4">
          <div className="card max-w-sm space-y-3 p-6 text-center">
            <p className="text-4xl">🎉</p>
            <h2 className="text-xl font-bold">{promotion < 4 ? `You've been promoted to ${LEVELS[promotion]}!` : 'You cleared every level!'}</h2>
            <p className="text-slate-600">
              {progress.name.split(' ')[0]}, you closed every {LEVELS[promotion - 1]} ticket. {totalXp(progress)} XP so far.
            </p>
            <button className="btn btn-primary w-full" autoFocus
              onClick={() => {
                change((p) => ({ ...p, promoted: [...p.promoted, promotion] }));
                setTicketId(undefined);
                go(promotion < 4 ? 'inbox' : 'progress');
              }}>
              {promotion < 4 ? 'See my new tickets' : 'See my performance review'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
