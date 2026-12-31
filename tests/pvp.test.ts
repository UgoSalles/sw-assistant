import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { banAdvice, type Piece } from '../src/engine/coach';
import { asTeam, fighters, fillAll, findLinks, followSpeeds, masterIndex, propose, rankFilled, topSpeed } from '../src/engine/pvp';
import { optimizeTeam } from '../src/engine/optimizer';
import { teamTargets } from '../src/engine/targets';
import { checkTeam } from '../src/engine/verdict';
import { BUILDS, LINKS, TEMPLATES } from '../src/gamedata/arena';
import { battlesLeft, dimensionSeason, KNOWN } from '../src/gamedata/dimension-arena';
import { GLOSSARY } from '../src/gamedata/glossary';
import { loadKits } from '../src/gamedata/kits';
import { loadBestiary } from '../src/gamedata/monsters';
import { SETS } from '../src/gamedata/runes';
import { loadSkills } from '../src/gamedata/skills';
import type { Account, Rune } from '../src/import/account';

vi.stubGlobal('fetch', async (url: string) => new Response(readFileSync(`public/${url.replace(/^\//, '')}`)));
const load = async () => {
  const [{ lookup }, kits, book] = await Promise.all([loadBestiary(), loadKits(), loadSkills()]);
  return { lookup, kits, book, index: masterIndex(book, lookup) };
};
/** Compte inventé : chaque monstre cité porte six runes, 10 de VIT chacune. */
const accountOf = (masters: number[], over: Partial<Account> = {}): Account => ({
  format: 1, exportedAt: '2026-12-29T00:00:00Z', artifacts: [], worldArena: { runes: [], artifacts: [] }, sections: [],
  units: masters.map((master, i) => ({ id: i + 1, master, stars: 6, level: 40, stored: false, skills: [], base: { hp: 10000, atk: 700, def: 600, spd: 100, cr: 15, cd: 50, res: 15, acc: 0 } })),
  runes: masters.flatMap((_, i) => [1, 2, 3, 4, 5, 6].map((slot): Rune => ({ id: i * 6 + slot, slot, unit: i + 1, set: 4, grade: 6, quality: 5, level: 15, main: [4, 63], innate: null, subs: [[8, i === 0 ? 20 : 10]] }))),
  ...over,
});

