import type { Goal } from '../engine/optimizer';
import type { Account, Unit } from '../import/account';
import type { Element } from './monsters';
import type { Need, Source } from './teams';

export type Who = [name: string, element: Element];
const [SWIFT, BLADE, FOCUS, DESPAIR, VAMPIRE, VIOLENT, WILL] = [3, 4, 6, 10, 11, 13, 15];
const PVP_GUIDE: Source = { label: 'Guide PvP de Diliskar', url: 'https://gameplay.tips/guides/summoners-war-ultimate-beginners-guide-to-pvp.html', date: '2024-08-08', confidence: 'guide' };
const FREE5: Source = { label: 'SWStarters', url: 'https://swstarters.com/guides/summoners-war-free-nat-5-guide/', date: '2026-12-29', confidence: 'guide' };
const LD4: Source = { label: 'SWStarters', url: 'https://swstarters.com/guides/summoners-war-ld4-tier-list/', date: '2026-12-29', confidence: 'guide' };

/** Une place dans une équipe : les monstres que la source cite pour ce rôle, du premier choix au dernier. */
export interface Slot {
  role: string;
  /** Vide : n'importe quel attaquant, le mieux équipé. */
  who: Who[];
  goal: Goal;
  sets?: number[];
  needs?: Need[];
  /** Avance la barre de l'équipe, en % : sa vitesse fixe le minimum de ceux marqués « follows ». */
  boost?: number;
  follows?: boolean;
}
export interface Template {
  id: string;
  side: 'attack' | 'defense' | 'draft';
  title: string;
  slots: Slot[];
  /** Place du leader dans « slots ». */
  leader?: number;
  /** Les places sont dans l'ordre de tour voulu. */
  ordered?: boolean;
  /** Ce qui se passe, tour par tour. */
  plan: string[];
  good: string;
  bad: string;
  /** Si l'équipement idéal est hors de portée. */
  easier: string;
  /** Ce qui améliore le plus l'équipe, dans l'ordre. */
  upgrades: string[];
  source: Source;
  /** Autre source utilisée pour choisir les monstres. */
  also?: Source;
}

const CRIT: Need = { stat: 'cr', min: 100, why: 'un seul coup sans critique peut laisser un ennemi en vie' };
const LAND: Need = { stat: 'acc', min: 85, why: 'au-delà, la précision ne sert plus ; en dessous, les effets ratent plus souvent' };
const LUSHEN: Slot = { role: 'Dégâts', who: [['Lushen', 'Wind']], goal: 'damage', needs: [CRIT] };
const RESURGE: Slot = { role: 'Donne son tour à Lushen', who: [['Konamiya', 'Water'], ['Teon', 'Light'], ['Dova', 'Light']], goal: 'speed', sets: [SWIFT], follows: true };
const LUSHEN_UPGRADES = ['Lushen : taux critique à 100 %, sans exception.', 'Lushen : ensuite, équilibre ATQ et dégâts critiques.', 'Artéfacts de Lushen : effet de hausse d’ATQ, dégâts critiques de la compétence 3, dégâts selon l’ATQ.', 'Ton set Swift le plus rapide sur celui qui ouvre.'];

