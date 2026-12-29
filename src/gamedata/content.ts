import type { Element, Monster } from './monsters';
import type { Role } from './kits';
import type { Source, Team } from './teams';

/** Règle d'entrée que l'appli sait vérifier. Une règle absente ne bloque rien. */
export interface Entry {
  /** Étoiles de naissance au plus (Karzhan : 4). */
  maxNatural?: number;
  /** Étoiles de naissance interdites (Inferath : 4). */
  notNatural?: number;
  /** Total des étoiles de naissance de l'équipe au plus (Lumel : 15). */
  totalNatural?: number;
  /** Un seul élément imposé (Tour d'attribut). */
  element?: Element;
  /** Tous du même élément (Ellunia), ou tous différents (Sacreon). */
  elements?: 'same' | 'different';
  /** Un monstre de chaque type : Attaque, Défense, PV, Soutien (Khalderun). */
  archetypes?: boolean;
}

export interface Content {
  id: string;
  /** Nom affiché dans le jeu en français. */
  name: string;
  /** Titre du groupe à l'écran : « Donjon de Cairos », « Passage des dimensions »… */
  group: string;
  /** Image de donjon de SWARFARM, sans « .png », ou vide. */
  icon: string;
  /** Monstres par équipe. */
  size: number;
  /** Équipes à préparer en même temps, sans monstre ni rune en commun (Temple du Chaos : 3). */
  decks?: number;
  entry?: Entry;
  /** La règle d'entrée en une phrase simple. */
  entryText?: string;
  /** Rythme : remise à zéro ou ouverture, en une phrase, avec sa source. */
  rhythm?: { text: string; source: Source };
  /** Ce qui est important dans ce combat, en phrases courtes. */
  tips?: { text: string; source: Source }[];
  /** Rôles utiles si aucune équipe publiée n'est jouable : l'appli construit alors une équipe, marquée « estimé ». */
  wants?: Partial<Record<Role, number>>;
  /** Numéros [type, sous-type] de la dernière équipe jouée, dans « recent » de l'export. */
  played?: [type: number, sub: number][];
  /** Numéro de ses présélections pour ce contenu, dans « decks » de l'export. */
  presets?: number;
  /** Raid et étage dont le jeu garde son meilleur temps. */
  best?: [raid: number, stage: number];
  /** Équipes publiées. L'appli n'en conseille qu'une : la plus rapide parmi les plus sûres qu'il peut jouer. */
  teams: Team[];
  /** Ce qu'on ne sait pas, dit franchement. */
  missing?: string;
}

/** Un monstre peut-il entrer ? Un monstre inconnu est refusé, faute de pouvoir vérifier. */
export const mayEnter = (entry: Entry | undefined, m: Monster) =>
  !entry || (m.natural !== null && !(entry.maxNatural && m.natural > entry.maxNatural) && m.natural !== entry.notNatural && !(entry.element && m.element !== entry.element));

/** L'équipe entière respecte-t-elle la règle ? */
export const teamMayEnter = (entry: Entry | undefined, team: Monster[]) => {
  if (!entry) return true;
  const elements = new Set(team.map((m) => m.element));
  return team.every((m) => mayEnter(entry, m))
    && !(entry.totalNatural && team.reduce((n, m) => n + (m.natural ?? 5), 0) > entry.totalNatural)
    && !(entry.elements === 'same' && elements.size > 1)
    && !(entry.elements === 'different' && elements.size < team.length)
    && !(entry.archetypes && new Set(team.map((m) => m.archetype)).size < Math.min(4, team.length));
};
