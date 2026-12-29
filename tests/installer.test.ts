import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';

const install = (home: string, filesPath?: string) => {
  const storage = path.join(home, 'Library/Application Support/Summoners War Exporter/storage');
  mkdirSync(storage, { recursive: true });
  if (filesPath) writeFileSync(path.join(storage, 'Config.json'), JSON.stringify({ App: { filesPath, debug: false }, Proxy: { port: 8080 } }));
  return spawnSync('bash', ['mac/Installer.command'], { env: { ...process.env, HOME: home }, input: '\n', encoding: 'utf8' });
};

it('installe le plugin dans le dossier choisi, sans clé', () => {
  const home = mkdtempSync(path.join(tmpdir(), 'inst-'));
  const files = path.join(home, 'Documents/summoners war/Summoners War Exporter Files');
  expect(install(home, files).status).toBe(0);
  expect(existsSync(path.join(files, 'plugins/sw-assistant-sync.js'))).toBe(true);
});

it('ne range rien sur le Bureau', () => {
  const home = mkdtempSync(path.join(tmpdir(), 'inst-'));
  for (const r of [install(home), install(home, path.join(home, 'Desktop/Summoners War Exporter Files'))]) {
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('Files Path');
  }
  expect(existsSync(path.join(home, 'Desktop'))).toBe(false);
});
