import type { Source } from './teams';

export interface GameEvent { id: string; title: string; ends: string; kind: 'rune'; facts: string[]; unknown: string[]; source: Source }

/** Événements limités dans le temps, relevés à la main. Le prochain s'ajoute ici ; il disparaît tout seul à sa date de fin. */
export const EVENTS: GameEvent[] = [
  {
    id: 'ancient-rune-2026', kind: 'rune', title: 'Crée ta rune ancienne', ends: '2027-01-24',
    facts: ['Une seule rune : ancienne, légendaire, 6★', 'Tu choisis le set, le numéro et la statistique principale', 'Tu peux changer les sous-statistiques', 'Points à gagner avec les missions du jour'],
    unknown: ['les sets permis', 'le nombre de changements de sous-statistiques', 'le niveau de la rune reçue'],
    source: { label: 'Annonce de Com2uS (LawIssue, en coréen)', url: 'https://www.lawissue.co.kr/view.php?ud=2026122912250092749817d053b9_12', date: '2026-12-29', confidence: 'guide' },
  },
];
/** Fin supposée à la fin de la journée à Paris : l'heure exacte n'est pas publiée. */
export const activeEvents = (now = new Date()) => EVENTS.filter((e) => now < new Date(`${e.ends}T23:59:59+01:00`));
