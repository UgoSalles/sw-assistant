import type { Agenda } from '../import/account';
import { toUtc } from './zone.mjs';

/** Heure exacte (`at`, temps universel), heure du serveur du joueur (`server`), ou jour seul quand l'heure n'est pas publiée. */
export interface When { at?: string; server?: string; day?: string }
export type Step = 'missions' | 'claim' | 'expiry';
export interface Deadline extends When { kind: Step }
export interface GameEvent {
  id: string;
  title: string;
  url: string;
  from: 'com2us' | 'spokland' | 'presse' | 'jeu';
  start?: When;
  ends: Deadline[];
  /** Quoi faire à chaque étape. */
  todo?: Partial<Record<Step, string>>;
  note?: string;
  kind?: 'rune' | 'dimension';
  /** Se renouvelle chaque dimanche à 16 h (Paris). */
  weekly?: boolean;
}
export interface EventFile { checkedAt: string; missing?: boolean; events: (GameEvent & { published: string })[]; unread: { title: string; url: string; published: string }[] }

const NEWS = 'https://summonerswar.com/fr/skyarena/news/list/';
export const STEPS: Record<Step, { name: string; todo: string }> = {
  missions: { name: 'Jouer', todo: 'Fais les missions de l’événement.' },
  claim: { name: 'Récupérer', todo: 'Récupère tes cadeaux sur la page de l’événement.' },
  expiry: { name: 'Utiliser', todo: 'Utilise les vélins de l’événement, ils disparaissent après.' },
};

/** Gestes écrits à la main d'après l'annonce, par numéro d'annonce. Les dates viennent toujours du relevé. */
const GUIDE: Record<string, Pick<GameEvent, 'title' | 'todo' | 'note' | 'weekly'>> = {
  7179: { title: 'Ton monstre 5★ offert', todo: { missions: 'Utilise de l’énergie chaque jour pour invoquer un 5★.', claim: 'Choisis ton monstre 5★ définitif, récupère tes cadeaux et utilise tes vélins Adieu 2026.', expiry: 'Utilise tes vélins Adieu 2026.' }, note: 'Un seul monstre au choix, sans retour possible.' },
  7178: { title: 'Cadeaux Arène et Guilde', todo: { missions: 'Joue en arène et avec ta guilde.', claim: 'Récupère tes cadeaux et utilise tes vélins Adieu 2026.', expiry: 'Utilise tes vélins Adieu 2026.' } },
  7197: { title: 'Nouveaux monstres : Commando spatial et Opératrice spatiale', todo: { missions: 'Invoque pour gagner des points.' }, note: '200 points donnent un vélin Opératrice spatiale 4★.' },
  7198: { title: 'Vélins mystiques bonus', todo: { missions: 'Utilise tes vélins mystiques par 10 : 1 offert à chaque fois.' } },
  7199: { title: 'Coffres de Noël', todo: { missions: 'Fabrique tes coffres de Noël.' } },
  7137: { weekly: true, title: 'Missions de la semaine', todo: { missions: 'Fais tes 6 missions de la semaine.' }, note: 'Nouvelles missions chaque dimanche à 16 h. 50 missions donnent un vélin de transcendance.' },
};

