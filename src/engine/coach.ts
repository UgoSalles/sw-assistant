import type { Monster } from '../gamedata/monsters';
import type { Skill } from '../gamedata/skills';

/** Un monstre en World Arena. « spd » et « res » ne sont connus que pour les tiens. */
export interface Piece { key: string; monster: Monster; skills: Skill[]; spd?: number; res?: number }

export interface Reason { rule: string; from: Piece; to: Piece; text: string; proofs: { who: Piece; skill: Skill }[] }
export interface Threat { rule: string; title: string; from: Piece[]; hits: Piece[]; why: string; answer: string; proofs: { who: Piece; skill: Skill }[]; help: string[] }

export const CONTROL = ['Stun', 'Freeze', 'Sleep', 'Provoke', 'Silence'];
const STRIP = ['Remove Buff', 'Steal Buff'];
const BUFFS = ['Immunity', 'Increase DEF', 'Shield', 'Invincible', 'Endure', 'Soul Protection', 'Increase ATK', 'Increase ATK SPD', 'Counter'];
const HARM = [...CONTROL, 'Decrease DEF', 'Decrease ATK', 'Decrease ATK SPD', 'Unrecoverable', 'Oblivion', 'Bomb', 'Brand', 'Beneficial Effects Blocked', 'Continuous DMG'];

/** Première compétence qui a l'un de ces effets. Un bonus « pour soi » ne compte pas pour l'équipe. */
const using = (piece: Piece, effects: string[], team = false) =>
  piece.skills.find((s) => s.effects.some((e) => effects.includes(e.name) && !(team && e.self)));
const attacker = (piece: Piece) => piece.monster.archetype === 'Attack';
const n = (piece: Piece) => piece.monster.name;

type Rule = (a: Piece, b: Piece) => { text: string; skills: [Piece, Skill | undefined][] } | null;
const SYNERGIES: Record<string, Rule> = {
  bomb: (a, b) => {
    const [set, blow] = [using(a, ['Bomb']), using(b, ['Detonate Bomb'])];
    return set && blow ? { text: `${n(a)} pose une [[bombe]], ${n(b)} la fait exploser tout de suite ([[détonation]]).`, skills: [[a, set], [b, blow]] } : null;
  },
  strip: (a, b) => {
    const [strip, control] = [using(a, STRIP), using(b, CONTROL)];
    return strip && control ? { text: `${n(a)} fait un [[retrait de bonus]] : l’[[immunité]] adverse tombe. ${n(b)} peut alors poser son [[contrôle]].`, skills: [[a, strip], [b, control]] } : null;
  },
  break: (a, b) => {
    const skill = using(a, ['Decrease DEF']);
    return skill && attacker(b) ? { text: `${n(a)} pose une [[baisse de DEF]] : les coups de ${n(b)} font bien plus mal.`, skills: [[a, skill]] } : null;
  },
  push: (a, b) => {
    const skill = using(a, ['Increase ATB'], true);
    if (!skill || (a.spd !== undefined && b.spd !== undefined && a.spd <= b.spd)) return null;
    return { text: `${n(a)} remplit la [[barre d’attaque]] de l’équipe : ${n(b)} joue plus tôt.`, skills: [[a, skill]] };
  },
  brand: (a, b) => {
    const skill = using(a, ['Brand']);
    return skill && attacker(b) ? { text: `${n(a)} pose une [[marque]] : ${n(b)} fait 25 % de dégâts en plus.`, skills: [[a, skill]] } : null;
  },
  attack: (a, b) => {
    const skill = using(a, ['Increase ATK', 'Increase CRI Rate'], true);
    return skill && attacker(b) ? { text: `${n(a)} renforce les attaques de ${n(b)}.`, skills: [[a, skill]] } : null;
  },
  teamup: (a, b) => {
    const skill = using(a, ['Ally Attack'], false);
    return skill && attacker(b) ? { text: `${n(a)} peut faire attaquer ${n(b)} avec lui ([[attaque alliée]]).`, skills: [[a, skill]] } : null;
  },
  guard: (a, b) => {
    const skill = using(a, ['Immunity', 'Cleanse'], true);
    return skill && !using(b, ['Immunity', 'Cleanse']) ? { text: `${n(a)} protège ${n(b)} des [[contrôle|contrôles]] par [[immunité]] ou [[purification]].`, skills: [[a, skill]] } : null;
  },
};

