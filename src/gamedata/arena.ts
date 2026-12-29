import type { Account, Unit } from '../import/account';
import type { Element } from './monsters';
import type { Source } from './teams';

/** Relevé à la main. Avis d'un créateur, sans chiffres de combats : SWLens et Lucksack interdisent la reprise de leurs statistiques. */
export const CITED: { source: Source; monsters: [string, Element][] } = {
  source: { label: 'SWStarters, d’après Seiishizo', url: 'https://swstarters.com/guides/summoners-war-tier-list/', date: '2026-12-27', confidence: 'guide' },
  monsters: [
    ['Haegang', 'Water'], ['Seara', 'Wind'], ['Leo', 'Wind'], ['Okeanos', 'Fire'], ['Chandra', 'Water'], ['Cheongpung', 'Wind'], ['Josephine', 'Water'],
    ['Lora', 'Light'], ['Giana', 'Dark'], ['Ragdoll', 'Dark'], ['Old Wood', 'Dark'], ['Night Fang', 'Dark'], ['Jager', 'Light'], ['Veronica', 'Light'], ['Kovarci', 'Light'], ['Elena', 'Dark'],
  ],
};

export const SEASON = {
  starts: '2027-01-04T08:00:00Z',
  source: { label: 'Note des développeurs', url: 'https://store.steampowered.com/news/app/2426960/view/1851729137110115', date: '2026-12-09', confidence: 'guide' } satisfies Source as Source,
};

/** Le même compte, vu avec l'équipement de World Arena : chaque rune est portée par son monstre de World Arena. */
export const arenaAccount = (account: Account): Account => {
  const runes = new Map(account.worldArena.runes.map((r) => [r.id, r.unit]));
  const artifacts = new Map(account.worldArena.artifacts.map((a) => [a.id, a.unit]));
  return {
    ...account,
    runes: account.runes.map((r) => ({ ...r, unit: runes.get(r.id) ?? null })),
    artifacts: account.artifacts.map((a) => ({ ...a, unit: artifacts.get(a.id) ?? null })),
  };
};

/** Le premier de la liste joue en premier. */
export const bySpeed = <T extends { unit: Unit; spd: number }>(list: T[]) => [...list].sort((a, b) => b.spd - a.spd);
