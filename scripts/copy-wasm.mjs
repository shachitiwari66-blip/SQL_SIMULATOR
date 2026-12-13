// The browser loads SQLite's WebAssembly from /public.
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const dist = dirname(createRequire(import.meta.url).resolve('sql.js'));
mkdirSync('public', { recursive: true });
copyFileSync(join(dist, 'sql-wasm-browser.wasm'), 'public/sql-wasm-browser.wasm');
copyFileSync(join(dist, 'sql-wasm.wasm'), 'public/sql-wasm.wasm');
