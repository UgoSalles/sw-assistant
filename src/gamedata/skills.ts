interface SkillFile {
  fetchedAt: string;
  skills: Record<string, [name: string, slot: number, passive: 0 | 1, cooltime: number, aoe: 0 | 1, effects: [number, string][], text: string]>;
  monsters: Record<string, number[]>;
}

export interface Skill { id: number; name: string; slot: number; passive: boolean; effects: { name: string; self: boolean }[]; text: string }
export interface SkillBook { fetchedAt: string; of: (master: number) => Skill[]; masters: number[] }

/** Compétences des monstres éveillés, avec leur texte du jeu en anglais (SWARFARM). */
export const loadSkills = async (): Promise<SkillBook> => {
  const [book, kits] = await Promise.all(['skills', 'kits'].map(async (file) => {
    const res = await fetch(`${import.meta.env.BASE_URL}data/${file}.json`);
    if (!res.ok) throw new Error('Les compétences sont introuvables.');
    return res.json();
  })) as [SkillFile, { effects: Record<string, [string, string]> }];
  return {
    fetchedAt: book.fetchedAt,
    masters: Object.keys(book.monsters).map(Number),
    of: (master) => (book.monsters[master] ?? []).flatMap((id) => {
      const row = book.skills[id];
      return row ? [{ id, name: row[0], slot: row[1], passive: row[2] === 1, effects: row[5].flatMap(([e, self]) => (kits.effects[e] ? [{ name: kits.effects[e][0], self: self === 's' }] : [])), text: row[6] }] : [];
    }),
  };
};
