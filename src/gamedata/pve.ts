import { CAIROS } from './cairos';
import type { Content } from './content';
import { INFERATH } from './inferath';
import { BLADE, ENERGY, FATAL, FOCUS, GACHA, GUARD, RAGE, REVENGE, SWIFT, VIOLENT, WILL, mobi, need } from './pve-common';
import { ENERGY_RUNES, PASSAGE, THREE_DECKS } from './pve-dimensions';
import { TOA, TOWERS } from './pve-toa';
import type { Member, Need } from './teams';

const eirgar: Member = { name: 'Eirgar', element: 'Dark', master: 23015, goal: 'speed', sets: [SWIFT, BLADE], spd: 180 };
const tank: Member = { name: 'Homunculus(Support)', element: 'Dark', master: 1000215, goal: 'tank', sets: [VIOLENT, FOCUS] };
const sabrina: Member = { name: 'Sabrina', element: 'Water', master: 22011, goal: 'damage', sets: [FATAL, BLADE] };
const talia: Member = { name: 'Talia', element: 'Water', master: 21911, goal: 'damage', sets: [VIOLENT, BLADE] };
const kro: Member = { name: 'Kro', element: 'Dark', master: 11035, goal: 'damage', sets: [RAGE, BLADE], second: true };
const raoq: Member = { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage', sets: [VIOLENT, BLADE], second: true };
const sigmarus: Member = { name: 'Sigmarus', element: 'Water', master: 14511, goal: 'damage', sets: [FATAL, BLADE] };

const plus = (m: Member, ...needs: Need[]): Member => ({ ...m, needs });
const ATK = need('atk', 1500, 'attaque demandée par le guide à l’arrière');
const SPD = need('spd', 180, 'vitesse demandée par le guide');
const HP = need('hp', 25000, 'vie demandée par le guide');

const FRONT = [need('hp', 30000, 'il encaisse devant'), need('def', 1800, 'il encaisse devant')];
const BACK = [need('hp', 18000, 'pour survivre à l’arrière'), need('def', 900, 'pour survivre à l’arrière')];

const beast = (id: string, name: string, icon: string, played: Content['played'], page: string, date: string, note: string, members: Member[]): Content => ({
  id, name, icon, group: 'Rift des mondes', size: 6, played, missing: 'Les monstres sont ceux nommés par le guide. Il ne donne ni placement, ni temps, ni réussite.',
  teams: [{ id: `${id}-guide`, title: 'Équipe du guide', ...(note && { note }), source: mobi(page, date), members }],
});

/** Relevé à la main le 2026-12-29, comme les équipes de Cairos. */
export const OTHERS: Content[] = [
  beast('ice', 'Bête de glace', 'rift_water', [[8, 1001]], 'ice-beast-summoners-war', '2026-11-16', '', [eirgar, tank, ...[sabrina, talia, kro, sigmarus].map((m) => plus(m, ATK))]),
  beast('fire', 'Bête de feu', 'rift_fire', [[8, 2001]], 'bete-enflammee-summoners-war', '2026-11-16', 'Avec une hausse de barre d’attaque dans l’équipe, 180 de VIT n’est plus obligatoire.', [eirgar, tank, kro, sabrina, talia, sigmarus].map((m) => plus(m, SPD))),
  beast('wind', 'Bête de vent', 'rift_wind', [[8, 3001]], 'wind-beast-summoners-war', '2026-11-16', '', [
    eirgar, plus(kro, ATK), plus(raoq, ATK), { name: 'Baleygr', element: 'Fire', master: 22612, goal: 'damage', sets: [RAGE, WILL], needs: [ATK] },
    { name: 'Homunculus(Attack)', element: 'Fire', master: 1000112, goal: 'damage', sets: [FATAL, BLADE], needs: [ATK] }, tank,
  ]),
  beast('light', 'Bête de lumière', 'rift_light', [[8, 4001]], 'light-beast-summoners-war', '2026-11-16', '', [eirgar, tank, sigmarus, kro, sabrina, talia].map((m) => plus(m, SPD, HP))),
  beast('dark', 'Bête des ténèbres', 'rift_dark', [[8, 5001]], 'dark-beast-summoners-war', '2026-07-28', 'Attaques à plusieurs coups utiles.', [
    eirgar, { name: 'Colleen', element: 'Fire', master: 12112, goal: 'tank', sets: [VIOLENT], needs: [SPD] }, ...[sabrina, talia, raoq, kro].map((m) => plus(m, SPD, ATK)),
  ]),
  {
    id: 'raid', name: 'Raid des mondes, niveau 5', icon: 'rift_raid', group: 'Rift des mondes', size: 6, best: [1001, 5], missing: 'Équipe de 2020, page revue en novembre 2026. Le guide ne donne ni temps ni réussite.',
    teams: [{
      id: 'raid-5', title: 'Équipe du guide', source: mobi('raid-guide-summoners-war', '2026-11-16'),
      note: 'Xiong Fei et Dias devant, les autres derrière.',
      members: [
        { name: 'Xiong Fei', element: 'Fire', master: 21212, goal: 'tank', sets: [VIOLENT, GUARD], needs: FRONT },
        { name: 'Dias', element: 'Dark', master: 16215, goal: 'tank', sets: [REVENGE, GUARD, ENERGY], needs: FRONT },
        { name: 'Chasun', element: 'Wind', master: 18313, goal: 'speed', sets: [VIOLENT, ENERGY], needs: BACK },
        { name: 'Colleen', element: 'Fire', master: 12112, goal: 'tank', sets: [VIOLENT, REVENGE], needs: BACK },
        { name: 'Hwa', element: 'Fire', master: 15512, goal: 'damage', sets: [SWIFT, BLADE], needs: BACK },
        plus(kro, ...BACK),
      ],
    }],
  },
];

/** Tous les contenus contre le jeu, y compris ceux sans équipe publiée : l'appli en construit alors une. */
export const PVE: Content[] = [
  {
    id: 'inferath', name: 'Inferath, runes', icon: '', group: 'Passage des dimensions', size: 4, entry: { notNatural: 4 }, entryText: 'Monstres 4★ de naissance interdits.', rhythm: ENERGY_RUNES,
    tips: [
      { text: 'Garde une hausse de DEF en continu : elle bloque la chaleur du boss, qui baisse ton ATQ et ta VIT.', source: INFERATH.rules },
      { text: 'Runes anciennes : Violent, Fatal, Seal, Determination, Enhance.', source: GACHA },
    ],
    played: [[16, 6101]], teams: [INFERATH.team], missing: 'La vidéo ne dit pas sur combien de combats.',
  },
  ...PASSAGE, THREE_DECKS[0]!, ...CAIROS, ...TOA, ...TOWERS, THREE_DECKS[1]!, ...OTHERS,
];
