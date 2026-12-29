// Plugin SWEX : allège l'export, l'enregistre sur le Mac, puis l'envoie dans le dépôt GitHub privé.
// Il note aussi l'équipe, le résultat et le temps des combats de donjon. Il ne modifie rien dans le jeu.
import { execFile } from 'node:child_process';
import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { trimExport } from '../../src/import/trim.mjs';
import { clean, screenOf } from './screens.mjs';

const NAME = 'SWAssistant';
/** État technique lu par le lanceur ; les fichiers utiles vont dans le dossier choisi dans SWEX. */
const DIR = process.env.SW_ASSISTANT_DIR || path.join(os.homedir(), 'Library', 'Application Support', 'sw-assistant');
const BATTLES = new Set(['BattleDungeonResult', 'BattleDungeonResult_V2', 'BattleDimensionHoleDungeonResult', 'BattleDimensionHoleDungeonResult_V2', 'BattleRiftDungeonResult', 'BattleChaosTempleResult', 'BattleTrialTowerResult_v2', 'BattleRiftOfWorldsRaidResult']);
const SEND_DELAY = Number(process.env.SW_ASSISTANT_DELAY || 60_000);

const values = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []);

/** La clé vit dans le Trousseau du Mac : elle n'est écrite dans aucun fichier. */
const readToken = () =>
  new Promise((resolve) => {
    execFile('security', ['find-generic-password', '-s', 'sw-assistant', '-w'], (error, out) => resolve(error ? '' : out.trim()));
  });

const writeAtomic = async (dir, name, text) => {
  await mkdir(dir, { recursive: true });
  const target = path.join(dir, name);
  await writeFile(`${target}.tmp`, text, { mode: 0o600 });
  await rename(`${target}.tmp`, target);
};

/** Renvoie false sans clé GitHub : tout reste alors sur le Mac. */
async function upload(repo, file, text) {
  const token = await readToken();
  if (!token) return false;
  const url = `https://api.github.com/repos/${repo}/contents/${file}`;
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.object+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'sw-assistant' };
  const current = await fetch(url, { headers, cache: 'no-store' });
  if (!current.ok && current.status !== 404) throw new Error(`GitHub a répondu ${current.status} à la lecture.`);
  const sha = current.ok ? (await current.json()).sha : undefined;
  const body = JSON.stringify({ message: `Mise à jour de ${file}`, content: Buffer.from(text).toString('base64'), sha });
  const res = await fetch(url, { method: 'PUT', headers, body });
  if (!res.ok) throw new Error(`GitHub a répondu ${res.status} à l'envoi.`);
  return true;
}

export const battleEntry = (req, resp) => ({
  at: new Date().toISOString(),
  command: req.command,
  dungeon: req.dungeon_id ?? resp.dungeon_id ?? null,
  stage: req.stage_id ?? req.floor_id ?? resp.difficulty ?? req.difficulty ?? null,
  win: (resp.win_lose ?? req.win_lose) === 1,
  ms: req.clear_time ?? null,
  team: values(resp.unit_list).map((u) => u.unit_master_id),
  units: values(resp.unit_list).map((u) => u.unit_id),
  // Butin utile au tri : runes, artéfacts, meules et gemmes. Forme : fichier run-logger de SWEX.
  drops: [
    ...(resp.reward?.crate?.rune ? [{ type: 8, info: clean(resp.reward.crate.rune) }] : []),
    ...values(resp.changed_item_list).filter((i) => [8, 29, 73].includes(i?.type)).map((i) => ({ type: i.type, info: clean(i.info) })),
  ],
});

export default {
  defaultConfig: { enabled: true, sendToGithub: true, repo: 'UgoSalles/sw-data' },
  defaultConfigDetails: { sendToGithub: { label: 'Envoyer au dépôt GitHub privé' }, repo: { label: 'Dépôt privé (compte/nom)' } },
  pluginName: NAME,
  pluginDescription: "Prépare l'export pour l'assistant Summoners War.",
  init(proxy, config) {
    const settings = () => config.Config.Plugins[NAME];
    const files = () => config.Config.App.filesPath;
    const log = (type, message) => proxy.log({ type, source: 'plugin', name: NAME, message });
    let queue = Promise.resolve();
    let timer = null;
    // Un seul envoi à la fois : GitHub refuse deux écritures simultanées dans le même dépôt.
    const enqueue = (job) => {
      queue = queue.then(job).catch((error) => log('error', error.message));
    };

    const saveProfile = (resp) => {
      if (!settings().enabled) return;
      if (!resp.building_list) return log('error', "Export incomplet envoyé par le jeu : relance le jeu pour réessayer.");
      enqueue(async () => {
        const text = JSON.stringify(trimExport(resp, new Date().toISOString()));
        let status = 'local';
        try {
          await writeAtomic(files(), 'account.json', text);
          if (settings().sendToGithub && (await upload(settings().repo, 'account.json', text))) status = 'envoye';
        } catch (error) {
          status = `erreur : ${error.message}`;
          log('error', error.message);
        }
        await writeAtomic(DIR, 'status', `${status}\n`);
        log(status.startsWith('erreur') ? 'warning' : 'success', status === 'envoye' ? "Export envoyé à l'assistant." : 'Export enregistré sur ce Mac.');
      });
    };
    proxy.on('HubUserLogin', (_req, resp) => saveProfile(resp));
    proxy.on('GuestLogin', (_req, resp) => saveProfile(resp));

    // Noms des commandes vues et de leurs rubriques, jamais leur contenu : sert à reconnaître un écran inconnu.
    const seen = {};
    const seenScreens = new Set();
    const saveScreen = (req, resp) => {
      const known = seen[req.command];
      const names = [...new Set([...(known ?? []), ...Object.keys(resp ?? {})])].sort();
      const isNew = names.length !== known?.length;
      seen[req.command] = names;
      const screen = screenOf(req.command, resp);
      if (!isNew && !screen) return;
      enqueue(async () => {
        const dir = path.join(files(), 'ecrans');
        await writeAtomic(dir, 'commandes.json', JSON.stringify(seen, null, 1));
        if (!screen) return;
        await writeAtomic(dir, `${screen}-${String(req.command).replace(/\W/g, '')}.json`, JSON.stringify({ at: new Date().toISOString(), command: req.command, data: clean(resp) }));
        if (seenScreens.has(screen)) return;
        seenScreens.add(screen);
        await appendFile(path.join(DIR, 'ecrans'), `${screen}\n`);
      });
    };

    proxy.on('apiCommand', (req, resp) => {
      if (!settings().enabled || !req?.command) return;
      if (!/login|wizarddata/i.test(req.command)) saveScreen(req, resp);
      if (!BATTLES.has(req.command)) return;
      const line = `${JSON.stringify(battleEntry(req, resp))}\n`;
      enqueue(async () => {
        await appendFile(path.join(files(), 'combats.jsonl'), line, { mode: 0o600 });
      });
      if (!settings().sendToGithub || timer) return;
      timer = setTimeout(() => {
        timer = null;
        enqueue(async () => upload(settings().repo, 'combats.jsonl', await readFile(path.join(files(), 'combats.jsonl'), 'utf8')));
      }, SEND_DELAY);
    });
  },
};
