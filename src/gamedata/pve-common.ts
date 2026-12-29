import type { StatKey } from './runes';
import type { Member, Need, Source, Team } from './teams';

export const [ENERGY, GUARD, SWIFT, BLADE, RAGE, FOCUS, FATAL, DESPAIR, VAMPIRE, VIOLENT, WILL, REVENGE, FIGHT, DETERMINATION, ENHANCE] = [1, 2, 3, 4, 5, 6, 8, 10, 11, 13, 15, 17, 19, 20, 21] as const;

const guide = (label: string, url: string, date: string): Source => ({ label, url, date, confidence: 'guide' });
export const starters = (page: string, date = '2026-12-29') => guide('SWStarters', `https://swstarters.com/guides/${page}/`, date);
export const mobi = (page: string, date: string) => guide('mobi.gg', `https://mobi.gg/en/tips/${page}/`, date);
export const official = (path: string, date: string) => guide('Com2uS', `https://summonerswar.com/${path}`, date);
export const theria = (page: string, date: string) => guide('Theria Games', `https://theriagames.com/summoners-war/guides/${page}`, date);
export const GACHA = guide('Gachacalculator', 'https://gachacalculator.com/games/summoners-war/guides/dimension-hole', '2026-12-23');

/** Note officielle qui a refondu l'énergie, le Temple du Chaos et le Passage des dimensions. */
export const V9 = official('fr/skyarena/news/list/6109', '2025-11-05');

/** Seuil lu sur la fiche du monstre, avec sa raison. */
export const need = (stat: StatKey, min: number, why: string): Need => ({ stat, min, why });
/** Vitesse à tenir entre deux bornes. */
export const between = (min: number, max: number, why: string): Need => ({ stat: 'spd', min, max, why });
export const crit = (min = 100, why = 'pour que tous ses coups soient critiques') => need('cr', min, why);

/** La même équipe avec un remplaçant cité par la source. Le temps et les combats publiés ne valent que pour l'équipe d'origine. */
export const swap = (team: Team, out: string, into: Member, title: string, note: string, leader = team.leader): Team => {
  const { time: _time, success: _success, seconds: _seconds, wins: _wins, leader: _leader, ...rest } = team;
  return {
    ...rest, id: `${team.id}-${into.name.toLowerCase().replace(/\W+/g, '-')}`, title, note, ...(leader !== undefined && { leader }),
    members: team.members.map((m) => (m.name === out ? into : m)),
  };
};