it('chaque monstre, set et compétence cités existent', async () => {
  const { lookup, book, index } = await load();
  const named = [...TEMPLATES.flatMap((t) => t.slots.flatMap((s) => s.who)), ...KNOWN, ...LINKS.flatMap((l) => [l.a, l.b])].map((w) => w.join('/'));
  expect([...new Set([...named, ...Object.keys(BUILDS)])].filter((k) => !index.has(k))).toEqual([]);
  for (const l of LINKS) for (const [who, slot] of [[l.a, l.slotA], [l.b, l.slotB]] as const) {
    expect(book.of(index.get(who.join('/'))!).some((s) => s.slot === slot), `${who} ${slot}`).toBe(true);
  }
  for (const t of TEMPLATES) {
    expect(t.slots, t.id).toHaveLength(t.side === 'draft' ? 5 : 4);
    expect(t.source.date).toMatch(/^20\d\d-\d\d-\d\d$/);
    for (const s of t.slots) expect((s.sets ?? []).reduce((n, id) => n + SETS[id]!.size, 0), t.id).toBeLessThanOrEqual(6);
  }
  expect(lookup(index.get('Lushen/Wind')!).name).toBe('Lushen');
  const words = [...readFileSync('src/gamedata/arena.ts', 'utf8').matchAll(/\[\[([^\]']+)\]\]/g)].map((m) => m[1]!.split('|')[0]!);
  expect(words.filter((w) => !GLOSSARY[w])).toEqual([]);
});

it('règle les vitesses derrière celui qui ouvre, comme le guide', () => {
  // Exemple publié : Tiana à 270, les trois autres « environ 220 ».
  expect(followSpeeds(270, 30, 3)).toEqual([209, 217, 223]);
});

it('remplit une équipe publiée avec un remplaçant cité, et dit ce qui manque', async () => {
  const { lookup, kits, book, index } = await load();
  const id = (key: string) => index.get(key)!;
  const account = accountOf(['Tiana/Wind', 'Galleon/Water', 'Sonia/Wind', 'Lushen/Wind', 'Bernard/Wind', 'Teon/Light'].map(id));
  const all = fighters(account, lookup, kits, book, []);
  const list = rankFilled(fillAll('attack', account, all, lookup, kits, index), {});
  const galleon = list[0]!;
  expect(galleon.template.id).toBe('attack-galleon');
  expect(galleon.missing).toEqual([]);
  expect(new Set(galleon.units).size).toBe(4);
  expect(galleon.team.members[2]!.name).toBe('Sonia');
  const spd = galleon.team.members.map((m) => m.needs?.find((n) => n.stat === 'spd'));
  expect(spd[0]).toMatchObject({ min: 220, max: 223 });
  expect(spd[1]!.min).toBeLessThan(spd[2]!.min!);
  expect(spd[3]!.max).toBeLessThan(spd[0]!.max!);
  expect(teamTargets(galleon.team, account, lookup, kits)![1]).toMatchObject({ min: { acc: 85, spd: spd[1]!.min }, maxSpd: spd[1]!.max });
  const lushen = list.find((f) => f.template.id === 'attack-lushen')!;
  expect(lushen.team.members.map((m) => m.name)).toEqual(['Bernard', 'Teon', 'Psamathe', 'Lushen']);
  expect(lushen.missing).toEqual(['Psamathe ou Shimitae']);
  expect(rankFilled(list, { 'attack-galleon': 'no' })[0]!.template.id).toBe('attack-galleon');
});

it('en attaque, évite un monstre de la défense et dit ce qui bloque sinon', async () => {
  const { lookup, kits, book, index } = await load();
  const names = ['Tiana/Wind', 'Galleon/Water', 'Clara/Fire', 'Zaiross/Fire', 'Lushen/Wind'];
  const account = accountOf(names.map((n) => index.get(n)!), { defense: [3] });
  const fill = (a: Account) => fillAll('attack', a, fighters(a, lookup, kits, book, []), lookup, kits, index).find((f) => f.template.id === 'attack-galleon')!;
  expect(fill(account).units).not.toContain(3);
  const few = { ...account, units: account.units.slice(0, 4) };
  const filled = fill(few);
  expect(filled.units).toContain(3);
  const check = checkTeam(teamTargets(filled.team, few, lookup, kits)!, few.runes, { locked: new Set(few.runes.filter((r) => r.unit === 3).map((r) => r.id)), kept: new Set([3]), maxChanges: null });
  expect(check.gaps.filter((g) => g.unit === 3).map((g) => g.stat)).toContain('cr');
});

it('règle l’équipe sur la meilleure VIT possible de celle qui ouvre, pas sur celle d’aujourd’hui', async () => {
  const { lookup, kits, book, index } = await load();
  const names = ['Tiana/Wind', 'Galleon/Water', 'Zaiross/Fire', 'Lushen/Wind', 'Clara/Fire'];
  const base = accountOf(names.map((n) => index.get(n)!));
  const swift = (unit: number | null, from: number, spd: number): Rune[] => [1, 2, 3, 4, 5, 6].map((slot) => ({ id: from + slot, slot, unit, set: slot > 4 ? 4 : 3, grade: 6, quality: 5, level: 15, main: slot === 2 ? [8, 42] : [4, 63], innate: null, subs: slot === 2 ? [[2, 5]] : [[8, spd, 0, 3]] }));
  // Tiana presque nue, un Swift libre à +137, un autre plus rapide sur Clara, en défense.
  const account: Account = { ...base, defense: [5], runes: [...base.runes.filter((r) => r.unit !== 1 && r.unit !== 5), ...swift(null, 100, 16), ...swift(5, 200, 25)] };
  const tiana = account.units[0]!;
  const fill = (kept: Set<number>) => fillAll('attack', account, fighters(account, lookup, kits, book, []), lookup, kits, index, kept).find((f) => f.template.id === 'attack-galleon')!;
  const filled = fill(new Set([5]));
  expect(filled.opener).toEqual({ name: 'Tiana', now: 100, best: 262 });
  expect(filled.team.members[0]!.needs).toEqual([expect.objectContaining({ stat: 'spd', min: 262, max: 265 })]);
  const [first] = optimizeTeam(teamTargets(filled.team, account, lookup, kits)!, account.runes, { locked: new Set(account.runes.filter((r) => r.unit === 5).map((r) => r.id)), maxChanges: null });
  expect(first!.stats.total.spd).toBe(262);
  // Verrouillée, elle garde ses runes : rien à régler sur une Tiana nue.
  expect(fill(new Set([1, 5])).opener).toBeNull();
  // Sets impossibles : null, et sans set demandé le bonus Swift compte quand même.
  expect(topSpeed(tiana, account.runes, [13])).toBeNull();
  expect(topSpeed(tiana, swift(null, 100, 16), [])).toBe(262);
});

it('défense et World Arena : aucun plafond calé sur une VIT d’aujourd’hui', async () => {
  const { lookup, kits, book, index } = await load();
  const names = ['Garo/Fire', 'Clara/Fire', 'Vigor/Water', 'Triana/Wind', 'Leo/Wind'];
  const account = accountOf(names.map((n) => index.get(n)!));
  const teams = [...fillAll('defense', account, fighters(account, lookup, kits, book, []), lookup, kits, index).map((f) => f.team), asTeam([1, 2, 3, 4, 5], account, lookup, 'x')];
  for (const t of teams) expect(t.members.flatMap((m) => m.needs ?? []).filter((n) => n.stat === 'spd'), t.title).toEqual([]);
});

it('World Arena : part des favoris, sans monstres qui se gênent', async () => {
  const { lookup, kits, book, index } = await load();
  const names = ['Leo/Wind', 'Misty/Light', 'Haegang/Water', 'Josephine/Water', 'Woosa/Water', 'Lushen/Wind', 'Galleon/Water', 'Triton/Wind', 'Praha/Water'];
  const account = accountOf(names.map((n) => index.get(n)!), { favorites: [3, 4] });
  const all = fighters(account, lookup, kits, book, []);
  expect(all.slice(0, 2).map((f) => f.unit.id).sort()).toEqual([3, 4]);
  const [first] = propose(all, kits, { size: 5, count: 1, side: 'draft', areas: ['Arena', 'General'] });
  expect(first!.units).toEqual(expect.arrayContaining([3, 4]));
  expect(first!.units.includes(1) && first!.units.includes(2)).toBe(false);
  expect(asTeam([4], { ...account, runes: [] }, lookup, 'x').members[0]!.sets).toEqual([13, 6]);
  expect(asTeam([4], account, lookup, 'x').members[0]!.sets).toBeUndefined();
});

it('nomme le contre précis et le bannit en premier', async () => {
  const { lookup, book, index } = await load();
  const p = (key: string): Piece => ({ key, monster: lookup(index.get(key)!), skills: book.of(index.get(key)!) });
  const [tiana, haegang, lushen] = [p('Tiana/Wind'), p('Haegang/Water'), p('Lushen/Wind')];
  const [found] = findLinks('counter', [lushen, haegang], [tiana]);
  expect(found!.a).toBe(haegang);
  expect(findLinks('counter', [tiana], [haegang])).toEqual([]);
  expect(banAdvice([], [{ by: found!.a, text: 'Contre Tiana' }])).toEqual({ piece: haegang, reasons: ['Contre Tiana'] });
});

it('Arène dimensionnelle : saison, fin et combats restants', () => {
  const now = Date.parse('2026-12-30T14:59:00Z');
  expect(dimensionSeason(now)?.name).toBe('Bêta, saison 2');
  expect(battlesLeft(12, now, dimensionSeason(now)!.ends)).toBe(16);
  expect(dimensionSeason(Date.parse('2026-12-31T15:00:00Z'))).toBeNull();
});
