import { EFFECTS, SETS, type StatKey } from '../gamedata/runes';
import type { Artifact, Rune, Stats, Unit } from '../import/account';
import { buildStats, type BuildStats } from './stats';

export type Goal = 'damage' | 'defense' | 'tank' | 'speed';

export interface Target {
  unit: Unit;
  artifacts: Artifact[];
  goal: Goal;
  /** Sets imposés, répétés s'il en faut plusieurs fois le même. Vide pour laisser libre. */
  sets: number[];
  min: Partial<Stats>;
  /** Vitesse à ne pas dépasser, pour jouer après le monstre précédent. */
  maxSpd?: number;
}

export interface Options {
  /** Runes interdites : celles des monstres verrouillés. */
  locked: ReadonlySet<number>;
  /** Nombre maximal de runes à changer par monstre, ou null sans limite. */
  maxChanges: number | null;
  /** Équipe donnée dans l'ordre de tour : bonus de vitesse du combat, en part de la vitesse de base. */
  turnOrder?: number;
  /** Part de l'objectif qu'on accepte de perdre pour éviter un échange (0,01 = 1 %). */
  spare?: number;
  /** Monstres qui gardent leurs runes (verrou, défense d'arène) : jugés tels quels par « checkTeam ». */
  kept?: ReadonlySet<number>;
}

export interface Build {
  unit: number;
  runes: Rune[];
  changes: number;
  stats: BuildStats;
  /** Seuils demandés qui restent hors de portée avec les runes disponibles. */
  missing: { stat: StatKey; wanted: number; got: number }[];
}

const KEYS: StatKey[] = ['hp', 'atk', 'def', 'spd', 'cr', 'cd', 'res', 'acc'];
/** Combinaisons essayées au plus dans la première recherche, pour rester à quelques secondes par monstre. */
const BUDGET = 1_500_000;

/** Repères de l'appli, pas une simulation de combat : ils servent seulement à comparer deux jeux de runes. */
const SCORES: Record<Goal, (s: Stats) => number> = {
  damage: (s) => s.atk * (1 + (Math.min(s.cr, 100) / 100) * (s.cd / 100)),
  defense: (s) => s.def * 1000 + s.hp / 1000,
  tank: (s) => s.hp * (1140 + 3.5 * s.def),
  speed: (s) => s.spd * 1000 + (s.hp * (1140 + 3.5 * s.def)) / 1e6,
};

const plus = (a: Stats, b: Stats): Stats => {
  const out = { ...a };
  for (const key of KEYS) out[key] += b[key];
  return out;
};

const contribution = (rune: Rune, base: Stats): Stats => {
  const out: Stats = { hp: 0, atk: 0, def: 0, spd: 0, cr: 0, cd: 0, res: 0, acc: 0 };
  for (const [code, value, , grind] of [rune.main, ...(rune.innate ? [rune.innate] : []), ...rune.subs]) {
    const effect = EFFECTS[code];
    if (effect) out[effect.stat] += effect.percent ? (base[effect.stat] * (value + (grind ?? 0))) / 100 : value + (grind ?? 0);
  }
  return out;
};

/** Par emplacement, garde les runes les plus prometteuses : objectif, seuils demandés, set imposé et runes déjà posées. */
const shortlist = (target: Target, runes: Rune[], size: number) => {
  const { base } = target.unit;
  const score = SCORES[target.goal];
  const reference = plus(base, { hp: base.hp, atk: base.atk, def: base.def, spd: 40, cr: 40, cd: 60, res: 0, acc: 0 });
  const rated = runes.map((rune) => {
    const gain = contribution(rune, base);
    return { rune, gain, value: score(plus(reference, gain)) };
  });
  const keep = new Set<Rune>(runes.filter((r) => r.unit === target.unit.id));
  const top = (list: typeof rated, by: (r: (typeof rated)[number]) => number) =>
    [...list].sort((a, b) => by(b) - by(a)).slice(0, size).forEach((r) => keep.add(r.rune));
  const pools = [rated, ...[...new Set(target.sets)].map((set) => rated.filter((r) => r.rune.set === set))];
  for (const pool of pools) {
    top(pool, (r) => r.value);
    for (const key of KEYS) if (target.min[key]) top(pool, (r) => r.gain[key]);
    // Pour rester sous un plafond de vitesse, il faut aussi des runes lentes.
    if (target.maxSpd) { top(pool, (r) => -r.gain.spd); top(pool, (r) => SCORES.tank(plus(reference, r.gain))); }
  }
  return [...keep];
};

