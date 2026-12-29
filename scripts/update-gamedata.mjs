// Récupère monstres et compétences depuis l'API publique de SWARFARM, page par page, avec une pause entre les requêtes.
// En cas d'échec ou de résultat suspect, les fichiers existants sont conservés.
import { readFile, writeFile } from 'node:fs/promises';

const API = 'https://swarfarm.com/api/v2';
const OUT = new URL('../public/data/', import.meta.url);
const ELEMENTS = ['Water', 'Fire', 'Wind', 'Light', 'Dark'];
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const all = async (path) => {
  const rows = [];
  for (let page = 1; ; page += 1) {
    const res = await fetch(`${API}/${path}/?page_size=100&page=${page}`);
    if (!res.ok) throw new Error(`SWARFARM a répondu ${res.status} (${path}, page ${page})`);
    const body = await res.json();
    rows.push(...body.results);
    await pause(1000);
    if (!body.next) return rows;
  }
};

/** Refuse un résultat vide ou nettement plus petit que le précédent. */
const save = async (file, key, minimum, content) => {
  const count = Object.keys(content[key]).length;
  const previous = await readFile(new URL(file, OUT), 'utf8').then(JSON.parse).catch(() => null);
  const before = previous ? Object.keys(previous[key]).length : 0;
  if (count < minimum || count < before * 0.95) throw new Error(`${file} : seulement ${count} entrées (avant : ${before}). Fichier conservé.`);
  await writeFile(new URL(file, OUT), JSON.stringify({ source: 'https://swarfarm.com', fetchedAt: new Date().toISOString().slice(0, 10), ...content }));
  console.log(`${file} : ${count} entrées.`);
};

const rows = (await all('monsters')).filter((m) => m.com2us_id && ELEMENTS.includes(m.element));
const skills = new Map((await all('skills')).map((s) => [s.id, s]));

const monsters = {};
const kits = {};
const effects = {};
const skillMax = {};
const texts = {};
const sheets = {};
for (const m of rows) {
  // [nom, élément, étoiles de naissance, type, niveau d'éveil, image]
  monsters[m.com2us_id] = [m.name, m.element, m.natural_stars, m.archetype, m.awaken_level, m.image_filename];
  const own = m.skills.map((id) => skills.get(id)).filter(Boolean);
  for (const s of own) skillMax[s.com2us_id] = s.max_level;
  if (m.awaken_level > 0) {
    // Fiches lues par le coach : [nom, emplacement, passive, recharge, zone, [[effet, « s » si sur soi]], texte du jeu]
    sheets[m.com2us_id] = own.map((s) => s.com2us_id);
    for (const s of own) texts[s.com2us_id] = [s.name, s.slot, s.passive ? 1 : 0, s.cooltime ?? 0, s.aoe ? 1 : 0, s.effects.map((e) => [e.effect.id, e.self_effect ? 's' : '']), s.description];
  }
  const ids = new Set();
  for (const { effect } of own.flatMap((s) => s.effects)) {
    effects[effect.id] = [effect.name, effect.type];
    ids.add(effect.id);
  }
  const leader = m.leader_skill;
  kits[m.com2us_id] = {
    effects: [...ids].sort((a, b) => a - b),
    scales: [...new Set(own.flatMap((s) => s.scales_with))].sort(),
    leader: leader ? [leader.attribute, leader.amount, leader.area, leader.element] : null,
  };
}

await save('monsters.json', 'monsters', 1000, { monsters });
await save('kits.json', 'kits', 1000, { effects, skillMax, kits });
await save('skills.json', 'monsters', 1000, { skills: texts, monsters: sheets });
