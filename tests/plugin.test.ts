import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { rawExport } from './fixture';

const dir = mkdtempSync(path.join(tmpdir(), 'swa-'));
const files = mkdtempSync(path.join(tmpdir(), 'swa files-'));
const oldPath = process.env.PATH;
const handlers: Record<string, (req: object, resp: object) => void> = {};
const logs: string[] = [];
const calls: { method: string; url: string; body?: { sha?: string; content: string } }[] = [];
let plugin: { init: (p: object, c: object) => void; pluginName: string; defaultConfig: object };

beforeAll(() => {
  process.env.SW_ASSISTANT_DIR = dir;
  process.env.SW_ASSISTANT_DELAY = '10';
  writeFileSync(path.join(dir, 'security'), `#!/bin/sh\n[ -f "${dir}/sans-cle" ] && exit 44\necho CLE\n`);
  chmodSync(path.join(dir, 'security'), 0o755);
  process.env.PATH = `${dir}:${oldPath}`;
  vi.stubGlobal('fetch', async (url: string, init: { method?: string; body?: string; headers: Record<string, string> }) => {
    calls.push({ method: init.method ?? 'GET', url, body: init.body ? JSON.parse(init.body) : undefined });
    expect(init.headers.Authorization).toBe('Bearer CLE');
    return init.method ? new Response('{}') : url.includes('combats') ? new Response('', { status: 404 }) : Response.json({ sha: 'abc' });
  });
  // Le fichier réellement installé dans SWEX, chargé comme SWEX le charge.
  plugin = createRequire(import.meta.url)('../mac/sw-assistant-sync.js');
  plugin.init({ on: (e: string, f: never) => { handlers[e] = f; }, log: (l: { message: string }) => logs.push(l.message) }, { Config: { App: { filesPath: files }, Plugins: { [plugin.pluginName]: plugin.defaultConfig } } });
});
afterAll(() => { process.env.PATH = oldPath; vi.unstubAllGlobals(); });

const freeze = (o: unknown): never => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o as never; };

it('allège, enregistre et envoie l’export', async () => {
  handlers.HubUserLogin!(freeze({}), freeze(rawExport()));
  await vi.waitFor(() => expect(readFileSync(path.join(dir, 'status'), 'utf8')).toBe('envoye\n'));
  const put = calls.find((c) => c.method === 'PUT')!;
  expect(put.body!.sha).toBe('abc');
  const sent = Buffer.from(put.body!.content, 'base64').toString();
  expect(sent).toBe(readFileSync(path.join(files, 'account.json'), 'utf8'));
  expect(sent).not.toContain('PSEUDO');
  expect(logs.join()).not.toContain('CLE');
});

it('note un combat d’Inferath au millième et l’envoie', async () => {
  handlers.apiCommand!(freeze({ command: 'BattleDimensionHoleDungeonResult', clear_time: 47123, session_key: 'S' }), freeze({ win_lose: 1, dungeon_id: 9999, difficulty: 5, unit_list: [{ unit_master_id: 11012 }] }));
  await vi.waitFor(() => expect(calls.filter((c) => c.method === 'PUT' && c.url.includes('combats'))).toHaveLength(1));
  expect(JSON.parse(readFileSync(path.join(files, 'combats.jsonl'), 'utf8'))).toMatchObject({ dungeon: 9999, stage: 5, win: true, ms: 47123, team: [11012] });
});

it('garde un écran ouvert sans nom ni identifiant, et l’annonce une seule fois', async () => {
  const answer = { ret_code: 0, trial_tower_info: [{ wizard_id: 77, wizard_name: 'PSEUDO', floor: 42 }] };
  handlers.apiCommand!({ command: 'GetTrialTowerInfo', session_key: 'S' }, answer);
  handlers.apiCommand!({ command: 'GetTrialTowerInfo', session_key: 'S' }, answer);
  handlers.apiCommand!({ command: 'GetTrialTowerInfo' }, { ret_code: 5 });
  await vi.waitFor(() => expect(readFileSync(path.join(dir, 'ecrans'), 'utf8')).toBe('dimension\ntribunal\n'));
  const kept = readFileSync(path.join(files, 'ecrans', 'tribunal-GetTrialTowerInfo.json'), 'utf8');
  expect(JSON.parse(kept).data).toEqual({ ret_code: 0, trial_tower_info: [{ floor: 42 }] });
  await vi.waitFor(() => expect(readFileSync(path.join(files, 'ecrans', 'commandes.json'), 'utf8')).toContain('trial_tower_info'));
});

it('signale un export incomplet sans écrire', () => {
  handlers.HubUserLogin!({}, { ...rawExport(), building_list: undefined });
  expect(logs.at(-1)).toContain('incomplet');
});

it('garde l’export sur le Mac sans clé GitHub', async () => {
  writeFileSync(path.join(dir, 'sans-cle'), '');
  const before = calls.length;
  handlers.HubUserLogin!({}, rawExport());
  await vi.waitFor(() => expect(readFileSync(path.join(dir, 'status'), 'utf8')).toBe('local\n'));
  expect(calls).toHaveLength(before);
});
