import type { Content } from './content';
import type { Source } from './teams';

const [ENERGY, SWIFT, BLADE, RAGE, FOCUS, FATAL, VAMPIRE, VIOLENT, WILL, FIGHT] = [1, 3, 4, 5, 6, 8, 11, 13, 15, 19];
const TRIPLE_FIGHT = [FIGHT, FIGHT, FIGHT];
const starters = (page: string, date: string): Source => ({ label: 'SWStarters', url: `https://swstarters.com/guides/${page}/`, date, confidence: 'guide' });
const mobi = (page: string, date: string): Source => ({ label: 'mobi.gg', url: `https://mobi.gg/en/tips/${page}/`, date, confidence: 'guide' });

/** Relevé à la main le 2026-12-29. Étages Abysses difficiles : pas d'ami, pas de monstre en double. */
export const CHECKED_AT = '2026-12-29';
export const CAIROS: Content[] = [
  {
    id: 'giants', name: 'Géants', icon: 'giant_water', group: 'Donjon de Cairos', size: 5,
    teams: [
      {
        id: 'giants-safe', title: 'Équipe sûre', leader: 0, time: '1 min 31 en moyenne', seconds: 91, success: '30 sur 30', wins: [30, 30], source: starters('summoners-war-giants-dragons-team', '2026-12-29'),
        members: [
          { name: 'Teshar', element: 'Wind', master: 14513, goal: 'damage', sets: [RAGE, BLADE] },
          { name: 'Veromos', element: 'Dark', master: 19215, goal: 'speed', sets: [VIOLENT, FOCUS] },
          { name: 'Loren', element: 'Light', master: 19314, goal: 'speed', sets: [VIOLENT, FOCUS] },
          { name: 'Fran', element: 'Light', master: 19114, goal: 'tank', sets: [VIOLENT, ENERGY] },
          { name: 'Himmel', also: 'Kiel', element: 'Water', master: 35611, goal: 'damage', sets: [RAGE, BLADE] },
        ],
      },
      {
        id: 'giants-speed', title: 'Équipe rapide', ordered: true, leader: 0, time: '24 s en moyenne', seconds: 24, success: '30 sur 30', wins: [30, 30], source: starters('summoners-war-speed-giants-guide', '2026-12-29'),
        members: [
          { name: 'Frodo', also: 'Silver Tail', element: 'Water', master: 34311, goal: 'damage', sets: TRIPLE_FIGHT, dungeonSpd: 186, acc: 37 },
          { name: 'Julie', element: 'Water', master: 13911, goal: 'damage', sets: [FATAL, BLADE], dungeonSpd: 174 },
          { name: 'Prilea', element: 'Wind', master: 10513, goal: 'damage', sets: TRIPLE_FIGHT, dungeonSpd: 173, acc: 39 },
          { name: 'Luna', element: 'Dark', master: 13915, goal: 'damage', sets: [RAGE, BLADE], dungeonSpd: 172 },
          { name: 'Himmel', also: 'Kiel', element: 'Water', master: 35611, goal: 'damage', sets: [RAGE, FIGHT], dungeonSpd: 169 },
        ],
      },
    ],
  },
  {
    id: 'dragons', name: 'Dragons', icon: 'dragon_fire', group: 'Donjon de Cairos', size: 5,
    teams: [
      {
        id: 'dragons-safe', title: 'Équipe sûre', leader: 0, time: '1 min 49 en moyenne', seconds: 109, success: '30 sur 30', wins: [30, 30], source: starters('summoners-war-giants-dragons-team', '2026-12-29'),
        members: [
          { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage', sets: [VIOLENT, BLADE] },
          { name: 'Loren', element: 'Light', master: 19314, goal: 'speed', sets: [VIOLENT, FOCUS] },
          { name: 'Spectra', element: 'Fire', master: 11532, goal: 'speed', sets: [SWIFT, BLADE] },
          { name: 'Veromos', element: 'Dark', master: 19215, goal: 'speed', sets: [VIOLENT, FOCUS] },
          { name: 'Himmel', also: 'Kiel', element: 'Water', master: 35611, goal: 'damage', sets: [RAGE, BLADE] },
        ],
      },
      {
        id: 'dragons-easy-speed', title: 'Rapide, facile à runer', ordered: true, leader: 1, time: '53 s en moyenne sur 10 combats', seconds: 53, source: starters('summoners-war-speed-dragons-guide', '2026-12'),
        members: [
          { name: 'Loren', element: 'Light', master: 19314, goal: 'speed', sets: [SWIFT], dungeonSpd: 247, acc: 75 },
          { name: 'Kyle', element: 'Water', master: 24811, goal: 'damage', sets: [RAGE, BLADE], dungeonSpd: 204 },
          { name: 'Teon', element: 'Light', master: 10914, goal: 'damage', sets: [FIGHT, FIGHT], dungeonSpd: 204, acc: 35 },
          { name: 'Konamiya', element: 'Water', master: 10911, goal: 'damage', sets: [FIGHT, FIGHT], dungeonSpd: 182, acc: 20 },
          { name: 'Himmel', also: 'Kiel', element: 'Water', master: 35611, goal: 'damage', sets: [RAGE, FIGHT], dungeonSpd: 153 },
        ],
      },
      {
        id: 'dragons-speed', title: 'La plus rapide', ordered: true, leader: 1, time: '21 s en moyenne sur 10 combats', seconds: 21, source: starters('summoners-war-speed-dragons-guide', '2026-12'),
        members: [
          { name: 'Julie', element: 'Water', master: 13911, goal: 'damage', sets: [RAGE], dungeonSpd: 192 },
          { name: 'Shaina', element: 'Fire', master: 21912, goal: 'damage', sets: [FIGHT, FIGHT], dungeonSpd: 183 },
          { name: 'Luna', element: 'Dark', master: 13915, goal: 'damage', sets: [RAGE], dungeonSpd: 183 },
          { name: 'Himmel', also: 'Kiel', element: 'Water', master: 35611, goal: 'damage', sets: [RAGE, FIGHT], dungeonSpd: 183 },
          { name: 'Liam', element: 'Water', master: 25711, goal: 'damage', sets: [FIGHT, FIGHT], dungeonSpd: 175 },
        ],
      },
    ],
  },
  {
    id: 'necropolis', name: 'Nécropole', icon: 'lich_wind', group: 'Donjon de Cairos', size: 5,
    teams: [
      {
        id: 'necro-abigail', title: 'Équipe Abigail', ordered: true, leader: 0, success: '29 sur 30', wins: [29, 30], source: starters('summoners-war-first-necro-team-guide', '2026-12-29'),
        members: [
          { name: 'Abigail', element: 'Water', master: 22911, goal: 'speed', sets: [VIOLENT], acc: 45 },
          { name: 'Seren', element: 'Dark', master: 12135, goal: 'speed', sets: [VIOLENT], acc: 45, second: true },
          { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', sets: [FATAL, BLADE], bonusSpd: 45, cr: 80, second: true },
          { name: 'Astar', element: 'Fire', master: 19812, goal: 'damage', sets: [VAMPIRE, BLADE], bonusSpd: 42, cr: 80 },
          { name: 'Shamann', element: 'Light', master: 11534, goal: 'damage', sets: [FATAL], bonusSpd: 41, cr: 85, second: true },
        ],
      },
    ],
  },
  {
    id: 'punisher', name: 'Crypte du punisseur', icon: 'ancient_punisher', group: 'Donjon de Cairos', size: 5,
    teams: [
      {
        id: 'punisher-first', title: 'Première équipe', leader: 4, note: 'Lente, d’après l’auteur.', source: starters('summoners-war-punishers-crypt-guide', '2026-12-24'),
        members: [
          { name: 'Nickel', element: 'Water', master: 16531, goal: 'speed', sets: [SWIFT], second: true },
          { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', sets: [FATAL, BLADE], second: true },
          { name: 'Seren', element: 'Dark', master: 12135, goal: 'speed', sets: [VIOLENT], acc: 45, second: true },
          { name: 'Tarq', element: 'Water', master: 10631, goal: 'damage', sets: [RAGE, BLADE], second: true },
          { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage', sets: [VIOLENT, BLADE], cr: 100 },
        ],
      },
      {
        id: 'punisher-40', title: 'Moins de 40 s', ordered: true, leader: 4, time: 'moins de 40 s en moyenne', source: starters('summoners-war-punishers-crypt-guide', '2026-12-24'),
        members: [
          { name: 'Tarq', element: 'Water', master: 10631, goal: 'damage', second: true },
          { name: 'Icaru', element: 'Water', master: 11031, goal: 'damage', second: true },
          { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', second: true },
          { name: 'Kro', element: 'Dark', master: 11035, goal: 'damage', sets: [WILL], second: true },
          { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage' },
        ],
      },
      {
        id: 'punisher-25', title: 'Équipe rapide', ordered: true, leader: 4, time: '24 à 26 s en moyenne', note: 'Compétences au maximum. Vitesse de combat : Julie plus de 175, les autres plus de 170.', source: starters('summoners-war-punishers-crypt-guide', '2026-12-24'),
        members: [
          { name: 'Julie', element: 'Water', master: 13911, goal: 'damage', sets: [FATAL, BLADE], dungeonSpd: 176, cr: 76 },
          { name: 'Shaina', element: 'Fire', master: 21912, goal: 'damage', sets: [WILL, RAGE], dungeonSpd: 171, cr: 76, acc: 14 },
          { name: 'Icaru', element: 'Water', master: 11031, goal: 'damage', sets: [WILL, FIGHT], dungeonSpd: 171, second: true },
          { name: 'Sabrina', element: 'Water', master: 22011, goal: 'damage', sets: [WILL, RAGE], dungeonSpd: 171, cr: 76, acc: 14 },
          { name: 'Talia', element: 'Water', master: 21911, goal: 'damage', sets: [WILL, RAGE], dungeonSpd: 171, cr: 76 },
        ],
      },
    ],
  },
  {
    id: 'spiritual', name: 'Royaume spirituel', icon: 'spiritual_realm', group: 'Donjon de Cairos', size: 5, missing: 'Aucun temps ni taux de réussite publié pour ces équipes.',
    teams: [
      {
        id: 'spiritual-farm', title: 'Équipe accessible', source: mobi('summoners-war-sr12-team', '2026-09-28'),
        members: [
          { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage', sets: [RAGE, BLADE] },
          { name: 'Xiong Fei', element: 'Fire', master: 21212, goal: 'damage' },
          { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', sets: [FATAL, BLADE], second: true },
          { name: 'Kahli', element: 'Fire', master: 12032, goal: 'damage', sets: [RAGE, BLADE] },
          { name: 'Sieq', element: 'Fire', master: 10632, goal: 'damage', sets: [VIOLENT, BLADE] },
        ],
      },
      {
        id: 'spiritual-speed', title: 'Équipe rapide', ordered: true, note: 'Vitesse demandée : 145 à 165 pour tous.', source: mobi('summoners-war-sr12-team', '2026-09-28'),
        members: [
          { name: 'Sieq', element: 'Fire', master: 10632, goal: 'damage', sets: [VIOLENT, BLADE], spd: 145 },
          { name: 'Shaina', element: 'Fire', master: 21912, goal: 'damage', sets: [RAGE, BLADE], spd: 145 },
          { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', sets: [FATAL, BLADE], spd: 145, second: true },
          { name: 'Astar', element: 'Fire', master: 19812, goal: 'damage', sets: [RAGE, BLADE], spd: 145 },
          { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage', sets: [RAGE, BLADE], spd: 145 },
        ],
      },
    ],
  },
  {
    id: 'steel', name: 'Forteresse d’acier', icon: 'ancient_tormentor', group: 'Donjon de Cairos', size: 5, missing: 'Aucun temps ni taux de réussite publié pour ces équipes.',
    teams: [
      {
        id: 'steel-farm', title: 'Équipe accessible', source: mobi('summoners-war-sf12-team', '2026-07-28'),
        members: [
          { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage', sets: [RAGE, FIGHT] },
          { name: 'Loren', element: 'Light', master: 19314, goal: 'speed', sets: [FIGHT, WILL] },
          { name: 'Silia', element: 'Wind', master: 15933, goal: 'damage', sets: [FIGHT] },
          { name: 'Naomi', element: 'Wind', master: 15033, goal: 'damage' },
          { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', sets: [RAGE, FIGHT] },
        ],
      },
      {
        id: 'steel-speed', title: 'Équipe rapide', ordered: true, note: 'Vitesse demandée : 145 à 180 pour tous.', source: mobi('summoners-war-sf12-team', '2026-07-28'),
        members: [
          { name: 'Zinc', element: 'Dark', master: 16535, goal: 'tank', sets: [WILL, FIGHT], spd: 145 },
          { name: 'Gina', element: 'Dark', master: 15935, goal: 'damage', sets: [FIGHT, WILL], spd: 145 },
          { name: 'Loren', element: 'Light', master: 19314, goal: 'speed', sets: [FIGHT, WILL], spd: 145 },
          { name: 'Bernadotte', element: 'Fire', master: 24612, goal: 'damage', sets: [FATAL, FIGHT], spd: 145 },
          { name: 'Brandia', element: 'Fire', master: 18912, goal: 'damage', sets: [RAGE, FIGHT], spd: 145 },
        ],
      },
    ],
  },
];
