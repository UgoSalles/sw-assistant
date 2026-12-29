import { CITED } from '../gamedata/arena';
import { CAIROS } from '../gamedata/cairos';
import type { Bestiary } from '../gamedata/monsters';
import { INFERATH } from '../gamedata/inferath';
import { findMember, growth, type Member, type Team } from '../gamedata/teams';
import type { Account, Rune, Unit } from '../import/account';
import { runeEfficiency } from './stats';

export interface News { title: string; url: string; date: string; balance: boolean }

/** Contenus pour lesquels l'appli connaît une équipe publiée. */
const CONTENTS: { id: string; name: string; tab: 'inferath' | 'cairos'; icon?: string; teams: Team[] }[] = [
  { id: 'inferath', name: 'Inferath', tab: 'inferath', teams: [INFERATH.team] },
  ...CAIROS.map((d) => ({ id: d.id, name: d.name, tab: 'cairos' as const, icon: d.icon, teams: d.teams })),
];

export interface Growing { unit: Unit; member: Member; todo: string[] }

/** Où en est le compte sur une équipe : prêts, possédés mais à monter, absents. */
export const teamState = (team: Team, account: Account, bestiary: Bestiary) => {
  const ready: Unit[] = [];
  const growing: Growing[] = [];
  const missing: Member[] = [];
  for (const member of team.members) {
    const unit = findMember(member, account.units, bestiary);
    if (!unit) { missing.push(member); continue; }
    const todo = growth(unit, bestiary, member.second);
    if (todo.length) growing.push({ unit, member, todo }); else ready.push(unit);
  }
  return { ready, growing, missing };
};

/** Équipe publiée la plus proche du compte pour chaque contenu : d'abord le moins d'absents, puis le moins de monstres à monter. */
export const contentProgress = (account: Account, bestiary: Bestiary) =>
  CONTENTS.map((content) => {
    const teams = content.teams.map((team) => ({ content, team, ...teamState(team, account, bestiary) }));
    return teams.reduce((best, t) => (t.missing.length - best.missing.length || t.growing.length - best.growing.length) < 0 ? t : best);
  });

/** Monstres possédés à monter. En tête, ceux qui complètent une équipe, puis ceux d'un contenu pas encore jouable. */
export const monstersToFinish = (account: Account, bestiary: Bestiary) => {
  const playable = new Set(contentProgress(account, bestiary).filter((c) => !c.missing.length && !c.growing.length).map((c) => c.content.name));
  const found = new Map<number, { unit: Unit; todo: string[]; contents: string[]; completes: string[]; still: string[] }>();
  const add = (unit: Unit, todo: string[], content: string, still: string[] | null) => {
    const known = found.get(unit.id) ?? { unit, todo: [], contents: [], completes: [], still: [] };
    const join = (a: string[], b: string[]) => [...new Set([...a, ...b])];
    found.set(unit.id, { unit, todo: join(known.todo, todo), contents: join(known.contents, [content]), completes: join(known.completes, still?.length === 0 ? [content] : []), still: join(known.still, still ?? []) });
  };
  for (const content of CONTENTS) {
    for (const team of content.teams) {
      const { growing, missing } = teamState(team, account, bestiary);
      for (const { unit, member, todo } of growing) add(unit, todo, content.name, [...missing, ...growing.map((g) => g.member).filter((m) => m !== member)].map((m) => m.name));
    }
  }
  for (const [name, element] of CITED.monsters) {
    const unit = findMember({ name, element }, account.units, bestiary);
    const todo = unit ? growth(unit, bestiary) : [];
    if (unit && todo.length) add(unit, todo, 'World Arena', null);
  }
  const useful = (m: { contents: string[] }) => m.contents.filter((c) => !playable.has(c)).length;
  return [...found.values()].sort((a, b) => b.completes.length - a.completes.length || useful(b) - useful(a) || b.contents.length - a.contents.length || a.todo.length - b.todo.length);
};

/** Runes 6★ sous +12 déjà au-dessus de la moyenne de tes runes montées. */
export const runesToUpgrade = (account: Account): Rune[] => {
  const done = account.runes.filter((r) => r.level >= 12);
  if (done.length === 0) return [];
  const average = done.reduce((n, r) => n + runeEfficiency(r), 0) / done.length;
  return account.runes
    .filter((r) => r.level < 12 && r.grade % 10 === 6 && runeEfficiency(r) >= average)
    .sort((a, b) => runeEfficiency(b) - runeEfficiency(a));
};
