import { mayEnter, teamMayEnter, type Content } from '../gamedata/content';
import type { Kits, Role } from '../gamedata/kits';
import type { Bestiary, Monster } from '../gamedata/monsters';
import { findMember, grown, growth, type Source, type Team } from '../gamedata/teams';
import type { Account, Unit } from '../import/account';
import { runeEfficiency } from './stats';
import type { Check } from './verdict';

export interface Option {
  team: Team;
  /** « guide » : publiée. « played » : sa dernière équipe dans ce contenu. « built » : construite par l'appli. */
  from: 'guide' | 'played' | 'built';
  /** Monstres imposés, pour une équipe qui ne vient pas d'un guide. */
  chosen?: number[];
  missing: string[];
  growing: string[];
  /** Il a déjà gagné avec cette équipe : temps gardé par le jeu. */
  measured?: boolean;
  /** Verdict calculé avec ses runes, quand il est connu. */
  level?: Check['level'];
}

const PROOF = 0.95;
/** 0 : réussite publiée et élevée. 1 : guide sans chiffre, ou équipe déjà jouée. 2 : simple estimation. */
export const proof = ({ team, from, measured }: Option) => {
  if (measured) return 0;
  if (from === 'built') return 2;
  return team.wins && team.wins[0] / team.wins[1] >= PROOF ? 0 : 1;
};

const freeTeam = (id: string, title: string, note: string, source: Source, units: Unit[], bestiary: Bestiary): Team => ({
  id, title, note, source,
  members: units.map((u) => {
    const master = grown(u.master, bestiary);
    const m = bestiary(master);
    return { name: m.name, element: m.element ?? 'Water', master, goal: m.archetype === 'Attack' ? 'damage' : m.archetype === 'Support' ? 'speed' : 'tank' };
  }),
});

const WANTS: Partial<Record<Role, number>> = { 'Baisse de DEF': 3, Soin: 3, 'Barre ou VIT': 2, Protection: 2, Contrôle: 1 };

/** Équipe construite avec ses monstres déjà runés, selon la règle d'entrée et les rôles utiles. */
export const buildTeam = (content: Content, account: Account, bestiary: Bestiary, kits: Kits): Unit[] | null => {
  const quality = new Map<number, number>();
  const count = new Map<number, number>();
  for (const r of account.runes) if (r.unit !== null) { quality.set(r.unit, (quality.get(r.unit) ?? 0) + runeEfficiency(r)); count.set(r.unit, (count.get(r.unit) ?? 0) + 1); }
  const wants = content.wants ?? WANTS;
  interface Piece { unit: Unit; monster: Monster; key: string; roles: Role[]; quality: number }
  const pool: Piece[] = [];
  const seen = new Set<string>();
  for (const unit of [...account.units].sort((a, b) => (quality.get(b.id) ?? 0) - (quality.get(a.id) ?? 0))) {
    const monster = bestiary(unit.master);
    const key = `${monster.name}/${monster.element}`;
    if (unit.stars < 6 || unit.level < 40 || count.get(unit.id) !== 6 || seen.has(key) || !mayEnter(content.entry, monster)) continue;
    seen.add(key);
    pool.push({ unit, monster, key, roles: kits.roles(unit.master), quality: quality.get(unit.id)! / 6 });
  }
  const rate = (team: Piece[]) => {
    const covered = new Set(team.flatMap((p) => p.roles));
    const roles = Object.entries(wants).reduce((n, [role, weight]) => n + (covered.has(role as Role) ? weight : 0), 0);
    const hitters = team.filter((p) => p.monster.archetype === 'Attack').length;
    return roles + Math.min(hitters, Math.ceil(team.length / 2)) * 1.5 + team.reduce((n, p) => n + p.quality / 40, 0);
  };
  const used = new Set<Piece>();
  const all: Unit[] = [];
  for (let deck = 0; deck < (content.decks ?? 1); deck += 1) {
    const free = pool.filter((p) => !used.has(p));
    let best: { team: Piece[]; score: number } | null = null;
    for (const seed of free.slice(0, 24)) {
      const team = [seed];
      while (team.length < content.size) {
        let next: { piece: Piece; score: number } | null = null;
        for (const piece of free) {
          if (team.includes(piece) || !teamMayEnter(content.entry, [...team, piece].map((p) => p.monster))) continue;
          const score = rate([...team, piece]);
          if (!next || score > next.score) next = { piece, score };
        }
        if (!next) break;
        team.push(next.piece);
      }
      if (team.length === content.size && (!best || rate(team) > best.score)) best = { team, score: rate(team) };
    }
    if (!best) return null;
    best.team.forEach((p) => used.add(p));
    all.push(...best.team.map((p) => p.unit));
  }
  return all;
};