/** Dates lues à la main dans une annonce que le relevé ne sait pas lire. Elles disparaissent toutes seules. */
const BY_HAND: GameEvent[] = [
  { id: 'rune-2026', kind: 'rune', title: 'Crée ta rune ancienne', url: 'https://www.lawissue.co.kr/view.php?ud=2026122912250092749817d053b9_12', from: 'presse', ends: [{ kind: 'missions', day: '2027-01-24' }], todo: { missions: 'Fais les missions du jour pour gagner des points, puis crée ta rune.' }, note: 'Une seule rune, légendaire 6★. Tu choisis le set, le numéro et la statistique principale.' },
  { id: 'dimension-2', kind: 'dimension', title: 'Arène dimensionnelle, saison bêta 2', url: `${NEWS}7173`, from: 'com2us', start: { at: '2026-12-03T03:00:00Z' }, ends: [{ kind: 'missions', at: '2026-12-31T14:59:00Z' }], todo: { missions: 'Joue tes derniers combats de la saison.' }, note: 'Reprise pas encore annoncée.' },
  { id: 'defi-2026-11', title: 'World Arena : combats Défi', url: `${NEWS}7114`, from: 'com2us', ends: [{ kind: 'missions', at: '2026-12-31T14:59:00Z' }], todo: { missions: 'Finis tes missions des combats Défi.' }, note: 'Nouvelle saison et nouveaux monstres le 1er janvier à 9 h.' },
  { id: 'rta-40', title: 'World Arena : saison 40', url: `${NEWS}7185`, from: 'com2us', start: { at: '2027-01-04T08:00:00Z' }, ends: [], note: 'Adversaire masqué pendant la sélection, runes Violent moins sûres (minimum 7 %).' },
];

const pad = (n: number) => String(n).padStart(2, '0');
const local = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

/** Rendez-vous du calendrier du jeu, calculés chaque mois. */
export const monthly = (now: number): GameEvent[] => {
  const paris = new Date(new Date(now).toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).replace(' ', 'T') + 'Z');
  const [year, month] = [paris.getUTCFullYear(), paris.getUTCMonth()];
  const temple = [0, 1].map((n) => {
    const first = new Date(Date.UTC(year, month + n, 1));
    first.setUTCDate(1 + ((7 - first.getUTCDay()) % 7));
    const last = new Date(first.getTime() + 6 * 86_400_000);
    return { id: `temple-${local(first)}`, title: 'Temple du Chaos', url: `${NEWS}7173`, from: 'jeu' as const, start: { server: `${local(first)}T00:00` }, ends: [{ kind: 'missions' as const, server: `${local(last)}T23:59` }], todo: { missions: 'Joue le boss du mois.' } };
  });
  const reset = new Date(Date.UTC(year, month + (paris.getUTCDate() >= 15 ? 1 : 0), 15));
  return [
    ...temple,
    { id: `tribunal-${local(reset)}`, title: 'Tribunal d’ascension', url: `${NEWS}7137`, from: 'jeu', ends: [{ kind: 'missions', day: local(reset) }], todo: { missions: 'Finis les étages qui te restent avant la remise à zéro.' } },
  ];
};

/** Serveur inconnu : une date ne compte comme passée que quand elle l'est partout, et on compte le temps qui reste au plus tôt. */
export const earliest = (w: When) => Date.parse(w.at ?? toUtc(w.server ?? `${w.day}T00:00`, 'Asia/Shanghai'));
const latest = (w: When) => Date.parse(w.at ?? toUtc(w.server ?? `${w.day}T23:59`, 'America/Los_Angeles'));

export interface Plan extends GameEvent { next: When; step: Step | null; upcoming: boolean }

