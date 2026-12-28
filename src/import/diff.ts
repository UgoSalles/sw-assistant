import type { Account, Artifact, Rune } from './account';

export interface Changes<T> {
  added: T[];
  removed: T[];
  improved: { before: T; after: T }[];
}

export interface AccountDiff {
  units: Changes<Account['units'][number]>;
  runes: Changes<Rune>;
  artifacts: Changes<Artifact>;
  moved: number;
}

const compare = <T extends { id: number }>(before: T[], after: T[], improved: (a: T, b: T) => boolean): Changes<T> => {
  const old = new Map(before.map((x) => [x.id, x]));
  const now = new Set(after.map((x) => x.id));
  const result: Changes<T> = { added: [], removed: before.filter((x) => !now.has(x.id)), improved: [] };
  for (const item of after) {
    const previous = old.get(item.id);
    if (!previous) result.added.push(item);
    else if (improved(previous, item)) result.improved.push({ before: previous, after: item });
  }
  return result;
};

const sameEffects = (a: { level: number; main: unknown; subs: unknown }, b: { level: number; main: unknown; subs: unknown }) =>
  a.level === b.level && JSON.stringify([a.main, a.subs]) === JSON.stringify([b.main, b.subs]);

export const diffAccounts = (before: Account, after: Account): AccountDiff => {
  const holders = new Map(before.runes.map((r) => [r.id, r.unit]));
  return {
    units: compare(before.units, after.units, (a, b) => a.master !== b.master || a.stars !== b.stars || a.level !== b.level || JSON.stringify(a.skills) !== JSON.stringify(b.skills)),
    runes: compare(before.runes, after.runes, (a, b) => !sameEffects(a, b)),
    artifacts: compare(before.artifacts, after.artifacts, (a, b) => !sameEffects(a, b)),
    moved: after.runes.filter((r) => holders.has(r.id) && holders.get(r.id) !== r.unit).length,
  };
};
