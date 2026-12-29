import type { Who } from './arena';
import type { Source } from './teams';

const RULES: Source = { label: 'Com2uS, note 9.4.1', url: 'https://store.steampowered.com/news/app/2426960/view/679642204775384550', date: '2026-11-27', confidence: 'guide' };
const NOTE: Source = { label: 'Com2uS, note des développeurs', url: 'https://store.steampowered.com/news/app/2426960/view/679640301799735963', date: '2026-11-04', confidence: 'guide' };

export interface DimensionSeason { name: string; starts: string; ends: string; pool: string; rule: string; source: Source }

/** Saisons annoncées avec leurs règles. Relevé à la main le 2026-12-29 ; la prochaine s'ajoute ici. */
export const DIMENSION_SEASONS: DimensionSeason[] = [
  { name: 'Bêta, saison 2', starts: '2026-12-03T03:00:00Z', ends: '2026-12-31T14:59:00Z', pool: '145 monstres 5★ : 69 Lumière, 76 Ténèbres', rule: 'Entre monstres du même attribut, les dégâts baissent de 30 %.', source: RULES },
];
/** Rythme général annoncé en novembre : du 2 du mois au dernier jour. Les règles de janvier ne sont pas publiées. */
export const NEXT = { starts: '2027-01-03T03:00:00Z', source: NOTE };
export const ENERGY = { start: 5, max: 30, hours: 5 };
/** Ticket de la saison 1 : garde une rune ancienne pour le compte normal. */
export const TICKET = { until: '2026-12-31', where: 'Arène dimensionnelle > Échange de runes', source: NOTE };

/** 5★ Lumière et Ténèbres que le guide cite pour l'arène normale. Leur place exacte dans ce mode n'est pas publiée. */
export const KNOWN: Who[] = [['Lora', 'Light'], ['51LV3R', 'Light'], ['Christine', 'Light'], ['Freuen', 'Light']];
export const KNOWN_SOURCE: Source = { label: 'SWStarters', url: 'https://swstarters.com/guides/summoners-war-tier-list/', date: '2026-12-27', confidence: 'guide' };

export interface Step { icon: 'scroll' | 'shield' | 'ticket' | 'swap' | 'rune' | 'chest'; title: string; text: string; source: Source }
export const STEPS: Step[] = [
  { icon: 'scroll', title: 'Invoque tout', text: '50 parchemins au début. Jamais deux fois le même monstre.', source: NOTE },
  { icon: 'shield', title: 'Pose ta défense', text: 'Obligatoire pour jouer. Une défense battue ne coûte aucun point.', source: NOTE },
  { icon: 'swap', title: 'Vise l’attribut opposé', text: 'Lumière contre Ténèbres, et l’inverse.', source: RULES },
  { icon: 'ticket', title: 'Joue, même pour perdre', text: 'Parchemins et runes viennent du nombre de combats.', source: NOTE },
  { icon: 'rune', title: 'Grave tes runes gagnées', text: 'Elles remplacent celles d’origine. Ni artéfact ni relique ici.', source: NOTE },
  { icon: 'chest', title: 'Garde une rune', text: 'Un ticket d’échange en envoie une sur ton vrai compte.', source: NOTE },
];

/** Saison en cours, ou null entre deux saisons. */
export const dimensionSeason = (now: number) => DIMENSION_SEASONS.find((s) => now >= Date.parse(s.starts) && now < Date.parse(s.ends)) ?? null;
/** Combats encore possibles avant la fin : invitations en main, plus une toutes les cinq heures. */
export const battlesLeft = (invitations: number, now: number, ends: string) => invitations + Math.max(0, Math.floor((Date.parse(ends) - now) / (ENERGY.hours * 3_600_000)));
