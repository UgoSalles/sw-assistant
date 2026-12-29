import type { Goal } from '../engine/optimizer';
import type { Unit } from '../import/account';
import type { Bestiary } from './monsters';
import { grown } from './teams';

interface KitFile {
  fetchedAt: string;
  effects: Record<string, [name: string, type: string]>;
  skillMax: Record<string, number>;
  kits: Record<string, { effects: number[]; scales: string[]; leader: [string, number, string, string | null] | null }>;
}

export interface Kits {
  fetchedAt: string;
  effects: (master: number) => string[];
  roles: (master: number) => Role[];
  /** Ce que les runes doivent viser : un monstre dont les dégâts dépendent de la DEF ou des PV n'est pas runé en ATQ. */
  goal: (master: number, wanted: Goal) => Goal;
  /** Améliorations de compétences encore possibles. */
  skillUps: (unit: Unit) => number;
  /** Bonus de leader : statistique, valeur en %, lieu, élément. */
  leader: (master: number) => [string, number, string, string | null] | null;
}

/** Rôles déduits des effets listés par SWARFARM, sans regarder la cible ni les conditions (estimé). */
export const ROLES = {
  'Baisse de DEF': ['Decrease DEF'],
  'Retrait de bonus': ['Remove Buff', 'Steal Buff'],
  'Contrôle': ['Stun', 'Freeze', 'Sleep', 'Provoke', 'Silence', 'Decrease ATB', 'Absorb ATB', 'Oblivion'],
  'Barre ou VIT': ['Increase ATB', 'Increase ATK SPD'],
  'Soin': ['Heal', 'Recovery'],
  'Protection': ['Immunity', 'Cleanse', 'Shield', 'Invincible', 'Increase DEF', 'Endure', 'Soul Protection', 'Revive'],
} as const;
export type Role = keyof typeof ROLES;

const ICARU = new Set([11011, 11031]);

const LABELS: Record<string, string> = {
  'Increase ATK': "hausse d'ATQ", 'Increase DEF': 'hausse de DEF', 'Increase SPD': 'hausse de VIT', 'Decrease DEF': 'baisse de DEF',
  'Decrease ATK': "baisse d'ATQ", 'Decrease SPD': 'baisse de VIT', 'Decrease ATB': "baisse de la barre d'attaque", 'Increase ATB': "hausse de la barre d'attaque",
  'Increase Glancing Hit Chance': 'coups ratés', Immunity: 'immunité', Cleanse: 'purification', Heal: 'soin', Counter: 'contre-attaque',
  'Ally Attack': 'attaque avec un allié', 'Additional Turn': 'tour supplémentaire', 'Additional Attack': 'attaque supplémentaire', 'Reduce Cooltime': 'réduction de recharge',
};

export const loadKits = async (): Promise<Kits> => {
  const res = await fetch(`${import.meta.env.BASE_URL}data/kits.json`);
  if (!res.ok) throw new Error('La liste des compétences est introuvable.');
  const file = (await res.json()) as KitFile;
  const names = (master: number) => (file.kits[master]?.effects ?? []).flatMap((id) => file.effects[id]?.[0] ?? []);
  return {
    fetchedAt: file.fetchedAt,
    goal: (master, wanted) => {
      const scales = file.kits[master]?.scales ?? [];
      if (wanted !== 'damage') return wanted;
      // Icaru : ses dégâts sont en ATQ, mais le nombre d'alliés qu'il fait attaquer dépend de sa DEF (texte de « Team Up »).
      if (scales.includes('DEF') || ICARU.has(master)) return 'defense';
      return scales.includes('MAX HP') ? 'tank' : 'damage';
    },
    skillUps: (unit) => unit.skills.reduce((n, [id, level]) => n + Math.max(0, (file.skillMax[id] ?? level) - level), 0),
    leader: (master) => file.kits[master]?.leader ?? null,
    roles: (master) => {
      const own = new Set(names(master));
      return (Object.keys(ROLES) as Role[]).filter((role) => ROLES[role].some((effect) => own.has(effect)));
    },
    effects: (master) => names(master).map((name) => LABELS[name] ?? name),
  };
};

export interface Substitute { unit: Unit; shared: string[]; lost: string[] }

/** Monstres possédés qui partagent le plus d'effets avec celui de la référence. Ne compare ni la puissance ni les conditions des compétences. */
export const substitutes = (reference: number, units: Unit[], kits: Kits, bestiary: Bestiary, allowed: (unit: Unit) => boolean): Substitute[] => {
  const wanted = kits.effects(reference);
  const seen = new Set<string>();
  return units
    .filter((unit) => allowed(unit))
    .map((unit) => {
      const own = new Set(kits.effects(grown(unit.master, bestiary)));
      return { unit, shared: wanted.filter((e) => own.has(e)), lost: wanted.filter((e) => !own.has(e)) };
    })
    .filter((s) => s.shared.length > 0)
    .sort((a, b) => b.shared.length - a.shared.length || b.unit.stars - a.unit.stars || b.unit.level - a.unit.level)
    .filter(({ unit }) => {
      const { name, element } = bestiary(grown(unit.master, bestiary));
      const key = `${name}/${element}`;
      return !seen.has(key) && seen.add(key);
    });
};
