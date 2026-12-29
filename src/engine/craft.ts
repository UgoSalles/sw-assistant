import { FORBIDDEN_SUBS, MAIN_MAX, MAINS_BY_SLOT, roll, SETS, SUB_MAX } from '../gamedata/runes';
import type { Effect, Rune, Stats } from '../import/account';
import { optimizeTeam, type Build, type Options, type Target } from './optimizer';
import { buildStats } from './stats';
import { worth } from './worth';

export interface Context { id: string; name: string; targets: Target[]; runes: Rune[]; options: Options; /** Garder l'équipement porté : on n'essaie d'abord que les runes libres du même set. */ fixed?: boolean }
export interface Use { context: string; contextId: string; unit: number; gain: number; before: Stats; after: Stats; replaced: Rune; subs: number[] }
export interface Craft { set: number; slot: number; main: number; subs: number[]; total: number; uses: Use[] }

/** Rune supposée, à +15 : sur chaque sous-statistique, un départ au maximum et une seule amélioration moyenne. Volontairement prudent. */
export const imagined = (set: number, slot: number, main: number, subs: number[]): Rune => ({
  id: -1, unit: null, slot, set, grade: 16, quality: 15, origin: 15, level: 15, main: [main, MAIN_MAX[main]![5]!], innate: null,
  subs: subs.map((code): Effect => [code, Math.round(roll(code) * 1.8)]),
});

const meets = (target: Target, runes: Rune[], stats: Stats) => {
  for (const set of new Set(target.sets)) {
    const wanted = target.sets.filter((s) => s === set).length * SETS[set]!.size;
    if (runes.filter((r) => r.set === set).length < wanted) return false;
  }
  return (Object.keys(target.min) as (keyof Stats)[]).every((k) => stats[k] >= target.min[k]!);
};

/** Les quatre sous-statistiques qui aident le plus ce monstre sur cette rune. */
const bestSubs = (target: Target, others: Rune[], set: number, slot: number, main: number, ordered: boolean) => {
  const value = (subs: number[]) => worth(target.goal, buildStats(target.unit.base, [...others, imagined(set, slot, main, subs)], target.artifacts).total);
  const flat = value([]);
  return Object.keys(SUB_MAX).map(Number)
    // Dans une équipe à ordre imposé, plus de vitesse casserait l'ordre.
    .filter((code) => code !== main && !FORBIDDEN_SUBS[slot]?.includes(code) && !(ordered && code === 8))
    .map((code) => ({ code, gain: value([code]) - flat }))
    .sort((a, b) => b.gain - a.gain).slice(0, 4).map((s) => s.code);
};

/** Pour une équipe déjà runée au mieux : ce qu'apporterait chaque rune qu'on peut créer. */
export const craftUses = (context: Context, builds: (Build | null)[]): (Use & { set: number; slot: number; main: number })[] =>
  builds.flatMap((build, i) => {
    const target = context.targets[i]!;
    if (!build) return [];
    const before = build.stats.total;
    const now = worth(target.goal, before);
    const reached = meets(target, build.runes, before);
    return build.runes.flatMap((replaced) => MAINS_BY_SLOT[replaced.slot]!.flatMap((main) => {
      const others = build.runes.filter((r) => r !== replaced);
      const subs = bestSubs(target, others, replaced.set, replaced.slot, main, context.options.turnOrder !== undefined);
      const runes = [...others, imagined(replaced.set, replaced.slot, main, subs)];
      const after = buildStats(target.unit.base, runes, target.artifacts).total;
      const gain = worth(target.goal, after) / now - 1;
      if (gain <= 0.005 || (reached && !meets(target, runes, after))) return [];
      return [{ set: replaced.set, slot: replaced.slot, main, context: context.name, contextId: context.id, unit: target.unit.id, gain, before, after, replaced, subs }];
    }));
  });

/** Regroupe : une même rune peut servir dans plusieurs contenus (présélections), une seule fois par contenu. */
export const rankCrafts = (all: ReturnType<typeof craftUses>): Craft[] => {
  const crafts = new Map<string, Craft>();
  for (const use of [...all].sort((a, b) => b.gain - a.gain)) {
    const key = [use.set, use.slot, use.main].join('/');
    const craft = crafts.get(key) ?? { set: use.set, slot: use.slot, main: use.main, subs: use.subs, total: 0, uses: [] };
    if (!craft.uses.some((u) => u.contextId === use.contextId)) {
      // Les sous-statistiques sont celles du premier monstre : on ne compte donc un autre usage que s'il veut presque les mêmes.
      // Le même monstre dans un autre contenu compte peu : c'est la même place à améliorer, déjà comptée.
      if (use.subs.filter((s) => craft.subs.includes(s)).length >= 3) { craft.total += use.gain * (craft.uses.some((u) => u.unit === use.unit) ? 0.1 : 1); craft.uses.push(use); }
    }
    crafts.set(key, craft);
  }
  return [...crafts.values()].sort((a, b) => b.total - a.total);
};

const wornBuild = (target: Target, all: Rune[]): Build => {
  let runes = all.filter((r) => r.unit === target.unit.id);
  const free = all.filter((r) => r.unit === null);
  const note = (list: Rune[]) => worth(target.goal, buildStats(target.unit.base, list, target.artifacts).total);
  const reached = meets(target, runes, buildStats(target.unit.base, runes, target.artifacts).total);
  for (const slot of [1, 2, 3, 4, 5, 6]) {
    const worn = runes.find((r) => r.slot === slot);
    if (!worn) continue;
    const swaps = free.filter((r) => r.slot === slot && r.set === worn.set).map((r) => runes.map((x) => (x === worn ? r : x)))
      .filter((list) => !reached || meets(target, list, buildStats(target.unit.base, list, target.artifacts).total));
    runes = [runes, ...swaps].reduce((a, b) => (note(b) > note(a) ? b : a));
  }
  return { unit: target.unit.id, runes, changes: 0, stats: buildStats(target.unit.base, runes, target.artifacts), missing: [] };
};

export const planCrafts = (contexts: Context[], progress: (done: number) => void = () => undefined) => {
  const uses = contexts.flatMap((context, i) => {
    const found = craftUses(context, context.fixed ? context.targets.map((t) => wornBuild(t, context.runes)) : optimizeTeam(context.targets, context.runes, context.options));
    progress(i + 1);
    return found;
  });
  return rankCrafts(uses);
};
