import { openDatabaseSync, type SQLiteBindValue, type SQLiteDatabase } from 'expo-sqlite';
import { useSyncExternalStore } from 'react';

import { MIGRATIONS } from './schema';

let db: SQLiteDatabase | null = null;

const connect = () => {
  const d = openDatabaseSync('pallow.db');
  d.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const from = d.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0;
  for (let v = from; v < MIGRATIONS.length; v++) {
    d.withTransactionSync(() => {
      d.execSync(MIGRATIONS[v]);
      d.execSync(`PRAGMA user_version = ${v + 1}`);
    });
  }
  return d;
};

export const database = () => (db ??= connect());

export const all = <T>(sql: string, ...args: SQLiteBindValue[]) => database().getAllSync<T>(sql, args);
export const first = <T>(sql: string, ...args: SQLiteBindValue[]) => database().getFirstSync<T>(sql, args);
export const run = (sql: string, ...args: SQLiteBindValue[]) => database().runSync(sql, args);

/* ---- Telling screens that something changed ---- */

let version = 0;
let depth = 0;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** All writes go through here: either everything in `fn` is saved, or none of it. */
export const write = <T>(fn: () => T): T => {
  if (depth > 0) return fn();
  let result!: T;
  depth++;
  try {
    database().withTransactionSync(() => {
      result = fn();
    });
  } finally {
    depth--;
  }
  version++;
  listeners.forEach((l) => l());
  return result;
};

export const onChange = subscribe;

/** Goes up after every write. Reading it in a component re-runs its queries. */
export const useDbVersion = () => useSyncExternalStore(subscribe, () => version);
