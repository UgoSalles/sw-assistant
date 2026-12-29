import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it, vi } from 'vitest';

const LAUNCHER = path.resolve('mac/app/maj.sh');

/** Faux Mac : « networksetup » garde son état dans un fichier, SWEX écoute vraiment sur un port. */
const fakeMac = async (enabled: string, server: string, port: string, swexBody: string) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'mac-'));
  const bin = path.join(dir, 'bin');
  const data = path.join(dir, 'données perso');
  mkdirSync(bin);
  mkdirSync(data);
  const net = path.join(dir, 'net');
  writeFileSync(net, `${enabled}\n${server}\n${port}\n`);
  const script = (name: string, body: string) => { writeFileSync(path.join(bin, name), body); chmodSync(path.join(bin, name), 0o755); };
  script('networksetup', `#!/bin/bash
{ read -r e; read -r s; read -r p; } < "${net}"
case "$1" in
 -listnetworkserviceorder) printf '(1) Thunderbolt\\n(Hardware Port: Thunderbolt, Device: bridge0)\\n\\n(2) Mon Wi-Fi maison\\n(Hardware Port: Wi-Fi, Device: en0)\\n';;
 -getsecurewebproxy) [ "$2" = "Mon Wi-Fi maison" ] || exit 9; printf 'Enabled: %s\\nServer: %s\\nPort: %s\\nAuthenticated Proxy Enabled: 0\\n' "$e" "$s" "$p";;
 -setsecurewebproxy) printf 'Yes\\n%s\\n%s\\n' "$3" "$4" > "${net}";;
 -setsecurewebproxystate) [ "$3" = on ] && e=Yes || e=No; printf '%s\\n%s\\n%s\\n' "$e" "$s" "$p" > "${net}";;
esac`);
  script('route', "#!/bin/sh\necho '  interface: en0'");
  script('open', '#!/bin/sh\nexit 0');
  script('nc', `#!/usr/bin/env node
require('net').connect(process.argv[4], '127.0.0.1').on('connect', () => process.exit(0)).on('error', () => process.exit(1));`);
  script('swex', `#!/usr/bin/env node
const fs = require('fs'); const D = process.env.SW_ASSISTANT_DIR;
require('net').createServer().listen(process.env.port, '127.0.0.1', () => { ${swexBody} });`);
  const free = await new Promise<number>((resolve) => { const s = createServer().listen(0, () => { const p = (s.address() as { port: number }).port; s.close(() => resolve(p)); }); });
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, HOME: dir, SWEX_BIN: path.join(bin, 'swex'), SW_ASSISTANT_DIR: data, SW_ASSISTANT_PLUGIN: path.resolve('mac/sw-assistant-sync.js'), SWEX_PORT: String(free), SW_ASSISTANT_WAIT: '3', SW_ASSISTANT_FLUSH: '0' };
  return { dir, data, env, port: free, state: () => readFileSync(net, 'utf8').trim().split('\n') };
};
const run = (env: NodeJS.ProcessEnv, args: string[] = []) =>
  new Promise<{ status: number | null; stdout: string }>((resolve) => {
    const child = spawn('bash', [LAUNCHER, ...args], { env, timeout: 20_000 });
    let stdout = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stdin.end('\n');
    child.on('close', (status) => resolve({ status, stdout }));
  });
const EXPORT = "setTimeout(() => fs.writeFileSync(D + '/status', 'envoye\\n'), 1200);";

it.concurrent('met à jour puis coupe le proxy', async () => {
  const mac = await fakeMac('No', '', '0', `fs.copyFileSync(process.env.HOME + '/net', D + '/avant'); setTimeout(() => fs.copyFileSync(process.env.HOME + '/net', D + '/pendant'), 1000); ${EXPORT}`);
  const r = await run(mac.env);
  expect(r.stdout).toContain('Compte à jour');
  expect(r.status).toBe(0);
  expect(readFileSync(`${mac.data}/pendant`, 'utf8')).toBe(`Yes\n127.0.0.1\n${mac.port}\n`);
  expect(mac.state()[0]).toBe('No');
  expect(existsSync(`${mac.data}/proxy-avant`)).toBe(false);
});

it.concurrent('rend un proxy qui existait déjà', async () => {
  const mac = await fakeMac('Yes', 'proxy.bureau', '3128', EXPORT);
  expect((await run(mac.env, ['--ecoute'])).status).toBe(0);
  expect(mac.state()).toEqual(['Yes', 'proxy.bureau', '3128']);
});

