export type Element = 'Water' | 'Fire' | 'Wind' | 'Light' | 'Dark';

export interface Monster {
  name: string;
  element: Element | null;
  natural: number | null;
}

interface MonsterFile {
  fetchedAt: string;
  monsters: Record<string, [string, Element, number, string, number]>;
}

export const ELEMENT_LABELS: Record<Element, string> = { Water: 'Eau', Fire: 'Feu', Wind: 'Vent', Light: 'Lumière', Dark: 'Ténèbres' };

export type Bestiary = (master: number) => Monster;

export const loadBestiary = async (): Promise<{ lookup: Bestiary; fetchedAt: string }> => {
  const res = await fetch(`${import.meta.env.BASE_URL}data/monsters.json`);
  if (!res.ok) throw new Error('La liste des monstres est introuvable.');
  const file = (await res.json()) as MonsterFile;
  return {
    fetchedAt: file.fetchedAt,
    lookup: (master) => {
      const row = file.monsters[master];
      return row ? { name: row[0], element: row[1], natural: row[2] } : { name: `Monstre inconnu (${master})`, element: null, natural: null };
    },
  };
};
