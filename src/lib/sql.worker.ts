// Holds the database off the main thread, so a runaway query never freezes the page.
import initSqlJs from 'sql.js';
import { buildDatabase } from './seed';
import { runQuery } from './sql';

const db = initSqlJs({ locateFile: (file) => `/${file}` }).then(buildDatabase);
db.then(
  () => postMessage({ ready: true }),
  (e) => postMessage({ ready: false, error: String(e) }),
);

onmessage = async ({ data }: MessageEvent<{ sql: string }>) => {
  try {
    postMessage({ result: runQuery(await db, data.sql) });
  } catch (e) {
    postMessage({ error: (e as Error).message });
  }
};
