import { FORBIDDEN_SUBS, GEMS, GRINDS, MAIN_MAX } from '../gamedata/runes';
import type { Account, Artifact, Effect, Rune, Unit } from '../import/account';
import type { Goal } from './optimizer';
import { buildStats } from './stats';
import { worth } from './worth';

export type Improvement = { gain: number; owned: boolean } & (
  | { kind: 'level'; rune: Rune }
  | { kind: 'grind'; rune: Rune; code: number; quality: number; range: readonly [number, number] }
  | { kind: 'gem'; rune: Rune; code: number; replaces: number; quality: number; range: readonly [number, number] }
  | { kind: 'artifact'; type: 1 | 2; artifact: Artifact | null }
  | { kind: 'relic' }
);

const GEM = 1;
const GRIND = 2;
const QUALITIES = [5, 4, 3];
const middle = ([low, high]: readonly [number, number]) => (low + high) / 2;

/** Ce qui rendrait ce monstre meilleur sans changer de runes. Gains comparés avec la note de l'appli (estimé), valeurs moyennes des pierres. */
export const improvements = (unit: Unit, runes: Rune[], artifacts: Artifact[], goal: Goal, account: Account): Improvement[] => {
  const score = (list: Rune[]) => worth(goal, buildStats(unit.base, list, artifacts).total);
  const now = score(runes);
  const swap = (rune: Rune, change: Partial<Rune>) => score(runes.map((r) => (r === rune ? { ...rune, ...change } : r))) / now - 1;
  const stock = new Set((account.crafts ?? []).filter((c) => c[2] > 0).map(([kind, code]) => `${kind}/${code}`));
  /** La meilleure pierre possédée pour ce set, sinon celle à chercher (héroïque). */
  const stone = (kind: number, set: number, code: number) => {
    const quality = QUALITIES.find((q) => stock.has(`${kind}/${set * 10000 + code * 100 + q}`));
    return { quality: quality ?? 4, owned: quality !== undefined };
  };
  const found: Improvement[] = [];
  for (const rune of runes) {
    const plain = rune.grade > 10 ? rune.grade - 10 : rune.grade;
    // Les pierres rares ou anciennes ont d'autres valeurs : seules les runes normales sont comparées ici.
    const max = MAIN_MAX[rune.main[0]]?.[plain - 1];
    if (rune.level < 15 && max) found.push({ kind: 'level', rune, owned: true, gain: swap(rune, { level: 15, main: [rune.main[0], Math.max(max, rune.main[1])] }) });
    if (rune.grade > 10) continue;
    const options: Improvement[] = [];
    for (const [i, sub] of rune.subs.entries()) {
      const [code, value, gemmed, grind] = sub;
      const grinds = GRINDS[code];
      if (grinds) {
        const { quality, owned } = stone(GRIND, rune.set, code);
        const range = grinds[quality]!;
        if (middle(range) > (grind ?? 0)) options.push({ kind: 'grind', rune, code, quality, range, owned, gain: swap(rune, { subs: rune.subs.map((s, k): Effect => (k === i ? [code, value, gemmed ?? 0, middle(range)] : s)) }) });
      }
      // Une seule statistique par rune peut être changée par une gemme.
      if (rune.subs.some((s, k) => k !== i && s[2])) continue;
      for (const wanted of Object.keys(GEMS).map(Number)) {
        if (wanted === code || wanted === rune.main[0] || rune.innate?.[0] === wanted || rune.subs.some((s) => s[0] === wanted) || FORBIDDEN_SUBS[rune.slot]?.includes(wanted)) continue;
        const { quality, owned } = stone(GEM, rune.set, wanted);
        const range = GEMS[wanted]![quality]!;
        options.push({ kind: 'gem', rune, code: wanted, replaces: code, quality, range, owned, gain: swap(rune, { subs: rune.subs.map((s, k): Effect => (k === i ? [wanted, middle(range), 1, 0] : s)) }) });
      }
    }
    // Une idée possédée et une idée à chercher par rune, pas plus.
    for (const owned of [true, false]) {
      const [best] = options.filter((o) => o.owned === owned).sort((a, b) => b.gain - a.gain);
      if (best) found.push(best);
    }
  }
  const useful = found.filter((f) => f.gain > 0.008);
  const gear: Improvement[] = [];
  for (const type of [1, 2] as const) {
    const artifact = artifacts.find((a) => a.type === type) ?? null;
    if (!artifact || artifact.level < 15) gear.push({ kind: 'artifact', type, artifact, owned: artifact !== null, gain: 0 });
  }
  if (account.relics && !unit.relic) gear.push({ kind: 'relic', owned: false, gain: 0 });
  return [...gear, ...useful.sort((a, b) => Number(b.owned) - Number(a.owned) || b.gain - a.gain)];
};
