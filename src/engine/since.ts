import type { Account, Artifact, Rune } from '../import/account';
import { runeEfficiency } from './stats';

type Place = 'main' | 'arena';
export interface GearChange { unit: number; place: Place; runes: number; artifacts: number; /** Efficacité moyenne des runes, avant et après. */ before: number | null; after: number | null }

const holders = (account: Account, place: Place, kind: 'runes' | 'artifacts') =>
  new Map<number, number | null>(place === 'main' ? account[kind].map((x: Rune | Artifact) => [x.id, x.unit]) : account.worldArena[kind].map((x) => [x.id, x.unit]));

/** Ce qu'ugo a posé dans le jeu entre deux exports, monstre par monstre, équipement normal et World Arena à part. */
export const gearChanges = (before: Account, after: Account): GearChange[] => (['main', 'arena'] as const).flatMap((place) => {
  const found = new Map<number, GearChange>();
  const mean = (account: Account, unit: number) => {
    const map = holders(account, place, 'runes');
    const list = account.runes.filter((r) => map.get(r.id) === unit);
    return list.length === 6 ? list.reduce((n, r) => n + runeEfficiency(r), 0) / 6 : null;
  };
  for (const kind of ['runes', 'artifacts'] as const) {
    const old = holders(before, place, kind);
    for (const [id, unit] of holders(after, place, kind)) {
      if (unit === null || old.get(id) === unit) continue;
      const row = found.get(unit) ?? { unit, place, runes: 0, artifacts: 0, before: mean(before, unit), after: mean(after, unit) };
      row[kind] += 1;
      found.set(unit, row);
    }
  }
  return [...found.values()].sort((a, b) => b.runes + b.artifacts - a.runes - a.artifacts);
});

/** Proposition affichée par l'appli, gardée pour la comparer à l'export suivant. */
export interface SavedPlan { title: string; arena: boolean; wanted: { unit: number; runes: number[] }[] }
export const planKey = (mode: string, team: string) => `plan/${mode}/${team}`;

/** Combien de runes proposées sont en place dans cet export. */
export const followPlan = (plan: SavedPlan, account: Account) => {
  const now = holders(account, plan.arena ? 'arena' : 'main', 'runes');
  const all = plan.wanted.flatMap((w) => w.runes.map((id) => now.get(id) === w.unit));
  return { done: all.filter(Boolean).length, total: all.length };
};
