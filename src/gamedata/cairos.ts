import type { Content } from './content';
import { BLADE, ENERGY, FATAL, FIGHT, FOCUS, RAGE, SWIFT, VAMPIRE, VIOLENT, WILL, between, crit, mobi, need, starters, swap } from './pve-common';
import type { Member, Team } from './teams';

const TRIPLE_FIGHT = [FIGHT, FIGHT, FIGHT];
const HIMMEL_LAST = 'il finit le combat : chaque coup doit être critique';

/** Relevé à la main le 2026-12-29. Étages Abysses difficiles : pas d'ami, pas de monstre en double. */
export const CHECKED_AT = '2026-12-29';
const GIANTS_SAFE: Team = {
  id: 'giants-safe', title: 'Équipe sûre', leader: 0, time: '1 min 31 en moyenne', seconds: 91, success: '30 sur 30', wins: [30, 30], source: starters('summoners-war-giants-dragons-team', '2026-12-29'),
  members: [
    { name: 'Teshar', element: 'Wind', master: 14513, goal: 'damage', sets: [RAGE, BLADE] },
    { name: 'Veromos', element: 'Dark', master: 19215, goal: 'speed', sets: [VIOLENT, FOCUS] },
    { name: 'Loren', element: 'Light', master: 19314, goal: 'speed', sets: [VIOLENT, FOCUS] },
    { name: 'Fran', element: 'Light', master: 19114, goal: 'tank', sets: [VIOLENT, ENERGY] },
    { name: 'Himmel', also: 'Kiel', element: 'Water', master: 35611, goal: 'damage', sets: [RAGE, BLADE] },
  ],
};
const kro: Member = { name: 'Kro', element: 'Dark', master: 11035, goal: 'damage', sets: [RAGE, BLADE], second: true };
const naomi: Member = { name: 'Naomi', element: 'Wind', master: 15033, goal: 'damage', sets: [RAGE, BLADE] };
const GIANTS_SWAPS: Team[] = [
  swap(GIANTS_SAFE, 'Teshar', { name: 'Sigmarus', element: 'Water', master: 14511, goal: 'damage', sets: [RAGE, BLADE] }, 'Sigmarus à la place de Teshar', 'Remplaçant cité par le guide. Sigmarus devient leader.'),
  swap(GIANTS_SAFE, 'Teshar', kro, 'Kro à la place de Teshar', 'Remplaçant cité par le guide. Veromos devient leader.', 1),
  swap(GIANTS_SAFE, 'Teshar', naomi, 'Naomi à la place de Teshar', 'Remplaçant cité par le guide. Veromos devient leader.', 1),
  swap(GIANTS_SAFE, 'Loren', { name: 'Prilea', element: 'Wind', master: 10513, goal: 'damage', sets: TRIPLE_FIGHT }, 'Prilea à la place de Loren', 'Remplaçant cité par le guide.'),
  swap(GIANTS_SAFE, 'Fran', { name: 'Riley', element: 'Wind', master: 25613, goal: 'tank' }, 'Riley à la place de Fran', 'Remplaçant cité par le guide, sans runes précises.'),
];
const NECRO: Team = {
  id: 'necro-abigail', title: 'Équipe Abigail', ordered: true, leader: 0, success: '29 sur 30', wins: [29, 30], source: starters('summoners-war-first-necro-team-guide', '2026-12-29'),
  members: [
    { name: 'Abigail', element: 'Water', master: 22911, goal: 'speed', sets: [VIOLENT], needs: [need('acc', 45, 'elle ouvre et doit poser ses effets')] },
    { name: 'Seren', element: 'Dark', master: 12135, goal: 'speed', sets: [VIOLENT], needs: [need('acc', 45, 'elle joue en deuxième et pose ses effets')], second: true },
    { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', sets: [FATAL, BLADE], bonusSpd: 45, needs: [crit(80, '80 suffit, 100 est l’idéal')], second: true },
    { name: 'Astar', element: 'Fire', master: 19812, goal: 'damage', sets: [VAMPIRE, BLADE], bonusSpd: 42, needs: [crit(80, 'il se soigne avec ses dégâts')] },
    { name: 'Shamann', element: 'Light', master: 11534, goal: 'damage', sets: [FATAL], bonusSpd: 41, needs: [crit(85, 'prévois aussi environ +10 000 PV')], second: true },
  ],
};
/** Numéros des dernières équipes jouées : ordre des donjons vérifié à l'écran par JASWA (docs/DECK-PRESETS.md, octobre 2026). 1 et 2 : les deux étages Abysses. */
export const CAIROS: Content[] = [
  {
    id: 'giants', played: [[3, 1902], [3, 1901]], name: 'Géants', icon: 'giant_water', group: 'Donjon de Cairos', size: 5,
    tips: [{ text: 'Équipe sûre : donne de la précision à Loren et Veromos. Fatal marche aussi à la place de Rage.', source: starters('summoners-war-giants-dragons-team') }],
    teams: [
      GIANTS_SAFE,
      ...GIANTS_SWAPS,
      {
        id: 'giants-speed', title: 'Équipe rapide', ordered: true, leader: 0, time: '24 s en moyenne', seconds: 24, success: '30 sur 30', wins: [30, 30], source: starters('summoners-war-speed-giants-guide', '2026-12-29'),
        members: [
          { name: 'Frodo', also: 'Silver Tail', element: 'Water', master: 34311, goal: 'damage', sets: TRIPLE_FIGHT, dungeonSpd: 186, needs: [need('acc', 35, 'il ouvre et doit poser la baisse de DEF'), crit()] },
          { name: 'Julie', element: 'Water', master: 13911, goal: 'damage', sets: [FATAL, BLADE], dungeonSpd: 174, needs: [crit(100, 'elle doit tuer les vagues ; le modèle publié a environ 3 300 d’ATQ')] },
          { name: 'Prilea', element: 'Wind', master: 10513, goal: 'damage', sets: TRIPLE_FIGHT, dungeonSpd: 173, needs: [need('acc', 35, 'pour poser ses effets sur le boss'), crit(80)] },
          { name: 'Luna', element: 'Dark', master: 13915, goal: 'damage', sets: [RAGE, BLADE], dungeonSpd: 172, needs: [crit()] },
          { name: 'Himmel', also: 'Kiel', element: 'Water', master: 35611, goal: 'damage', sets: [RAGE, FIGHT], dungeonSpd: 169, needs: [crit(100, HIMMEL_LAST)] },
        ],
      },
    ],
  },
  {
    id: 'dragons', played: [[3, 2002], [3, 2001]], name: 'Dragons', icon: 'dragon_fire', group: 'Donjon de Cairos', size: 5,
    tips: [{ text: 'Équipe sûre : Loren et Spectra jouent d’abord. Monte les compétences de Loren, elle retire les bonus du boss.', source: starters('summoners-war-giants-dragons-team') }],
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
        id: 'dragons-easy-speed', title: 'Rapide, facile à runer', ordered: true, leader: 1, time: '53 s en moyenne sur 10 combats', seconds: 53, source: starters('summoners-war-speed-dragons-guide'),
        members: [
          { name: 'Loren', element: 'Light', master: 19314, goal: 'speed', sets: [SWIFT], dungeonSpd: 247, needs: [need('acc', 75, 'elle ouvre et doit baisser la DEF')] },
          { name: 'Kyle', also: 'Dhalsim', element: 'Water', master: 24811, goal: 'damage', sets: [RAGE, BLADE], dungeonSpd: 204, needs: [crit(100, 'il fait presque tous les dégâts : tes meilleures runes')] },
          { name: 'Teon', element: 'Light', master: 10914, goal: 'damage', sets: [FIGHT, FIGHT], dungeonSpd: 204, needs: [need('acc', 35, 'pour poser ses effets')] },
          { name: 'Konamiya', element: 'Water', master: 10911, goal: 'damage', sets: [FIGHT, FIGHT], dungeonSpd: 182, needs: [need('acc', 20, 'pour poser ses effets')] },
          { name: 'Himmel', also: 'Kiel', element: 'Water', master: 35611, goal: 'damage', sets: [RAGE, FIGHT], dungeonSpd: 153, needs: [crit(100, `lent exprès, ${HIMMEL_LAST}`)] },
        ],
      },
      {
        id: 'dragons-30', title: 'Rapide, sans 5★ de naissance ni Luna', ordered: true, leader: 0, time: '30 s en moyenne', seconds: 30, source: starters('summoners-war-speed-dragons-guide'),
        note: 'De bonnes runes sur presque tous. Un combat raté dépasse 43 s.',
        members: [
          { name: 'Shaina', element: 'Fire', master: 21912, goal: 'damage', sets: [FIGHT, FIGHT], dungeonSpd: 244, needs: [need('acc', 35, 'elle ouvre et doit baisser la DEF')] },
          { name: 'Julie', element: 'Water', master: 13911, goal: 'damage', sets: [RAGE], dungeonSpd: 206, needs: [crit(100, 'elle doit tuer seule le petit cristal')] },
          { name: 'Kyle', also: 'Dhalsim', element: 'Water', master: 24811, goal: 'damage', sets: [BLADE], dungeonSpd: 185, needs: [crit(100, 'il fait presque tous les dégâts : tes meilleures runes')] },
          { name: 'Vermilion Bird Dancer', element: 'Wind', master: 32613, goal: 'speed', sets: [FIGHT], dungeonSpd: 185 },
          { name: 'Himmel', also: 'Kiel', element: 'Water', master: 35611, goal: 'damage', sets: [RAGE, FIGHT], dungeonSpd: 171, needs: [crit(100, HIMMEL_LAST)] },
        ],
      },
      {
        id: 'dragons-speed', title: 'La plus rapide', ordered: true, leader: 1, time: '21 s en moyenne sur 10 combats', seconds: 21, source: starters('summoners-war-speed-dragons-guide'),
        members: [
          { name: 'Julie', element: 'Water', master: 13911, goal: 'damage', sets: [RAGE], dungeonSpd: 192, needs: [crit()] },
          { name: 'Shaina', element: 'Fire', master: 21912, goal: 'damage', sets: [FIGHT, FIGHT], dungeonSpd: 183, needs: [need('acc', 35, 'sa baisse de DEF décide du combat')] },
          { name: 'Luna', element: 'Dark', master: 13915, goal: 'damage', sets: [RAGE], dungeonSpd: 183, needs: [crit()] },
          { name: 'Himmel', also: 'Kiel', element: 'Water', master: 35611, goal: 'damage', sets: [RAGE, FIGHT], dungeonSpd: 183, needs: [crit(100, HIMMEL_LAST)] },
          { name: 'Liam', element: 'Water', master: 25711, goal: 'damage', sets: [FIGHT, FIGHT], dungeonSpd: 175 },
        ],
      },
    ],
  },
  {
    id: 'necropolis', played: [[3, 2102], [3, 2101]], name: 'Nécropole', icon: 'lich_wind', group: 'Donjon de Cairos', size: 5,
    teams: [
      NECRO,
      swap(NECRO, 'Abigail', { name: 'Scarlett', element: 'Fire', master: 22912, goal: 'speed', sets: [VIOLENT], needs: [need('acc', 45, 'elle ouvre et doit poser ses effets')] }, 'Scarlett à la place d’Abigail', 'Un peu moins régulière, d’après le guide.'),
    ],
  },
  {
    id: 'punisher', played: [[3, 2402], [3, 2401]], name: 'Crypte du punisseur', icon: 'ancient_punisher', group: 'Donjon de Cairos', size: 5,
    tips: [
      { text: 'N’emmène jamais Loren, Spectra ni Veromos : baisser la barre du boss lui donne un tour.', source: starters('summoners-war-punishers-crypt-guide', '2026-12-24') },
      { text: 'Précision utile : 34 % pour les vagues, 39 % pour le boss du milieu, 24 % pour le dernier.', source: starters('summoners-war-punishers-crypt-guide', '2026-12-24') },
    ],
    teams: [
      {
        id: 'punisher-first', title: 'Première équipe', ordered: true, leader: 4, note: 'Lente, d’après l’auteur.', source: starters('summoners-war-punishers-crypt-guide', '2026-12-24'),
        members: [
          { name: 'Nickel', element: 'Water', master: 16531, goal: 'speed', sets: [SWIFT], second: true },
          { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', sets: [FATAL, BLADE], second: true },
          { name: 'Seren', element: 'Dark', master: 12135, goal: 'speed', sets: [VIOLENT], needs: [need('acc', 45, 'même équipement qu’à la Nécropole ; 39 suffisent ici')], second: true },
          { name: 'Tarq', element: 'Water', master: 10631, goal: 'damage', sets: [RAGE, BLADE], second: true },
          { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage', sets: [VIOLENT, BLADE], needs: [crit(100, 'chaque critique fait avancer la barre de l’équipe')] },
        ],
      },
      {
        id: 'punisher-40', title: 'Moins de 40 s', ordered: true, leader: 4, time: 'moins de 40 s en moyenne', seconds: 40, note: 'Si Kro meurt, remplace-le par Seren.', source: starters('summoners-war-punishers-crypt-guide', '2026-12-24'),
        members: [
          { name: 'Tarq', element: 'Water', master: 10631, goal: 'damage', second: true },
          { name: 'Icaru', element: 'Water', master: 11031, goal: 'damage', second: true },
          { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', second: true },
          { name: 'Kro', element: 'Dark', master: 11035, goal: 'damage', sets: [WILL], second: true },
          { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage' },
        ],
      },
      {
        id: 'punisher-25', title: 'Équipe rapide', ordered: true, leader: 4, time: '24 à 26 s en moyenne', seconds: 25, note: 'Compétences au maximum. Vitesse de combat : Julie plus de 175, les autres plus de 170.', source: starters('summoners-war-punishers-crypt-guide', '2026-12-24'),
        members: [
          { name: 'Julie', element: 'Water', master: 13911, goal: 'damage', sets: [FATAL, BLADE], dungeonSpd: 176, needs: [crit(76, 'Talia, leader, ajoute les 24 qui manquent')] },
          { name: 'Shaina', element: 'Fire', master: 21912, goal: 'damage', sets: [WILL, RAGE], dungeonSpd: 171, needs: [crit(76, 'Talia, leader, ajoute les 24 qui manquent'), need('acc', 14, 'le passif de Shaina ajoute les 25 qui manquent')] },
          { name: 'Icaru', element: 'Water', master: 11031, goal: 'damage', sets: [WILL, FIGHT], dungeonSpd: 171, second: true },
          { name: 'Sabrina', element: 'Water', master: 22011, goal: 'damage', sets: [WILL, RAGE], dungeonSpd: 171, needs: [crit(76, 'Talia, leader, ajoute les 24 qui manquent'), need('acc', 14, 'le passif de Shaina ajoute les 25 qui manquent')] },
          { name: 'Talia', element: 'Water', master: 21911, goal: 'damage', sets: [WILL, RAGE], dungeonSpd: 171, needs: [crit(76, 'son bonus de leader ajoute les 24 qui manquent')] },
        ],
      },
      {
        id: 'punisher-16', title: 'La plus rapide, runes exceptionnelles', leader: 0, time: 'environ 16 s en moyenne', seconds: 16, source: starters('summoners-war-punishers-crypt-guide', '2026-12-24'),
        note: 'Runes excellentes et meulées. Liam peut remplacer Patrick, et devient leader. Seuils de vitesse de la fiche : estimés.',
        members: [
          { name: 'Julie', element: 'Water', master: 13911, goal: 'damage', sets: [FATAL, BLADE], needs: [need('spd', 276, 'plus rapide qu’Agrius, pour vider les vagues avant lui (estimé)'), crit(100, 'elle doit tuer seule les vagues')] },
          { name: 'Bernard', element: 'Wind', master: 11533, goal: 'speed', second: true },
          { name: 'Sieq', element: 'Fire', master: 10632, goal: 'damage', second: true },
          { name: 'Agrius', element: 'Fire', master: 34112, goal: 'damage', needs: [need('spd', 275, 'plus de 375 en combat, hausse de VIT comprise, pour ignorer toute la DEF du boss (estimé)')] },
          { name: 'Patrick', element: 'Fire', master: 27912, goal: 'damage' },
        ],
      },
    ],
  },
  {
    id: 'spiritual', played: [[3, 2202], [3, 2201]], name: 'Royaume spirituel', icon: 'spiritual_realm', group: 'Donjon de Cairos', size: 5, missing: 'Aucun temps ni taux de réussite publié pour ces équipes.',
    teams: [
      {
        id: 'spiritual-farm', title: 'Équipe accessible', note: 'Naomi ou Jean peuvent remplacer Xiong Fei.', source: mobi('summoners-war-sr12-team', '2026-09-28'),
        members: [
          { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage', sets: [RAGE, BLADE] },
          { name: 'Xiong Fei', element: 'Fire', master: 21212, goal: 'damage' },
          { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', sets: [FATAL, BLADE], second: true },
          { name: 'Kahli', element: 'Fire', master: 12032, goal: 'damage', sets: [RAGE, BLADE] },
          { name: 'Sieq', element: 'Fire', master: 10632, goal: 'damage', sets: [VIOLENT, BLADE] },
        ],
      },
      {
        id: 'spiritual-speed', title: 'Équipe rapide', ordered: true, note: 'Vise aussi 100 % de taux critique.', source: mobi('summoners-war-sr12-team', '2026-09-28'),
        members: [
          { name: 'Sieq', element: 'Fire', master: 10632, goal: 'damage', sets: [VIOLENT, BLADE], needs: [between(145, 165, 'vitesse demandée par le guide pour toute l’équipe')] },
          { name: 'Shaina', element: 'Fire', master: 21912, goal: 'damage', sets: [RAGE, BLADE], needs: [between(145, 165, 'vitesse demandée par le guide pour toute l’équipe')] },
          { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', sets: [FATAL, BLADE], needs: [between(145, 165, 'vitesse demandée par le guide pour toute l’équipe')], second: true },
          { name: 'Astar', element: 'Fire', master: 19812, goal: 'damage', sets: [RAGE, BLADE], needs: [between(145, 165, 'vitesse demandée par le guide pour toute l’équipe')] },
          { name: 'Verdehile', element: 'Fire', master: 14712, goal: 'damage', sets: [RAGE, BLADE], needs: [between(145, 165, 'vitesse demandée par le guide pour toute l’équipe')] },
        ],
      },
    ],
  },
  {
    id: 'steel', played: [[3, 2302], [3, 2301]], name: 'Forteresse d’acier', icon: 'ancient_tormentor', group: 'Donjon de Cairos', size: 5, missing: 'Aucun temps ni taux de réussite publié pour ces équipes.',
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
        id: 'steel-speed', title: 'Équipe rapide', ordered: true, source: mobi('summoners-war-sf12-team', '2026-07-28'),
        members: [
          { name: 'Zinc', element: 'Dark', master: 16535, goal: 'tank', sets: [WILL, FIGHT], needs: [between(145, 180, 'vitesse demandée par le guide pour toute l’équipe')] },
          { name: 'Gina', element: 'Dark', master: 15935, goal: 'damage', sets: [FIGHT, WILL], needs: [between(145, 180, 'vitesse demandée par le guide pour toute l’équipe')] },
          { name: 'Loren', element: 'Light', master: 19314, goal: 'speed', sets: [FIGHT, WILL], needs: [between(145, 180, 'vitesse demandée par le guide pour toute l’équipe')] },
          { name: 'Bernadotte', element: 'Fire', master: 24612, goal: 'damage', sets: [FATAL, FIGHT], needs: [between(145, 180, 'vitesse demandée par le guide pour toute l’équipe')] },
          { name: 'Brandia', element: 'Fire', master: 18912, goal: 'damage', sets: [RAGE, FIGHT], needs: [between(145, 180, 'vitesse demandée par le guide pour toute l’équipe')] },
        ],
      },
    ],
  },
];
