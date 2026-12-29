import { describe, expect, it } from 'vitest';
import { proof, rankOptions, type Option } from '../src/engine/plan';
import { reservedRunes } from '../src/engine/state';
import { checkTeam } from '../src/engine/verdict';
import { teamMayEnter, type Entry } from '../src/gamedata/content';
import type { Monster } from '../src/gamedata/monsters';
import type { Team } from '../src/gamedata/teams';
import { readAccount } from '../src/import/account';
import { rawExport } from './fixture';

const account = readAccount(JSON.stringify(rawExport()), '2026-12-29T00:00:00Z');
const monster = (over: Partial<Monster> = {}): Monster => ({ name: 'X', element: 'Fire', natural: 4, archetype: 'Attack', awakened: true, image: null, ...over });
const option = (id: string, over: Partial<Team> = {}, rest: Partial<Option> = {}): Option => ({
  team: { id, title: id, members: [], source: { label: '', url: '', date: '2026-12-29', confidence: 'guide' }, ...over }, from: 'guide', missing: [], growing: [], ...rest,
});

describe('équipe conseillée', () => {
  it('prend la plus rapide parmi les plus sûres', () => {
    const safe = option('sûre', { wins: [30, 30], seconds: 90 });
    const both = option('sûre et rapide', { wins: [30, 30], seconds: 40 });
    const fast = option('rapide sans preuve', { seconds: 20 });
    expect(rankOptions([fast, safe, both]).map((o) => o.team.id)).toEqual(['sûre et rapide', 'sûre', 'rapide sans preuve']);
    expect([safe, fast].map(proof)).toEqual([0, 1]);
  });
  it('écarte une équipe que ses runes ne permettent pas', () => {
    const impossible = option('impossible', { wins: [30, 30], seconds: 20 }, { level: 'no' });
    const built = option('construite', {}, { from: 'built' });
    const slower = option('possible', { wins: [30, 30], seconds: 90 }, { level: 'ok' });
    expect(rankOptions([impossible, built, slower]).map((o) => o.team.id)).toEqual(['possible', 'construite', 'impossible']);
  });
});

describe('règles', () => {
  it('vérifie l’entrée des contenus', () => {
    const may = (entry: Entry, ...team: Partial<Monster>[]) => teamMayEnter(entry, team.map((t) => monster(t)));
    expect(may({ notNatural: 4 }, { natural: 4 })).toBe(false);
    expect(may({ notNatural: 4 }, { natural: null })).toBe(false);
    expect(may({ totalNatural: 15 }, {}, {}, {}, { natural: 3 })).toBe(true);
    expect(may({ totalNatural: 15 }, {}, {}, {}, {})).toBe(false);
    expect(may({ elements: 'same' }, {}, { element: 'Wind' })).toBe(false);
    expect(may({ elements: 'different' }, {}, {})).toBe(false);
    expect(may({ archetypes: true }, {}, { archetype: 'HP' })).toBe(true);
    expect(may({ archetypes: true }, {}, {})).toBe(false);
  });
  it('réserve les runes de la défense d’arène', () => {
    expect(reservedRunes(account).map((r) => r.id)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(reservedRunes({ ...account, defense: [] })).toEqual([]);
  });
  it('lit favoris et compteurs sans rien de personnel', () => {
    expect(account.favorites).toEqual([1]);
    expect(account.agenda).toEqual({ energy: null, arena: null, dimension: [12, 1000], dimensionArena: { invitations: 30, battles: 0, scrolls: 0, ends: '2026-12-31T14:59:59.000Z' } });
    expect(JSON.stringify(account)).not.toMatch(/PSEUDO|GUILDE/);
  });
});

describe('verdict', () => {
  const unit = account.units[0]!;
  const runes = account.runes.filter((r) => r.unit === unit.id);
  const check = (over: object) => checkTeam([{ unit, artifacts: [], goal: 'damage', sets: [], min: {}, ...over }], runes, { locked: new Set(), maxChanges: null });
  it('dit si les seuils sont tenus, presque tenus ou hors de portée', () => {
    const spd = check({}).builds[0]!.stats.total.spd;
    expect(check({ min: { spd } }).level).toBe('ok');
    expect(check({ min: { spd: spd + 5 } })).toMatchObject({ level: 'near', gaps: [{ stat: 'spd', wanted: spd + 5, got: spd, kind: 'min' }] });
    expect(check({ min: { spd: spd * 2 } }).level).toBe('no');
    expect(check({ maxSpd: spd - 5 }).gaps).toEqual([{ unit: unit.id, stat: 'spd', wanted: spd - 5, got: spd, kind: 'max' }]);
  });
  it('propose d’autres sets quand ceux du guide sont impossibles', () => {
    const result = check({ sets: [13] });
    expect(result).toMatchObject({ level: 'no', otherSets: [unit.id] });
    expect(result.builds[0]!.runes).toHaveLength(6);
  });
});

it('un monstre qui garde ses runes est jugé avec elles', () => {
  const unit = { id: 7, master: 1, stars: 6, level: 40, stored: false, skills: [], base: { hp: 1, atk: 1, def: 1, spd: 100, cr: 15, cd: 50, res: 15, acc: 0 } } as never;
  const check = checkTeam([{ unit, artifacts: [], goal: 'speed', sets: [], min: { spd: 200 } }], [], { locked: new Set(), kept: new Set([7]), maxChanges: null });
  expect(check.level).toBe('no');
  expect(check.gaps).toMatchObject([{ unit: 7, stat: 'spd', wanted: 200, got: 100 }]);
});
