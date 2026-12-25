/**
 * Everything lives in one SQLite file on the phone.
 * `search` is a full-text index kept in step by triggers. Each kind of row gets its own
 * slot of rowids (id * 10 + slot), so updates and deletes never have to scan it.
 */
export const MIGRATIONS: string[] = [
  `
  CREATE TABLE people (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    nickname TEXT,
    cushion TEXT NOT NULL,
    pinned INTEGER NOT NULL DEFAULT 0,
    birth_month INTEGER, birth_day INTEGER, birth_year INTEGER,
    phone TEXT,
    from_note INTEGER REFERENCES notes(id) ON DELETE SET NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    body TEXT NOT NULL,
    voice INTEGER NOT NULL DEFAULT 0,
    waiting INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE note_people (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    note_id INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
    person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
    UNIQUE(note_id, person_id)
  );
  CREATE TABLE facts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
    field TEXT NOT NULL,
    label TEXT,
    value TEXT NOT NULL,
    note_id INTEGER REFERENCES notes(id) ON DELETE SET NULL,
    replaced_by INTEGER REFERENCES facts(id) ON DELETE SET NULL,
    replaced_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    due TEXT NOT NULL,
    done_at INTEGER,
    note_id INTEGER REFERENCES notes(id) ON DELETE SET NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE
  );
  CREATE TABLE person_groups (
    person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
    group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    PRIMARY KEY (person_id, group_id)
  );
  CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

  CREATE INDEX people_name ON people(name COLLATE NOCASE);
  CREATE INDEX facts_person ON facts(person_id, replaced_at, updated_at);
  CREATE INDEX facts_note ON facts(note_id);
  CREATE INDEX note_people_person ON note_people(person_id, note_id);
  CREATE INDEX notes_created ON notes(created_at);
  CREATE INDEX reminders_due ON reminders(done_at, due);
  CREATE INDEX reminders_person ON reminders(person_id);

  CREATE VIRTUAL TABLE search USING fts5(
    body, label, person_id UNINDEXED, kind UNINDEXED, ref UNINDEXED,
    tokenize = 'unicode61 remove_diacritics 2', prefix = '2 3'
  );

  CREATE TRIGGER people_ai AFTER INSERT ON people BEGIN
    INSERT INTO search(rowid, body, label, person_id, kind, ref)
    VALUES (new.id * 10 + 1, new.name || ' ' || coalesce(new.nickname, ''), '', new.id, 'name', new.id);
  END;
  CREATE TRIGGER people_au AFTER UPDATE OF name, nickname ON people BEGIN
    UPDATE search SET body = new.name || ' ' || coalesce(new.nickname, '') WHERE rowid = new.id * 10 + 1;
  END;
  CREATE TRIGGER people_ad AFTER DELETE ON people BEGIN
    DELETE FROM search WHERE rowid = old.id * 10 + 1;
  END;

  CREATE TRIGGER facts_ai AFTER INSERT ON facts BEGIN
    INSERT INTO search(rowid, body, label, person_id, kind, ref)
    VALUES (new.id * 10 + 2, new.value, coalesce(new.label, '') || ' ' || new.field, new.person_id, 'fact', new.id);
  END;
  CREATE TRIGGER facts_au AFTER UPDATE OF value, label, field ON facts BEGIN
    UPDATE search SET body = new.value, label = coalesce(new.label, '') || ' ' || new.field WHERE rowid = new.id * 10 + 2;
  END;
  CREATE TRIGGER facts_ad AFTER DELETE ON facts BEGIN
    DELETE FROM search WHERE rowid = old.id * 10 + 2;
  END;

  CREATE TRIGGER reminders_ai AFTER INSERT ON reminders BEGIN
    INSERT INTO search(rowid, body, label, person_id, kind, ref)
    VALUES (new.id * 10 + 3, new.title, '', new.person_id, 'reminder', new.id);
  END;
  CREATE TRIGGER reminders_au AFTER UPDATE OF title ON reminders BEGIN
    UPDATE search SET body = new.title WHERE rowid = new.id * 10 + 3;
  END;
  CREATE TRIGGER reminders_ad AFTER DELETE ON reminders BEGIN
    DELETE FROM search WHERE rowid = old.id * 10 + 3;
  END;

  CREATE TRIGGER note_people_ai AFTER INSERT ON note_people BEGIN
    INSERT INTO search(rowid, body, label, person_id, kind, ref)
    SELECT new.id * 10 + 4, body, '', new.person_id, 'note', new.note_id FROM notes WHERE id = new.note_id;
  END;
  CREATE TRIGGER note_people_ad AFTER DELETE ON note_people BEGIN
    DELETE FROM search WHERE rowid = old.id * 10 + 4;
  END;
  CREATE TRIGGER notes_au AFTER UPDATE OF body ON notes BEGIN
    UPDATE search SET body = new.body WHERE rowid IN (SELECT id * 10 + 4 FROM note_people WHERE note_id = new.id);
  END;
  `,
];
