import Dexie, { type Table } from 'dexie';
import type { Account } from '../import/account';

export interface Snapshot {
  id?: number;
  exportedAt: string;
  account: Account;
}

export interface Settings {
  key: 'settings';
  repo: string;
  token: string;
}

/** Petites notes : case cochée, tri d'une rune. */
export interface Note { id: string; at: string; value: unknown }
export interface Battle { at: string; command: string; dungeon: number | null; stage: number | null; win: boolean; ms: number | null; team: number[]; units?: number[]; energy?: number; drops?: unknown[] }

/** Monstre dont les runes ne doivent pas bouger. */
export interface Lock { unit: number }

// Une nouvelle version ajoute des tables ou des index : elle ne doit jamais effacer celles-ci.
export const db = new Dexie('sw-assistant') as Dexie & {
  snapshots: Table<Snapshot, number>;
  settings: Table<Settings, string>;
  locks: Table<Lock, number>;
  notes: Table<Note, string>;
  battles: Table<Battle, string>;
};
db.version(1).stores({ snapshots: '++id, exportedAt', settings: 'key' });
db.version(2).stores({ locks: 'unit' });
db.version(3).stores({ notes: 'id', battles: 'at, dungeon' });

const KEPT = 10;

/** Enregistre l'export s'il est nouveau. Renvoie faux si cet export est déjà là. */
export const saveAccount = (account: Account) =>
  db.transaction('rw', db.snapshots, async () => {
    if (await db.snapshots.where('exportedAt').equals(account.exportedAt).count()) return false;
    await db.snapshots.add({ exportedAt: account.exportedAt, account });
    const old = await db.snapshots.orderBy('exportedAt').reverse().offset(KEPT).primaryKeys();
    await db.snapshots.bulkDelete(old);
    return true;
  });

export const latestSnapshots = () => db.snapshots.orderBy('exportedAt').reverse().limit(2).toArray();
export const readSettings = async () => (await db.settings.get('settings')) ?? { key: 'settings' as const, repo: 'UgoSalles/sw-data', token: '' };
export const readLocks = () => db.locks.toArray();
export const setLock = (unit: number, on: boolean) => (on ? db.locks.put({ unit }) : db.locks.delete(unit));

export const readNotes = () => db.notes.toArray();
export const setNote = (id: string, value: unknown) => (value === null ? db.notes.delete(id) : db.notes.put({ id, value, at: new Date().toISOString() }));

/** Combats notés par le plugin, un JSON par ligne. Relire le même fichier n'ajoute rien. */
export const saveBattles = async (text: string) => {
  const rows = text.split('\n').flatMap((line) => {
    try {
      const b = JSON.parse(line) as Battle;
      return typeof b.at === 'string' && typeof b.win === 'boolean' && Array.isArray(b.team) ? [b] : [];
    } catch { return []; }
  });
  if (rows.length === 0) throw new Error('Aucun combat lisible dans ce fichier.');
  const before = await db.battles.count();
  await db.battles.bulkPut(rows);
  return (await db.battles.count()) - before;
};