/** Équipes relevées à la main le 2026-12-29. Les seuils sont ceux des sources ; les vitesses « follows » sont calculées (engine/pvp.ts). */
export const TEMPLATES: Template[] = [
  {
    id: 'attack-lushen-water', side: 'attack', title: 'Lushen, version accessible', source: PVP_GUIDE, leader: 2, ordered: true,
    slots: [
      { role: 'Ouvre', who: [['Orion', 'Water'], ['Wayne', 'Water']], goal: 'speed', sets: [SWIFT], boost: 30 },
      { ...RESURGE, who: [['Konamiya', 'Water']] },
      { role: 'Leader VIT, finit le travail', who: [['Susano', 'Water']], goal: 'damage', sets: [WILL, VAMPIRE], needs: [CRIT] },
      LUSHEN,
    ],
    plan: ['Orion joue en premier et avance toute l’équipe.', 'Konamiya donne aussitôt son tour à Lushen, avec une [[hausse d’ATQ]].', 'Lushen frappe tout le monde en ignorant la DEF.', 'Susano achève les survivants.'],
    good: 'Défenses rapides et fragiles.', bad: 'Si l’ennemi joue avant Orion, le plan tombe. Choisis des défenses sans gros bonus de VIT.',
    easier: 'Lushen n’a besoin d’aucune VIT. D’après le guide, Orion et Konamiya peuvent rester 5★ au début.', upgrades: LUSHEN_UPGRADES,
  },
  {
    id: 'attack-lushen', side: 'attack', title: 'Lushen, version rapide', source: PVP_GUIDE, leader: 2, ordered: true,
    slots: [
      { role: 'Ouvre', who: [['Kabilla', 'Light'], ['Bernard', 'Wind']], goal: 'speed', sets: [SWIFT], boost: 30 },
      RESURGE,
      { role: 'Leader VIT, finit le travail', who: [['Psamathe', 'Water'], ['Shimitae', 'Wind']], goal: 'damage' },
      LUSHEN,
    ],
    plan: ['Kabilla (ou Bernard) joue en premier et avance toute l’équipe.', 'Konamiya donne aussitôt son tour à Lushen.', 'Lushen frappe tout le monde en ignorant la DEF.', 'Le leader achève les survivants.'],
    good: 'Défenses rapides : cette équipe gagne la course à la VIT.', bad: 'Les défenses solides qui survivent à Lushen.',
    easier: 'Shimitae remplace Psamathe : 24 % de VIT de leader au lieu de 33 %.', upgrades: LUSHEN_UPGRADES,
  },
  {
    id: 'attack-galleon', side: 'attack', title: 'Tiana, Galleon et deux attaquants', source: PVP_GUIDE, also: FREE5, ordered: true,
    slots: [
      { role: 'Ouvre et retire les bonus', who: [['Tiana', 'Wind']], goal: 'speed', sets: [SWIFT], boost: 30 },
      { role: 'Prépare les dégâts', who: [['Galleon', 'Water']], goal: 'speed', needs: [LAND], follows: true },
      { role: 'Dégâts', who: [['Zaiross', 'Fire'], ['Sonia', 'Wind'], ['Driana', 'Wind']], goal: 'damage', needs: [CRIT, LAND], follows: true },
      { role: 'Dégâts', who: [], goal: 'damage', needs: [CRIT, LAND], follows: true },
    ],
    plan: ['Tiana efface tous les bonus, sans [[résistance]] possible, et avance l’équipe.', 'Galleon pose [[baisse de DEF]] et [[hausse d’ATQ]] ensemble. Avant Tiana, elle les effacerait.', 'Les deux attaquants finissent.'],
    good: 'Défenses lentes et solides.', bad: 'Défenses très rapides : Tiana a une VIT de base faible. Leo : il limite la VIT de tous.',
    easier: 'Sans Tiana, le guide déconseille Galleon en arène : passe à une équipe Lushen.',
    upgrades: ['Galleon : précision à 85 %, sinon la baisse de DEF rate.', 'Attaquants : taux critique à 100 %.', 'La bonne VIT derrière Tiana : assez pour ne pas être coupé, jamais plus qu’elle.', 'Tiana : ATQ et dégâts critiques, sa compétence 2 fait mal. Son taux critique ne sert pas.'],
  },
  {
    id: 'attack-leo', side: 'attack', title: 'Contre une défense Leo', ordered: true,
    source: { label: 'Vidéo coréenne résumée par Vortex Gaming', url: 'https://vortexgaming.io/en/postdetail/682381', date: '2026-02-25', confidence: 'guide' },
    slots: [
      { role: 'Ouvre et retire les bonus', who: [['Tiana', 'Wind']], goal: 'speed', sets: [SWIFT, WILL], boost: 30 },
      { role: 'Baisse de DEF renforcée', who: [['Deborah', 'Dark']], goal: 'speed', follows: true },
      { role: 'Prépare les dégâts', who: [['Galleon', 'Water']], goal: 'speed', sets: [VIOLENT, WILL], needs: [{ stat: 'cr', min: 76, why: 'seuil donné par la vidéo' }, LAND], follows: true },
      { role: 'Dégâts, empêche de ressusciter', who: [['Pungbaek', 'Wind']], goal: 'damage', sets: [BLADE, WILL], follows: true },
    ],
    plan: ['Tiana efface les bonus.', 'Deborah puis Galleon posent la [[baisse de DEF]]. Le passif de Deborah la renforce.', 'Pungbaek frappe : 75 % des dégâts vont aussi aux autres, et ceux qu’il tue ne reviennent pas.'],
    good: 'Défenses autour de Leo.', bad: 'Les autres défenses : l’auteur la réserve à Leo.',
    easier: 'Une seule cible sous baisse de DEF suffit : vise-la avec Pungbaek.',
    upgrades: ['Pungbaek : dégâts critiques.', 'Galleon : précision au maximum utile.', 'Deborah : juste un peu plus rapide que Galleon.'],
  },
  {
    id: 'defense-model', side: 'defense', title: 'Le modèle : vite, retirer, tenir, soigner', source: PVP_GUIDE, also: FREE5, leader: 0,
    slots: [
      { role: 'Leader VIT', who: [['Ereshion', 'Wind'], ['Vanessa', 'Fire'], ['51LV3R', 'Light'], ['Psamathe', 'Water'], ['Halphas', 'Light'], ['Moore', 'Water']], goal: 'speed' },
      { role: 'Retire les bonus', who: [['Triton', 'Wind'], ['Nora', 'Fire'], ['Juno', 'Fire'], ['Praha', 'Water']], goal: 'speed' },
      { role: 'Solide et dangereux', who: [['Karnal', 'Fire'], ['Savannah', 'Wind'], ['Rakan', 'Fire'], ['Nana', 'Water'], ['Perna', 'Fire']], goal: 'tank' },
      { role: 'Soigne, avec Nemesis', who: [['Abellio', 'Water'], ['Molly', 'Light'], ['Ariel', 'Water'], ['Praha', 'Water']], goal: 'tank' },
    ],
    plan: ['Le leader accélère tout le monde.', 'Le deuxième enlève les bonus adverses.', 'Le troisième encaisse et frappe.', 'Le quatrième soigne : [[barre d’attaque]] gagnée à chaque coup reçu grâce à Nemesis.'],
    good: 'Force l’attaquant à gagner la vitesse ET le combat long.', bad: 'Une équipe adverse nettement plus rapide.',
    easier: 'Aucun set n’est exigé, sauf Nemesis sur le soigneur. Survie d’abord, puis VIT, puis dégâts (estimé).',
    upgrades: ['VIT de celui qui retire les bonus.', 'PV et DEF des deux derniers.', 'Nemesis sur le soigneur.'],
  },
  {
    id: 'defense-garo', side: 'defense', title: 'Garo, Clara, Vigor, Triana', source: PVP_GUIDE, leader: 0,
    slots: [
      { role: 'Leader VIT (feu)', who: [['Garo', 'Fire']], goal: 'damage' },
      { role: 'Retire les bonus et étourdit', who: [['Clara', 'Fire']], goal: 'speed' },
      { role: 'Solide, soigne', who: [['Vigor', 'Water']], goal: 'tank', sets: [VIOLENT] },
      { role: 'Sauve d’un coup mortel', who: [['Triana', 'Wind']], goal: 'tank', sets: [VIOLENT] },
    ],
    plan: ['Clara retire des bonus et peut étourdir.', 'Garo annule un coup mortel entre deux de ses tours, et avance.', 'Triana annule un coup mortel sur un allié et rejoue.', 'Vigor soigne et baisse la DEF.'],
    good: 'Aucun 5★ de naissance. L’auteur se maintenait en Conquérant avec elle en 2024.', bad: 'Les équipes plus rapides : Clara a une VIT de base faible.',
    easier: 'Clara n’a pas besoin de Swift : l’auteur préfère la rendre solide.',
    upgrades: ['PV et DEF avant la VIT, même sur Clara.', 'Violent sur Vigor et Triana.', 'Précision sur Vigor pour sa baisse de DEF.'],
  },
  {
    id: 'defense-leo', side: 'defense', title: 'Leo lent et trois monstres solides', also: LD4,
    source: { ...FREE5, confidence: 'estimé' },
    slots: [
      { role: 'Limite la VIT de tous', who: [['Leo', 'Wind']], goal: 'tank' },
      { role: 'Recule l’ennemi ou retire', who: [['Amduat', 'Dark'], ['Triton', 'Wind'], ['Nora', 'Fire']], goal: 'tank' },
      { role: 'Solide et dangereux', who: [['Karnal', 'Fire'], ['Rakan', 'Fire'], ['Nana', 'Water'], ['Perna', 'Fire'], ['Vigor', 'Water']], goal: 'tank' },
      { role: 'Soigne ou ressuscite', who: [['Vanessa', 'Fire'], ['Abellio', 'Water'], ['Molly', 'Light'], ['Ariel', 'Water'], ['Triana', 'Wind']], goal: 'tank' },
    ],
    plan: ['Leo bloque la VIT de tous à la sienne : les équipes d’un seul tour perdent leur avance.', 'Les trois autres gagnent un combat long.'],
    good: 'Équipes d’attaque très rapides.', bad: 'Tiana, Galleon et Pungbaek (équipe « Contre une défense Leo »).',
    easier: 'C’est déjà la version facile : d’après le guide, un Leo lent se rune plus facilement qu’une équipe rapide.',
    upgrades: ['Leo : PV et DEF. Sa VIT limite tout le monde : tu peux baisser sa « Vitesse minimale » ci-dessous.', 'PV et DEF des trois autres.'],
  },
  {
    id: 'defense-start', side: 'defense', title: 'Défense de départ', source: PVP_GUIDE, leader: 0,
    slots: [
      { role: 'Leader VIT (eau)', who: [['Susano', 'Water']], goal: 'damage' },
      { role: 'Avance l’équipe', who: [['Orion', 'Water']], goal: 'speed', sets: [SWIFT] },
      { role: 'Solide, soigne', who: [['Vigor', 'Water']], goal: 'tank' },
      { role: 'Contrôle et purifie', who: [['Veromos', 'Dark']], goal: 'tank' },
    ],
    plan: ['Orion avance l’équipe et gêne quatre fois au hasard.', 'Veromos étourdit ou recule tout le monde.', 'Vigor soigne, Susano finit.'],
    good: 'Réutilise les monstres de ton attaque.', bad: 'Les bonnes équipes d’attaque la battent : elle sert à débuter.',
    easier: 'Le guide dit de ne pas investir de runes exprès pour la défense avant de viser le rang Gardien.',
    upgrades: ['Orion : la VIT.', 'Vigor et Veromos : PV et DEF.'],
  },
  {
    id: 'draft-cleave', side: 'draft', title: 'Cleave facile pour les médailles', source: PVP_GUIDE,
    slots: [
      { role: 'Avance l’équipe', who: [['Draco', 'Fire'], ['Bastet', 'Water'], ['Hongyeon', 'Fire'], ['Megan', 'Water']], goal: 'speed', sets: [SWIFT] },
      { role: 'Avance l’équipe', who: [['Hongyeon', 'Fire'], ['Megan', 'Water'], ['Bastet', 'Water'], ['Draco', 'Fire']], goal: 'speed', sets: [SWIFT] },
      { role: 'Leader VIT et dégâts', who: [['Psamathe', 'Water'], ['Garo', 'Fire'], ['Susano', 'Water'], ['Shimitae', 'Wind'], ['Fei', 'Dark']], goal: 'damage' },
      { role: 'Dégâts', who: [['Julie', 'Water'], ['Lushen', 'Wind'], ['Kaki', 'Fire'], ['Kahli', 'Fire'], ['Odin', 'Wind']], goal: 'damage' },
      { role: 'Dégâts', who: [['Lushen', 'Wind'], ['Julie', 'Water'], ['Kaki', 'Fire'], ['Kahli', 'Fire'], ['Odin', 'Wind']], goal: 'damage' },
    ],
    plan: ['Deux monstres avancent l’équipe : si l’un est banni, l’autre reste.', 'Trois attaquants : l’un d’eux donne la VIT de leader.', 'Tout se joue au premier tour.'],
    good: 'Combats courts, simple à jouer.', bad: 'Faible contre les bons joueurs, d’après l’auteur.',
    easier: 'Les attaquants se passent de Will au début.',
    upgrades: ['Ton Swift le plus rapide sur le booster le moins souvent banni.', 'Attaquants : taux critique, dégâts critiques, ATQ.'],
  },
];

