import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { teamMayEnter } from '../src/gamedata/content';
import { loadBestiary } from '../src/gamedata/monsters';
import { PVE } from '../src/gamedata/pve';
import { SETS } from '../src/gamedata/runes';

vi.stubGlobal('fetch', async (url: string) => new Response(readFileSync(`public/${url.replace(/^\//, '')}`)));

const teams = PVE.flatMap((content) => content.teams.map((team) => ({ content, team })));

it('PvE : contenus et équipes sans doublon d’identifiant', () => {
  for (const ids of [PVE.map((c) => c.id), teams.map((t) => t.team.id)]) expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});

it('PvE : chaque équipe est complète, permise et faite de monstres connus', async () => {
  const { lookup } = await loadBestiary();
  for (const { content, team } of teams) {
    expect(team.members.length, team.id).toBe(content.size * (content.decks ?? 1));
    expect(new Set(team.members.map((m) => m.name)).size, team.id).toBe(team.members.length);
    expect(teamMayEnter(content.entry, team.members.map((m) => lookup(m.master))), team.id).toBe(true);
    for (const m of team.members) {
      expect(lookup(m.master), `${team.id} ${m.name}`).toMatchObject({ name: m.name, element: m.element });
      expect((m.sets ?? []).reduce((n, id) => n + SETS[id]!.size, 0), `${team.id} ${m.name}`).toBeLessThanOrEqual(6);
      for (const n of m.needs ?? []) {
        expect(n.min ?? n.max, `${team.id} ${m.name} ${n.stat}`).toBeGreaterThan(0);
        expect(n.max === undefined || n.stat === 'spd', `${team.id} ${m.name} : maximum hors vitesse`).toBe(true);
        expect(n.why).not.toBe('');
      }
    }
  }
});

it('PvE : chaque affirmation a une source datée, chaque manque est dit', () => {
  for (const content of PVE) {
    const sources = [...content.teams.map((t) => t.source), ...(content.tips ?? []).map((t) => t.source), ...(content.rhythm ? [content.rhythm.source] : [])];
    for (const s of sources) {
      expect(s.url, content.id).toMatch(/^https:\/\//);
      expect(s.date, content.id).toMatch(/^20\d\d-\d\d(-\d\d)?$/);
      expect(s.url, content.id).not.toMatch(/swlens|swgt|sw-tt/i);
    }
    if (!content.teams.length) expect(content.missing && content.wants, content.id).toBeTruthy();
  }
});

it('PvE : une variante ne reprend ni le temps ni les victoires de l’équipe d’origine', () => {
  const variants = teams.filter(({ team }) => /à la place d/.test(team.title));
  expect(variants.length).toBeGreaterThan(5);
  for (const { team } of variants) expect([team.time, team.seconds, team.wins, team.success]).toEqual([undefined, undefined, undefined, undefined]);
});
