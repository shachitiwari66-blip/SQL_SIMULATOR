'use client';

import { useEffect, useState } from 'react';
import Onboarding from '../components/Onboarding';
import Shell from '../components/Shell';
import { loadProgress, resetProgress, saveProgress, fresh, type Progress } from '../lib/progress';
import { boot } from '../lib/useDb';

export default function Home() {
  // null until the browser has read saved progress (the server cannot)
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    setProgress(loadProgress());
    boot().catch(() => {}); // warm up the database while the student reads
  }, []);
  useEffect(() => {
    if (progress && progress.step !== 'offer') saveProgress(progress);
  }, [progress]);

  if (!progress) return <p className="p-8 text-slate-500">Loading NovaMart…</p>;
  const change = (next: (p: Progress) => Progress) => setProgress((p) => next(p!));
  const reset = () => {
    resetProgress();
    setProgress(fresh());
  };
  return progress.step === 'desk'
    ? <Shell progress={progress} change={change} reset={reset} />
    : <Onboarding progress={progress} change={change} />;
}
