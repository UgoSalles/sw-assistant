import type { Goal } from '../engine/optimizer';
import type { Unit } from '../import/account';
import type { Bestiary, Element } from './monsters';

export type Confidence = 'mesuré' | 'guide' | 'estimé';
export interface Source { label: string; url: string; date: string; confidence: Confidence }

/** Monstre d'une équipe publiée. « master » sert à lire les compétences, la recherche dans le compte se fait par nom et élément. */
export interface Member {
  name: string;
  element: Element;
  master: number;
  /** Choix de l'appli pour comparer les runes (estimé). */
  goal: Goal;
  /** Jumeau de collaboration cité par la source. */
  also?: string;
  sets?: number[];
  /** Vitesse à l'écran d'équipe, totem de 15 % compris. */
  dungeonSpd?: number;
  /** Vitesse apportée par les runes. */
  bonusSpd?: number;
  /** Vitesse sur la fiche du monstre. */
  spd?: number;
  acc?: number;
  cr?: number;
  /** Deuxième éveil demandé par la source. */
  second?: boolean;
  origin?: string;
}

export interface Team {
  id: string;
  title: string;
  members: Member[];
  /** Vrai si la source donne l'ordre de tour : c'est alors l'ordre des membres. */
  ordered?: boolean;
  leader?: number;
  time?: string;
  success?: string;
  note?: string;
  source: Source;
}

/** Le chiffre des dizaines du code donne l'éveil : 0 non éveillé, 1 éveillé, 3 deuxième éveil (codes SWARFARM). */
const awakening = (master: number) => Math.floor(master / 10) % 10;
export const secondAwakened = (unit: Unit) => awakening(unit.master) === 3;

/** Code du monstre une fois éveillé : un monstre non éveillé porte le nom de sa famille, pas le sien. */
export const grown = (master: number, bestiary: Bestiary) => {
  const [now, later] = [bestiary(master), bestiary(master + 10)];
  return awakening(master) === 0 && !now.awakened && later.awakened && later.element === now.element ? master + 10 : master;
};

/** Le meilleur exemplaire possédé, stockage et monstres non éveillés compris : étoiles, puis niveau, puis éveil le plus avancé. */
export const findMember = (member: Pick<Member, 'name' | 'element' | 'also'>, units: Unit[], bestiary: Bestiary): Unit | null =>
  units
    .filter((u) => { const m = bestiary(grown(u.master, bestiary)); return (m.name === member.name || m.name === member.also) && m.element === member.element; })
    .sort((a, b) => b.stars - a.stars || b.level - a.level || b.master - a.master)[0] ?? null;

/** Ce qui manque à un monstre pour jouer. Les compétences sont à part : utiles, mais pas toujours exigées par les guides. */
export const growth = (unit: Unit, bestiary: Bestiary, second = false): string[] => [
  ...(grown(unit.master, bestiary) !== unit.master ? ['éveil'] : []),
  ...(unit.stars < 6 ? [`${unit.stars}★ → 6★`] : []),
  ...(unit.stars < 6 || unit.level < 40 ? [unit.stars < 6 ? 'niveau 40' : `niveau ${unit.level} → 40`] : []),
  ...(second && !secondAwakened(unit) ? ['deuxième éveil'] : []),
];

/** Vitesse minimale à lire sur la fiche du monstre. Zéro si la source n'en donne pas. */
export const minSpeed = (member: Member, unit: Unit) => {
  if (member.dungeonSpd) return member.dungeonSpd - Math.floor(unit.base.spd * 0.15);
  if (member.bonusSpd) return unit.base.spd + member.bonusSpd;
  return member.spd ?? 0;
};
