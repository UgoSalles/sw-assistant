import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { banAdvice, synergies, threats, type Piece } from '../src/engine/coach';
import { NOTES } from '../src/gamedata/arena';
import { GLOSSARY } from '../src/gamedata/glossary';
import { loadBestiary } from '../src/gamedata/monsters';
import { loadSkills } from '../src/gamedata/skills';

vi.stubGlobal('fetch', async (url: string) => new Response(readFileSync(`public/${url.replace(/^\//, '')}`)));
const make = async () => {
  const [{ lookup }, book] = [await loadBestiary(), await loadSkills()];
  return (master: number, over: Partial<Piece> = {}): Piece => ({ key: String(master), monster: lookup(master), skills: book.of(master), ...over });
};

it('explique une synergie avec la compétence qui la prouve', async () => {
  const p = await make();
  const [seara, lora] = [p(15713, { spd: 192 }), p(16114, { spd: 278 })];
  const all = synergies([seara, lora, p(23711, { spd: 200 })], 30);
  const strip = all.find((r) => r.rule === 'strip' && r.to === lora);
  expect(strip?.proofs[0]!.skill.effects.map((e) => e.name)).toContain('Remove Buff');
  // Seara ne remplit que sa propre barre d'attaque : pas de synergie inventée.
  expect(all.some((r) => r.rule === 'push' && r.from === seara)).toBe(false);
});

it('dit ce qui gêne, qui bannir, et rien quand il n’y a rien', async () => {
  const p = await make();
  const mine = [p(16114, { spd: 278, res: 40 }), p(19114, { spd: 200, res: 15 })];
  const list = threats(mine, [p(23711)]);
  expect(list.find((t) => t.rule === 'strip')!.hits.length).toBe(2);
  expect(banAdvice(list)!.reasons.length).toBeGreaterThan(0);
  expect(threats(mine, [])).toEqual([]);
  expect(banAdvice([])).toBeNull();
});

it('les compétences décisives existent au bon emplacement', async () => {
  const p = await make();
  for (const [master, key] of [[18913, 'Tiana/Wind'], [16613, 'Leo/Wind'], [21413, 'Triana/Wind'], [13812, 'Vanessa/Fire'], [14512, 'Perna/Fire']] as const) {
    const piece = p(master);
    expect(`${piece.monster.name}/${piece.monster.element}`).toBe(key);
    expect(piece.skills.some((s) => s.slot === NOTES[key]!.slot)).toBe(true);
  }
});

it('chaque mot souligné existe dans le lexique', () => {
  const words = [...['src/engine/coach.ts', 'src/gamedata/arena.ts'].map((f) => readFileSync(f, 'utf8')).join().matchAll(/\[\[([^\],]+)\]\]/g)].map((m) => m[1]!.split('|')[0]!);
  expect(words.length).toBeGreaterThan(10);
  expect(words.filter((w) => !GLOSSARY[w])).toEqual([]);
});
