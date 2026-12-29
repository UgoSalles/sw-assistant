export type Element = 'Water' | 'Fire' | 'Wind' | 'Light' | 'Dark';

export interface Monster {
  name: string;
  element: Element | null;
  natural: number | null;
  archetype: string;
  awakened: boolean;
  /** Miniature affichée depuis SWARFARM, jamais copiée dans ce dépôt. */
  image: string | null;
}

interface MonsterFile {
  fetchedAt: string;
  monsters: Record<string, [string, Element, number, string, number, string]>;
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
      return row ? { name: row[0], element: row[1], natural: row[2], archetype: row[3], awakened: row[4] > 0, image: `https://swarfarm.com/static/herders/images/monsters/${row[5]}` } : { name: `Monstre inconnu (${master})`, element: null, natural: null, archetype: '', awakened: false, image: null };
    },
  };
};