it.concurrent('reste à l’écoute, annonce les écrans ouverts, puis s’arrête à la demande', async () => {
  const mac = await fakeMac('No', '', '0', `${EXPORT} setTimeout(() => fs.appendFileSync(D + '/ecrans', 'tribunal\\n'), 2500);`);
  const child = spawn('bash', [LAUNCHER, '--ecoute'], { env: mac.env, timeout: 20_000 });
  let out = '';
  child.stdout.on('data', (chunk) => { out += chunk; });
  const done = new Promise<number | null>((resolve) => child.on('close', resolve));
  await vi.waitFor(() => expect(out).toContain('@ecran tribunal\n'), 12_000);
  expect(mac.state()[0]).toBe('Yes');
  child.stdin.end('\n');
  expect(await done).toBe(0);
  expect(mac.state()[0]).toBe('No');
}, 20_000);

it.concurrent('rétablit le réseau si SWEX plante ou si rien n’arrive', async () => {
  const crash = await fakeMac('No', '', '0', 'setTimeout(() => process.exit(1), 1000);');
  expect((await run(crash.env)).stdout).toContain('fermé avant');
  expect(crash.state()[0]).toBe('No');
  const silent = await fakeMac('No', '', '0', '');
  expect((await run(silent.env)).stdout).toContain('Aucun export reçu');
  expect(silent.state()[0]).toBe('No');
}, 20_000);

it.concurrent('rétablit le réseau quand on ferme la fenêtre', async () => {
  const mac = await fakeMac('No', '', '0', '');
  const child = spawn('bash', [LAUNCHER], { env: mac.env });
  const done = new Promise((resolve) => child.on('exit', resolve));
  await vi.waitFor(() => expect(mac.state()[0]).toBe('Yes'), 10_000);
  child.kill('SIGHUP');
  await done;
  expect(mac.state()[0]).toBe('No');
});

it.concurrent('répare au lancement suivant après un arrêt brutal', async () => {
  const mac = await fakeMac('No', '', '0', EXPORT);
  const child = spawn('bash', [LAUNCHER], { env: { ...mac.env, SW_ASSISTANT_WAIT: '30' }, detached: true });
  await vi.waitFor(() => expect(mac.state()[0]).toBe('Yes'), 10_000);
  process.kill(-child.pid!, 'SIGKILL');
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(mac.state()[0]).toBe('Yes');
  const r = await run(mac.env);
  expect(r.stdout).toContain('Le dernier lancement a été interrompu');
  expect(mac.state()[0]).toBe('No');
});

const CONFIG = 'Library/Application Support/Summoners War Exporter/storage/Config.json';
const FILES = 'Documents/summoners war/Summoners War Exporter Files';

it.concurrent('quitte le Bureau pour le dossier du projet et installe le plugin', async () => {
  const mac = await fakeMac('No', '', '0', EXPORT);
  const config = path.join(mac.dir, CONFIG);
  mkdirSync(path.dirname(config), { recursive: true });
  writeFileSync(config, JSON.stringify({ App: { filesPath: `${mac.dir}/Desktop/Summoners War Exporter Files`, debug: true }, Proxy: { port: 8080 } }));
  const r = await run(mac.env);
  expect(r.stdout).toContain(`@dossier ${mac.dir}/${FILES}\n`);
  expect(r.stdout).toContain('@recu\n');
  expect(JSON.parse(readFileSync(config, 'utf8'))).toEqual({ App: { filesPath: `${mac.dir}/${FILES}`, debug: true }, Proxy: { port: 8080 } });
  expect(existsSync(`${mac.dir}/${FILES}/plugins/sw-assistant-sync.js`)).toBe(true);
  expect(existsSync(`${mac.dir}/Desktop`)).toBe(false);
});

it.concurrent('respecte un autre dossier choisi dans SWEX, et prépare le réglage s’il n’existe pas', async () => {
  const mac = await fakeMac('No', '', '0', EXPORT);
  const config = path.join(mac.dir, CONFIG);
  expect((await run(mac.env)).status).toBe(0);
  expect(JSON.parse(readFileSync(config, 'utf8')).App.filesPath).toBe(`${mac.dir}/${FILES}`);
  writeFileSync(config, JSON.stringify({ App: { filesPath: `${mac.dir}/ailleurs` } }, null, 2));
  expect((await run(mac.env)).stdout).toContain(`@dossier ${mac.dir}/ailleurs\n`);
}, 20_000);
