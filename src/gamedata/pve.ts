import { CAIROS } from './cairos';
import type { Content } from './content';
import { INFERATH } from './inferath';
import type { Member, Source, Team } from './teams';

const [ENERGY, GUARD, SWIFT, BLADE, RAGE, FOCUS, FATAL, DESPAIR, VIOLENT, WILL, REVENGE, DETERMINATION, ENHANCE] = [1, 2, 3, 4, 5, 6, 8, 10, 13, 15, 17, 20, 21];
const mobi = (page: string, date: string): Source => ({ label: 'mobi.gg', url: `https://mobi.gg/en/tips/${page}/`, date, confidence: 'guide' });
const starters = (page: string, date: string): Source => ({ label: 'SWStarters', url: `https://swstarters.com/guides/${page}/`, date, confidence: 'guide' });

const eirgar: Member = { name: 'Eirgar', element: 'Dark', master: 23015, goal: 'speed', sets: [SWIFT, BLADE], spd: 180 };
const tank: Member = { name: 'Homunculus(Support)', element: 'Dark', master: 1000215, goal: 'tank', sets: [VIOLENT, FOCUS] };
const sabrina: Member = { name: 'Sabrina', element: 'Water', master: 22011, goal: 'damage', sets: [FATAL, BLADE] };
const talia: Member = { name: 'Talia', element: 'Water', master: 21911, goal: 'damage', sets: [VIOLENT, BLADE] };
const kro: Member = { name: 'Kro', element: 'Dark', master: 11035, goal: 'damage', sets: [RAGE, BLADE], second: true };
const raoq: Member = { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', sets: [VIOLENT, BLADE], second: true };
const sigmarus: Member = { name: 'Sigmarus', element: 'Water', master: 14511, goal: 'damage', sets: [FATAL, BLADE] };

const beast = (id: string, name: string, icon: string, played: Content['played'], page: string, date: string, note: string, members: Member[]): Content => ({
  id, name, icon, group: 'Rift des mondes', size: 6, played, missing: 'Les monstres sont ceux nommés par le guide. Il ne donne ni placement, ni temps, ni réussite.',
  teams: [{ id: `${id}-guide`, title: 'Équipe du guide', note, source: mobi(page, date), members }],
});

const T: Record<string, Member> = {
  tyron: { name: 'Tyron', element: 'Water', master: 11811, goal: 'speed', sets: [SWIFT, WILL] },
  veromos: { name: 'Veromos', element: 'Dark', master: 19215, goal: 'speed', sets: [VIOLENT, WILL] },
  ganymede: { name: 'Ganymede', element: 'Wind', master: 21113, goal: 'speed', sets: [VIOLENT, WILL] },
  lavender: { name: 'Lavender', element: 'Dark', master: 27015, goal: 'damage', sets: [RAGE, BLADE] },
  homunculus: { name: 'Homunculus(Support)', element: 'Dark', master: 1000215, goal: 'speed', sets: [SWIFT, WILL] },
  wood: { name: 'Old Wood', element: 'Water', master: 35011, goal: 'speed', sets: [SWIFT, WILL] },
  aaliyah: { name: 'Aaliyah', element: 'Water', master: 25611, goal: 'speed', sets: [SWIFT, WILL] },
  bolverk: { name: 'Bolverk', element: 'Water', master: 22611, goal: 'tank', sets: [VIOLENT, WILL] },
  yeonhwa: { name: 'Yeonhwa', element: 'Wind', master: 23913, goal: 'tank', sets: [DETERMINATION, ENHANCE] },
  dongbaek: { name: 'Dongbaek', element: 'Light', master: 23914, goal: 'tank', sets: [DETERMINATION, ENHANCE] },
  gideon: { name: 'Gideon', element: 'Water', master: 32311, goal: 'tank', sets: [GUARD, WILL] },
  amelia: { name: 'Amelia', element: 'Water', master: 21511, goal: 'tank', sets: [VIOLENT, WILL] },
  tarnisha: { name: 'Tarnisha', element: 'Fire', master: 29812, goal: 'speed' },
  tetra: { name: 'Tetra', element: 'Water', master: 19611, goal: 'speed' },
};
const hell = (id: string, title: string, note: string, members: string[]): Team => ({ id, title, leader: 0, note, source: starters('summoners-war-toa-hell-guide', '2026-12-27'), members: members.map((m) => T[m]!) });

/** Relevé à la main le 2026-12-29, comme les équipes de Cairos. */
export const OTHERS: Content[] = [
  {
    id: 'toa', name: 'Tribunal d’ascension', icon: '', group: 'Tribunal d’ascension', size: 5, missing: 'Aucune équipe unique ne garantit les 100 étages. Garde le contrôle du boss en continu.',
    teams: [{
      id: 'toa-hard', title: 'Normal et difficile', leader: 0, success: 'tous les étages, dit l’auteur', source: starters('summoners-war-toa-guide', '2026-12'),
      note: 'Spectra doit jouer avant Tyron.',
      members: [
        { name: 'Tyron', element: 'Water', master: 11811, goal: 'speed', sets: [DESPAIR], acc: 60 },
        { name: 'Loren', element: 'Light', master: 19314, goal: 'speed', sets: [VIOLENT] },
        { name: 'Fran', element: 'Light', master: 19114, goal: 'speed', sets: [SWIFT] },
        { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage', sets: [VIOLENT], cr: 100 },
        { name: 'Spectra', element: 'Fire', master: 11532, goal: 'speed', sets: [SWIFT], acc: 45, second: true },
      ],
    }],
  },
  {
    id: 'toa-hell', name: 'Tribunal d’ascension, Hell', icon: '', group: 'Tribunal d’ascension', size: 5, missing: 'Rotation valable jusqu’au 15 janvier 2027. L’étage 5 dépend en partie de la chance, d’après l’auteur : zéro échec impossible à promettre.',
    teams: [
      hell('hell-1', 'Étages 1 à 3', 'Étage 3 : joue à la main, le boss bloque les bonus.', ['tyron', 'veromos', 'ganymede', 'lavender', 'homunculus']),
      hell('hell-4', 'Étages 4, 8, 9 et 10', 'Étage 4 : Will sur tous, le boss joue tôt.', ['wood', 'aaliyah', 'bolverk', 'yeonhwa', 'dongbaek']),
      hell('hell-5', 'Étages 5 et 6', 'Étage 5 : prévois plusieurs essais.', ['gideon', 'aaliyah', 'amelia', 'bolverk', 'dongbaek']),
      hell('hell-7', 'Étage 7', 'Il faut jouer avant Morris.', ['tarnisha', 'tetra', 'ganymede', 'lavender', 'homunculus']),
    ],
  },
  beast('ice', 'Bête de glace', 'rift_water', [[8, 1001]], 'ice-beast-summoners-war', '2026-11-16', 'Au moins 1 500 d’ATQ à l’arrière.', [eirgar, tank, sabrina, talia, kro, sigmarus]),
  beast('fire', 'Bête de feu', 'rift_fire', [[8, 2001]], 'bete-enflammee-summoners-war', '2026-11-16', 'Au moins 180 de VIT, ou une hausse de barre d’attaque.', [eirgar, tank, kro, sabrina, talia, sigmarus]),
  beast('wind', 'Bête de vent', 'rift_wind', [[8, 3001]], 'wind-beast-summoners-war', '2026-11-16', 'Au moins 1 500 d’ATQ.', [
    eirgar, kro, raoq, { name: 'Baleygr', element: 'Fire', master: 22612, goal: 'damage', sets: [RAGE, WILL] },
    { name: 'Homunculus(Attack)', element: 'Fire', master: 1000112, goal: 'damage', sets: [FATAL, BLADE] }, tank,
  ]),
  beast('light', 'Bête de lumière', 'rift_light', [[8, 4001]], 'light-beast-summoners-war', '2026-11-16', 'Environ 180 de VIT et 25 000 PV.', [eirgar, tank, sigmarus, kro, sabrina, talia]),
  beast('dark', 'Bête des ténèbres', 'rift_dark', [[8, 5001]], 'dark-beast-summoners-war', '2026-07-28', 'Au moins 180 de VIT et 1 500 d’ATQ, avec des attaques à plusieurs coups.', [
    eirgar, { name: 'Colleen', element: 'Fire', master: 12112, goal: 'tank', sets: [VIOLENT] }, sabrina, talia, raoq, kro,
  ]),
  {
    id: 'raid', name: 'Raid des mondes, niveau 5', icon: 'rift_raid', group: 'Rift des mondes', size: 6, missing: 'Équipe de 2020, page revue en novembre 2026. Le guide ne donne ni temps ni réussite.',
    teams: [{
      id: 'raid-5', title: 'Équipe du guide', source: mobi('raid-guide-summoners-war', '2026-11-16'),
      note: 'Devant : Xiong Fei et Dias, 30 000 PV et 1 800 DEF chacun. Derrière : 18 000 PV et 900 DEF.',
      members: [
        { name: 'Xiong Fei', element: 'Fire', master: 21212, goal: 'tank', sets: [VIOLENT, GUARD] },
        { name: 'Dias', element: 'Dark', master: 16215, goal: 'tank', sets: [REVENGE, GUARD, ENERGY] },
        { name: 'Chasun', element: 'Wind', master: 18313, goal: 'speed', sets: [VIOLENT, ENERGY] },
        { name: 'Colleen', element: 'Fire', master: 12112, goal: 'tank', sets: [VIOLENT, REVENGE] },
        { name: 'Hwa', element: 'Fire', master: 15512, goal: 'damage', sets: [SWIFT, BLADE] },
        kro,
      ],
    }],
  },
];

/** Tous les contenus contre le jeu pour lesquels une équipe publiée est connue. */
export const PVE: Content[] = [{ id: 'inferath', name: 'Inferath', icon: '', group: 'Passage des dimensions', size: 4, entry: { notNatural: 4 }, entryText: 'Monstres 4★ de naissance interdits.', played: [[16, 6101]], teams: [INFERATH.team], missing: 'La vidéo ne dit pas sur combien de combats.' }, ...CAIROS, ...OTHERS];
