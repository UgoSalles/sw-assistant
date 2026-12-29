import type { Stats } from '../import/account';

export type StatKey = keyof Stats;

/** Codes de statistiques de l'export (table de correspondance de SWEX 1.1.0). */
export const EFFECTS: Record<number, { stat: StatKey; percent: boolean; label: string }> = {
  1: { stat: 'hp', percent: false, label: 'PV' },
  2: { stat: 'hp', percent: true, label: 'PV %' },
  3: { stat: 'atk', percent: false, label: 'ATQ' },
  4: { stat: 'atk', percent: true, label: 'ATQ %' },
  5: { stat: 'def', percent: false, label: 'DEF' },
  6: { stat: 'def', percent: true, label: 'DEF %' },
  8: { stat: 'spd', percent: false, label: 'VIT' },
  9: { stat: 'cr', percent: false, label: 'Taux crit.' },
  10: { stat: 'cd', percent: false, label: 'Dgts crit.' },
  11: { stat: 'res', percent: false, label: 'RES' },
  12: { stat: 'acc', percent: false, label: 'PRÉ' },
};

export const STAT_LABELS: Record<StatKey, string> = {
  hp: 'PV', atk: 'ATQ', def: 'DEF', spd: 'VIT', cr: 'Taux crit.', cd: 'Dgts crit.', res: 'Résistance', acc: 'Précision',
};

interface RuneSet {
  name: string;
  size: 2 | 4;
  /** Bonus visible sur la fiche du monstre. Les autres sets agissent seulement en combat. */
  bonus?: { stat: StatKey; value: number; percent: boolean };
}

export const SETS: Record<number, RuneSet> = {
  1: { name: 'Energy', size: 2, bonus: { stat: 'hp', value: 15, percent: true } },
  2: { name: 'Guard', size: 2, bonus: { stat: 'def', value: 15, percent: true } },
  3: { name: 'Swift', size: 4, bonus: { stat: 'spd', value: 25, percent: true } },
  4: { name: 'Blade', size: 2, bonus: { stat: 'cr', value: 12, percent: false } },
  5: { name: 'Rage', size: 4, bonus: { stat: 'cd', value: 40, percent: false } },
  6: { name: 'Focus', size: 2, bonus: { stat: 'acc', value: 20, percent: false } },
  7: { name: 'Endure', size: 2, bonus: { stat: 'res', value: 20, percent: false } },
  8: { name: 'Fatal', size: 4, bonus: { stat: 'atk', value: 35, percent: true } },
  10: { name: 'Despair', size: 4 },
  11: { name: 'Vampire', size: 4 },
  13: { name: 'Violent', size: 4 },
  14: { name: 'Nemesis', size: 2 },
  15: { name: 'Will', size: 2 },
  16: { name: 'Shield', size: 2 },
  17: { name: 'Revenge', size: 2 },
  18: { name: 'Destroy', size: 2 },
  19: { name: 'Fight', size: 2 },
  20: { name: 'Determination', size: 2 },
  21: { name: 'Enhance', size: 2 },
  22: { name: 'Accuracy', size: 2 },
  23: { name: 'Tolerance', size: 2 },
  24: { name: 'Seal', size: 2 },
};

/** Remplace la rune qui manque à un seul set. Une par monstre (gacha.gg, relevé le 2026-12-28). */
export const INTANGIBLE = 25;
export const setName = (id: number) => SETS[id]?.name ?? (id === INTANGIBLE ? 'Intangible' : `Set ${id}`);

export const QUALITIES: Record<number, string> = { 1: 'Normale', 2: 'Magique', 3: 'Rare', 4: 'Héroïque', 5: 'Légendaire' };
/** Les runes anciennes ont une qualité de 11 à 15. */
export const plainQuality = (quality: number) => (quality > 10 ? quality - 10 : quality);
/** Statistiques qui acceptent une meule. */
export const GRINDABLE = new Set([1, 2, 3, 4, 5, 6, 8]);

/** Maximum d'une statistique secondaire sur une rune 6★ (SWEX 1.1.0). */
export const SUB_MAX: Record<number, number> = { 1: 1875, 2: 40, 3: 100, 4: 40, 5: 100, 6: 40, 8: 30, 9: 30, 10: 35, 11: 40, 12: 40 };
export const MAIN_MAX: Record<number, readonly number[]> = {
  1: [804, 1092, 1380, 1704, 2088, 2448],
  2: [18, 20, 38, 43, 51, 63], 4: [18, 20, 38, 43, 51, 63], 6: [18, 20, 38, 43, 51, 63],
  3: [54, 74, 93, 113, 135, 160], 5: [54, 74, 93, 113, 135, 160],
  8: [18, 19, 25, 30, 39, 42], 9: [18, 20, 37, 41, 47, 58], 10: [20, 37, 43, 58, 65, 80],
  11: [18, 20, 38, 44, 51, 64], 12: [18, 20, 38, 44, 51, 64],
};