/**
 * La conseillée en premier : jouable tout de suite, puis risque le plus bas (preuve de réussite et verdict de ses runes ensemble),
 * puis la plus rapide. Fiabilité et vitesse décident donc ensemble, sans promettre ce qui n'est pas mesuré.
 */
export const rankOptions = (list: Option[]): Option[] => {
  const risk = (o: Option) => proof(o) + { ok: 0, near: 1, no: 3 }[o.level ?? 'ok'];
  const rank = (o: Option) => [o.missing.length, o.growing.length, risk(o), o.from === 'built' ? 1 : 0, o.team.seconds ?? 9999, o.from === 'guide' ? 0 : 1];
  return [...list].sort((a, b) => { const [x, y] = [rank(a), rank(b)]; const i = x.findIndex((v, k) => v !== y[k]); return i < 0 ? 0 : x[i]! - y[i]!; });
};

/** Équipes possibles pour un contenu : publiées, déjà jouée, construite. */
export const options = (content: Content, account: Account, bestiary: Bestiary, kits: Kits): Option[] => {
  const units = new Map(account.units.map((u) => [u.id, u]));
  const list: Option[] = content.teams.map((team) => {
    const missing: string[] = [];
    const growing: string[] = [];
    for (const member of team.members) {
      const unit = findMember(member, account.units, bestiary);
      if (!unit) missing.push(member.name);
      else if (growth(unit, bestiary, member.second).length) growing.push(member.name);
    }
    return { team, from: 'guide', missing, growing };
  });
  const date = account.exportedAt.slice(0, 10);
  const own = (label: string, confidence: Source['confidence']): Source => ({ label, url: '', date, confidence });
  for (const [type, sub] of content.played ?? []) {
    const deck = account.recent?.find((d) => d.type === type && d.sub === sub);
    const team = deck?.units.flatMap((id) => units.get(id) ?? []) ?? [];
    if (!deck || team.length !== content.size || !teamMayEnter(content.entry, team.map((u) => bestiary(u.master)))) continue;
    list.push({
      team: freeTeam(`${content.id}-played-${sub}`, 'Ta dernière équipe', 'Celle que tu as jouée en dernier ici. L’export ne dit pas si tu as gagné.', own('Ton export', 'estimé'), team, bestiary),
      from: 'played', chosen: team.map((u) => u.id), missing: [], growing: team.filter((u) => growth(u, bestiary).length).map((u) => bestiary(u.master).name),
    });
  }
  const mine = (id: string, title: string, note: string, unitIds: number[], extra: Partial<Option> = {}, over: Partial<Team> = {}) => {
    const team = unitIds.flatMap((u) => units.get(u) ?? []);
    // La même équipe n'est montrée qu'une fois.
    const key = [...unitIds].sort().join();
    if (team.length !== content.size || !teamMayEnter(content.entry, team.map((u) => bestiary(u.master))) || list.some((o) => o.chosen && [...o.chosen].sort().join() === key)) return;
    list.push({
      team: { ...freeTeam(`${content.id}-${id}`, title, note, own('Ton export', extra.measured ? 'mesuré' : 'estimé'), team, bestiary), ...over },
      from: 'played', chosen: team.map((u) => u.id), missing: [], growing: extra.measured ? [] : team.filter((u) => growth(u, bestiary).length).map((u) => bestiary(u.master).name), ...extra,
    });
  };
  for (const best of (account.raidBest ?? []).filter((b) => b.raid === content.best?.[0] && b.stage === content.best[1])) {
    const seconds = best.ms / 1000;
    mine('best', 'Ton équipe record', 'Le jeu garde ton meilleur temps, pas tes échecs.', best.units, { measured: true }, { seconds, time: `${seconds.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s, ton meilleur temps` });
  }
  for (const deck of (account.decks ?? []).filter((d) => d.type === content.presets)) mine(`preset-${deck.sub}`, `Ta présélection n° ${deck.sub}`, 'L’export ne dit pas quels étages elle a gagnés.', deck.units);
  const team = buildTeam(content, account, bestiary, kits);
  if (team) {
    list.push({
      team: freeTeam(`${content.id}-built`, 'Équipe construite avec tes monstres', 'Choisie d’après les rôles utiles et tes runes. Aucun combat ne la prouve : essaie-la d’abord.', own('Calcul de l’appli', 'estimé'), team, bestiary),
      from: 'built', chosen: team.map((u) => u.id), missing: [], growing: [],
    });
  }
  return rankOptions(list);
};
