'use client';

import { resetProgress } from '../lib/progress';

// Last resort, so a crash never leaves a blank page with no way out.
export default function ErrorScreen({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-md space-y-3 p-6">
      <h1 className="h">Something went wrong</h1>
      <p>Try again. If it keeps happening, reset your progress (this deletes your XP and closed tickets).</p>
      <button className="btn btn-primary" onClick={reset}>Try again</button>{' '}
      <button className="btn" onClick={() => { resetProgress(); location.reload(); }}>Reset progress</button>
    </main>
  );
}
