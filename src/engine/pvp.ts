import { BUILDS, LINKS, TEMPLATES, type Link, type Slot, type Template, type Who } from '../gamedata/arena';
import type { Kits, Role } from '../gamedata/kits';
import type { Bestiary, Monster } from '../gamedata/monsters';
import type { SkillBook } from '../gamedata/skills';
import { findMember, grown, growth, type Member, type Need, type Source, type Team } from '../gamedata/teams';
import { EFFECTS, SETS } from '../gamedata/runes';
import type { Account, Rune, Unit } from '../import/account';
import { synergies, type Piece, type Reason } from './coach';
import { runeEfficiency, buildStats } from './stats';

export interface Fighter { unit: Unit; monster: Monster; piece: Piece; spd: number; runes: number; quality: number; roles: Role[]; cited: boolean; favorite: boolean; attacker: boolean }
export type Side = 'attack' | 'defense' | 'draft';
export interface Proposal { units: number[]; reasons: Reason[]; roles: Role[]; missing: Role[]; leader: { unit: number; text: string } | null; source: Source | null; title: string }

const starters: Source = { label: 'SWStarters', url: 'https://swstarters.com/guides/summoners-war-tier-list/', date: '2026-12-27', confidence: 'guide' };
/** Noyaux publiés. Le guide laisse libre « n'importe quel attaquant » : l'appli prend le mieux équipé. */
const CORES: { place: 'siege'; side: Side; title: string; core: Who[][]; attackers: number }[] = [
  { place: 'siege', side: 'attack', title: 'Mihyang, Adriana et un attaquant', core: [[['Mihyang', 'Water']], [['Adriana', 'Water'], ['Chilling', 'Water']]], attackers: 1 },
  { place: 'siege', side: 'attack', title: 'Orochi, Bernard et Mork', core: [[['Orochi', 'Wind']], [['Bernard', 'Wind']], [['Mork', 'Water']]], attackers: 0 },
  { place: 'siege', side: 'attack', title: 'Galleon, Tiana et un attaquant', core: [[['Galleon', 'Water']], [['Tiana', 'Wind']]], attackers: 1 },
];
/** Monstres cités par le même guide pour chaque usage. */
export const NAMED: Record<'arena-attack' | 'arena-defense' | 'siege-defense', Who[]> = {
  'arena-attack': [['Tiana', 'Wind'], ['Adriana', 'Water'], ['Zaiross', 'Fire'], ['Sonia', 'Wind'], ['Driana', 'Wind'], ['Chilling', 'Water'], ['Lushen', 'Wind'], ['Galleon', 'Water'], ['Clara', 'Fire']],
  'arena-defense': [['Leo', 'Wind'], ['Triton', 'Wind'], ['Ereshion', 'Wind'], ['Vanessa', 'Fire'], ['51LV3R', 'Light'], ['Lora', 'Light'], ['Christine', 'Light'], ['Freuen', 'Light']],
  'siege-defense': [['Morris', 'Wind'], ['Solveig', 'Fire']],
};
export const NAMED_SOURCE = starters;

const same = (m: Monster, [name, element]: Who) => m.name === name && m.element === element;

/** Monstre d'un nom et d'un élément donnés, dans sa forme la plus éveillée. */
export const masterIndex = (book: SkillBook, bestiary: Bestiary) => {
  const index = new Map<string, number>();
  for (const master of [...book.masters].sort((a, b) => a - b)) { const m = bestiary(master); index.set(`${m.name}/${m.element}`, master); }
  return index;
};