/**
 * Cherche le meilleur jeu de six runes : recherche complète parmi une présélection, puis améliorations par échanges d'une ou deux runes
 * dans une présélection plus large. Très bon résultat, sans garantie d'être le meilleur possible sur un gros compte.
 */
export const optimizeUnit = (target: Target, runes: Rune[], options: Options): Build | null => {
  const usable = runes.filter((r) => SETS[r.set] && !options.locked.has(r.id));
  const bySlot = [1, 2, 3, 4, 5, 6].map((slot) => usable.filter((r) => r.slot === slot));
  if (bySlot.some((s) => s.length === 0)) return null;
  const lists = (size: number) => bySlot.map((s) => shortlist(target, s, size));
  let size = 8;
  let slots = lists(size);
  while (size > 1 && slots.reduce((n, s) => n * s.length, 1) > BUDGET) slots = lists((size -= 1));

  const { base, id } = target.unit;
  const score = SCORES[target.goal];
  const wanted = KEYS.filter((key) => target.min[key]);
  const flat = new Float64Array(8);
  const percent = new Float64Array(8);
  for (const artifact of target.artifacts) {
    const index = [0, 1, 2][artifact.main[0] - 100];
    if (index !== undefined) flat[index]! += artifact.main[1];
  }
  const known = new Map<Rune, { fixed: boolean; at: number; by: number }[]>();
  const effectsOf = (rune: Rune) => {
    let list = known.get(rune);
    if (!list) {
      list = [rune.main, ...(rune.innate ? [rune.innate] : []), ...rune.subs].flatMap(([code, value, , grind]) => {
        const effect = EFFECTS[code];
        return effect ? [{ fixed: !effect.percent, at: KEYS.indexOf(effect.stat), by: value + (grind ?? 0) }] : [];
      });
      known.set(rune, list);
    }
    return list;
  };
  const counts = new Map<number, number>();
  const add = (rune: Rune, sign: 1 | -1) => {
    for (const e of effectsOf(rune)) (e.fixed ? flat : percent)[e.at]! += sign * e.by;
    counts.set(rune.set, (counts.get(rune.set) ?? 0) + sign);
  };

  const stats: Stats = { ...base };
  /** Même calcul que buildStats, sur les sommes courantes. */
  const evaluate = () => {
    for (let k = 0; k < 8; k += 1) {
      const key = KEYS[k]!;
      let fixed = flat[k]!;
      let rate = percent[k]!;
      for (const [set, count] of counts) {
        const bonus = SETS[set]!.bonus;
        if (bonus?.stat !== key || count < SETS[set]!.size) continue;
        const total = Math.floor(count / SETS[set]!.size) * bonus.value;
        if (bonus.percent) rate += total; else fixed += total;
      }
      stats[key] = base[key] + Math.ceil((base[key] * rate) / 100) + fixed;
    }
    let gap = 0;
    for (const key of wanted) gap += Math.max(0, 1 - stats[key] / target.min[key]!);
    if (target.maxSpd) gap += Math.max(0, stats.spd / target.maxSpd - 1);
    return { gap, value: score(stats) };
  };
  type Found = { runes: Rune[]; gap: number; value: number };
  const better = (a: { gap: number; value: number }, b: Found | null) => !b || a.gap < b.gap - 1e-9 || (a.gap < b.gap + 1e-9 && a.value > b.value * (1 + 1e-12));
  const required = new Map<number, number>();
  for (const set of target.sets) required.set(set, (required.get(set) ?? 0) + SETS[set]!.size);
  /** Nombre de runes encore à trouver pour les sets imposés. */
  const lacking = (have: (set: number) => number) => {
    let n = 0;
    for (const [set, count] of required) n += Math.max(0, count - have(set));
    return n;
  };
  const picking = (set: number) => counts.get(set) ?? 0;
  const changed = (rune: Rune) => (rune.unit === id ? 0 : 1);

  let best = null as Found | null;
  const picked: Rune[] = [];
  const walk = (depth: number, changes: number) => {
    if (lacking(picking) > 6 - depth) return;
    if (depth === 6) {
      const result = evaluate();
      if (better(result, best)) best = { runes: [...picked], ...result };
      return;
    }
    for (const rune of slots[depth]!) {
      const moved = changes + changed(rune);
      if (options.maxChanges !== null && moved > options.maxChanges) continue;
      add(rune, 1);
      picked.push(rune);
      walk(depth + 1, moved);
      picked.pop();
      add(rune, -1);
    }
  };
  walk(0, 0);
  if (!best) return null;

  const wide = lists(20);
  const valid = (list: Rune[]) =>
    lacking((set) => list.filter((r) => r.set === set).length) === 0 && (options.maxChanges === null || list.reduce((n, r) => n + changed(r), 0) <= options.maxChanges);
  for (let improved = true, round = 0; improved && round < 6; round += 1) {
    improved = false;
    for (let a = 0; a < 6; a += 1) {
      for (let b = a + 1; b < 6; b += 1) {
        const current: Rune[] = [...best.runes];
        const rest = current.filter((_, i) => i !== a && i !== b);
        rest.forEach((r) => add(r, 1));
        for (const first of wide[a]!) {
          add(first, 1);
          for (const second of wide[b]!) {
            current[a] = first;
            current[b] = second;
            if (!valid(current)) continue;
            add(second, 1);
            const result = evaluate();
            if (better(result, best)) { best = { runes: [...current], ...result }; improved = true; }
            add(second, -1);
          }
          add(first, -1);
        }
        rest.forEach((r) => add(r, -1));
      }
    }
  }

  // Moins d'échanges : remet la rune déjà portée quand elle fait presque aussi bien.
  if (options.spare) {
    const floor = best.value * (1 - options.spare);
    const current: Rune[] = [...best.runes];
    const own = usable.filter((r) => r.unit === id);
    for (let again = true; again;) {
      again = false;
      let pick: { slot: number; rune: Rune; value: number } | null = null;
      for (const rune of own) {
        const slot = rune.slot - 1;
        if (current[slot] === rune) continue;
        const trial = current.map((r, i) => (i === slot ? rune : r));
        if (!valid(trial)) continue;
        trial.forEach((r) => add(r, 1));
        const result = evaluate();
        trial.forEach((r) => add(r, -1));
        if (result.gap <= best.gap + 1e-9 && result.value >= floor && result.value > (pick?.value ?? 0)) pick = { slot, rune, value: result.value };
      }
      if (pick) { current[pick.slot] = pick.rune; again = true; }
    }
    best = { ...best, runes: current };
  }

  const final = best.runes;
  const result = buildStats(base, final, target.artifacts);
  return {
    unit: id,
    runes: final,
    changes: final.reduce((n, r) => n + changed(r), 0),
    stats: result,
    missing: wanted.filter((key) => result.total[key] < target.min[key]!).map((stat) => ({ stat, wanted: target.min[stat]!, got: result.total[stat] })),
  };
};

