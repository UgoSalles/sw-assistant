import { trimExport } from './trim.mjs';

export type Effect = [stat: number, value: number, gemmed?: number, grind?: number];

export interface Rune {
  id: number;
  unit: number | null;
  slot: number;
  set: number;
  grade: number;
  quality: number;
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
  level: number;
  main: Effect;
  subs: Effect[];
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