/** Monstres 6★ prêts à se battre, avec l'équipement du compte donné (normal ou World Arena). */
export const fighters = (account: Account, bestiary: Bestiary, kits: Kits, book: SkillBook, cited: Who[]): Fighter[] => {
  const best = new Map<string, Fighter>();
  const favorites = new Set(account.favorites ?? []);
  const runesOf = new Map<number, Account['runes']>();
  for (const r of account.runes) if (r.unit !== null) runesOf.set(r.unit, [...(runesOf.get(r.unit) ?? []), r]);
  for (const unit of account.units.filter((u) => u.stars === 6)) {
    const monster = bestiary(unit.master);
    const runes = runesOf.get(unit.id) ?? [];
    const { spd, res } = buildStats(unit.base, runes, account.artifacts.filter((a) => a.unit === unit.id)).total;
    const fighter: Fighter = {
      unit, monster, spd, runes: runes.length, quality: runes.reduce((n, r) => n + runeEfficiency(r), 0) / 6, roles: kits.roles(unit.master),
      cited: cited.some((w) => same(monster, w)), favorite: favorites.has(unit.id), attacker: monster.archetype === 'Attack',
      piece: { key: String(unit.id), monster, skills: book.of(grown(unit.master, bestiary)), spd, res },
    };
    const key = `${monster.name}/${monster.element}`;
    const known = best.get(key);
    if (!known || fighter.runes > known.runes || (fighter.runes === known.runes && fighter.quality > known.quality)) best.set(key, fighter);
  }
  return [...best.values()].sort((a, b) => Number(b.runes === 6) - Number(a.runes === 6) || Number(b.favorite) - Number(a.favorite) || Number(b.cited) - Number(a.cited) || b.quality - a.quality);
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
  const pieces = team.map((f) => f.piece);
  const precise = findLinks('duo', pieces, pieces).length * 1.5 - findLinks('clash', pieces, pieces).length * 3;
  return roles + balance + links * 0.8 + precise + team.reduce((n, f) => n + (f.cited ? 2.5 : 0) + (f.favorite ? 3 : 0) + f.quality / 40, 0) + (leaderOf(team, kits, areas) ? 1.5 : 0);
};

interface Ask { size: number; count: number; side: Side; areas: string[]; place?: 'siege'; /** Chaque monstre une seule fois. */ disjoint?: boolean }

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

const goalFor = (m: Monster): Member['goal'] => (m.archetype === 'Attack' ? 'damage' : m.archetype === 'Support' ? 'speed' : 'tank');

/** Équipe libre, prête pour le calcul des runes. Un set conseillé par un guide est repris seulement si son monstre le porte déjà ou n'a pas six runes. */
export const asTeam = (units: number[], account: Account, bestiary: Bestiary, title: string, source: Source = starters): Team => ({
  id: units.join(), title, source,
  members: units.map((id) => {
    const unit = account.units.find((u) => u.id === id)!;
    const m = bestiary(grown(unit.master, bestiary));
    const sets = BUILDS[`${m.name}/${m.element}`]?.sets;
    const worn = account.runes.filter((r) => r.unit === id);
    const wears = sets?.every((set) => worn.some((r) => r.set === set));
    return { name: m.name, element: m.element!, master: unit.master, goal: goalFor(m), ...(sets && (wears || worn.length < 6) && { sets }) };
  }),
});

const TICK = 0.07;
/**
 * VIT de combat minimale de chaque monstre qui suit, pour jouer juste après celui qui ouvre sans laisser passer un ennemi à peine plus lent que lui.
 * Même calcul que les calculateurs de vitesse : 270 de VIT et 30 % de barre donnent environ 220, comme dans le guide de Diliskar.
 */
export const followSpeeds = (opener: number, boost: number, count: number): number[] => {
  const turn = Math.ceil(100 / (TICK * opener));
  return Array.from({ length: count }, (_, i) => {
    const ticks = turn + i + 1;
    const race = opener - boost / (TICK * ticks);
    const full = (100 - boost) / (TICK * ticks);
    return Math.ceil(Math.max(race, full));
  });
};

const runeSpeed = (rune: Rune) =>
  [rune.main, ...(rune.innate ? [rune.innate] : []), ...rune.subs].reduce((n, [code, value, , grind]) => n + (EFFECTS[code]?.stat === 'spd' ? value + (grind ?? 0) : 0), 0);

/** Meilleure VIT de fiche possible avec ces runes et ces sets (résultat exact), ou null si les sets sont impossibles. */
export const topSpeed = (unit: Unit, runes: Rune[], sets: number[]): number | null => {
  const need = new Map<number, number>();
  for (const set of sets) need.set(set, (need.get(set) ?? 0) + SETS[set]!.size);
  // Un set de VIT compte même s'il n'est pas demandé.
  const fast = Object.entries(SETS).filter(([, s]) => s.bonus?.stat === 'spd').map(([id]) => Number(id));
  const watched = [...new Set([...need.keys(), ...fast])];
  /** Pour chaque nombre de runes par set suivi, la plus grande somme de VIT. */
  let states = new Map<string, { counts: number[]; spd: number }>([['', { counts: watched.map(() => 0), spd: 0 }]]);
  for (const slot of [1, 2, 3, 4, 5, 6]) {
    const best = new Map<number, number>();
    for (const r of runes) if (r.slot === slot && SETS[r.set]) { const k = watched.indexOf(r.set); best.set(k, Math.max(best.get(k) ?? 0, runeSpeed(r))); }
    const next: typeof states = new Map();
    for (const { counts, spd } of states.values()) for (const [k, gain] of best) {
      const now = counts.map((c, i) => (i === k ? c + 1 : c));
      if ((next.get(now.join())?.spd ?? -1) < spd + gain) next.set(now.join(), { counts: now, spd: spd + gain });
    }
    states = next;
  }
  const totals = [...states.values()].filter(({ counts }) => [...need].every(([set, n]) => counts[watched.indexOf(set)]! >= n)).map(({ counts, spd }) => {
    const rate = fast.reduce((n, set) => n + Math.floor(counts[watched.indexOf(set)]! / SETS[set]!.size) * SETS[set]!.bonus!.value, 0);
    return unit.base.spd + Math.ceil((unit.base.spd * rate) / 100) + spd;
  });
  return totals.length ? Math.max(...totals) : null;
};

