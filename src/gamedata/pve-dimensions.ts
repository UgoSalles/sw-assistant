import type { Content, Entry } from './content';
import { GACHA, V9, VIOLENT, need, official, starters, theria } from './pve-common';
import type { Member, Source, Team } from './teams';

const group = 'Passage des dimensions';
/** Prix par combat : Gachacalculator, décembre 2026. Recharge : note officielle. */
export const ENERGY_RUNES = { text: '5 énergies par combat. Une énergie revient toutes les 15 minutes, 1 000 au plus.', source: GACHA };
const ENERGY_AWAKEN = { text: '2 énergies par combat, environ 57 combats au niveau 5 pour un deuxième éveil.', source: GACHA };
const OLD = 'Équipes de 2025 : plus anciennes que les derniers équilibrages, à essayer d’abord en mode test (gratuit).';
const TEST = { text: 'Le mode test ne coûte pas d’énergie : essaie l’équipe avant.', source: theria('karzhan-remains', '2025-04-06') };

const verdehile: Member = { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage' };
const loren: Member = { name: 'Loren', element: 'Light', master: 19314, goal: 'speed' };
const fran: Member = { name: 'Fran', element: 'Light', master: 19114, goal: 'tank' };
const hwa: Member = { name: 'Hwa', element: 'Fire', master: 15512, goal: 'damage' };
const raoq: Member = { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage' };
const belladeon: Member = { name: 'Belladeon', element: 'Light', master: 11014, goal: 'tank' };
const wind = (name: string, master: number, goal: Member['goal'], second = false): Member => ({ name, element: 'Wind', master, goal, ...(second && { second }) });
const team = (id: string, title: string, source: Source, members: Member[], over: Partial<Team> = {}): Team => ({ id, title, leader: 0, source, members, ...over });

interface Dimension { id: string; name: string; sub: number; entry: Entry; rule: string; runes: string; families: string }
const DIMENSIONS = {
  karzhan: { id: 'karzhan', name: 'Karzhan', sub: 2, entry: { maxNatural: 4 }, rule: 'Monstres de 4★ de naissance au plus.', runes: 'Rage, Blade, Energy, Endure, Nemesis', families: 'Inugami, Griffon et Warbear' },
  ellunia: { id: 'ellunia', name: 'Ellunia', sub: 1, entry: { elements: 'same' }, rule: 'Tous les monstres du même attribut.', runes: 'Despair, Will, Accuracy, Endure, Nemesis', families: 'Fairy, Pixie et High Elemental' },
  lumel: { id: 'lumel', name: 'Lumel', sub: 3, entry: { totalNatural: 15 }, rule: '15★ de naissance au plus pour toute l’équipe.', runes: 'Vampire, Will, Destroy, Guard, Energy', families: 'Werewolf, Martial Cat et Harpu' },
  khalderun: { id: 'khalderun', name: 'Khalderun', sub: 4, entry: { archetypes: true }, rule: 'Un monstre de chaque type : Attaque, Défense, PV, Soutien.', runes: '', families: 'Grim Reaper, Howl, Living Armor et Frankenstein' },
  sacreon: { id: 'sacreon', name: 'Sacreon', sub: 5, entry: { elements: 'different' }, rule: 'Que des attributs différents.', runes: 'Focus, Revenge, Fight et d’autres', families: 'Vagabond et Mystic Witch' },
  inferath: { id: 'inferath', name: 'Inferath', sub: 6, entry: { notNatural: 4 }, rule: 'Monstres 4★ de naissance interdits.', runes: '', families: 'Hellhound et Inferno' },
} satisfies Record<string, Dimension>;

const NO_TEAM = 'Aucune équipe publiée trouvée : l’appli en construit une, à essayer en mode test.';
const guardian = (d: Dimension, over: Partial<Content> = {}): Content => ({
  id: `guardian-${d.id}`, name: `${d.name}, runes`, icon: '', group, size: 4, entry: d.entry, entryText: d.rule, rhythm: ENERGY_RUNES,
  tips: [...(d.runes ? [{ text: `Runes anciennes : ${d.runes}.`, source: GACHA }] : []), TEST],
  wants: { 'Baisse de DEF': 3, Soin: 2.5, 'Barre ou VIT': 2, Contrôle: 1, Protection: 1 },
  played: [[16, d.sub * 1000 + 101]], missing: NO_TEAM, teams: [], ...over,
});
const remains = (d: Dimension, over: Partial<Content> = {}): Content => ({
  id: `remains-${d.id}`, name: `Vestiges, ${d.name}`, icon: '', group, size: 3, entry: d.entry,
  entryText: `${d.rule} Trois monstres ici, la quatrième place est pour celui à éveiller : il compte aussi dans la règle.`, rhythm: ENERGY_AWAKEN,
  tips: [{ text: `Deuxième éveil des familles ${d.families}.`, source: GACHA }, { text: 'Monte toutes les compétences du monstre à éveiller : c’est obligatoire.', source: GACHA }, TEST],
  wants: { 'Baisse de DEF': 3, Soin: 2.5, 'Barre ou VIT': 2, Contrôle: 1, Protection: 1 },
  missing: NO_TEAM, teams: [], ...over,
});

const D = DIMENSIONS;
const ELLUNIA = { label: 'SWMasters', url: 'https://www.swmasters.com/blog/ellunia-level-5-guide', date: '2025-10-20', confidence: 'guide' } as const;
const LUMEL = theria('lumel-remains', '2025-04-07');
const HITS = { text: 'Le gardien va plus vite à chaque coup reçu : peu de coups, mais forts.', source: LUMEL };

/** Inferath, donjon des runes, est dans « pve.ts ». Relevé à la main le 2026-12-29. */
export const PASSAGE: Content[] = [
  guardian(D.karzhan),
  guardian(D.ellunia, {
    missing: `${OLD} Ni temps ni réussite publiés.`,
    tips: [
      { text: 'Le boss est Eau : équipe Vent. Prends une baisse de DEF sûre et un soin.', source: ELLUNIA },
      { text: 'Vise la tour de gauche, puis le boss, puis la tour de droite.', source: ELLUNIA },
      { text: `Runes anciennes : ${D.ellunia.runes}.`, source: GACHA },
    ],
    teams: [
      team('ellunia-lagmaron', 'Équipe Lagmaron', ELLUNIA, [wind('Lagmaron', 14613, 'damage'), wind('Louise', 21813, 'speed'), wind('Feng Yan', 21213, 'defense'), wind('Ritesh', 17413, 'tank')]),
      team('ellunia-dominic', 'Équipe Dominic', ELLUNIA, [wind('Dominic', 25713, 'damage'), wind('Yen', 15513, 'damage'), wind('Riley', 25613, 'tank'), wind('Feng Yan', 21213, 'defense')]),
      team('ellunia-ramahan', 'Équipe Ramahan, plus accessible', ELLUNIA, [wind('Ramahan', 11033, 'tank', true), wind('Naomi', 15033, 'damage', true), wind('Riley', 25613, 'tank'), wind('Roid', 15233, 'tank', true)]),
    ],
  }),
  guardian(D.lumel, {
    missing: OLD,
    tips: [
      { text: 'Le boss est Feu. Tue d’abord ses alliés dangereux : Garoche, puis Naomi.', source: LUMEL },
      { text: 'L’immunité est très utile, surtout en phase 2.', source: LUMEL },
      HITS,
      { text: `Runes anciennes : ${D.lumel.runes}.`, source: GACHA },
    ],
    teams: [
      team('lumel-susano', 'Équipe Susano', LUMEL, [
        { name: 'Susano', element: 'Water', master: 13511, goal: 'damage' },
        { name: 'Vigor', element: 'Water', master: 14031, goal: 'tank', second: true },
        { name: 'Darion', element: 'Light', master: 15214, goal: 'tank' },
        { ...fran, sets: [VIOLENT] },
      ], { success: 'environ 90 %, même avec des runes moyennes' }),
      team('lumel-theomars', 'Équipe Theomars', LUMEL, [
        { ...fran, sets: [VIOLENT] }, { name: 'Vigor', element: 'Water', master: 14031, goal: 'tank', second: true }, belladeon,
        { name: 'Theomars', element: 'Water', master: 19211, goal: 'damage' },
      ]),
    ],
  }),
  guardian(D.khalderun),
  guardian(D.sacreon),
  remains(D.karzhan, {
    missing: 'Aucun nombre de combats publié : fiabilité à vérifier en mode test.',
    teams: [
      team('karzhan-hwa', 'Verdehile, Fran, Hwa : vise le boss', GACHA, [verdehile, fran, hwa]),
      team('karzhan-loren', 'Verdehile, Belladeon, Loren : la plus facile, plus lente', GACHA, [verdehile, belladeon, loren], { note: 'Vise le cristal de gauche, puis le boss.' }),
      team('karzhan-delphoi', 'Verdehile, Hwa, Delphoi : en automatique', GACHA, [verdehile, hwa, { name: 'Delphoi', element: 'Wind', master: 11613, goal: 'speed' }]),
      team('karzhan-raoq', 'Verdehile, Raoq, Fran', starters('summoners-war-toa-guide'), [verdehile, { ...raoq, second: true }, fran], { note: 'Donnée par le guide pour éveiller Spectra.' }),
      team('karzhan-loren-fran', 'Verdehile, Loren, Fran', starters('summoners-war-toa-guide'), [verdehile, loren, fran], { note: 'Donnée par le guide pour éveiller Spectra.' }),
      team('karzhan-emma', 'Verdehile, Hwa, Emma', theria('karzhan-remains', '2025-04-06'), [verdehile, hwa, { name: 'Emma', element: 'Water', master: 20111, goal: 'tank' }], {
        time: 'environ 2 min 30', seconds: 150, success: '100 %, sans nombre de combats', note: 'Temps donné avec Belladeon à la quatrième place.',
      }),
    ],
  }),
  remains(D.ellunia, {
    tips: [
      { text: 'High Elemental : bloque ses soins et baisse sa DEF.', source: ELLUNIA },
      { text: `Deuxième éveil des familles ${D.ellunia.families}.`, source: GACHA },
      TEST,
    ],
  }),
  remains(D.lumel, {
    missing: `${OLD} L’équipe peut rater sur les vagues, d’après le site.`,
    teams: [team('lumel-werewolf', 'Fran, Loren, Hwa : pour un Werewolf', LUMEL, [
      { ...fran, sets: [VIOLENT] }, { ...loren, needs: [need('spd', 229, 'pour baisser la barre du boss avant qu’il joue')] }, hwa,
    ])],
  }),
  remains(D.khalderun),
  remains(D.sacreon),
  remains(D.inferath),
];

const RAID = official('en/skyarena/news/list/4419', '2023-08-31');
const TEMPLE = official('en/skyarena/news/list/6113', '2025-11-12');

export const THREE_DECKS: Content[] = [
  {
    id: 'dimension-raid', name: 'Raid dimensionnel', icon: '', group, size: 5, decks: 3, teams: [],
    entryText: 'Trois phases, 5 monstres chacune, jamais deux fois le même. Règle de la dimension en phase 1, autres règles en phases 2 et 3 : lis-les en bas de l’écran.',
    rhythm: { text: '4 énergies par combat. Le boss change de dimension chaque semaine.', source: V9 },
    tips: [
      { text: 'Phase 2 : mets ton équipe la plus rapide. Plus tu tues vite, plus le boss est faible en phase 3.', source: RAID },
      { text: 'Phase 3 : prends des monstres qui ignorent la réduction de dégâts, contre le bouclier du boss.', source: RAID },
    ],
    wants: { 'Baisse de DEF': 3, Soin: 2.5, 'Barre ou VIT': 2.5, Contrôle: 1, Protection: 1 },
    missing: 'Aucune équipe publiée trouvée. L’appli ne vérifie pas les règles d’entrée des phases.',
  },
  {
    id: 'temple', name: 'Temple du Chaos', icon: '', group: 'Temple du Chaos', size: 5, decks: 3, teams: [],
    entryText: 'Trois équipes de 5, sans monstre, rune ni artéfact en commun.',
    rhythm: { text: 'Une semaine par mois, dès le premier dimanche. Prochaine ouverture : du 3 au 10 janvier 2027, heure du serveur.', source: official('en/skyarena/news/list/6407', '2026-01-30') },
    tips: [
      { text: '3 essais le premier jour, puis 1 par jour.', source: TEMPLE },
      { text: 'Chaque équipe a 50 tours au plus, puis la suivante prend le relais. Le but est le score.', source: TEMPLE },
      { text: 'L’attribut du boss change chaque mois. Celui de janvier 2027 n’est pas encore annoncé.', source: TEMPLE },
    ],
    wants: { 'Baisse de DEF': 3, Soin: 2.5, 'Barre ou VIT': 2, Protection: 1.5 },
    missing: 'Aucune équipe lisible trouvée : les résumés de vidéos ont des noms de monstres illisibles.',
  },
];
