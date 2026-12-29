import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { contentProgress, monstersToFinish, runesToUpgrade } from '../src/engine/advice';
import { planSwaps } from '../src/engine/swaps';
import { arenaAccount } from '../src/gamedata/arena';
import { CAIROS } from '../src/gamedata/cairos';
import { SETS } from '../src/gamedata/runes';
import { loadBestiary } from '../src/gamedata/monsters';
import { minSpeed } from '../src/gamedata/teams';
import type { Account, Rune, Unit } from '../src/import/account';

vi.stubGlobal('fetch', async (url: string) => new Response(readFileSync(`public/${url.replace(/^\//, '')}`)));

const rune = (id: number, slot: number, unit: number | null, over: Partial<Rune> = {}): Rune => ({ id, slot, unit, set: 4, grade: 6, quality: 5, level: 15, main: [4, 63], innate: null, subs: [], ...over });
const unit = (id: number, master: number, over: Partial<Unit> = {}): Unit => ({ id, master, stars: 6, level: 40, stored: false, skills: [], base: { hp: 1, atk: 1, def: 1, spd: 100, cr: 15, cd: 50, res: 15, acc: 0 }, ...over });
const account = (over: Partial<Account>): Account => ({ format: 1, exportedAt: '', units: [], runes: [], artifacts: [], worldArena: { runes: [], artifacts: [] }, sections: [], ...over });

it('échange : dit de qui vient chaque rune, qui se vide, et libère avant de poser', () => {
  // Le monstre 1 prend la rune du 2, le 2 prend celle du 3 (hors équipe) : le 2 passe donc en premier.
  const runes = [rune(1, 1, 1), rune(2, 1, 2), rune(3, 1, 3), rune(4, 2, null), rune(5, 2, 2)];
  const plan = planSwaps([{ unit: 1, runes: [runes[1]!, runes[3]!] }, { unit: 2, runes: [runes[2]!, runes[4]!] }], runes);
  expect(plan.steps.map((s) => s.unit)).toEqual([2, 1]);
  expect(plan.steps[0]!.moves).toMatchObject([{ rune: { id: 3 }, from: 3, freed: false, replaced: { id: 2 } }]);
  expect(plan.steps[1]!.moves).toMatchObject([{ rune: { id: 2 }, from: 2, freed: true, replaced: { id: 1 } }, { rune: { id: 4 }, from: null, freed: false, replaced: null }]);
  expect(plan.emptied).toEqual([{ unit: 3, slots: [1] }]);
});

it('échange croisé : finit même si deux monstres se donnent leurs runes', () => {
  const runes = [rune(1, 1, 1), rune(2, 1, 2)];
  const plan = planSwaps([{ unit: 1, runes: [runes[1]!] }, { unit: 2, runes: [runes[0]!] }], runes);
  expect(plan.steps).toHaveLength(2);
  expect(plan.steps[1]!.moves[0]!.freed).toBe(true);
  expect(plan.emptied).toEqual([]);
});

it('Cairos : monstres connus, cinq différents, sets possibles, source datée', async () => {
  const { lookup } = await loadBestiary();
  for (const team of CAIROS.flatMap((d) => d.teams)) {
    expect(new Set(team.members.map((m) => m.name)).size, team.id).toBe(5);
    expect(team.source.date).toMatch(/^2026-\d\d/);
    for (const m of team.members) {
      expect(lookup(m.master), `${team.id} ${m.name}`).toMatchObject({ name: m.name, element: m.element });
      expect((m.sets ?? []).reduce((n, id) => n + SETS[id]!.size, 0)).toBeLessThanOrEqual(6);
    }
  }
  expect(minSpeed({ name: '', element: 'Water', master: 0, goal: 'damage', dungeonSpd: 153 }, unit(1, 1))).toBe(138);
});

it('World Arena : chaque rune suit son monstre de World Arena', () => {
  const a = arenaAccount(account({ runes: [rune(1, 1, 7), rune(2, 1, 8)], worldArena: { runes: [{ id: 1, unit: 9 }], artifacts: [] } }));
  expect(a.runes.map((r) => r.unit)).toEqual([9, null]);
});

it('conseils : équipe la plus proche, monstres à finir, runes à monter', async () => {
  const { lookup } = await loadBestiary();
  const a = account({
    units: [unit(1, 22911), unit(2, 11002, { stored: true, stars: 5, level: 35 }), unit(3, 19812, { level: 38 })],
    runes: [rune(1, 1, null, { subs: [[8, 6]] }), rune(2, 2, null, { level: 0, subs: [[8, 6], [9, 6], [2, 8]] }), rune(3, 3, null, { level: 0, grade: 5 })],
  });
  const necro = contentProgress(a, lookup).find((d) => d.content.id === 'necropolis')!;
  expect(necro.missing.map((m) => m.name)).toEqual(['Seren', 'Shamann']);
  expect(necro.growing.map((g) => g.member.name)).toEqual(['Raoq', 'Astar']);
  const finish = monstersToFinish(a, lookup);
  expect(finish.find((f) => f.unit.id === 2)!.todo).toEqual(['éveil', '5★ → 6★', 'niveau 40', 'deuxième éveil']);
  expect(finish.find((f) => f.unit.id === 3)!.todo).toEqual(['niveau 38 → 40']);
  expect(runesToUpgrade(a).map((r) => r.id)).toEqual([2]);
});
