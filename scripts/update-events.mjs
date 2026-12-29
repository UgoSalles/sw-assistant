// Relève les événements : titres, dates et liens seulement.
// 1. Annonces officielles en français (elles donnent l'heure de Paris). 2. Spokland, pour les donjons du week-end absents du site officiel.
// Une date sans fuseau écrit n'est jamais complétée : l'annonce est alors rangée dans « unread ».
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { toUtc } from '../src/gamedata/zone.mjs';

const SITE = 'https://summonerswar.com/fr/skyarena/news';
const SPOKLAND = 'https://summonerswar.spokland.com/game/event';
const OUT = new URL('../public/data/events.json', import.meta.url);
const PAGES = 3;
const DAY = 86_400_000;
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

export const decode = (html) => html
  .replace(/&#x([\da-f]+);/gi, (_, c) => String.fromCodePoint(parseInt(c, 16)))
  .replace(/&#(\d+);/g, (_, c) => String.fromCodePoint(+c))
  .replace(/&(nbsp|lt|gt|quot|apos|rsquo|eacute|egrave|starf);/g, (_, n) => ({ nbsp: ' ', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', eacute: 'é', egrave: 'è', starf: '★' })[n])
  .replace(/&amp;/g, '&');

export const toLines = (html) => decode(html
  .replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
  .replace(/<(?:br|\/p|\/div|\/li|\/tr|\/h\d)[^>]*>/g, '\n')
  .replace(/<[^>]+>/g, ' '))
  .replace(/[\u200b\ufeff]/g, '').replace(/[^\S\n]+/g, ' ')
  .split('\n').map((l) => l.trim()).filter(Boolean);

const pad = (n) => String(n).padStart(2, '0');
const DATE = new RegExp(`(\\d{1,2})(?:er|e)? (${MONTHS.join('|')})(?: (\\d{4}))? à (\\d{2})[:h](\\d{2})|(\\d{1,2})/(\\d{1,2})/(\\d{4}) à (\\d{2}):(\\d{2})`, 'gi');

/** Dates d'une ligne. Sans année écrite : l'année qui place la date le plus près de l'annonce. */
const datesIn = (line, published) => [...line.matchAll(DATE)].map((m) => {
  const [day, month, year, h, min] = m[1] ? [m[1], MONTHS.indexOf(m[2].toLowerCase()) + 1, m[3], m[4], m[5]] : m.slice(6, 11);
  const base = Date.parse(published);
  const near = [-1, 0, 1].map((n) => new Date(base).getUTCFullYear() + n)
    .sort((a, b) => Math.abs(Date.UTC(a, month - 1, day) - base) - Math.abs(Date.UTC(b, month - 1, day) - base))[0];
  return `${year ?? near}-${pad(month)}-${pad(day)}T${h}:${min}`;
});

const when = (local, zone) => (zone === 'paris' ? { at: toUtc(local, 'Europe/Paris') } : { server: local });

/** Dates d'une annonce officielle, ou null si aucune fin n'est écrite avec son fuseau. */
export const readNotice = (lines, published) => {
  const allServer = lines.some((l) => /tous les horaires.*heure de chaque serveur/i.test(l));
  const zoneOf = (line) => (/heure de paris/i.test(line) ? 'paris' : allServer || /heure de chaque serveur/i.test(line) ? 'server' : null);
  const title = lines.findIndex((l) => /^■ ?(durée|période) de l['’]évènement/i.test(l));
  if (title < 0) return null;
  const next = lines.findIndex((l, i) => i > title && l.startsWith('■'));
  const block = lines.slice(title + 1, next < 0 ? title + 8 : next);
  const found = { start: undefined, ends: [] };
  const add = (kind, line, zone) => {
    const dates = datesIn(line, published);
    if (!zone || !dates.length || found.ends.some((e) => e.kind === kind)) return;
    if (kind === 'missions' && dates.length > 1) found.start = when(dates[0], zone);
    found.ends.push({ kind, ...when(dates.at(-1), zone) });
  };
  for (const line of block) add(/récupération/i.test(line) ? 'claim' : 'missions', line, zoneOf(line));
  const expiry = lines.find((l) => /peuvent être utilisés jusqu['’]au/i.test(l) && zoneOf(l));
  if (expiry) add('expiry', expiry, zoneOf(expiry));
  return found.ends.some((e) => e.kind === 'missions') ? found : null;
};

export const readList = (html) => [...html.matchAll(/<li><a href="\/fr\/skyarena\/news\/list\/(\d+)[^"]*">([\s\S]*?)<\/a><\/li>/g)].map(([, id, body]) => ({
  id,
  title: decode(/news_tit">([\s\S]*?)<\/strong>/.exec(body)?.[1] ?? '').trim(),
  published: /class="time">(\d{4}-\d\d-\d\d)/.exec(body)?.[1],
})).filter((n) => n.title && n.published);

const FRENCH = [
  [/^\w+ Hall of Heroes - \[4 Stars (.+)\]$/, 'Hall des Héros : $1'],
  [/^Secret Dungeon for 3 Stars \[(.+)\] \((\w+)\) Open!$/, 'Donjon secret : $1 ($2)'],
  [/^Daily Free \[Magic Shop Refresh & Ancient\/High Rune Crafting\] Event$/, 'Rune ancienne gratuite chaque jour'],
];

/** Spokland copie l'heure de l'annonce sans son fuseau : 23:59 est l'heure du serveur, 06:59 celle de Californie (comparé au site officiel). Autre heure : jour seulement. */
export const readSpokland = (html, now) => [...html.matchAll(/window\.location = '([^']+)';">\s*<h2>([\s\S]*?)<span[\s\S]*?(\d{4}-\d\d-\d\dT\d\d:\d\d) to (\d{4}-\d\d-\d\dT\d\d:\d\d)/g)]
  .map(([, path, name, from, to]) => {
    const title = decode(name).trim();
    const read = (t) => (to.endsWith('23:59') ? { server: t } : /T0[67]:59$/.test(to) ? { at: toUtc(t, 'America/Los_Angeles') } : { day: t.slice(0, 10) });
    return {
      id: `spokland${path.replace('/game/event', '')}`, url: encodeURI(`https://summonerswar.spokland.com${path}`), from: 'spokland', published: from.slice(0, 10),
      title: FRENCH.reduce((t, [pattern, fr]) => t.replace(pattern, fr), title), start: read(from), ends: [{ kind: 'missions', ...read(to) }],
    };
  })
  .filter((e) => { const end = Date.parse(e.ends[0].at ?? e.ends[0].server ?? e.ends[0].day); return end > now - 2 * DAY && end < now + 365 * DAY; });

const sameDates = (a, b) => JSON.stringify([a.start, a.ends[0]]) === JSON.stringify([b.start, b.ends[0]]);

const get = async (url, init) => {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  if (!res.ok || res.redirected) throw new Error(`${url} a répondu ${res.status}`);
  await new Promise((done) => setTimeout(done, 1000));
  return res.text();
};

const main = async () => {
  const now = Date.now();
  const before = JSON.parse(await readFile(OUT, 'utf8').catch(() => 'null'));
  const notices = [];
  for (let page = 1; page <= PAGES; page++) {
    const body = new URLSearchParams({ listType: 'news', category: 'event', lang: 'fr', continent: 'Ameria', page: String(page) });
    notices.push(...readList(await get(`${SITE}/loadList`, { method: 'POST', body })));
  }
  if (!notices.length) throw new Error('Aucune annonce reçue. Fichier conservé.');
  const events = [];
  const unread = [];
  for (const { id, title, published } of notices.filter((n) => now - Date.parse(n.published) < 120 * DAY)) {
    const url = `${SITE}/list/${id}`;
    const dates = readNotice(toLines(await get(url)), published);
    if (!dates) unread.push({ title, url, published });
    // Deux jours de marge : l'écran décide, à l'heure près, de ce qui est passé.
    else if (dates.ends.some((e) => Date.parse(e.at ?? e.server) > now - 2 * DAY)) events.push({ id, url, from: 'com2us', published, title, ...dates });
  }
  let missing = false;
  try {
    const extra = readSpokland(await get(SPOKLAND), now);
    events.push(...extra.filter((e) => !events.some((o) => sameDates(o, e))));
  } catch (error) {
    missing = true;
    console.warn(`Spokland : ${error.message}. Ses anciens événements sont gardés.`);
    events.push(...(before?.events ?? []).filter((e) => e.from === 'spokland'));
  }
  const next = { events, unread: unread.filter((u) => now - Date.parse(u.published) < 30 * DAY), ...(missing && { missing }) };
  const { checkedAt, ...old } = before ?? {};
  // Rien de neuf : on réécrit tout de même la date de contrôle tous les trois jours, pour que l'écran sache que le relevé marche.
  if (JSON.stringify(old) === JSON.stringify(next) && now - Date.parse(checkedAt) < 3 * DAY) return console.log('Rien de nouveau.');
  await writeFile(OUT, `${JSON.stringify({ checkedAt: new Date(now).toISOString(), ...next }, null, 1)}\n`);
  console.log(`${events.length} événements, ${next.unread.length} annonces sans date lisible.`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
