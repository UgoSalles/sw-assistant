import type { Goal } from '../engine/optimizer';
import type { Unit } from '../import/account';
import type { Bestiary, Element } from './monsters';

export type Confidence = 'mesuré' | 'guide' | 'estimé';
export interface Source { label: string; url: string; date: string; confidence: Confidence }

/** Monstres de la référence. « master » sert à lire les compétences, la recherche dans le compte se fait par nom et élément. */
export interface Member { name: string; element: Element; master: number; goal: Goal; origin?: string }

export const INFERATH = {
  title: 'Inferath, niveau 5',
  gameVersion: '9.1.6',
  checkedAt: '2026-12-29',
  rules: { label: 'Note officielle 9.1.6', url: 'https://summonerswar.spokland.com/game/update/v9.1.6_update_notice-2026-03-11', date: '2026-03-11', confidence: 'guide' } satisfies Source,
  team: {
    time: 'moins de 80 s, en automatique',
    source: { label: 'Vidéo de KasperxP', url: 'https://www.youtube.com/watch?v=MFUqNpcfkEY', date: '2026-03-15', confidence: 'guide' } satisfies Source,
    // Ordre de priorité pour les runes (choix de l'appli) : les dégâts d'abord.
    members: [
      { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage' },
      { name: 'Icaru', element: 'Water', master: 11031, goal: 'damage' },
      { name: 'Frodo', element: 'Water', master: 34311, goal: 'speed', origin: 'Collaboration Le Seigneur des Anneaux, janvier 2026 : vérifie dans le jeu si on peut encore l’obtenir.' },
      { name: 'Fran', element: 'Light', master: 19114, goal: 'tank' },
    ] as Member[],
  },
  fourth: {
    names: ['Aragorn', 'Ciri', 'Taor', 'Sigmarus'],
    source: { label: 'Vidéo de Seiishizo', url: 'https://www.youtube.com/watch?v=7UKe9KNJDEI', date: '2026-03-11', confidence: 'guide' } satisfies Source,
  },
};

/** Aucun monstre 4★ de naissance. Un monstre inconnu est refusé, faute de pouvoir vérifier. */
export const allowedInInferath = (unit: Unit, bestiary: Bestiary) => {
  const { natural } = bestiary(unit.master);
  return natural !== null && natural !== 4;
};

/** Le meilleur exemplaire possédé : étoiles, puis niveau, puis éveil le plus avancé. */
export const findMember = (member: Member, units: Unit[], bestiary: Bestiary): Unit | null =>
  units
    .filter((u) => { const m = bestiary(u.master); return m.name === member.name && m.element === member.element; })
    .sort((a, b) => b.stars - a.stars || b.level - a.level || b.master - a.master)[0] ?? null;
