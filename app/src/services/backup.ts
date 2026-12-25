import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { all, run, write } from '@/db/client';
import { deleteEverything, getSetting, setSetting } from '@/db/queries';
import { today } from '@/utils/dates';

/** Plain, readable JSON: a person's data stays theirs, whatever happens to the app. */
const TABLES = {
  people: ['id', 'name', 'nickname', 'cushion', 'pinned', 'birth_month', 'birth_day', 'birth_year', 'phone', 'from_note', 'created_at', 'updated_at'],
  notes: ['id', 'body', 'voice', 'waiting', 'created_at'],
  note_people: ['id', 'note_id', 'person_id'],
  facts: ['id', 'person_id', 'field', 'label', 'value', 'note_id', 'replaced_by', 'replaced_at', 'created_at', 'updated_at'],
  reminders: ['id', 'person_id', 'title', 'due', 'done_at', 'note_id', 'created_at'],
  groups: ['id', 'name'],
  person_groups: ['person_id', 'group_id'],
} as const;
type Table = keyof typeof TABLES;
const NAMES = Object.keys(TABLES) as Table[];

export type Backup = { app: 'pallow'; version: 1; saved: string } & Record<Table, Record<string, string | number | null>[]>;

export const makeBackup = (): Backup => ({
  app: 'pallow',
  version: 1,
  saved: new Date().toISOString(),
  ...(Object.fromEntries(NAMES.map((t) => [t, all(`SELECT ${TABLES[t].join(', ')} FROM ${t}`)])) as Record<Table, any[]>),
});

export const readBackup = (text: string): Backup | null => {
  try {
    const b = JSON.parse(text);
    const rows = (v: unknown) => Array.isArray(v) && v.every((r) => r && typeof r === 'object' && !Array.isArray(r));
    return b?.app === 'pallow' && b.version === 1 && NAMES.every((t) => rows(b[t])) ? b : null;
  } catch {
    return null;
  }
};

/** Replaces what's on the phone. One bad row and nothing changes at all. */
export const restoreBackup = (b: Backup) => {
  const keep = ['welcomed', 'ai', 'lock', 'notify', 'notify-all', 'notify-hour', 'calendar', 'speech'].map((k) => [k, getSetting(k)] as const);
  write(() => {
    deleteEverything();
    // People and notes point at each other, as do facts, so links are checked at the end.
    run('PRAGMA defer_foreign_keys = ON');
    for (const t of NAMES) {
      const columns = TABLES[t];
      const sql = `INSERT INTO ${t} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`;
      for (const row of b[t]) run(sql, ...columns.map((c) => (typeof row[c] === 'string' || typeof row[c] === 'number' ? row[c] : null)));
    }
    keep.forEach(([k, v]) => v !== null && setSetting(k, v));
  });
};

/** Copies wait in the cache while another app picks them up. They hold everything, so none outlives the next start. */
export const clearOldCopies = () => {
  for (const f of new Directory(Paths.cache).list()) {
    if (f instanceof File && /^pallow-.*\.json$/.test(f.name)) f.delete();
  }
};

export const shareBackup = async () => {
  clearOldCopies();
  const file = new File(Paths.cache, `pallow-${today()}.json`);
  file.create();
  file.write(JSON.stringify(makeBackup(), null, 1));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save a copy of your friends' });
};

export const pickBackup = async (): Promise<Backup | 'cancelled' | 'unreadable'> => {
  const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', 'application/octet-stream'], copyToCacheDirectory: true });
  if (picked.canceled || !picked.assets?.[0]) return 'cancelled';
  const file = new File(picked.assets[0].uri);
  const backup = readBackup(await file.text());
  file.delete();
  return backup ?? 'unreadable';
};
