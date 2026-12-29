import type { Stats } from '../import/account';
import type { Goal } from './optimizer';

const toughness = (s: Stats) => s.hp * (1140 + 3.5 * s.def);
/**
 * Note qui sert seulement à comparer deux équipements du même monstre (estimé, règle de l'appli).
 * Chaque rôle a sa statistique principale ; la vitesse et la survie comptent aussi, moins.
 */
export const worth = (goal: Goal, s: Stats): number => {
  const spd = Math.max(1, s.spd);
  if (goal === 'damage') return s.atk * (1 + (Math.min(s.cr, 100) / 100) * (s.cd / 100)) * spd ** 0.4 * toughness(s) ** 0.1;
  if (goal === 'defense') return s.def * (1 + (Math.min(s.cr, 100) / 100) * (s.cd / 100)) ** 0.5 * spd ** 0.4 * s.hp ** 0.1;
  if (goal === 'tank') return toughness(s) ** 0.7 * spd ** 0.7 * (100 + Math.min(s.res, 100)) ** 0.3;
  return spd ** 1.5 * toughness(s) ** 0.35 * (100 + Math.min(s.acc, 85)) ** 0.4;
};
