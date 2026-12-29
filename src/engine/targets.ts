import type { Kits } from '../gamedata/kits';
import type { Bestiary } from '../gamedata/monsters';
import { SETS } from '../gamedata/runes';
import { findMember, grown, minSpeed, type Member, type Team } from '../gamedata/teams';
import type { Account, Stats, Unit } from '../import/account';
import type { Target } from './optimizer';
import { buildStats } from './stats';

export const FOUR_SETS = Object.entries(SETS).filter(([, s]) => s.size === 4).map(([id]) => Number(id));

export const worn = (unit: Unit, account: Account) => ({
  runes: account.runes.filter((r) => r.unit === unit.id),
  artifacts: account.artifacts.filter((a) => a.unit === unit.id),
});

/** Ce que dit le guide ; à défaut, le set de 4 et la vitesse que le monstre a déjà. */
export const wishes = (member: Member, unit: Unit, account: Account, ordered = false): { sets: number[]; min: Partial<Stats>; maxSpd?: number } => {
  const { runes, artifacts } = worn(unit, account);
  const current = FOUR_SETS.filter((id) => runes.filter((r) => r.set === id).length >= 4);
  const spd = minSpeed(member, unit) || (member.sets || ordered || !runes.length ? 0 : buildStats(unit.base, runes, artifacts).total.spd);
  const needs = Object.fromEntries((member.needs ?? []).flatMap((n) => (n.min ? [[n.stat, n.min]] : [])));
  const maxSpd = member.needs?.find((n) => n.stat === 'spd')?.max;
  return { sets: member.sets ?? current, min: { ...(spd && { spd }), ...(member.acc && { acc: member.acc }), ...(member.cr && { cr: member.cr }), ...needs }, ...(maxSpd && { maxSpd }) };
};

/** Bonus de vitesse en donjon : totem au maximum (15 %) et leader. */
export const speedBonus = (leader: Unit | null | undefined, kits: Kits | null, areas = ['Dungeon', 'General']) => {
  const lead = leader && kits?.leader(leader.master);
  return 0.15 + (lead && lead[0] === 'Attack Speed' && areas.includes(lead[2]) ? lead[1] : 0) / 100;
};

/** La source donne-t-elle au moins un set ou un seuil ? Sinon, aucun verdict n'est possible. */
export const isStrict = (team: Team) => team.members.some((m) => m.sets || m.needs?.length || m.dungeonSpd || m.bonusSpd || m.spd || m.acc || m.cr);

/** Cibles de calcul d'une équipe complète, ou null s'il manque un monstre. */
export const teamTargets = (team: Team, account: Account, bestiary: Bestiary, kits: Kits, chosen?: number[]): Target[] | null => {
  const list = team.members.map((member, i): Target | null => {
    const unit = chosen ? account.units.find((u) => u.id === chosen[i]) : findMember(member, account.units, bestiary);
    if (!unit) return null;
    return { unit, artifacts: worn(unit, account).artifacts, goal: kits.goal(grown(unit.master, bestiary), member.goal), ...wishes(member, unit, account, team.ordered) };
  });
  return list.every((t) => t !== null) ? list as Target[] : null;
};
