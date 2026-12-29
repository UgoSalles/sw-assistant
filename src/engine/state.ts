import type { Account, Rune } from '../import/account';

/** Runes portées en défense d'arène : jamais proposées pour un contenu qui partage le même équipement (choix d'ugo). */
export const reservedRunes = (account: Account): Rune[] => {
  const units = new Set(account.defense ?? []);
  return account.runes.filter((r) => r.unit !== null && units.has(r.unit));
};
