import { expect, test } from 'vitest';
import { followPlan, gearChanges } from '../src/engine/since';
import type { Account } from '../src/import/account';

const rune = (id: number, unit: number | null) => ({ id, unit, slot: id % 6 + 1, set: 13, grade: 6, quality: 5, origin: 5, level: 15, main: [1, 100], innate: null, subs: [] });
const make = (units: (number | null)[], arena: { id: number; unit: number }[] = []) =>
  ({ units: [], runes: units.map((u, i) => rune(i + 1, u)), artifacts: [], worldArena: { runes: arena, artifacts: [] } }) as unknown as Account;

test('voit les runes posées, normal et World Arena à part', () => {
  const changes = gearChanges(make([1, 2, null], [{ id: 1, unit: 5 }]), make([1, 1, 2], [{ id: 1, unit: 6 }]));
  expect(changes.map((c) => [c.unit, c.place, c.runes])).toEqual([[1, 'main', 1], [2, 'main', 1], [6, 'arena', 1]]);
});
test('rien changé : liste vide', () => expect(gearChanges(make([1]), make([1]))).toEqual([]));
test('compte les runes proposées déjà en place', () => {
  expect(followPlan({ title: 'x', arena: false, wanted: [{ unit: 1, runes: [1, 2] }] }, make([1, 2]))).toEqual({ done: 1, total: 2 });
});
