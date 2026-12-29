import type { Kits, Role } from '../gamedata/kits';
import type { Bestiary, Element, Monster } from '../gamedata/monsters';
import type { SkillBook } from '../gamedata/skills';
import { grown, type Source, type Team } from '../gamedata/teams';
import type { Account, Unit } from '../import/account';
import { synergies, type Piece, type Reason } from './coach';
import { runeEfficiency, buildStats } from './stats';

export interface Fighter { unit: Unit; monster: Monster; piece: Piece; spd: number; runes: number; quality: number; roles: Role[]; cited: boolean; attacker: boolean }
export type Side = 'attack' | 'defense' | 'draft';
export interface Proposal { units: number[]; reasons: Reason[]; roles: Role[]; missing: Role[]; leader: { unit: number; text: string } | null; source: Source | null; title: string }

const starters: Source = { label: 'SWStarters', url: 'https://swstarters.com/guides/summoners-war-tier-list/', date: '2026-12-27', confidence: 'guide' };
type Who = [name: string, element: Element];
/** Noyaux publiés. Le guide laisse libre « n'importe quel attaquant » : l'appli prend le mieux équipé. */
const CORES: { place: 'siege' | 'arena'; side: Side; title: string; core: Who[][]; attackers: number }[] = [
  { place: 'siege', side: 'attack', title: 'Mihyang, Adriana et un attaquant', core: [[['Mihyang', 'Water']], [['Adriana', 'Water'], ['Chilling', 'Water']]], attackers: 1 },
  { place: 'siege', side: 'attack', title: 'Orochi, Bernard et Mork', core: [[['Orochi', 'Wind']], [['Bernard', 'Wind']], [['Mork', 'Water']]], attackers: 0 },
  { place: 'siege', side: 'attack', title: 'Galleon, Tiana et un attaquant', core: [[['Galleon', 'Water']], [['Tiana', 'Wind']]], attackers: 1 },
  { place: 'arena', side: 'attack', title: 'Équipe rapide du guide', core: [[['Tiana', 'Wind'], ['Zaiross', 'Fire'], ['Chilling', 'Water'], ['Clara', 'Fire']], [['Galleon', 'Water']], [['Lushen', 'Wind']]], attackers: 1 },
];
/** Monstres cités par le même guide pour chaque usage. */
export const NAMED: Record<'arena-attack' | 'arena-defense' | 'siege-defense', Who[]> = {
  'arena-attack': [['Tiana', 'Wind'], ['Adriana', 'Water'], ['Zaiross', 'Fire'], ['Sonia', 'Wind'], ['Driana', 'Wind'], ['Chilling', 'Water'], ['Lushen', 'Wind'], ['Galleon', 'Water'], ['Clara', 'Fire']],
  'arena-defense': [['Leo', 'Wind'], ['Triton', 'Wind'], ['Ereshion', 'Wind'], ['Vanessa', 'Fire'], ['51LV3R', 'Light'], ['Lora', 'Light'], ['Christine', 'Light'], ['Freuen', 'Light']],
  'siege-defense': [['Morris', 'Wind'], ['Solveig', 'Fire']],
};
export const NAMED_SOURCE = starters;

const same = (m: Monster, [name, element]: Who) => m.name === name && m.element === element;

/** Monstres 6★ prêts à se battre, avec l'équipement du compte donné (normal ou World Arena). */
export const fighters = (account: Account, bestiary: Bestiary, kits: Kits, book: SkillBook, cited: Who[]): Fighter[] => {
  const best = new Map<string, Fighter>();
  const runesOf = new Map<number, Account['runes']>();
  for (const r of account.runes) if (r.unit !== null) runesOf.set(r.unit, [...(runesOf.get(r.unit) ?? []), r]);
  for (const unit of account.units.filter((u) => u.stars === 6)) {
    const monster = bestiary(unit.master);
    const runes = runesOf.get(unit.id) ?? [];
    const { spd, res } = buildStats(unit.base, runes, account.artifacts.filter((a) => a.unit === unit.id)).total;
    const fighter: Fighter = {
      unit, monster, spd, runes: runes.length, quality: runes.reduce((n, r) => n + runeEfficiency(r), 0) / 6, roles: kits.roles(unit.master),
      cited: cited.some((w) => same(monster, w)), attacker: monster.archetype === 'Attack',
      piece: { key: String(unit.id), monster, skills: book.of(grown(unit.master, bestiary)), spd, res },
    };
    const key = `${monster.name}/${monster.element}`;
    const known = best.get(key);
    if (!known || fighter.runes > known.runes || (fighter.runes === known.runes && fighter.quality > known.quality)) best.set(key, fighter);
  }
  return [...best.values()].sort((a, b) => Number(b.runes === 6) - Number(a.runes === 6) || Number(b.cited) - Number(a.cited) || b.quality - a.quality);
};

const LEADER_STATS: Record<string, string> = { 'Attack Speed': 'VIT', 'Attack Power': 'ATQ', HP: 'PV', Defense: 'DEF', 'Critical Rate': 'Taux crit.', 'Critical DMG': 'Dgts crit.', Resistance: 'Résistance', Accuracy: 'Précision' };
/** Lieu où un bonus de leader agit, dans les codes de SWARFARM. */
export const leaderOf = (team: Fighter[], kits: Kits, areas: string[]) => {
  const value = (f: Fighter) => { const l = kits.leader(f.unit.master); return l && areas.includes(l[2]) ? l[1] * (l[0] === 'Attack Speed' ? 1.5 : 1) : 0; };
  const top = [...team].sort((a, b) => value(b) - value(a))[0];
  if (!top || !value(top)) return null;
  const skill = kits.leader(top.unit.master)!;
  return { unit: top.unit.id, text: `${LEADER_STATS[skill[0]] ?? skill[0]} +${skill[1]} %` };
};

