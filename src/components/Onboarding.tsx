'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { hire, type Progress } from '../lib/progress';
import { SIM_TODAY } from '../lib/schema';

type Props = { progress: Progress; change: (next: (p: Progress) => Progress) => void };
const DB_HOST = 'db.novamart.internal';

export default function Onboarding({ progress, change }: Props) {
  const Screen = { offer: Offer, id: IdCard, login: Login, welcome: Welcome, desk: Offer }[progress.step];
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 p-4">
      <p className="text-center text-sm font-bold tracking-widest text-indigo-600">NOVAMART</p>
      <Screen progress={progress} change={change} />
    </main>
  );
}

function Offer({ change }: Props) {
  const [name, setName] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) change((p) => hire(p, name));
  };
  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <h1 className="text-2xl font-bold">Welcome to NovaMart, you&apos;ve joined the Data team.</h1>
      <p>We are delighted to offer you the position of <b>Data Analyst Intern</b>. NovaMart sells electronics, fashion, home goods and more online across India, and every team here runs on data.</p>
      <label className="block text-sm font-medium">
        Sign here with your full name
        <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus />
      </label>
      <button className="btn btn-primary w-full" disabled={!name.trim()}>Accept offer</button>
    </form>
  );
}

function IdCard({ progress: p, change }: Props) {
  return (
    <>
      <div className="card overflow-hidden p-0">
        <div className="bg-indigo-600 px-5 py-3 text-sm font-semibold text-white">NovaMart · Employee ID</div>
        <div className="flex items-center gap-4 p-5">
          <div className="grid size-16 shrink-0 place-items-center rounded-full bg-indigo-100 text-2xl font-bold text-indigo-700">{[...p.name][0]?.toUpperCase()}</div>
          <div className="min-w-0">
            <p className="truncate text-xl font-bold">{p.name}</p>
            <p className="text-slate-500">Data Analyst Intern · Data team</p>
            <p className="font-mono text-sm">{p.empId}</p>
          </div>
        </div>
      </div>
      <div className="card space-y-2">
        <h2 className="h">Your credentials from HR</h2>
        <Credential label="Employee ID" value={p.empId} />
        <Credential label="DB host" value={DB_HOST} />
        <Credential label="Username" value={p.username} />
        <Credential label="Temporary password" value={p.password} />
        <button className="btn btn-primary w-full" onClick={() => change((q) => ({ ...q, step: 'login' }))}>Go to DB console login</button>
      </div>
    </>
  );
}

function Credential({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-2 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="flex min-w-0 items-center gap-2">
        <code className="truncate">{value}</code>
        <button className="btn px-2 py-1 text-xs" onClick={() => navigator.clipboard?.writeText(value).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy'}</button>
      </span>
    </div>
  );
}

function Login({ progress: p, change }: Props) {
  const [host, setHost] = useState('');
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (host.trim() === DB_HOST && user.trim() === p.username && password.trim() === p.password) change((q) => ({ ...q, step: 'welcome' }));
    else setError('Access denied. Check the host, username and password on your HR sheet.');
  };
  const field = (label: string, value: string, set: (v: string) => void, type = 'text'): ReactNode => (
    <label className="block text-sm">
      {label}
      <input className="input mt-1 font-mono text-slate-900" type={type} value={value} onChange={(e) => set(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} />
    </label>
  );
  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl bg-slate-900 p-6 text-slate-100">
      <h1 className="h">Internal DB Console</h1>
      {field('Host', host, setHost)}
      {field('Username', user, setUser)}
      {field('Password', password, setPassword, 'password')}
      {error && <p className="text-sm text-red-300">{error}</p>}
      <button className="btn btn-primary w-full">Connect</button>
      <button type="button" className="text-sm text-slate-400 underline" onClick={() => change((q) => ({ ...q, step: 'id' }))}>Show my HR sheet again</button>
    </form>
  );
}

function Welcome({ progress: p, change }: Props) {
  return (
    <div className="card space-y-3 p-6">
      <p className="text-sm text-slate-500"><b className="text-slate-900">Priya Sharma</b> · Data Team Manager</p>
      <p>Hi {p.name.split(' ')[0]}, welcome aboard! You&apos;re connected.</p>
      <p><b>The company:</b> NovaMart is an online store. Customers place orders, we take payments, some items come back, and marketing runs campaigns.</p>
      <p><b>The database:</b> 10 tables covering customers, orders, order items, products, categories, payments, returns, campaigns, employees and departments. Schema Explorer shows how they connect. Real data is messy, so expect blanks, duplicates and odd capital letters.</p>
      <p><b>Tickets:</b> colleagues message you requests in your Inbox. Write a query, press Submit, and the ticket closes if the answer is right. Stuck? Each ticket has 3 hints. Some requests are vague; make a sensible assumption, like you would here.</p>
      <p><b>Today</b> at NovaMart is <b>{SIM_TODAY}</b>. Use that date for &quot;last month&quot; or &quot;last quarter&quot;.</p>
      <button className="btn btn-primary w-full" onClick={() => change((q) => ({ ...q, step: 'desk' }))}>Open my dashboard</button>
    </div>
  );
}