/** Sets conseillés pour un monstre seul, avec la raison donnée par la source. */
export const BUILDS: Record<string, { sets: number[]; why: string; source: Source }> = {
  'Haegang/Water': { sets: [SWIFT, WILL], why: 'Swift ou Despair, avec Will.', source: FREE5 },
  'Tiana/Wind': { sets: [SWIFT, WILL], why: 'La plus rapide de son équipe : ses effets passent avant ton attaquant.', source: FREE5 },
  'Ereshion/Wind': { sets: [SWIFT, WILL], why: 'Swift ou Despair, avec Will.', source: FREE5 },
  'Woosa/Water': { sets: [VIOLENT, WILL], why: 'L’un des soutiens les plus faciles à runer.', source: FREE5 },
  'Josephine/Water': { sets: [VIOLENT, FOCUS], why: 'Ses effets ont besoin de précision.', source: FREE5 },
  'Amduat/Dark': { sets: [DESPAIR], why: 'VIT d’abord, puis PV.', source: LD4 },
};

/** Liens que la liste d'effets ne montre pas. Déduits des textes de SWARFARM relus le 2026-12-29 (estimé). « a » agit, « b » subit ou profite. */
export interface Link { kind: 'duo' | 'clash' | 'counter'; a: Who; slotA: number; b: Who; slotB: number; text: string; but?: string }
const CAP = 'Leo limite la [[VIT]] de tous à la sienne';
const REACT = 'Haegang réagit quand on retire les bonus de ses alliés : l’allié touché perd aussi ses effets nocifs et avance de 20 %.';
const SHAKE = 'Josephine réagit au [[contrôle]] : [[bouclier]] pour toute son équipe, et elle rejoue.';
const HALF = 'Tian Lang divise par deux les hausses de [[barre d’attaque]], des deux côtés, et avance quand l’ennemi en utilise une.';
const FORGET = 'Adriana pose l’[[oubli]] pendant 2 tours : le [[passif]] ne marche plus.';
const NO_WILL = 'L’[[immunité]] l’empêche : retire-la d’abord.';
export const LINKS: Link[] = [
  { kind: 'duo', a: ['Josephine', 'Water'], slotA: 3, b: ['Haegang', 'Water'], slotB: 3, text: 'Quand Josephine se libère d’un effet nocif, le passif d’Haegang avance toute l’équipe de 20 %.', but: 'La compétence de Josephine a 6 tours de recharge.' },
  { kind: 'duo', a: ['Triana', 'Wind'], slotA: 2, b: ['Haegang', 'Water'], slotB: 3, text: 'Triana retire un effet nocif : le passif d’Haegang avance toute l’équipe de 20 %.' },
  { kind: 'duo', a: ['Racuni', 'Fire'], slotA: 3, b: ['Haegang', 'Water'], slotB: 3, text: 'Racuni retire des effets nocifs à chaque tour : le passif d’Haegang avance toute l’équipe de 20 %.' },
  { kind: 'duo', a: ['Haegang', 'Water'], slotA: 2, b: ['Okeanos', 'Fire'], slotB: 3, text: 'Haegang peut poser un effet nocif sur toute l’équipe adverse : Okeanos fait 50 % de dégâts en plus sur ces cibles.' },
  { kind: 'duo', a: ['Oberon', 'Light'], slotA: 2, b: ['Seara', 'Wind'], slotB: 3, text: 'Oberon rend à Seara toutes ses compétences : elle repose une [[bombe]] et refait une [[détonation]].' },
  { kind: 'duo', a: ['Woosa', 'Water'], slotA: 3, b: ['Miles', 'Water'], slotB: 3, text: 'Woosa pose [[immunité]] et [[bouclier]] sur tous : Miles gagne 5 % de VIT par bonus présent.' },
  { kind: 'duo', a: ['Adriana', 'Water'], slotA: 3, b: ['Miles', 'Water'], slotB: 3, text: 'Adriana pose trois bonus sur chaque allié : Miles gagne 5 % de VIT par bonus présent.' },
  { kind: 'duo', a: ['Chandra', 'Water'], slotA: 2, b: ['Seara', 'Wind'], slotB: 3, text: 'Chandra prend les coups à la place de Seara pendant 3 tours, le temps de préparer ses [[bombe|bombes]].' },
  { kind: 'clash', a: ['Leo', 'Wind'], slotA: 3, b: ['Misty', 'Light'], slotB: 3, text: `${CAP} : la VIT que Misty accumule est perdue.` },
  { kind: 'clash', a: ['Leo', 'Wind'], slotA: 3, b: ['Miles', 'Water'], slotB: 3, text: `${CAP} : la VIT que Miles accumule est perdue.` },
  { kind: 'clash', a: ['Leo', 'Wind'], slotA: 3, b: ['Chilling', 'Water'], slotB: 3, text: `${CAP} : la VIT que Chilling gagne est perdue.` },
  { kind: 'clash', a: ['Tiana', 'Wind'], slotA: 3, b: ['Woosa', 'Water'], slotB: 3, text: 'Tiana efface aussi l’[[immunité]] et le [[bouclier]] de Woosa.', but: 'Fais jouer Tiana avant lui.' },
  { kind: 'clash', a: ['Tiana', 'Wind'], slotA: 3, b: ['Adriana', 'Water'], slotB: 3, text: 'Tiana efface aussi les trois bonus d’Adriana.', but: 'Fais jouer Tiana avant elle.' },
  { kind: 'clash', a: ['Tian Lang', 'Light'], slotA: 3, b: ['Chandra', 'Water'], slotB: 3, text: 'Tian Lang divise aussi par deux la barre que donne Chandra.' },
  { kind: 'counter', a: ['Haegang', 'Water'], slotA: 3, b: ['Tiana', 'Wind'], slotB: 3, text: `${REACT} Tiana déclenche ça sur toute l’équipe.`, but: 'Il faut qu’il survive à la suite.' },
  { kind: 'counter', a: ['Haegang', 'Water'], slotA: 3, b: ['Triton', 'Wind'], slotB: 3, text: REACT, but: 'Triton enlève aussi 50 % de barre : l’avance est réduite, pas annulée.' },
  { kind: 'counter', a: ['Haegang', 'Water'], slotA: 3, b: ['Cheongpung', 'Wind'], slotB: 2, text: REACT },
  { kind: 'counter', a: ['Haegang', 'Water'], slotA: 3, b: ['Ereshion', 'Wind'], slotB: 3, text: REACT },
  { kind: 'counter', a: ['Josephine', 'Water'], slotA: 3, b: ['Lora', 'Light'], slotB: 2, text: SHAKE, but: 'Une fois, puis 6 tours de recharge.' },
  { kind: 'counter', a: ['Josephine', 'Water'], slotA: 3, b: ['Giana', 'Dark'], slotB: 3, text: SHAKE, but: 'Une fois, puis 6 tours de recharge.' },
  { kind: 'counter', a: ['Josephine', 'Water'], slotA: 3, b: ['Shi Hou', 'Water'], slotB: 2, text: SHAKE, but: 'Une fois, puis 6 tours de recharge.' },
  { kind: 'counter', a: ['Misty', 'Light'], slotA: 3, b: ['Shi Hou', 'Water'], slotB: 2, text: 'Misty ne peut pas être étourdie : Shi Hou perd une cible et de la barre.' },
  { kind: 'counter', a: ['Misty', 'Light'], slotA: 3, b: ['Lora', 'Light'], slotB: 2, text: 'Misty ne peut pas être étourdie.' },
  { kind: 'counter', a: ['Leo', 'Wind'], slotA: 3, b: ['Sonia', 'Wind'], slotB: 3, text: `${CAP}. Sonia n’est forte que si elle est plus rapide que sa cible.` },
  { kind: 'counter', a: ['Leo', 'Wind'], slotA: 3, b: ['Misty', 'Light'], slotB: 3, text: `${CAP} : la VIT que Misty accumule est perdue.` },
  { kind: 'counter', a: ['Leo', 'Wind'], slotA: 3, b: ['Miles', 'Water'], slotB: 3, text: `${CAP} : la VIT que Miles accumule est perdue.` },
  { kind: 'counter', a: ['Leo', 'Wind'], slotA: 3, b: ['Chilling', 'Water'], slotB: 3, text: `${CAP} : la VIT que Chilling gagne est perdue.` },
  { kind: 'counter', a: ['Tian Lang', 'Light'], slotA: 3, b: ['Tiana', 'Wind'], slotB: 3, text: HALF },
  { kind: 'counter', a: ['Tian Lang', 'Light'], slotA: 3, b: ['Chandra', 'Water'], slotB: 3, text: HALF },
  { kind: 'counter', a: ['Tian Lang', 'Light'], slotA: 3, b: ['Oliver', 'Wind'], slotB: 3, text: HALF },
  { kind: 'counter', a: ['Tian Lang', 'Light'], slotA: 3, b: ['Verdehile', 'Fire'], slotB: 3, text: HALF },
  { kind: 'counter', a: ['Adriana', 'Water'], slotA: 2, b: ['Leo', 'Wind'], slotB: 3, text: FORGET, but: NO_WILL },
  { kind: 'counter', a: ['Adriana', 'Water'], slotA: 2, b: ['Haegang', 'Water'], slotB: 3, text: FORGET, but: NO_WILL },
  { kind: 'counter', a: ['Adriana', 'Water'], slotA: 2, b: ['Josephine', 'Water'], slotB: 3, text: FORGET, but: NO_WILL },
  { kind: 'counter', a: ['Adriana', 'Water'], slotA: 2, b: ['Perna', 'Fire'], slotB: 3, text: FORGET, but: NO_WILL },
  { kind: 'counter', a: ['Adriana', 'Water'], slotA: 2, b: ['Triana', 'Wind'], slotB: 3, text: FORGET, but: NO_WILL },
  { kind: 'counter', a: ['Okeanos', 'Fire'], slotA: 2, b: ['Vanessa', 'Fire'], slotB: 3, text: 'Okeanos remet la [[recharge]] de Vanessa au maximum : elle ne peut plus ressusciter tout de suite.' },
  { kind: 'counter', a: ['Oliver', 'Wind'], slotA: 3, b: ['Vanessa', 'Fire'], slotB: 3, text: 'Oliver ajoute 2 tours de [[recharge]] à Vanessa et la recule : elle ne peut plus ressusciter tout de suite.' },
  { kind: 'counter', a: ['Pungbaek', 'Wind'], slotA: 3, b: ['Vanessa', 'Fire'], slotB: 3, text: 'Un monstre tué par la compétence 3 de Pungbaek ne peut pas revenir.' },
  { kind: 'counter', a: ['Pungbaek', 'Wind'], slotA: 3, b: ['Nana', 'Water'], slotB: 3, text: 'Un monstre tué par la compétence 3 de Pungbaek ne peut pas revenir.' },
];

