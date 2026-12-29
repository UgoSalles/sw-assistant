import { arenaAccount } from '../gamedata/arena';
import type { Kits } from '../gamedata/kits';
import type { Bestiary } from '../gamedata/monsters';
import { PVE } from '../gamedata/pve';
import { grown } from '../gamedata/teams';
import type { Account } from '../import/account';
import type { Context } from './craft';
import { options } from './plan';
import { reservedRunes } from './state';
import { speedBonus, teamTargets, wishes, worn } from './targets';

/** Les usages d'une rune à créer : une équipe prête par contenu PvE, ses favoris World Arena, sa défense. */
export const craftContexts = (account: Account, bestiary: Bestiary, kits: Kits): Context[] => {
  const locked = new Set(reservedRunes(account).map((r) => r.id));
  const pve = PVE.flatMap((content): Context[] => {
    // Une équipe seulement estimée ne doit pas décider d'une rune unique.
    const option = options(content, account, bestiary, kits).find((o) => o.from !== 'built' && !o.missing.length && !o.growing.length);
    const targets = option && teamTargets(option.team, account, bestiary, kits, option.chosen);
    if (!option || !targets) return [];
    const leader = option.team.leader === undefined ? null : targets[option.team.leader]!.unit;
    return [{ id: content.id, name: content.name, targets, runes: account.runes, options: { locked, maxChanges: null, ...(option.team.ordered && { turnOrder: speedBonus(leader, kits) }) } }];
  });
  const fixed = (id: string, name: string, from: Account, units: number[]): Context[] => {
    const targets = from.units.filter((u) => units.includes(u.id) && worn(u, from).runes.length === 6).map((unit) => {
      const master = grown(unit.master, bestiary);
      const m = bestiary(master);
      const goal = kits.goal(master, m.archetype === 'Attack' ? 'damage' : m.archetype === 'Support' ? 'speed' : 'tank');
      return { unit, artifacts: worn(unit, from).artifacts, goal, ...wishes({ name: m.name, element: m.element ?? 'Water', master, goal }, unit, from) };
    });
    return targets.length ? [{ id, name, targets, runes: from.runes, options: { locked: new Set(), maxChanges: null }, fixed: true }] : [];
  };
  return [...pve, ...fixed('world-arena', 'World Arena', arenaAccount(account), account.favorites ?? []), ...fixed('defense', 'Défense d’arène', account, account.defense ?? [])];
};
