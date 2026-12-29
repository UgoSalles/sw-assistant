// Relève les dernières notes officielles du jeu sur le flux public de Steam. Le fichier n'est réécrit que s'il y a du nouveau.
import { readFile, writeFile } from 'node:fs/promises';

const OUT = new URL('../public/data/news.json', import.meta.url);
const res = await fetch('https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=2426960&count=20&maxlength=0&feeds=steam_community_announcements');
if (!res.ok) throw new Error(`Steam a répondu ${res.status}`);
const items = (await res.json()).appnews.newsitems.map((n) => ({
  title: n.title,
  url: `https://store.steampowered.com/news/app/2426960/view/${n.gid}`,
  date: new Date(n.date * 1000).toISOString().slice(0, 10),
  // Titre de section des notes de version, repéré sur la 9.4.1.
  balance: /update notice/i.test(n.title) && /Skill Balance Patch/i.test(n.contents),
}));
if (items.length === 0) throw new Error('Aucune note reçue. Fichier conservé.');
const before = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => null);
if (JSON.stringify(before?.items) === JSON.stringify(items)) console.log('Rien de nouveau.');
else {
  await writeFile(OUT, JSON.stringify({ source: 'https://store.steampowered.com/news/app/2426960', fetchedAt: new Date().toISOString().slice(0, 10), items }));
  console.log(`${items.length} notes, dernière : ${items[0].title}.`);
}
