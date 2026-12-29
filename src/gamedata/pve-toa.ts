import type { Content } from './content';
import { BLADE, DESPAIR, DETERMINATION, ENERGY, ENHANCE, GUARD, RAGE, SWIFT, VIOLENT, WILL, crit, need, official, starters, swap } from './pve-common';
import type { Element } from './monsters';
import type { Member, Team } from './teams';

const GUIDE = starters('summoners-war-toa-guide');
const HELL = starters('summoners-war-toa-hell-guide');
const group = 'Tribunal d’ascension';

const hard: Team = {
  id: 'toa-hard', title: 'Équipe du guide', leader: 0, success: 'tous les étages, dit l’auteur', source: GUIDE,
  note: 'Étages 67 et 87 : Garo avec de la vitesse à la place de Loren.',
  members: [
    { name: 'Tyron', element: 'Water', master: 11811, goal: 'speed', sets: [DESPAIR], needs: [need('acc', 60, 'pour geler et ralentir toute la vague')] },
    { name: 'Loren', element: 'Light', master: 19314, goal: 'speed', sets: [VIOLENT] },
    { name: 'Fran', element: 'Light', master: 19114, goal: 'speed', sets: [SWIFT] },
    { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage', sets: [VIOLENT], needs: [crit(100, 'chaque critique fait avancer la barre de toute l’équipe')] },
    { name: 'Spectra', element: 'Fire', master: 11532, goal: 'speed', sets: [SWIFT], second: true, needs: [need('acc', 45, 'pour baisser la barre des ennemis ; il doit aussi jouer avant Tyron')] },
  ],
};
const instead = (name: string, element: Element, master: number) =>
  swap(hard, 'Spectra', { name, element, master, goal: 'speed' }, `Avec ${name}`, 'Remplaçant cité par le guide, sans runes précises.');

const T = {
  tyron: { name: 'Tyron', element: 'Water', master: 11811, goal: 'speed', sets: [SWIFT, WILL] },
  veromos: { name: 'Veromos', element: 'Dark', master: 19215, goal: 'speed', sets: [VIOLENT, WILL] },
  ganymede: { name: 'Ganymede', element: 'Wind', master: 21113, goal: 'speed', sets: [VIOLENT, WILL] },
  woochi: { name: 'Woochi', element: 'Wind', master: 18413, goal: 'speed', sets: [VIOLENT, WILL] },
  spectra: { name: 'Spectra', element: 'Fire', master: 11532, goal: 'speed', sets: [VIOLENT, WILL] },
  shamann: { name: 'Shamann', element: 'Light', master: 11534, goal: 'speed', sets: [SWIFT, WILL] },
  galleon: { name: 'Galleon', element: 'Water', master: 19411, goal: 'speed', sets: [SWIFT, WILL] },
  jeanne: { name: 'Jeanne', element: 'Light', master: 21814, goal: 'speed', sets: [SWIFT, WILL] },
  lavender: { name: 'Lavender', element: 'Dark', master: 27015, goal: 'damage', sets: [RAGE, BLADE] },
  homunculus: { name: 'Homunculus(Support)', element: 'Dark', master: 1000215, goal: 'speed', sets: [SWIFT, WILL] },
  wood: { name: 'Old Wood', element: 'Water', master: 35011, goal: 'speed', sets: [SWIFT, WILL] },
  eladriel: { name: 'Eladriel', element: 'Wind', master: 17013, goal: 'speed', sets: [SWIFT, WILL] },
  aaliyah: { name: 'Aaliyah', element: 'Water', master: 25611, goal: 'speed', sets: [SWIFT, WILL] },
  bolverk: { name: 'Bolverk', element: 'Water', master: 22611, goal: 'tank', sets: [VIOLENT, WILL] },
  yeonhwa: { name: 'Yeonhwa', element: 'Wind', master: 23913, goal: 'tank', sets: [DETERMINATION, ENHANCE] },
  dongbaek: { name: 'Dongbaek', element: 'Light', master: 23914, goal: 'tank', sets: [DETERMINATION, ENHANCE] },
  dongbaekWill: { name: 'Dongbaek', element: 'Light', master: 23914, goal: 'tank', sets: [ENERGY, WILL] },
  gideon: { name: 'Gideon', element: 'Water', master: 32311, goal: 'tank', sets: [GUARD, WILL] },
  amelia: { name: 'Amelia', element: 'Water', master: 21511, goal: 'tank', sets: [VIOLENT, WILL] },
  fedora: { name: 'Fedora', element: 'Water', master: 16211, goal: 'tank', sets: [VIOLENT, WILL] },
  tarnisha: { name: 'Tarnisha', element: 'Fire', master: 29812, goal: 'speed', sets: [SWIFT, WILL] },
  tetra: { name: 'Tetra', element: 'Water', master: 19611, goal: 'speed', sets: [SWIFT, WILL] },
  tomoe: { name: 'Tomoe', element: 'Fire', master: 25012, goal: 'speed', sets: [SWIFT, WILL] },
  herne: { name: 'Herne', element: 'Water', master: 22111, goal: 'speed', sets: [SWIFT, WILL] },
} satisfies Record<string, Member>;
type Key = keyof typeof T;

const WOOD: Key[] = ['wood', 'aaliyah', 'bolverk', 'yeonhwa', 'dongbaek'];
const GIDEON: Key[] = ['gideon', 'aaliyah', 'amelia', 'bolverk', 'dongbaekWill'];
const TYRON: Key[] = ['tyron', 'veromos', 'ganymede', 'lavender', 'homunculus'];
const TYRON_WOOCHI: Key[] = ['tyron', 'veromos', 'woochi', 'lavender', 'homunculus'];
const ELADRIEL: Key[] = ['eladriel', 'aaliyah', 'bolverk', 'dongbaek', 'yeonhwa'];
const reset = { text: 'Remis à zéro le 15 de chaque mois.', source: GUIDE };

/** Type des présélections du Tribunal dans l'export (vérifié à l'écran par JASWA, octobre 2026). */
const PRESETS = 6;
/** Le Tribunal se gagne en contrôlant les ennemis. */
const CONTROL = { Contrôle: 3.5, 'Barre ou VIT': 3, Soin: 2.5, 'Baisse de DEF': 2, Protection: 1.5 };
/** Un étage de Hell : la première équipe est celle du guide, les autres ses variantes. Le premier monstre est le leader. */
const floor = (n: number, boss: string, tip: string, ...teams: Key[][]): Content => ({
  id: `toa-hell-${n}`, name: `Hell ${n} : ${boss}`, icon: '', group, size: 5,
  entryText: 'Pas d’ami ni de monstre en double.', rhythm: { ...reset, source: HELL }, presets: PRESETS, wants: CONTROL,
  tips: [...(tip ? [{ text: tip, source: HELL }] : []), { text: 'Équipes valables jusqu’au 15 janvier 2027 : les boss changent ensuite.', source: HELL }],
  missing: 'Le guide donne les sets, mais ni vitesses ni taux de réussite.',
  teams: teams.map((keys, i) => ({ id: `hell-${n}-${i + 1}`, title: i ? `Variante avec ${keys.map((k) => T[k].name).find((name) => !teams[0]!.some((k) => T[k].name === name)) ?? T[keys[0]!].name}` : 'Équipe du guide', leader: 0, source: HELL, members: keys.map((k) => T[k]) })),
});

export const TOA: Content[] = [
  {
    id: 'toa', name: 'Normal et difficile', icon: '', group, size: 5, entryText: 'En difficile : pas de monstre en double.', rhythm: reset, presets: PRESETS, wants: CONTROL,
    tips: [
      { text: 'Joue à la main chaque étage de boss la première fois.', source: GUIDE },
      { text: 'Si un ennemi passe toujours, vise-le avec Loren.', source: GUIDE },
    ],
    missing: 'Ces seuils sont des repères, pas des minimums stricts, d’après l’auteur.',
    teams: [hard, instead('Nora', 'Fire', 25612), instead('Amber', 'Water', 26111), instead('Rica', 'Fire', 16112), instead('Verad', 'Water', 14411), instead('Bellenus', 'Fire', 22212), instead('Bloodya', 'Fire', 28612), instead('Cheongpung', 'Wind', 23713)],
  },
  floor(1, 'Seara', '', TYRON, ['tyron', 'veromos', 'spectra', 'galleon', 'homunculus'], TYRON_WOOCHI),
  floor(2, 'Giana', '', TYRON, ['tyron', 'veromos', 'shamann', 'galleon', 'homunculus'], TYRON_WOOCHI),
  floor(3, 'Kiki', 'Joue à la main : le boss bloque les bonus.', TYRON, ['tyron', 'veromos', 'shamann', 'jeanne', 'homunculus'], TYRON_WOOCHI),
  floor(4, 'Nephthys', 'Mets Will sur le plus de monstres possible : le boss joue tôt.', WOOD, ['eladriel', 'amelia', 'fedora', 'bolverk', 'dongbaekWill']),
  floor(5, 'Giou', 'Cet étage dépend aussi de la chance : prévois plusieurs essais. Tue Cadiz, puis Vero. Garde Amelia en forme humaine.', GIDEON, ['wood', 'aaliyah', 'bolverk', 'amelia', 'dongbaek']),
  floor(6, 'Psamathe', 'Tue d’abord les monstres autour du boss.', ['wood', 'aaliyah', 'bolverk', 'yeonhwa', 'gideon'], GIDEON, ELADRIEL),
  floor(7, 'Morris', 'Il faut jouer avant Morris : Tetra d’abord, puis Ganymede.', ['tarnisha', 'tetra', 'ganymede', 'lavender', 'homunculus'], ['tyron', 'tetra', 'ganymede', 'lavender', 'homunculus'], WOOD),
  floor(8, 'Leo', '', WOOD, ELADRIEL, ['tomoe', 'herne', 'veromos', 'lavender', 'homunculus']),
  floor(9, 'Artamiel', '', WOOD, ELADRIEL, ['wood', 'aaliyah', 'bolverk', 'dongbaek', 'veromos']),
  floor(10, 'Ath’taros et Lyrith', '', WOOD, ['veromos', 'aaliyah', 'bolverk', 'dongbaek', 'yeonhwa']),
];

const RULES = official('fr/skyarena/news/list/4956', '2024-05-14');
const BOSSES = official('fr/skyarena/news/list/4947', '2024-05-10');
const tower = (id: string, name: string, element?: Element): Content => ({
  id: `challenge-${id}`, name, icon: '', group: 'Challenge d’ascension', size: 5, teams: [],
  ...(element && { entry: { element } }),
  entryText: element ? 'Un seul attribut, pas de double. S’ouvre après l’étage 100 en difficile.' : 'Tous attributs, pas de double. S’ouvre avec les étages gagnés dans les autres tours.',
  rhythm: { text: 'Jamais remis à zéro, sans énergie : tu peux réessayer autant que tu veux.', source: RULES },
  tips: [
    { text: 'Chaque tour joué par un de tes monstres compte, et leur nombre est limité : il faut aussi des dégâts.', source: BOSSES },
    ...(element
      ? [{ text: 'Boss tous les 10 étages : Lyrith ou Ath’taros, de l’attribut de la tour. Prends un monstre qui retire les effets nocifs.', source: BOSSES }]
      : [{ text: 'Boss tous les 20 étages : Asmodée change d’attribut à chaque attaque. Regarde l’attribut annoncé pour son prochain tour.', source: BOSSES }]),
  ],
  wants: { Contrôle: 3, 'Baisse de DEF': 2.5, Soin: 2, 'Barre ou VIT': 2, Protection: 1 },
  missing: 'Aucune équipe publiée trouvée : l’appli en construit une, sans preuve qu’elle gagne.',
});
export const TOWERS: Content[] = [
  tower('fire', 'Tour du Feu', 'Fire'), tower('water', 'Tour de l’Eau', 'Water'), tower('wind', 'Tour du Vent', 'Wind'),
  tower('light', 'Tour de la Lumière', 'Light'), tower('dark', 'Tour des Ténèbres', 'Dark'), tower('sky', 'Tour céleste'),
];
