import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { optimizeTeam, optimizeUnit, type Target } from '../src/engine/optimizer';
import { buildStats } from '../src/engine/stats';
import { allowedInInferath, INFERATH } from '../src/gamedata/inferath';
import { loadKits, substitutes } from '../src/gamedata/kits';
import { loadBestiary } from '../src/gamedata/monsters';
import { findMember } from '../src/gamedata/teams';
import type { Rune, Unit } from '../src/import/account';
import { db, readLocks, saveAccount, setLock } from '../src/storage/db';

const base = { hp: 10000, atk: 800, def: 500, spd: 100, cr: 15, cd: 50, res: 15, acc: 0 };
const unit = (id: number, master = 11032): Unit => ({ id, master, stars: 6, level: 40, stored: false, base, skills: [] });

// Suite pseudo-aléatoire fixe : mêmes runes à chaque essai.
const makeRunes = (count: number, seed = 7): Rune[] => {
  let state = seed;
  const next = (n: number) => { state = (state * 48271) % 2147483647; return state % n; };
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1, unit: null, slot: (i % 6) + 1, set: [3, 4, 5, 8, 13][next(5)]!, grade: 6, quality: 5, level: 15,
    main: [[3, 160], [4, 63], [5, 160], [10, 80], [1, 2448], [4, 63]][i % 6] as [number, number],
    innate: null, subs: [[8, 4 + next(20), 0, next(5)], [9, 4 + next(15), 0, 0], [2, 5 + next(20), 0, 0]],
  }));
};
const target = (id: number, over: Partial<Target> = {}): Target => ({ unit: unit(id), artifacts: [], goal: 'damage', sets: [], min: {}, ...over });
const free = { locked: new Set<number>(), maxChanges: null };
const damage = (runes: Rune[]) => { const s = buildStats(base, runes, []).total; return s.atk * (1 + (Math.min(s.cr, 100) / 100) * (s.cd / 100)); };

describe('optimiseur', () => {
  it('trouve le vrai meilleur choix sur un petit compte', () => {
    const runes = makeRunes(24);
    const slots = [1, 2, 3, 4, 5, 6].map((s) => runes.filter((r) => r.slot === s));
    let best = 0;
    const walk = (picked: Rune[]) => {
      if (picked.length === 6) { best = Math.max(best, damage(picked)); return; }
      for (const r of slots[picked.length]!) walk([...picked, r]);
    };
    walk([]);
    expect(damage(optimizeUnit(target(1), runes, free)!.runes)).toBeCloseTo(best, 6);
  });
  it('respecte le set, la vitesse et une rune par emplacement', () => {
    const build = optimizeUnit(target(1, { sets: [13], min: { spd: 150 } }), makeRunes(240), free)!;
    expect(build.runes.map((r) => r.slot)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(build.stats.sets).toContain('Violent');
    expect(build.stats.total.spd).toBeGreaterThanOrEqual(150);
    expect(build.missing).toEqual([]);
  });
  it('respecte plusieurs sets à la fois, même répétés', () => {
    const runes = makeRunes(360).map((r) => (r.set === 3 ? { ...r, set: 19 } : r));
    expect(optimizeUnit(target(1, { sets: [5, 4] }), runes, free)!.stats.sets.sort()).toEqual(['Blade', 'Rage']);
    expect(optimizeUnit(target(1, { sets: [19, 19, 19] }), runes, free)!.stats.sets).toEqual(['Fight', 'Fight', 'Fight']);
    expect(optimizeUnit(target(1, { sets: [15] }), runes, free)).toBeNull();
  });
  it('signale un seuil impossible au lieu de le cacher', () =>
    expect(optimizeUnit(target(1, { min: { spd: 900 } }), makeRunes(60), free)!.missing[0]).toMatchObject({ stat: 'spd', wanted: 900 }));
  it("ne partage aucune rune dans l'équipe et ignore les runes verrouillées", () => {
    const runes = makeRunes(240);
    const locked = new Set(optimizeUnit(target(1), runes, free)!.runes.map((r) => r.id));
    const ids = optimizeTeam([1, 2, 3, 4].map((id) => target(id)), runes, { locked, maxChanges: null }).flatMap((b) => b!.runes.map((r) => r.id));
    expect(new Set(ids).size).toBe(24);
    expect(ids.filter((id) => locked.has(id))).toEqual([]);
  });
  it("respecte l'ordre de tour", () => {
    const speeds = optimizeTeam([target(1, { min: { spd: 150 } }), target(2, { goal: 'speed' }), target(3, { goal: 'speed' })], makeRunes(360), { ...free, turnOrder: 0.15 }).map((b) => b!.stats.total.spd);
    expect(speeds[0]).toBeGreaterThanOrEqual(speeds[1]!);
    expect(speeds[1]).toBeGreaterThanOrEqual(speeds[2]!);
  });
  it('limite le nombre de runes changées', () => {
    const runes = makeRunes(240).map((r, i) => (i < 6 ? { ...r, unit: 1 } : r));
    expect(optimizeUnit(target(1), runes, { ...free, maxChanges: 2 })!.changes).toBe(2);
  });
  it('renvoie rien quand il manque un emplacement', () => expect(optimizeUnit(target(1), makeRunes(5), free)).toBeNull());
});

describe('Inferath', () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(readFileSync(`public/${url.replace(/^\//, '')}`)));
  it('retrouve la référence et refuse les 4★ de naissance', async () => {
    const { lookup } = await loadBestiary();
    for (const m of INFERATH.team.members) {
      const u = unit(1, m.master);
      expect(findMember(m, [u], lookup)).toBe(u);
      expect(allowedInInferath(u, lookup)).toBe(true);
    }
    expect(allowedInInferath(unit(1, 14712), lookup)).toBe(false);
    expect(allowedInInferath(unit(1, 99999999), lookup)).toBe(false);
  });
  it("vise la DEF pour Icaru, dont l'attaque d'équipe en dépend", async () => {
    const kits = await loadKits();
    expect([11031, 11032, 21212].map((m) => kits.goal(m, 'damage'))).toEqual(['defense', 'damage', 'defense']);
    const { runes } = optimizeUnit(target(1, { goal: 'defense' }), makeRunes(60).map((r) => (r.slot % 2 ? r : { ...r, main: [6, r.id] })), free)!;
    expect(runes.filter((r) => r.slot === 2)[0]!.main[1]).toBeGreaterThan(50);
  });
  it('propose un remplaçant possédé et dit ce qui est perdu', async () => {
    const [{ lookup }, kits] = [await loadBestiary(), await loadKits()];
    const found = substitutes(11032, [unit(1, 11031), unit(2, 14712)], kits, lookup, (u) => allowedInInferath(u, lookup));
    expect(found.map((s) => s.unit.id)).toEqual([1]);
    expect(found[0]!.shared).toContain('attaque avec un allié');
    expect(found[0]!.lost).toContain('tour supplémentaire');
  });
});

it('garde les verrous après un nouvel export', async () => {
  await setLock(5, true);
  await saveAccount({ format: 1, exportedAt: '2027-01-01', units: [], runes: [], artifacts: [], worldArena: { runes: [], artifacts: [] }, sections: [] });
  expect(await readLocks()).toEqual([{ unit: 5 }]);
  await setLock(5, false);
  expect(await db.locks.count()).toBe(0);
});