/** Bonus de VIT en arène : totem au maximum (15 %) et leader, si le bonus touche ce monstre. */
const arenaBonus = (monster: Monster, lead: ReturnType<Kits['leader']>) =>
  0.15 + (lead?.[0] === 'Attack Speed' && (['Arena', 'General'].includes(lead[2]) || (lead[2] === 'Element' && lead[3] === monster.element)) ? lead[1] / 100 : 0);

export interface Filled {
  template: Template;
  team: Team;
  /** Un monstre par place, ou null s'il manque. */
  units: (number | null)[];
  missing: string[];
  growing: string[];
  /** Celui qui ouvre : sa VIT d'aujourd'hui et la meilleure possible avec les runes libres. */
  opener: { name: string; now: number; best: number } | null;
}

/** Marge laissée au monstre qui ouvre : au-delà, les minimums de ses alliés ne seraient plus bons. */
const SLACK = 3;

/** Remplit une équipe publiée avec ses monstres : le premier choix prêt, puis les remplaçants cités par la source. « kept » : monstres qui gardent leurs runes. */
export const fillTemplate = (template: Template, account: Account, all: Fighter[], bestiary: Bestiary, kits: Kits, index: Map<string, number>, kept: ReadonlySet<number> = new Set()): Filled => {
  const taken = new Set<string>();
  const key = (unit: Unit) => { const m = bestiary(grown(unit.master, bestiary)); return `${m.name}/${m.element}`; };
  const ready = (unit: Unit) => growth(unit, bestiary).length === 0;
  // Un monstre de la défense garde ses runes : en attaque, il passe après les autres.
  const guards = new Set(template.side === 'attack' ? account.defense ?? [] : []);
  const best = (list: Unit[]) => list.find((u) => ready(u) && !guards.has(u.id)) ?? list.find(ready) ?? list[0] ?? null;
  const find = (slot: Slot): Unit | null => {
    const owned = slot.who.flatMap(([name, element]) => (taken.has(`${name}/${element}`) ? [] : findMember({ name, element }, account.units, bestiary) ?? []));
    if (slot.who.length) return best(owned);
    return best(all.filter((f) => f.attacker && f.runes === 6 && f.unit.level === 40 && !taken.has(key(f.unit))).map((f) => f.unit));
  };
  // Les places libres sont servies après les places nommées.
  const picks = new Map<Slot, Unit | null>();
  for (const slot of [...template.slots].sort((a, b) => Number(!a.who.length) - Number(!b.who.length))) {
    const unit = find(slot);
    picks.set(slot, unit);
    if (unit) taken.add(key(unit));
  }
  const units = template.slots.map((slot) => picks.get(slot) ?? null);
  const leader = template.leader === undefined ? null : units[template.leader];
  const lead = leader ? kits.leader(leader.master) : null;

  const openerAt = template.slots.findIndex((s) => s.boost);
  const opener = units[openerAt];
  // Le guide demande son set le plus rapide : la base est la meilleure VIT possible, pas celle d'aujourd'hui.
  const free = account.runes.filter((r) => r.unit === null || !kept.has(r.unit));
  const nowSpd = opener ? buildStats(opener.base, account.runes.filter((r) => r.unit === opener.id), account.artifacts.filter((a) => a.unit === opener.id)).total.spd : 0;
  const asked = opener && !kept.has(opener.id) ? topSpeed(opener, free, template.slots[openerAt]!.sets ?? []) ?? topSpeed(opener, free, []) ?? 0 : 0;
  const openSpd = Math.max(nowSpd, asked);
  const known = opener && openSpd > opener.base.spd;
  const stays = nowSpd > asked;
  const bonus = (unit: Unit) => Math.floor(unit.base.spd * arenaBonus(bestiary(grown(unit.master, bestiary)), lead));
  const followers = template.slots.filter((s) => s.follows).length;
  const speeds = known ? followSpeeds(openSpd + SLACK + bonus(opener), template.slots[openerAt]!.boost!, followers) : [];

  let rank = 0;
  const members = template.slots.map((slot, i): Member => {
    const unit = units[i] ?? null;
    const [name, element] = slot.who[0] ?? ['Un attaquant', 'Fire'];
    const m = unit ? bestiary(grown(unit.master, bestiary)) : null;
    const needs: Need[] = [...(slot.needs ?? [])];
    if (i === openerAt && known) needs.push({ stat: 'spd', min: openSpd, max: openSpd + SLACK, why: `${stays ? 'sa VIT d’aujourd’hui' : 'la meilleure possible avec tes runes'} : les autres sont réglés dessus` });
    if (slot.follows) {
      const wanted = speeds[rank];
      rank += 1;
      if (wanted && unit) {
        const min = Math.max(1, wanted - bonus(unit));
        needs.push({ stat: 'spd', min, max: Math.max(min, openSpd + bonus(opener!) - 1 - bonus(unit)), why: 'juste derrière celui qui ouvre : plus lent, un ennemi passe devant ; plus rapide, il joue trop tôt' });
      }
    }
    return {
      name: m?.name ?? name, element: m?.element ?? element, master: unit?.master ?? index.get(`${name}/${element}`) ?? 0, goal: slot.goal,
      // Une VIT actuelle meilleure que celle des sets du guide : il garde ses sets.
      ...(slot.sets && !(i === openerAt && stays) && { sets: slot.sets }), ...(needs.length && { needs }),
    };
  });
  return {
    template,
    team: { id: template.id, title: template.title, members, source: template.source, ...(template.ordered && { ordered: true }), ...(template.leader !== undefined && { leader: template.leader }) },
    opener: known ? { name: bestiary(grown(opener.master, bestiary)).name, now: nowSpd, best: openSpd } : null,
    units: units.map((u) => u?.id ?? null),
    missing: template.slots.flatMap((s, i) => (units[i] ? [] : [s.who.map((w) => w[0]).join(' ou ') || 'un attaquant'])),
    growing: units.flatMap((u) => (u && !ready(u) ? [bestiary(grown(u.master, bestiary)).name] : [])),
  };
};

