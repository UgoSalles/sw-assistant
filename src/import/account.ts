import { trimExport } from './trim.mjs';

export type Effect = [stat: number, value: number, gemmed?: number, grind?: number];

export interface Rune {
  id: number;
  unit: number | null;
  slot: number;
  set: number;
  grade: number;
  quality: number;
  /** Qualité d'origine, inconnue dans les exports faits avant le 29 décembre 2026. */
  origin?: number | null;
  level: number;
  main: Effect;
  innate: Effect | null;
  subs: Effect[];
}

export interface Artifact {
  id: number;
  unit: number | null;
  type: number;
  attribute: number;
  style: number;
  quality: number;
  origin?: number;
  level: number;
  main: Effect;
  subs: Effect[];
}

export interface Relic {
  id: number;
  type: number;
  level: number;
  durability: number;
  main: [stat: number, percent: number];
  sub: [type: number, per: number, value: number];
}

export interface Deck {
  type: number;
  sub: number;
  units: number[];
  leader: number | null;
  equip: { unit: number; runes: number[]; artifacts: number[] }[];
}

export interface Stats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  cr: number;
  cd: number;
  res: number;
  acc: number;
}

export interface Unit {
  id: number;
  master: number;
  stars: number;
  level: number;
  stored: boolean;
  relic?: number | null;
  base: Stats;
  skills: [number, number][];
}

export interface Equipped {
  id: number;
  unit: number;
}

export interface Account {
  format: number;
  exportedAt: string;
  units: Unit[];
  runes: Rune[];
  artifacts: Artifact[];
  worldArena: { runes: Equipped[]; artifacts: Equipped[] };
  sections: string[];
  // Absents des exports faits avant le 29 décembre 2026.
  relics?: Relic[];
  crafts?: [kind: number, code: number, amount: number][];
  decks?: Deck[];
  recent?: Deck[];
  siege?: Deck[];
  raidBest?: { raid: number; stage: number; ms: number; units: number[] }[];
  /** Monstres de la défense d'arène. */
  defense?: number[];
  /** Favoris du mode World Arena. */
  favorites?: number[];
  /** Compteurs au moment de l'export : [actuel, maximum]. */
  agenda?: Agenda;
}

export interface Agenda {
  energy: [number, number] | null;
  arena: [number, number] | null;
  dimension: [number, number] | null;
  dimensionArena: { invitations: number; battles: number; scrolls: number; ends: string | null } | null;
}

/** Accepte l'export complet de SWEX ou le fichier déjà allégé par le plugin. */
export const readAccount = (text: string, fallbackDate: string): Account => {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("Ce fichier n'est pas un JSON lisible.");
  }
  if (raw && typeof raw === 'object' && 'format' in raw) {
    const account = raw as Account;
    if (account.format !== 1 || !Array.isArray(account.units) || !Array.isArray(account.runes) || !Array.isArray(account.artifacts)) {
      throw new Error("Format d'export inconnu : mets l'appli et le plugin à jour.");
    }
    return account;
  }
  return trimExport(raw, fallbackDate) as Account;
};
