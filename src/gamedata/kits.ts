import type { Unit } from '../import/account';
import type { Bestiary } from './monsters';

interface KitFile {
  fetchedAt: string;
  effects: Record<string, [name: string, type: string]>;
  kits: Record<string, { effects: number[]; scales: string[]; leader: [string, number, string, string | null] | null }>;
}

export interface Kits {
  fetchedAt: string;
  effects: (master: number) => string[];
}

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
  return {
    fetchedAt: file.fetchedAt,
    effects: (master) => (file.kits[master]?.effects ?? []).flatMap((id) => {
      const name = file.effects[id]?.[0];
      return name ? [LABELS[name] ?? name] : [];
    }),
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
      const own = new Set(kits.effects(unit.master));
      return { unit, shared: wanted.filter((e) => own.has(e)), lost: wanted.filter((e) => !own.has(e)) };
    })
    .filter((s) => s.shared.length > 0)
    .sort((a, b) => b.shared.length - a.shared.length || b.unit.stars - a.unit.stars || b.unit.level - a.unit.level)
    .filter(({ unit }) => {
      const { name, element } = bestiary(unit.master);
      const key = `${name}/${element}`;
      return !seen.has(key) && seen.add(key);
    });
};