/** Relevé à la main. Avis d'un créateur, sans chiffres de combats : SWLens et Lucksack interdisent la reprise de leurs statistiques. */
export const CITED: { source: Source; monsters: [string, Element][] } = {
  source: { label: 'SWStarters, d’après Seiishizo', url: 'https://swstarters.com/guides/summoners-war-tier-list/', date: '2026-12-27', confidence: 'guide' },
  monsters: [
    ['Haegang', 'Water'], ['Seara', 'Wind'], ['Leo', 'Wind'], ['Okeanos', 'Fire'], ['Chandra', 'Water'], ['Cheongpung', 'Wind'], ['Josephine', 'Water'],
    ['Lora', 'Light'], ['Giana', 'Dark'], ['Ragdoll', 'Dark'], ['Old Wood', 'Dark'], ['Night Fang', 'Dark'], ['Jager', 'Light'], ['Veronica', 'Light'], ['Kovarci', 'Light'], ['Elena', 'Dark'],
  ],
};

export const SEASON = {
  starts: '2027-01-04T08:00:00Z',
  source: { label: 'Note des développeurs', url: 'https://store.steampowered.com/news/app/2426960/view/1851729137110115', date: '2026-12-09', confidence: 'guide' } satisfies Source as Source,
};

/** Compétences qui changent un combat et que la liste d'effets ne dit pas. Textes relus sur SWARFARM le 2026-12-29. */
export const NOTES: Record<string, { slot: number; mine: string; theirs: string }> = {
  'Tiana/Wind': { slot: 3, mine: 'Elle efface aussi tes propres effets : fais-la jouer avant ceux qui posent tes bonus.', theirs: 'Elle efface tous tes bonus, [[immunité]] comprise, sans [[résistance]] possible, et avance son équipe.' },
  'Leo/Wind': { slot: 3, mine: 'Personne ne dépasse sa [[VIT]], toi compris : inutile de jouer la vitesse avec lui.', theirs: 'Personne ne dépasse sa [[VIT]] : ton avance de vitesse ne sert plus à rien tant qu’il vit.' },
  'Triana/Wind': { slot: 3, mine: 'Elle sauve un allié d’un coup mortel et déclenche un tour de plus.', theirs: 'Elle annule un coup mortel et déclenche un tour de plus : ne compte pas tout finir au premier tour.' },
  'Vanessa/Fire': { slot: 3, mine: 'Elle fait revenir un allié tué si sa compétence est prête.', theirs: 'Elle fait revenir un monstre tué ([[résurrection]]) : tue-la d’abord ou fais-lui utiliser sa compétence.' },
  'Perna/Fire': { slot: 3, mine: 'Revient à la mort avec tous ses PV, si son passif est prêt.', theirs: 'Revient à la mort avec tous ses PV : à tuer deux fois.' },
};

/** Le même compte, vu avec l'équipement de World Arena : chaque rune est portée par son monstre de World Arena. */
export const arenaAccount = (account: Account): Account => {
  const runes = new Map(account.worldArena.runes.map((r) => [r.id, r.unit]));
  const artifacts = new Map(account.worldArena.artifacts.map((a) => [a.id, a.unit]));
  return {
    ...account,
    runes: account.runes.map((r) => ({ ...r, unit: runes.get(r.id) ?? null })),
    artifacts: account.artifacts.map((a) => ({ ...a, unit: artifacts.get(a.id) ?? null })),
  };
};

/** Le premier de la liste joue en premier. */
export const bySpeed = <T extends { unit: Unit; spd: number }>(list: T[]) => [...list].sort((a, b) => b.spd - a.spd);