/** Pourquoi ces monstres vont ensemble : une raison par règle et par paire, les plus parlantes d'abord, sans répéter toujours le même duo. */
export const synergies = (team: Piece[], limit = 6): Reason[] => {
  const all = Object.entries(SYNERGIES).flatMap(([rule, test]) => team.flatMap((a) => team.flatMap((b) => {
    const found = a === b ? null : test(a, b);
    return found ? [{ rule, from: a, to: b, text: found.text, proofs: found.skills.flatMap(([who, skill]) => (skill ? [{ who, skill }] : [])) }] : [];
  })));
  const picked: Reason[] = [];
  while (picked.length < limit) {
    const cost = (r: Reason) => picked.filter((p) => p.rule === r.rule).length * 3 + picked.filter((p) => [p.from, p.to].includes(r.from) && [p.from, p.to].includes(r.to)).length * 2 + picked.filter((p) => p.from === r.from).length;
    const left = all.filter((r) => !picked.includes(r));
    if (left.length === 0) break;
    picked.push(left.reduce((best, r) => (cost(r) < cost(best) ? r : best)));
  }
  return picked;
};

interface Danger { title: string; effects: string[]; team?: boolean; hits: (mine: Piece, all: Piece[]) => boolean; why: (hits: string, mine: Piece[]) => string; answer: string; help: string[] }
const worst = (mine: Piece[]) => mine.filter((p) => p.res !== undefined).sort((a, b) => a.res! - b.res!)[0];
const DANGERS: Record<string, Danger> = {
  control: {
    title: 'Il t’empêche de jouer', effects: CONTROL,
    hits: () => true,
    why: (_, mine) => { const low = worst(mine); return `Son [[contrôle]] peut bloquer toute ton équipe.${low ? ` ${n(low)} n’a que ${low.res} % de [[résistance]].` : ''}`; },
    answer: 'Mets [[Will]] sur les monstres qui doivent jouer, ou prends une [[immunité]] ou une [[purification]].', help: ['Immunity', 'Cleanse'],
  },
  strip: {
    title: 'Il enlève tes bonus', effects: [...STRIP, 'Beneficial Effects Blocked'],
    hits: (p) => Boolean(using(p, BUFFS, true)),
    why: (hits) => `Tu comptes sur les bonus de ${hits}. Son [[retrait de bonus]] ou son [[blocage des bonus]] les annule.`,
    answer: 'Garde tes bonus pour après son tour, ou choisis de le [[bannir]].', help: [],
  },
  immunity: {
    title: 'Tes effets ne passent pas', effects: ['Immunity', 'Cleanse'], team: true,
    hits: (p) => Boolean(using(p, HARM)),
    why: (hits) => `Son [[immunité]] ou sa [[purification]] annule les effets de ${hits}.`,
    answer: 'Fais d’abord un [[retrait de bonus]].', help: STRIP,
  },
  tempo: {
    title: 'Son équipe joue avant toi', effects: ['Increase ATB', 'Increase ATK SPD'], team: true,
    hits: (p, all) => p.spd !== undefined && p.spd === Math.max(...all.map((q) => q.spd ?? 0)),
    why: (hits, mine) => `Il fait monter la [[barre d’attaque]] ou la [[VIT]] de ses alliés. Ton plus rapide est ${hits}, à ${Math.max(...mine.map((p) => p.spd ?? 0))} de VIT.`,
    answer: 'Prends un monstre qui baisse la [[barre d’attaque]], ou une équipe qui survit à son premier tour.', help: ['Decrease ATB', 'Absorb ATB'],
  },
  bar: {
    title: 'Il te fait reculer', effects: ['Decrease ATB', 'Absorb ATB'],
    hits: (p) => Boolean(using(p, ['Increase ATB', 'Increase ATK SPD'], true)),
    why: (hits) => `Il baisse ta [[barre d’attaque]], alors que tu comptes sur ${hits} pour jouer vite.`,
    answer: 'Joue avant lui, ou bannis-le.', help: [],
  },
  heal: {
    title: 'Il bloque tes soins', effects: ['Unrecoverable'],
    hits: (p) => Boolean(using(p, ['Heal', 'Recovery'], true)),
    why: (hits) => `Son [[anti-soin]] rend le soin de ${hits} inutile.`,
    answer: 'Une [[purification]] l’enlève, une [[immunité]] l’évite.', help: ['Cleanse', 'Immunity'],
  },
  passive: {
    title: 'Il coupe tes passifs', effects: ['Oblivion'],
    hits: (p) => p.skills.some((s) => s.passive),
    why: (hits) => `Son [[oubli]] bloque le [[passif]] de ${hits}.`,
    answer: 'Protège-les par [[immunité]].', help: ['Immunity', 'Cleanse'],
  },
  bomb: {
    title: 'Ses bombes ignorent ta DEF', effects: ['Bomb'],
    hits: () => true,
    why: () => 'Une [[bombe]] ignore la DEF et peut étourdir en explosant.',
    answer: 'Enlève-la par [[purification]] avant la fin du compteur.', help: ['Cleanse', 'Immunity'],
  },
  revive: {
    title: 'Ses monstres ne meurent pas', effects: ['Revive', 'Soul Protection', 'Endure', 'Invincible'], team: true,
    hits: attacker,
    why: (hits) => `Tes attaquants (${hits}) peuvent frapper pour rien : [[résurrection]], [[endurance]] ou invincibilité en face.`,
    answer: 'Tue-le en premier, bannis-le, ou enlève ses bonus.', help: ['Anti-Revive', ...STRIP],
  },
};

