'use client';

import { useState } from 'react';

export default function Settings({ reset }: { reset: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="space-y-3">
      <h1 className="h">Settings</h1>
      <div className="card space-y-2">
        <p className="font-medium">Reset progress</p>
        <p className="text-sm text-slate-500">Deletes your name, XP and closed tickets from this browser. It cannot be undone.</p>
        {confirming ? (
          <div className="flex flex-wrap gap-2">
            <button className="btn border-red-600 bg-red-600 text-white hover:bg-red-700" onClick={reset}>Yes, delete my progress</button>
            <button className="btn" onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        ) : (
          <button className="btn" onClick={() => setConfirming(true)}>Reset progress</button>
        )}
      </div>
    </div>
  );
}
