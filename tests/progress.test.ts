import { afterEach, describe, expect, it, vi } from 'vitest';
import * as P from '../src/lib/progress';
import { TICKETS } from '../src/tickets';

const level = (n: number) => TICKETS.filter((t) => t.level === n);
const closeAll = (p: P.Progress, n: number) => level(n).reduce((acc, t) => P.closeTicket(acc, t.id), p);
const storage = (value: string | null) => {
  const data = new Map(value === null ? [] : [[P.KEY, value]]);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  });
};
afterEach(() => vi.unstubAllGlobals());

describe('XP', () => {
  const t = level(2)[0];
  it('takes 20% per hint and leaves 10% after the solution', () => {
    expect(P.xpFor(t, 0, false)).toBe(150);
    expect(P.xpFor(t, 2, false)).toBe(90);
    expect(P.xpFor(t, 3, false)).toBe(60);
    expect(P.xpFor(t, 3, true)).toBe(15);
  });
  it('is added once, however often the ticket is closed', () => {
    const once = P.closeTicket(P.fresh(), t.id);
    expect(P.totalXp(P.closeTicket(once, t.id))).toBe(150);
  });
});

describe('unlocking', () => {
  it('opens three tickets and brings a new one when one closes', () => {
    const ids = level(1).map((t) => t.id);
    expect(P.openTickets(P.fresh()).map((t) => t.id)).toEqual(ids.slice(0, 3));
    expect(P.openTickets(P.closeTicket(P.fresh(), ids[1])).map((t) => t.id)).toEqual([ids[0], ids[2], ids[3]]);
  });
  it('moves up only when every ticket of the level is closed, then asks to celebrate once', () => {
    let p = closeAll(P.fresh(), 1);
    expect(P.currentLevel(p)).toBe(2);
    expect(P.pendingPromotion(p)).toBe(1);
    p = { ...p, promoted: [1] };
    expect(P.pendingPromotion(p)).toBeUndefined();
    expect(P.openTickets(p)[0].level).toBe(2);
  });
  it('has nothing left open after level 4', () => {
    const p = [1, 2, 3, 4].reduce(closeAll, P.fresh());
    expect(P.openTickets(p)).toEqual([]);
    expect(P.review(p)).toMatchObject({ closed: TICKETS.length, finished: true, rating: 'Outstanding' });
  });
});

describe('new hire', () => {
  it('builds a username from the name, with a fallback for other scripts', () => {
    expect(P.hire(P.fresh(), '  Asha  Devi Rao ').username).toBe('asha.rao');
    expect(P.hire(P.fresh(), 'José').username).toBe('jose');
    expect(P.hire(P.fresh(), 'आशा').username).toBe('analyst');
    expect(P.hire(P.fresh(), 'Asha').password.length).toBeGreaterThanOrEqual(8);
  });
});

describe('saving', () => {
  it('round-trips', () => {
    storage(null);
    const p = P.closeTicket(P.hire(P.fresh(), 'Asha'), level(1)[0].id);
    P.saveProgress(p);
    expect(P.loadProgress()).toEqual(p);
    P.resetProgress();
    expect(P.loadProgress()).toEqual(P.fresh());
  });
  it.each(['not json', 'null', '42', '{"v":0}', '{"v":1,"step":"nowhere"}', '{"v":1,"step":"desk","tickets":null}'])(
    'starts fresh from %s', (bad) => {
      storage(bad);
      expect(P.loadProgress()).toEqual(P.fresh());
    });
  it('carries on when storage is blocked', () => {
    const blocked = () => { throw new Error('blocked'); };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
    expect(P.loadProgress()).toEqual(P.fresh());
    expect(() => P.saveProgress(P.fresh())).not.toThrow();
    expect(() => P.resetProgress()).not.toThrow();
  });
});

describe('damaged saves', () => {
  it('repairs values of the wrong type instead of crashing', () => {
    storage(JSON.stringify({ v: 1, step: 'desk', name: null, username: 7, promoted: null,
      tickets: { 'L1-01': { draft: 5, hints: '2', attempts: null, xp: '100' }, 'L1-02': 'junk' } }));
    const p = P.loadProgress();
    expect(p).toMatchObject({ step: 'desk', name: '', username: '', promoted: [] });
    expect(P.stats(p, 'L1-01')).toMatchObject({ draft: '', hints: 0, attempts: 0 });
    expect(P.isClosed(p, 'L1-01')).toBe(false);
    expect(P.totalXp(p)).toBe(0);
  });
});
