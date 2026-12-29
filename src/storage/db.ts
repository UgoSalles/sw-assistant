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

/** Monstre dont les runes ne doivent pas bouger. */
export interface Lock { unit: number }

// Une nouvelle version ajoute des tables ou des index : elle ne doit jamais effacer celles-ci.
export const db = new Dexie('sw-assistant') as Dexie & {
  snapshots: Table<Snapshot, number>;
  settings: Table<Settings, string>;
  locks: Table<Lock, number>;
};
db.version(1).stores({ snapshots: '++id, exportedAt', settings: 'key' });
db.version(2).stores({ locks: 'unit' });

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
