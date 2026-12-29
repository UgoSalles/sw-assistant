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

/** Compétences qui changent un combat et que la liste d'effets ne dit pas. Textes relus sur SWARFARM le 2026-12-29. */
export const NOTES: Record<string, { slot: number; mine: string; theirs: string }> = {
  'Tiana/Wind': { slot: 3, mine: 'Elle efface aussi tes propres effets : fais-la jouer avant ceux qui posent tes bonus.', theirs: 'Elle efface tous tes bonus, [[immunité]] comprise, sans [[résistance]] possible, et avance son équipe.' },
  'Leo/Wind': { slot: 3, mine: 'Personne ne dépasse sa [[VIT]], toi compris : inutile de jouer la vitesse avec lui.', theirs: 'Personne ne dépasse sa [[VIT]] : ton avance de vitesse ne sert plus à rien tant qu’il vit.' },
  'Triana/Wind': { slot: 3, mine: 'Elle sauve un allié d’un coup mortel et déclenche un tour de plus.', theirs: 'Elle annule un coup mortel et déclenche un tour de plus : ne compte pas tout finir au premier tour.' },
  'Vanessa/Fire': { slot: 3, mine: 'Elle fait revenir un allié tué si sa compétence est prête.', theirs: 'Elle fait revenir un monstre tué ([[résurrection]]) : tue-la d’abord ou fais-lui utiliser sa compétence.' },
  'Perna/Fire': { slot: 3, mine: 'Revient à la mort avec tous ses PV, si son passif est prêt.', theirs: 'Revient à la mort avec tous ses PV : à tuer deux fois.' },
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
