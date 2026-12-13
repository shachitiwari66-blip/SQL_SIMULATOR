import initSqlJs from 'sql.js';
import { buildDatabase } from '../src/lib/seed';
export const newDb = async () => buildDatabase(await initSqlJs());
