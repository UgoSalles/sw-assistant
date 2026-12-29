import { describe, expect, it } from 'vitest';
import { readList, readNotice, readSpokland, toLines } from '../scripts/update-events.mjs';
import { formatWhen, isDone, monthly, noteId, planEvents, remaining, type EventFile } from '../src/gamedata/events';
import { toUtc } from '../src/gamedata/zone.mjs';

const at = (iso: string) => Date.parse(iso);
const notice = (body: string) => readNotice(toLines(body), '2026-11-27');

describe('relevé des annonces', () => {
  it('convertit l’heure de Paris, été comme hiver', () => {
    expect(toUtc('2026-12-31T15:59', 'Europe/Paris')).toBe('2026-12-31T14:59:00.000Z');
    expect(toUtc('2027-07-01T15:59', 'Europe/Paris')).toBe('2027-07-01T13:59:00.000Z');
  });
  it('lit missions, récupération et expiration, avec l’année qui convient', () => {
    expect(notice(`<p>■ Période de l'évènement</p><p>Du lundi 30 novembre à 03:00 au dimanche 24 janvier à 15:59 (heure de Paris)</p>
      <p>Date limite de récupération des cadeaux&nbsp;: le jeudi 31 décembre à 23:59 (heure de chaque serveur)</p><p>■ Détails</p>
      <p>※ Les vélins peuvent être utilisés jusqu'au 31/12/2026 à 23:59 (heure de chaque serveur).</p>`)).toEqual({
      start: { at: '2026-11-30T02:00:00.000Z' },
      ends: [{ kind: 'missions', at: '2027-01-24T14:59:00.000Z' }, { kind: 'claim', server: '2026-12-31T23:59' }, { kind: 'expiry', server: '2026-12-31T23:59' }],
    });
  });
  it('ne devine jamais un fuseau ni une date', () => {
    expect(notice("<p>■ Durée de l'évènement</p><p>Du 1er au 5 décembre à 12:00</p>")).toBeNull();
    expect(notice('<p>Rendez-vous ce lundi 14 décembre à 17h !</p>')).toBeNull();
  });
  it('lit la liste du site', () => {
    expect(readList('<li><a href="/fr/skyarena/news/list/12"><strong class="news_tit">A &amp; B</strong><span class="time">2026-12-14</span></a></li>')).toEqual([{ id: '12', title: 'A & B', published: '2026-12-14' }]);
  });
  it('lit Spokland sans les faux événements permanents', () => {
    const item = (name: string, from: string, to: string) => `<div onClick="window.location = '/game/event/${name}';"><h2>${name} <span>x</span></h2><p>${from} to ${to}</p></div>`;
    const html = item('a', '2027-01-08T12:00', '2027-01-10T23:59') + item('b', '2020-02-16T18:00', '2030-02-16T18:00') + item('c', '2026-12-27T18:00', '2027-01-24T06:59') + item('d', '2027-01-01T03:00', '2027-01-03T03:00');
    expect(readSpokland(html, at('2026-12-29T12:00Z')).map((e) => e.ends[0])).toEqual([
      { kind: 'missions', server: '2027-01-10T23:59' }, { kind: 'missions', at: '2027-01-24T14:59:00.000Z' }, { kind: 'missions', day: '2027-01-03' },
    ]);
  });
});