/** Équipe entière, dans l'ordre donné : le premier monstre choisit ses runes en premier. Jamais deux fois la même rune. */
export const optimizeTeam = (targets: Target[], runes: Rune[], options: Options): (Build | null)[] => {
  const used = new Set<number>();
  const order = options.turnOrder;
  /** Écart de vitesse de fiche à garder entre deux monstres pour la même vitesse en combat. */
  const shift = (from: Target, to: Target) => (from.unit.base.spd - to.unit.base.spd) * (order ?? 0);
  // Chacun doit au moins atteindre le seuil de ceux qui jouent après lui.
  const least = targets.map((t) => t.min.spd ?? 0);
  if (order !== undefined) {
    for (let i = targets.length - 2; i >= 0; i -= 1) if (least[i + 1]) least[i] = Math.max(least[i]!, Math.ceil(least[i + 1]! + shift(targets[i + 1]!, targets[i]!)));
  }
  let before: { spd: number; target: Target } | null = null;
  return targets.map((target, i) => {
    const maxSpd = order !== undefined && before ? Math.floor(before.spd + shift(before.target, target)) : undefined;
    const limit = Math.min(maxSpd ?? Infinity, target.maxSpd ?? Infinity);
    const build = optimizeUnit({ ...target, min: { ...target.min, ...(least[i] && { spd: least[i] }) }, ...(limit < Infinity && { maxSpd: limit }) }, runes.filter((r) => !used.has(r.id)), options);
    build?.runes.forEach((r) => used.add(r.id));
    before = build ? { spd: build.stats.total.spd, target } : null;
    return build;
  });
};
