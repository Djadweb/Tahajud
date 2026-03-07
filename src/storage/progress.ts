import * as FileSystem from 'expo-file-system/legacy';
import * as SQLite from 'expo-sqlite';

export type LastPosition = {
  chapter: number;
  surah: string;
  ayah: number;
  page: number;
  progress: number;
  offset?: number;
  maxOffset?: number;
  updatedAt?: string;
  version?: number;
};

const STORAGE_VERSION = 2;
const DB_NAME = 'tahajjud.db';
const FALLBACK_FILE = `${FileSystem.documentDirectory ?? ''}tahajjud-progress.json`;

const DEFAULT_POSITION: LastPosition = {
  chapter: 1,
  surah: '—',
  ayah: 1,
  page: 1,
  progress: 0,
  offset: 0,
  maxOffset: 0,
  version: STORAGE_VERSION,
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function hasSQLite(): boolean {
  return typeof SQLite.openDatabaseAsync === 'function';
}

async function getDb(): Promise<SQLite.SQLiteDatabase | null> {
  if (!hasSQLite()) return null;
  if (!dbPromise) dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  return dbPromise;
}

function normalizePosition(value?: Partial<LastPosition> | null): LastPosition {
  return {
    chapter: Math.max(1, Number(value?.chapter || DEFAULT_POSITION.chapter) || DEFAULT_POSITION.chapter),
    surah: value?.surah || DEFAULT_POSITION.surah,
    ayah: Math.max(1, Number(value?.ayah || DEFAULT_POSITION.ayah) || DEFAULT_POSITION.ayah),
    page: Math.max(1, Number(value?.page || DEFAULT_POSITION.page) || DEFAULT_POSITION.page),
    progress: Math.min(1, Math.max(0, Number(value?.progress || 0) || 0)),
    offset: Math.max(0, Number(value?.offset || 0) || 0),
    maxOffset: Math.max(0, Number(value?.maxOffset || 0) || 0),
    updatedAt: value?.updatedAt,
    version: Number(value?.version || STORAGE_VERSION) || STORAGE_VERSION,
  };
}

async function ensureFallbackFile(): Promise<void> {
  if (!FALLBACK_FILE) return;
  try {
    const info = await FileSystem.getInfoAsync(FALLBACK_FILE);
    if (!info.exists) {
      await FileSystem.writeAsStringAsync(FALLBACK_FILE, JSON.stringify(DEFAULT_POSITION));
    }
  } catch {
    // ignore fallback setup issues
  }
}

async function ensureSchema(): Promise<void> {
  const db = await getDb();
  if (!db) {
    await ensureFallbackFile();
    return;
  }

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS reading (
      id INTEGER PRIMARY KEY NOT NULL,
      chapter INTEGER,
      surah TEXT,
      ayah INTEGER,
      page INTEGER,
      progress REAL,
      offset REAL DEFAULT 0,
      max_offset REAL DEFAULT 0,
      updated_at TEXT,
      version INTEGER DEFAULT ${STORAGE_VERSION}
    );
  `);

  const migrations = [
    'ALTER TABLE reading ADD COLUMN chapter INTEGER DEFAULT 1;',
    'ALTER TABLE reading ADD COLUMN offset REAL DEFAULT 0;',
    'ALTER TABLE reading ADD COLUMN max_offset REAL DEFAULT 0;',
    'ALTER TABLE reading ADD COLUMN updated_at TEXT;',
    `ALTER TABLE reading ADD COLUMN version INTEGER DEFAULT ${STORAGE_VERSION};`,
  ];

  for (const sql of migrations) {
    try {
      await db.execAsync(sql);
    } catch {
      // ignore duplicate-column migrations
    }
  }

  await db.runAsync(
    `INSERT INTO reading (id, chapter, surah, ayah, page, progress, offset, max_offset, updated_at, version)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO NOTHING;`,
    DEFAULT_POSITION.chapter,
    DEFAULT_POSITION.surah,
    DEFAULT_POSITION.ayah,
    DEFAULT_POSITION.page,
    DEFAULT_POSITION.progress,
    DEFAULT_POSITION.offset ?? 0,
    DEFAULT_POSITION.maxOffset ?? 0,
    new Date(0).toISOString(),
    STORAGE_VERSION,
  );
}

export async function initDB(): Promise<void> {
  await ensureSchema();
}

export async function getLastPosition(): Promise<LastPosition> {
  const db = await getDb();
  if (db) {
    try {
      await ensureSchema();
      const row = await db.getFirstAsync<{
        chapter: number;
        surah: string;
        ayah: number;
        page: number;
        progress: number;
        offset: number;
        max_offset: number;
        updated_at: string;
        version: number;
      }>('SELECT chapter, surah, ayah, page, progress, offset, max_offset, updated_at, version FROM reading WHERE id = 1;');
      const position = normalizePosition(
        row
          ? {
              chapter: row.chapter,
              surah: row.surah,
              ayah: row.ayah,
              page: row.page,
              progress: row.progress,
              offset: row.offset,
              maxOffset: row.max_offset,
              updatedAt: row.updated_at,
              version: row.version,
            }
          : DEFAULT_POSITION,
      );
      // getLastPosition: intentionally silent to avoid logging user position
      return position;
    } catch (error) {
      console.warn('getLastPosition: SQLite failed, falling back', error);
    }
  }

  await ensureFallbackFile();
  try {
    const content = await FileSystem.readAsStringAsync(FALLBACK_FILE);
    const parsed = JSON.parse(content || '{}');
    const position = normalizePosition(parsed);
    // fallback read - intentionally silent
    return position;
  } catch (error) {
    console.warn('getLastPosition fallback failed', error);
    return DEFAULT_POSITION;
  }
}

export async function setLastPosition(position: LastPosition): Promise<void> {
  const normalized = normalizePosition({
    ...position,
    updatedAt: new Date().toISOString(),
    version: STORAGE_VERSION,
  });

  // setLastPosition: saving (silent)

  const db = await getDb();
  if (db) {
    try {
      await ensureSchema();
      await db.runAsync(
        `INSERT INTO reading (id, chapter, surah, ayah, page, progress, offset, max_offset, updated_at, version)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           chapter = excluded.chapter,
           surah = excluded.surah,
           ayah = excluded.ayah,
           page = excluded.page,
           progress = excluded.progress,
           offset = excluded.offset,
           max_offset = excluded.max_offset,
           updated_at = excluded.updated_at,
           version = excluded.version;`,
        normalized.chapter,
        normalized.surah,
        normalized.ayah,
        normalized.page,
        normalized.progress,
        normalized.offset ?? 0,
        normalized.maxOffset ?? 0,
        normalized.updatedAt ?? new Date().toISOString(),
        normalized.version ?? STORAGE_VERSION,
      );
      // setLastPosition saved to SQLite (silent)
      return;
    } catch (error) {
      console.warn('setLastPosition: SQLite failed, falling back', error);
    }
  }

  await ensureFallbackFile();
  try {
    await FileSystem.writeAsStringAsync(FALLBACK_FILE, JSON.stringify(normalized));
    // setLastPosition saved to fallback file (silent)
  } catch (error) {
    console.warn('setLastPosition fallback write failed', error);
  }
}