/** Ce que les monstres d'en face font à ton équipe, et quoi répondre. Les plus partagés d'abord. */
export const threats = (mine: Piece[], against: Piece[]): Threat[] =>
  Object.entries(DANGERS).flatMap(([rule, d]) => {
    const proofs = against.flatMap((who) => { const skill = using(who, d.effects, d.team); return skill ? [{ who, skill }] : []; });
    const hits = mine.filter((p) => d.hits(p, mine));
    if (proofs.length === 0 || hits.length === 0) return [];
    return [{ rule, title: d.title, from: proofs.map((p) => p.who), hits, why: d.why(hits.map(n).join(', '), mine), answer: d.answer, proofs, help: d.help }];
  }).sort((a, b) => b.from.length - a.from.length);

/** Le monstre adverse qui cumule le plus de problèmes pour toi. « precise » : contres nommés, qui pèsent plus qu'un effet général. */
export const banAdvice = (list: Threat[], precise: { by: Piece; text: string }[] = []) => {
  const count = new Map<Piece, string[]>();
  for (const t of list) for (const p of t.from) count.set(p, [...(count.get(p) ?? []), t.title]);
  const weight = new Map<Piece, number>([...count].map(([p, reasons]) => [p, reasons.length]));
  for (const { by, text } of precise) { count.set(by, [text, ...(count.get(by) ?? [])]); weight.set(by, (weight.get(by) ?? 0) + 2); }
  const [best] = [...count].sort((a, b) => weight.get(b[0])! - weight.get(a[0])!);
  return best ? { piece: best[0], reasons: best[1] } : null;
};

export const answers = (help: string[], pool: Piece[]) => (help.length ? pool.filter((p) => using(p, help, ['Immunity', 'Cleanse'].includes(help[0]!))) : []);