/** Rôles qui comptent le plus selon l'usage (choix de l'appli). */
const WANTED: Record<Side, Partial<Record<Role, number>>> = {
  attack: { 'Barre ou VIT': 3, 'Retrait de bonus': 3, 'Baisse de DEF': 3, Protection: 1 },
  defense: { Protection: 3, Contrôle: 3, Soin: 2, 'Barre ou VIT': 2, 'Retrait de bonus': 1 },
  draft: { 'Retrait de bonus': 2, Contrôle: 2, Protection: 2, 'Barre ou VIT': 2, 'Baisse de DEF': 2, Soin: 2 },
};

const rate = (team: Fighter[], side: Side, kits: Kits, areas: string[]) => {
  const covered = new Set(team.flatMap((f) => f.roles));
  const roles = Object.entries(WANTED[side]).reduce((n, [role, weight]) => n + (covered.has(role as Role) ? weight : 0), 0);
  const hitters = team.filter((f) => f.attacker).length;
  const balance = hitters === 0 ? -4 : side === 'attack' ? Math.min(hitters, 2) * 1.5 : hitters > team.length / 2 ? -2 : 1;
  const links = new Set(synergies(team.map((f) => f.piece), 8).map((r) => r.rule)).size;
  return roles + balance + links * 0.8 + team.reduce((n, f) => n + (f.cited ? 2.5 : 0) + f.quality / 40, 0) + (leaderOf(team, kits, areas) ? 1.5 : 0);
};

interface Ask { size: number; count: number; side: Side; areas: string[]; place?: 'siege' | 'arena'; /** Chaque monstre une seule fois. */ disjoint?: boolean }

/** Équipes proposées avec ses monstres déjà runés : noyaux publiés d'abord, puis équipes construites par rôles et synergies (estimé). */
export const propose = (all: Fighter[], kits: Kits, ask: Ask): Proposal[] => {
  const pool = all.filter((f) => f.runes === 6 && f.unit.level === 40);
  const used = new Set<number>();
  const out: { team: Fighter[]; source: Source | null; title: string }[] = [];
  const free = () => (ask.disjoint ? pool.filter((f) => !used.has(f.unit.id)) : pool);
  const take = (team: Fighter[], source: Source | null, title: string) => { out.push({ team, source, title }); team.forEach((f) => used.add(f.unit.id)); };

  for (const c of CORES.filter((x) => x.place === ask.place && x.side === ask.side)) {
    const left = free();
    const team: Fighter[] = [];
    for (const options of c.core) { const f = options.flatMap((w) => left.find((x) => same(x.monster, w)) ?? [])[0]; if (f) team.push(f); }
    if (team.length < c.core.length) continue;
    const hitters = left.filter((f) => f.attacker && !team.includes(f)).sort((a, b) => Number(b.cited) - Number(a.cited) || b.quality - a.quality).slice(0, c.attackers);
    if (team.length + hitters.length === ask.size && out.length < ask.count) take([...team, ...hitters], starters, c.title);
  }

  const heads = new Map<number, number>();
  while (out.length < ask.count) {
    const left = free().slice(0, 45);
    let best: { team: Fighter[]; score: number } | null = null;
    for (const seed of left.slice(0, 14)) {
      const team = [seed];
      while (team.length < ask.size) {
        let next: { f: Fighter; score: number } | null = null;
        for (const f of left) {
          if (team.includes(f)) continue;
          const score = rate([...team, f], ask.side, kits, ask.areas) - (heads.get(f.unit.id) ?? 0) * 2.5;
          if (!next || score > next.score) next = { f, score };
        }
        if (!next) break;
        team.push(next.f);
      }
      if (team.length < ask.size || out.some((o) => o.team.filter((f) => team.includes(f)).length >= ask.size - 1)) continue;
      const score = rate(team, ask.side, kits, ask.areas) - team.reduce((n, f) => n + (heads.get(f.unit.id) ?? 0) * 2.5, 0);
      if (!best || score > best.score) best = { team, score };
    }
    if (!best) break;
    best.team.forEach((f) => heads.set(f.unit.id, (heads.get(f.unit.id) ?? 0) + 1));
    take(best.team, null, `Équipe ${out.length + 1}`);
  }

  return out.map(({ team, source, title }) => {
    const order = [...team].sort((a, b) => b.spd - a.spd);
    const covered = new Set(team.flatMap((f) => f.roles));
    const wanted = Object.keys(WANTED[ask.side]) as Role[];
    return { units: order.map((f) => f.unit.id), reasons: synergies(order.map((f) => f.piece), 3), roles: wanted.filter((r) => covered.has(r)), missing: wanted.filter((r) => !covered.has(r)), leader: leaderOf(team, kits, ask.areas), source, title };
  });
};

/** Équipe libre, prête pour le calcul des runes. */
export const asTeam = (units: number[], account: Account, bestiary: Bestiary, title: string, source: Source = starters): Team => ({
  id: units.join(), title, source,
  members: units.map((id) => {
    const unit = account.units.find((u) => u.id === id)!;
    const m = bestiary(grown(unit.master, bestiary));
    return { name: m.name, element: m.element!, master: unit.master, goal: m.archetype === 'Attack' ? 'damage' : m.archetype === 'Support' ? 'speed' : 'tank' };
  }),
});
