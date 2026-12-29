import type { StatKey } from '../gamedata/runes';
import type { Rune } from '../import/account';
import { optimizeTeam, type Build, type Options, type Target } from './optimizer';

export interface Gap { unit: number; stat: StatKey; wanted: number; got: number; kind: 'min' | 'max' }
export interface Check {
  /** « ok » : reproductible. « near » : reproductible avec un petit écart. « no » : hors de portée avec ses runes. */
  level: 'ok' | 'near' | 'no';
  builds: (Build | null)[];
  gaps: Gap[];
  /** Monstres dont les sets demandés sont impossibles : l'appli leur a mis d'autres sets. */
  otherSets: number[];
}

/** Écart accepté pour dire « presque » (règle de l'appli). */
const NEAR = 0.08;

/** Compare une équipe publiée aux vraies runes : seuils demandés d'un côté, meilleur équipement trouvé de l'autre. */
export const checkTeam = (targets: Target[], runes: Rune[], options: Options): Check => {
  let builds = optimizeTeam(targets, runes, options);
  const otherSets = targets.flatMap((t, i) => (builds[i] || !t.sets.length ? [] : [t.unit.id]));
  if (otherSets.length) builds = optimizeTeam(targets.map((t) => (otherSets.includes(t.unit.id) ? { ...t, sets: [] } : t)), runes, options);
  const gaps: Gap[] = builds.flatMap((b) => b?.missing.map((m) => ({ unit: b.unit, stat: m.stat, wanted: m.wanted, got: m.got, kind: 'min' as const })) ?? []);
  builds.forEach((b, i) => {
    if (!b) return;
    const { spd } = b.stats.total;
    const limits = [targets[i]!.maxSpd ?? Infinity];
    const before = builds[i - 1];
    // Ordre de tour : ne pas dépasser le monstre précédent, une fois le totem et le leader comptés.
    if (options.turnOrder !== undefined && before) limits.push(Math.floor(before.stats.total.spd + (targets[i - 1]!.unit.base.spd - targets[i]!.unit.base.spd) * options.turnOrder));
    const max = Math.min(...limits);
    if (spd > max) gaps.push({ unit: b.unit, stat: 'spd', wanted: max, got: spd, kind: 'max' });
  });
  const far = builds.some((b) => !b) || otherSets.length > 0 || gaps.some((g) => Math.abs(g.got / g.wanted - 1) > NEAR);
  return { level: far ? 'no' : gaps.length ? 'near' : 'ok', builds, gaps, otherSets };
};