/** Événements encore utiles, le plus urgent d'abord. */
export const planEvents = (file: EventFile | null, now: number, agenda?: Agenda): Plan[] => {
  const read = (file?.events ?? []).map((e): GameEvent => {
    const rune = e.from === 'com2us' && [/fabrication|création/i, /\brunes?\b/i, /antique|ancienne/i].every((word) => word.test(e.title));
    return { ...e, ...GUIDE[e.id], ...(rune && { kind: 'rune' as const }) };
  });
  const season = agenda?.dimensionArena?.ends;
  const byHand = BY_HAND
    // L'annonce officielle de la rune remplace l'article de presse dès qu'elle est relevée.
    .filter((e) => e.kind !== 'rune' || !read.some((r) => r.kind === 'rune'))
    .filter((e) => e.kind !== 'dimension' || !season || Date.parse(season) <= Date.parse(e.ends[0]!.at!) + 86_400_000);
  // L'export donne la fin de la saison en cours : elle sert dès que la saison relevée à la main est dépassée.
  const dimension: GameEvent[] = season && !byHand.some((e) => e.kind === 'dimension') ? [{ id: `dimension-${season}`, kind: 'dimension', title: 'Arène dimensionnelle', url: NEWS.replace('/list/', ''), from: 'jeu', ends: [{ kind: 'missions', at: season }], todo: { missions: 'Joue tes combats de la saison.' } }] : [];
  const plans = [...read, ...byHand, ...dimension, ...monthly(now)].flatMap((e): Plan[] => {
    const upcoming = !!e.start && earliest(e.start) > now;
    if (upcoming) return [{ ...e, next: e.start!, step: null, upcoming }];
    const next = e.ends.filter((d) => latest(d) > now).sort((a, b) => earliest(a) - earliest(b))[0];
    return next ? [{ ...e, next, step: next.kind, upcoming }] : [];
  });
  // Les mêmes vélins à utiliser ne sont rappelés qu'une fois.
  const once = plans.filter((p) => p.step !== 'expiry' || !plans.some((o) => o !== p && o.ends.some((d) => d.kind === 'expiry' && earliest(d) === earliest(p.next)) && (o.step !== 'expiry' || plans.indexOf(o) < plans.indexOf(p))));
  // Le prochain Temple du Chaos seulement.
  return once.filter((p) => !p.id.startsWith('temple-') || p === once.find((o) => o.id.startsWith('temple-')))
    .sort((a, b) => earliest(a.next) - earliest(b.next));
};

/** « Fini » vaut pour une étape : la récupération est rappelée après les missions. Pour un événement hebdomadaire, il vaut jusqu'au dimanche suivant. */
export const noteId = (p: Plan) => `event/${p.id}/${p.step}`;
export const isDone = (p: Plan, notes: { id: string; at: string }[], now: number): boolean => {
  const note = notes.find((n) => n.id === noteId(p));
  if (!note || !p.weekly || p.step !== 'missions') return !!note;
  const sundays = Array.from({ length: 9 }, (_, i) => new Date(now + (1 - i) * 86_400_000)).filter((d) => d.getUTCDay() === 0).map((d) => Date.parse(toUtc(`${local(d)}T16:00`, 'Europe/Paris')));
  return Date.parse(note.at) >= Math.max(...sundays.filter((at) => at <= now));
};

const paris = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', ...options });
const clock = (at: number) => paris({ hour: 'numeric', minute: '2-digit' }).format(at).replace(':', ' h ').replace(' h 00', ' h');
const dayName = (at: number) => paris({ weekday: 'long', day: 'numeric', month: 'long' }).format(at);

export const formatWhen = (w: When): string => {
  if (w.at) return `${dayName(Date.parse(w.at))} à ${clock(Date.parse(w.at))}`;
  const wall = Date.parse(toUtc(w.server ?? `${w.day}T12:00`, 'Europe/Paris'));
  return w.server ? `${dayName(wall)} à ${clock(wall)}, heure de ton serveur` : `${dayName(wall)}, heure pas publiée`;
};

/** Temps restant. En heures seulement quand l'heure exacte est connue. */
export const remaining = (w: When, now: number): { value: string; unit: string; days: number } => {
  const left = earliest(w) - now;
  if (w.at && left < 48 * 3_600_000) {
    const hours = Math.floor(left / 3_600_000);
    return hours < 1 ? { value: '< 1', unit: 'heure', days: 0 } : { value: String(hours), unit: hours > 1 ? 'heures' : 'heure', days: left / 86_400_000 };
  }
  const date = (at: number) => Date.parse(paris({ year: 'numeric', month: '2-digit', day: '2-digit' }).format(at).split('/').reverse().join('-'));
  const target = w.at ? date(Date.parse(w.at)) : Date.parse((w.server ?? w.day!).slice(0, 10));
  const days = Math.max(0, Math.round((target - date(now)) / 86_400_000));
  return days === 0 ? { value: 'Auj.', unit: 'dernier jour', days } : { value: String(days), unit: days > 1 ? 'jours' : 'jour', days };
};
