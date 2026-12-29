import type { Rune } from '../import/account';

export interface Move {
  rune: Rune;
  /** Monstre qui porte la rune au départ, ou null si elle est dans l'inventaire. */
  from: number | null;
  /** Vrai si une étape précédente l'a déjà retirée de ce monstre. */
  freed: boolean;
  /** Rune que celle-ci remplace. */
  replaced: Rune | null;
}
export interface Step { unit: number; moves: Move[] }
export interface Plan {
  steps: Step[];
  /** Monstres hors de l'équipe qui se retrouvent avec des emplacements vides. */
  emptied: { unit: number; slots: number[] }[];
}

/**
 * Transforme des jeux de runes en étapes, un monstre à la fois.
 * Un monstre qui doit donner une rune à un autre passe avant lui : sa rune est alors déjà libre.
 */
export const planSwaps = (wanted: { unit: number; runes: Rune[] }[], runes: Rune[]): Plan => {
  const holder = new Map(runes.map((r) => [r.id, r.unit]));
  const team = new Set(wanted.map((w) => w.unit));
  const pending = wanted
    .map((w) => ({ unit: w.unit, runes: w.runes.filter((r) => r.unit !== w.unit).sort((a, b) => a.slot - b.slot) }))
    .filter((w) => w.runes.length > 0);
  const steps: Step[] = [];
  while (pending.length > 0) {
    const waiting = new Set(pending.map((p) => p.unit));
    const blocked = pending.map((p) => p.runes.filter((r) => holder.get(r.id) !== null && waiting.has(holder.get(r.id)!)).length);
    const [next] = pending.splice(blocked.indexOf(Math.min(...blocked)), 1);
    steps.push({
      unit: next!.unit,
      moves: next!.runes.map((rune) => {
        const replaced = runes.find((r) => r.slot === rune.slot && holder.get(r.id) === next!.unit) ?? null;
        if (replaced) holder.set(replaced.id, null);
        const freed = rune.unit !== null && holder.get(rune.id) === null;
        holder.set(rune.id, next!.unit);
        return { rune, from: rune.unit, freed, replaced };
      }),
    });
  }
  const emptied = new Map<number, number[]>();
  for (const rune of runes) {
    if (rune.unit === null || team.has(rune.unit) || holder.get(rune.id) === rune.unit) continue;
    emptied.set(rune.unit, [...(emptied.get(rune.unit) ?? []), rune.slot].sort());
  }
  return { steps, emptied: [...emptied].map(([unit, slots]) => ({ unit, slots })) };
};
