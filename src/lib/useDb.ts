import type { Result } from './sql';

const TIMEOUT_MS = 8000;
let booting: Promise<Worker> | null = null;
let queue: Promise<unknown> = Promise.resolve();

export function boot(): Promise<Worker> {
  booting ??= new Promise<Worker>((resolve, reject) => {
    const worker = new Worker(new URL('./sql.worker.ts', import.meta.url));
    const failed = () => {
      worker.terminate();
      booting = null;
      reject(new Error('Stopped: the database could not load. Refresh the page.'));
    };
    worker.onerror = failed;
    worker.onmessage = ({ data }) => (data.ready ? resolve(worker) : failed());
  });
  return booting;
}

async function execute(sql: string): Promise<Result> {
  const worker = await boot();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      worker.terminate();
      booting = null; // the next query starts a new database
      reject(new Error('Stopped: the query ran longer than 8 seconds. Check your join conditions.'));
    }, TIMEOUT_MS);
    worker.onmessage = ({ data }) => {
      clearTimeout(timer);
      if (data.error) reject(new Error(data.error));
      else resolve(data.result);
    };
    worker.postMessage({ sql });
  });
}

/** Runs queries one at a time, so a timeout only hits the query that caused it. */
export function run(sql: string): Promise<Result> {
  const job = queue.then(() => execute(sql));
  queue = job.catch(() => {});
  return job;
}
