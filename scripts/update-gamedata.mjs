// Récupère les monstres depuis l'API publique de SWARFARM, page par page, avec une pause entre les requêtes.
// En cas d'échec ou de résultat suspect, le fichier existant est conservé.
import { readFile, writeFile } from 'node:fs/promises';

const OUT = new URL('../public/data/monsters.json', import.meta.url);
const ELEMENTS = ['Water', 'Fire', 'Wind', 'Light', 'Dark'];
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const monsters = {};
let page = 1;
for (;;) {
  const res = await fetch(`https://swarfarm.com/api/v2/monsters/?page_size=100&page=${page}`);
  if (!res.ok) throw new Error(`SWARFARM a répondu ${res.status} à la page ${page}`);
  const body = await res.json();
  for (const m of body.results) {
    if (!m.com2us_id || !ELEMENTS.includes(m.element)) continue;
    // [nom, élément, étoiles de naissance, type, niveau d'éveil]
    monsters[m.com2us_id] = [m.name, m.element, m.natural_stars, m.archetype, m.awaken_level];
  }
  if (!body.next) break;
  page += 1;
  await pause(1000);
}

const count = Object.keys(monsters).length;
const previous = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => null);
const before = previous ? Object.keys(previous.monsters).length : 0;
if (count < 1000 || count < before * 0.95) throw new Error(`Seulement ${count} monstres reçus (avant : ${before}). Fichier conservé.`);

await writeFile(OUT, JSON.stringify({ source: 'https://swarfarm.com', fetchedAt: new Date().toISOString().slice(0, 10), monsters }));
console.log(`${count} monstres enregistrés.`);
