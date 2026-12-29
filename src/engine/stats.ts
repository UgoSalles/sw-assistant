import type { Artifact, Rune, Stats } from '../import/account';
import { EFFECTS, MAIN_MAX, SETS, INTANGIBLE, SUB_MAX, type StatKey } from '../gamedata/runes';

const KEYS: StatKey[] = ['hp', 'atk', 'def', 'spd', 'cr', 'cd', 'res', 'acc'];
const ARTIFACT_MAIN: Record<number, StatKey> = { 100: 'hp', 101: 'atk', 102: 'def' };

export interface BuildStats {
  total: Stats;
  bonus: Stats;
  sets: string[];
  /** Vrai si la rune utilise une règle que l'appli ne sait pas encore calculer. */
  uncertain: boolean;
}

/** Statistiques de la fiche du monstre, sans bonus de combat ni relique. */
export const buildStats = (base: Stats, runes: Rune[], artifacts: Artifact[]): BuildStats => {
  const zero = (): Stats => ({ hp: 0, atk: 0, def: 0, spd: 0, cr: 0, cd: 0, res: 0, acc: 0 });
  const flat = zero();
  const percent = zero();
  const counts = new Map<number, number>();

  for (const rune of runes) {
    counts.set(rune.set, (counts.get(rune.set) ?? 0) + 1);
    for (const [code, value, , grind] of [rune.main, ...(rune.innate ? [rune.innate] : []), ...rune.subs]) {
      const effect = EFFECTS[code];
      if (effect) (effect.percent ? percent : flat)[effect.stat] += value + (grind ?? 0);
    }
  }
  for (const artifact of artifacts) {
    const stat = ARTIFACT_MAIN[artifact.main[0]];
    if (stat) flat[stat] += artifact.main[1];
  }

  // Une rune Intangible complète le set auquel il manque une seule rune.
  let unsure = runes.some((r) => !SETS[r.set] && r.set !== INTANGIBLE);
  if (counts.has(INTANGIBLE)) {
    const short = [...counts].filter(([id, count]) => SETS[id] && count % SETS[id].size === SETS[id].size - 1);
    if (short.length === 1) counts.set(short[0]![0], short[0]![1] + 1);
    else if (short.length > 1) unsure = true;
  }

  const sets: string[] = [];
  for (const [id, count] of counts) {
    const set = SETS[id];
    if (!set) continue;
    for (let n = Math.floor(count / set.size); n > 0; n -= 1) {
      sets.push(set.name);
      if (set.bonus) (set.bonus.percent ? percent : flat)[set.bonus.stat] += set.bonus.value;
    }
  }

  const bonus = zero();
  const total = zero();
  for (const key of KEYS) {
    bonus[key] = Math.ceil((base[key] * percent[key]) / 100) + flat[key];
    total[key] = base[key] + bonus[key];
  }
  return { total, bonus, sets, uncertain: unsure };
};

/** Efficacité actuelle, même formule que SWEX (meules comprises). 100 % = quatre améliorations parfaites, sans gemme ni meule. */
export const runeEfficiency = (rune: Rune): number => {
  const mains = MAIN_MAX[rune.main[0]];
  const grade = rune.grade > 10 ? rune.grade - 10 : rune.grade;
  let ratio = mains ? (mains[grade - 1] ?? 0) / (mains[5] ?? 1) : 0;
  for (const [code, value, , grind] of [...rune.subs, ...(rune.innate ? [rune.innate] : [])]) {
    ratio += (value + (grind ?? 0)) / (SUB_MAX[code] ?? Infinity);
  }
  return (ratio / 2.8) * 100;
};

export const isAncient = (rune: Rune) => rune.grade > 10;
