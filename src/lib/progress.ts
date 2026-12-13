import { TICKETS, type Ticket } from '../tickets';

export const KEY = 'sql-office-v1';
const STEPS = ['offer', 'id', 'login', 'welcome', 'desk'] as const;
const BASE_XP = [100, 150, 200, 250];

export type Stats = { attempts: number; hints: number; sawSolution: boolean; seen: boolean; draft: string; xp?: number };
export type Progress = {
  v: 1;
  step: (typeof STEPS)[number];
  name: string;
  username: string;
  empId: string;
  password: string;
  tickets: Record<string, Partial<Stats>>;
  promoted: number[];
};

export const fresh = (): Progress => ({ v: 1, step: 'offer', name: '', username: '', empId: '', password: '', tickets: {}, promoted: [] });

/** Creates the new hire's pretend credentials. */
export function hire(p: Progress, rawName: string): Progress {
  const name = rawName.trim();
  const words = name.normalize('NFKD').toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);
  const username = [...new Set([words[0], words.at(-1)])].filter(Boolean).join('.') || 'analyst';
  const digits = () => Math.floor(1000 + Math.random() * 9000);
  return { ...p, step: 'id', name, username, empId: `NM-${digits()}`, password: `Nova@${digits()}` };
}

export const stats = (p: Progress, id: string): Stats => ({ attempts: 0, hints: 0, sawSolution: false, seen: false, draft: '', ...p.tickets[id] });
export const update = (p: Progress, id: string, patch: Partial<Stats>): Progress => ({ ...p, tickets: { ...p.tickets, [id]: { ...p.tickets[id], ...patch } } });
export const isClosed = (p: Progress, id: string) => p.tickets[id]?.xp !== undefined;

export function xpFor(ticket: Ticket, hints: number, sawSolution: boolean): number {
  return Math.round(BASE_XP[ticket.level - 1] * (sawSolution ? 0.1 : 1 - 0.2 * hints));
}

export function closeTicket(p: Progress, id: string): Progress {
  const ticket = TICKETS.find((t) => t.id === id);
  if (!ticket || isClosed(p, id)) return p;
  const s = stats(p, id);
  return update(p, id, { xp: xpFor(ticket, s.hints, s.sawSolution) });
}

export const totalXp = (p: Progress) => TICKETS.reduce((sum, t) => sum + (p.tickets[t.id]?.xp ?? 0), 0);
export const currentLevel = (p: Progress): number => TICKETS.find((t) => !isClosed(p, t.id))?.level ?? 4;
export const openTickets = (p: Progress) => TICKETS.filter((t) => t.level === currentLevel(p) && !isClosed(p, t.id)).slice(0, 3);
const levelDone = (p: Progress, level: number) => TICKETS.every((t) => t.level !== level || isClosed(p, t.id));
export const pendingPromotion = (p: Progress) => [1, 2, 3, 4].find((l) => levelDone(p, l) && !p.promoted.includes(l));

export function review(p: Progress) {
  const closed = TICKETS.filter((t) => isClosed(p, t.id));
  const share = (t: Ticket) => p.tickets[t.id]!.xp! / BASE_XP[t.level - 1];
  const average = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
  const skills = [...new Set(closed.flatMap((t) => t.skills))]
    .map((skill) => ({ skill, score: average(closed.filter((t) => t.skills.includes(skill)).map(share)) }))
    .sort((a, b) => b.score - a.score);
  const score = average(closed.map(share));
  const rating = !closed.length ? 'Not rated yet'
    : score >= 0.85 ? 'Outstanding' : score >= 0.65 ? 'Exceeds expectations' : score >= 0.4 ? 'Meets expectations' : 'Developing';
  const sum = (pick: (s: Stats) => number) => TICKETS.reduce((total, t) => total + pick(stats(p, t.id)), 0);
  return {
    closed: closed.length,
    finished: closed.length === TICKETS.length,
    attempts: sum((s) => s.attempts),
    hints: sum((s) => s.hints),
    solutions: sum((s) => Number(s.sawSolution)),
    strongest: skills.slice(0, 3).map((s) => s.skill),
    weakest: skills.slice(3).slice(-3).reverse().map((s) => s.skill),
    rating,
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown) => (typeof v === 'string' ? v : '');
const count = (v: unknown) => (typeof v === 'number' && v > 0 ? v : 0);

/** A hand-edited or damaged save must never crash the app. */
function repair(p: Record<string, unknown> & { step: Progress['step']; tickets: Record<string, unknown> }): Progress {
  const fields = {
    attempts: count, hints: (v: unknown) => Math.min(count(v), 3), draft: text,
    sawSolution: (v: unknown) => v === true, seen: (v: unknown) => v === true,
    xp: (v: unknown) => (typeof v === 'number' ? v : undefined), // anything else: the ticket is not closed
  };
  const tickets = Object.entries(p.tickets).flatMap(([id, saved]) => {
    if (!isObject(saved)) return [];
    const kept = Object.entries(fields).flatMap(([key, fix]) => {
      const value = key in saved ? fix(saved[key]) : undefined;
      return value === undefined ? [] : [[key, value] as const];
    });
    return [[id, Object.fromEntries(kept) as Partial<Stats>] as const];
  });
  return {
    v: 1, step: p.step, name: text(p.name), username: text(p.username), empId: text(p.empId), password: text(p.password),
    tickets: Object.fromEntries(tickets),
    promoted: Array.isArray(p.promoted) ? p.promoted.filter((n) => typeof n === 'number') : [],
  };
}

// ponytail: progress lives in this browser only; clearing site data loses it.
export function loadProgress(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (p?.v === 1 && STEPS.includes(p.step) && isObject(p.tickets)) return repair(p);
  } catch {
    // unreadable or blocked storage: start fresh
  }
  return fresh();
}

export function saveProgress(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage blocked: play without saving */ }
}

export function resetProgress() {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}
