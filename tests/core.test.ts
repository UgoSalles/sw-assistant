import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { buildStats, isAncient, runeEfficiency } from '../src/engine/stats';
import { relicEffect } from '../src/gamedata/equipment';
import { readAccount } from '../src/import/account';
import { diffAccounts } from '../src/import/diff';
import { db, latestSnapshots, saveAccount } from '../src/storage/db';
import { rawExport } from './fixture';

const load = (raw: object = rawExport(), date = '2026-12-28T10:00:00.000Z') => readAccount(JSON.stringify(raw), date);

describe('import', () => {
  it('ne garde aucune donnée personnelle', () => {
    const text = JSON.stringify(load());
    for (const secret of ['SECRET', 'PSEUDO', 'AMI', '"FR"', 'NOM', 'wizard_id']) expect(text).not.toContain(secret);
  });
  it('rassemble runes équipées, libres et World Arena', () => {
    const a = load();
    expect(a.runes).toHaveLength(7);
    expect(a.runes.find((r) => r.id === 7)?.unit).toBeNull();
    expect(a.worldArena.runes).toEqual([{ id: 7, unit: 1 }]);
    expect(a.units.map((u) => u.stored)).toEqual([false, true, true]);
  });
  it('garde qualité d’origine, relique, decks et meules', () => {
    const a = load();
    expect(a.runes[0]).toMatchObject({ quality: 5, origin: 4 });
    expect(a.units[0]!.relic).toBe(50);
    expect(relicEffect(a.relics![0]!)).toBe('PV +2 % par tranche de 2 000 DEF'.replace('2 000', (2000).toLocaleString('fr-FR')));
    expect(a.decks![0]).toEqual({ type: 6, sub: 1, units: [1, 2], leader: 1, equip: [{ unit: 1, runes: [1, 2], artifacts: [90] }] });
    expect(a.recent![0]).toMatchObject({ type: 3, sub: 1901, units: [1] });
    expect(a.crafts).toEqual([[2, 130805, 3]]);
  });
  it('relit le fichier allégé à l’identique', () => expect(load(load())).toEqual(load()));
  it('refuse les fichiers étrangers', () => {
    expect(() => readAccount('oups', '')).toThrow('JSON lisible');
    expect(() => readAccount('{}', '')).toThrow('export de compte');
    expect(() => readAccount('{"format":9}', '')).toThrow('inconnu');
  });
});

describe('statistiques', () => {
  it('additionne runes, sets, meules et artéfact', () => {
    const a = load();
    const s = buildStats(a.units[0]!.base, a.runes.filter((r) => r.unit === 1), a.artifacts);
    expect(s.sets.sort()).toEqual(['Blade', 'Swift']);
    // 101 + 25 % arrondi au-dessus (26) + 6 × 25
    expect(s.total.spd).toBe(277);
    expect(s.total.hp).toBe(9000 + 2448 + 1500);
    // 700 + 3 × 63 % + 160
    expect(s.total.atk).toBe(700 + 1323 + 160);
    expect(s.total.cr).toBe(15 + 60 + 12);
  });
  it('complète un seul set avec une rune Intangible', () => {
    const runes = load().runes.filter((r) => r.unit === 1);
    const swap = (slots: number[]) => buildStats(load().units[0]!.base, runes.map((r) => (slots.includes(r.slot) ? { ...r, set: 25 } : r)), []);
    expect(swap([1])).toMatchObject({ uncertain: false });
    expect(swap([1]).sets.sort()).toEqual(['Blade', 'Swift']);
    expect(buildStats(load().units[0]!.base, runes.slice(3).map((r, i) => (i === 0 ? { ...r, set: 25 } : i === 1 ? { ...r, set: 15 } : r)), []).uncertain).toBe(true);
  });
  it('reconnaît une rune ancienne et calcule son efficacité', () => {
    const r = load().runes.find((x) => x.id === 7)!;
    expect(isAncient(r)).toBe(true);
    expect(runeEfficiency(r)).toBeCloseTo(((1 + 25 / 30 + 10 / 30) / 2.8) * 100);
  });
});

describe('historique', () => {
  it('voit ajouts, retraits, améliorations et déplacements', () => {
    const next = rawExport();
    next.runes = [{ ...next.runes[0]!, upgrade_curr: 12 }, { ...next.runes[0]!, rune_id: 8 }];
    next.unit_list.pop();
    const d = diffAccounts(load(), load(next));
    expect([d.runes.added.length, d.runes.improved.length, d.runes.removed.length, d.units.removed.length, d.moved]).toEqual([1, 1, 0, 1, 0]);
  });
  it('ignore un doublon, garde dix exports et ne touche pas aux réglages', async () => {
    await db.settings.put({ key: 'settings', repo: 'a/b', token: 't' });
    for (let d = 10; d < 22; d += 1) expect(await saveAccount(load(rawExport(), `2026-12-${d}T10:00:00.000Z`))).toBe(true);
    expect(await saveAccount(load(rawExport(), '2026-12-21T10:00:00.000Z'))).toBe(false);
    expect(await db.snapshots.count()).toBe(10);
    expect((await latestSnapshots())[0]?.exportedAt).toContain('12-21');
    expect((await db.settings.get('settings'))?.token).toBe('t');
  });
});