export interface Fixed { unit: number; name: string; stat: Need['stat']; got: number; min?: number; max?: number }
/** Seuils ratés par un monstre qui garde ses runes (défense d'arène ou verrou) : le calcul ne peut pas les corriger. */
export const fixedGaps = (filled: Filled, account: Account, kept: Set<number>): Fixed[] =>
  filled.team.members.flatMap((m, i) => {
    const unit = account.units.find((u) => u.id === filled.units[i]);
    if (!unit || !kept.has(unit.id)) return [];
    const { total } = buildStats(unit.base, account.runes.filter((r) => r.unit === unit.id), account.artifacts.filter((a) => a.unit === unit.id));
    return (m.needs ?? []).flatMap(({ stat, min, max }) => (total[stat] < (min ?? 0) || total[stat] > (max ?? Infinity) ? [{ unit: unit.id, name: m.name, stat, got: total[stat], ...(min && { min }), ...(max && { max }) }] : []));
  });

export const fillAll = (side: Template['side'], account: Account, all: Fighter[], bestiary: Bestiary, kits: Kits, index: Map<string, number>, kept?: ReadonlySet<number>) =>
  TEMPLATES.filter((t) => t.side === side).map((t) => fillTemplate(t, account, all, bestiary, kits, index, kept));

const RISK = { ok: 0, near: 1, no: 3 };
/** Jouable d'abord, puis verdict des runes, puis l'ordre de la liste (préférence du guide). */
export const rankFilled = (list: Filled[], levels: Record<string, 'ok' | 'near' | 'no'>) =>
  [...list].sort((a, b) => a.missing.length - b.missing.length || a.growing.length - b.growing.length || RISK[levels[a.team.id] ?? 'ok'] - RISK[levels[b.team.id] ?? 'ok']);

export interface Found { link: Link; a: Piece; b: Piece }
const is = (p: Piece, who: Who) => same(p.monster, who);
/** Liens précis entre deux groupes de monstres : « a » dans le premier, « b » dans le second. */
export const findLinks = (kind: Link['kind'], first: Piece[], second: Piece[]): Found[] =>
  LINKS.filter((l) => l.kind === kind).flatMap((link) => {
    const a = first.find((p) => is(p, link.a));
    const b = second.find((p) => is(p, link.b));
    return a && b && a !== b ? [{ link, a, b }] : [];
  });