describe('écran Événements', () => {
  const file: EventFile = { checkedAt: '2026-12-29T12:00:00Z', unread: [], events: [
    { id: '1', url: '', from: 'com2us', published: '2026-12-14', title: 'Noël', ends: [{ kind: 'missions', at: '2026-12-27T14:59:00Z' }, { kind: 'expiry', server: '2026-12-31T23:59' }] },
    { id: '2', url: '', from: 'com2us', published: '2026-11-27', title: 'Adieu', ends: [{ kind: 'claim', server: '2026-12-31T23:59' }, { kind: 'expiry', server: '2026-12-31T23:59' }] },
  ] };
  const ids = (now: string, f: EventFile | null = file) => planEvents(f, at(now)).map((e) => e.id);

  it('trie par urgence et ne rappelle qu’une fois les mêmes vélins', () => {
    const list = ids('2026-12-29T15:00Z');
    expect(list).toContain('2');
    expect(list).not.toContain('1');
    expect(list.indexOf('2')).toBeLessThan(list.indexOf('rune-2026'));
  });
  it('fait disparaître ce qui est passé, partout dans le monde', () => {
    expect(ids('2027-01-01T07:00Z')).toContain('2');
    expect(ids('2027-01-01T08:00Z')).not.toContain('2');
    expect(ids('2027-01-04T08:01Z')).not.toContain('rta-40');
    expect(ids('2027-01-26T00:00Z')).not.toContain('rune-2026');
  });
  it('préfère l’annonce officielle de la rune à la presse', () => {
    const official: EventFile = { ...file, events: [{ id: '9', url: '', from: 'com2us', published: '2026-12-29', title: 'Évènement de fabrication de rune antique légendaire', ends: [{ kind: 'missions', at: '2027-01-24T14:59:00Z' }] }] };
    const plans = planEvents(official, at('2026-12-29T15:00Z'));
    expect(plans.filter((p) => p.kind === 'rune').map((p) => p.id)).toEqual(['9']);
  });
  it('prend la fin de saison de l’export quand une nouvelle saison a commencé', () => {
    const agenda = { energy: null, arena: null, dimension: null, dimensionArena: { invitations: 3, battles: 0, scrolls: 0, ends: '2027-01-31T14:59:00.000Z' } };
    expect(planEvents(null, at('2027-01-05T12:00Z'), agenda).find((p) => p.kind === 'dimension')?.next.at).toBe('2027-01-31T14:59:00.000Z');
  });
  it('calcule le calendrier du mois', () => {
    const plan = monthly(at('2026-12-29T15:00Z'));
    expect(plan.map((e) => e.id)).toEqual(['temple-2026-12-06', 'temple-2027-01-03', 'tribunal-2027-01-15']);
    expect(ids('2026-12-29T15:00Z').filter((id) => id.startsWith('temple'))).toEqual(['temple-2027-01-03']);
  });
  it('ne garde « fini » que pour l’étape ou la semaine en cours', () => {
    const weekly: EventFile = { ...file, events: [{ id: '7137', url: '', from: 'com2us', published: '2026-11-13', title: 'x', ends: [{ kind: 'missions', at: '2027-01-24T14:59:00Z' }, { kind: 'claim', at: '2027-01-25T14:59:00Z' }] }] };
    const plan = (now: string) => planEvents(weekly, at(now)).find((p) => p.id === '7137')!;
    const notes = [{ id: noteId(plan('2026-12-29T15:00Z')), at: '2026-12-29T15:00:00Z' }];
    expect(isDone(plan('2027-01-03T14:59Z'), notes, at('2027-01-03T14:59Z'))).toBe(true);
    expect(isDone(plan('2027-01-03T15:01Z'), notes, at('2027-01-03T15:01Z'))).toBe(false);
    expect(isDone(plan('2027-01-24T16:00Z'), notes, at('2027-01-24T16:00Z'))).toBe(false);
  });
  it('dit quand l’heure est inconnue et n’affiche alors pas d’heures restantes', () => {
    expect(formatWhen({ day: '2027-01-24' })).toBe('dimanche 24 janvier, heure pas publiée');
    expect(formatWhen({ at: '2027-01-03T14:59:00Z' })).toBe('dimanche 3 janvier à 15 h 59');
    expect(formatWhen({ server: '2026-12-31T23:59' })).toBe('jeudi 31 décembre à 23 h 59, heure de ton serveur');
    expect(remaining({ at: '2026-12-31T14:59:00Z' }, at('2026-12-30T15:30Z'))).toMatchObject({ value: '23', unit: 'heures' });
    expect(remaining({ server: '2026-12-31T23:59' }, at('2026-12-29T15:00Z'))).toMatchObject({ value: '2', unit: 'jours' });
  });
});
