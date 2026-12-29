import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { STEPS, earliest, formatWhen, isDone, noteId, planEvents, remaining, type EventFile, type Plan } from '../gamedata/events';
import type { Bestiary } from '../gamedata/monsters';
import type { Account, Agenda } from '../import/account';
import { readNotes, setNote } from '../storage/db';
import type { Tab } from './App';
import { CraftAdvice } from './CraftAdvice';
import './events.css';

const STALE_DAYS = 5;
const FROM = { com2us: 'annonce Com2uS', spokland: 'Spokland', presse: 'presse coréenne, à confirmer dans le jeu', jeu: 'calendrier du jeu' };
const Out = ({ url, children }: { url: string; children: string }) => <a href={url} target="_blank" rel="noreferrer">{children}</a>;

const Card = ({ event, now, done, account, bestiary }: { event: Plan; now: number; done: boolean; account: Account | undefined; bestiary: Bestiary }) => {
  const left = remaining(event.next, now);
  const level = event.upcoming ? 'later' : left.days <= 3 ? 'now' : left.days <= 7 ? 'soon' : 'later';
  const stock = event.kind === 'dimension' ? account?.agenda?.dimensionArena : null;
  return (
    <li className={`event ${level}`}>
      <p className="countdown"><small>{event.upcoming ? 'dans' : 'reste'}</small><b>{left.value}</b><small>{left.unit}</small></p>
      <div>
        <h3>{event.title}</h3>
        {event.step && <p className="todo-line">{event.todo?.[event.step] ?? STEPS[event.step].todo}</p>}
        {event.ends.length > 1 && !event.upcoming ? (
          <ol className="steps">
            {event.ends.map((d) => {
              const past = d.kind !== event.step && earliest(d) < earliest(event.next);
              return <li key={d.kind} className={past ? 'past' : d.kind === event.step ? 'current' : undefined}><b>{STEPS[d.kind].name}</b><span>{past ? 'terminé' : formatWhen(d)}</span></li>;
            })}
          </ol>
        ) : <p className="date">{event.upcoming ? 'Commence' : 'Avant'} {event.upcoming ? '' : 'le '}<b>{formatWhen(event.next)}</b></p>}
        {event.note && <p className="hint">{event.note}</p>}
        {stock && (stock.invitations > 0 || stock.scrolls > 0) && <p className="chips"><span className="todo">{stock.invitations} invitations à jouer</span>{stock.scrolls > 0 && <span className="todo">{stock.scrolls} vélins à utiliser</span>}</p>}
        {event.kind === 'rune' && account && <CraftAdvice account={account} bestiary={bestiary} />}
        <p className="event-foot">
          {!event.upcoming && <label className="check"><input type="checkbox" checked={done} onChange={(e) => void setNote(noteId(event), e.target.checked ? true : null)} />{event.weekly && event.step === 'missions' ? 'Fini cette semaine' : 'Fini pour moi'}</label>}
          <small>Source : <Out url={event.url}>{FROM[event.from]}</Out></small>
        </p>
      </div>
    </li>
  );
};

const Stock = ({ agenda, exportedAt }: { agenda: Agenda; exportedAt: string }) => {
  const rows = ([['Énergie', agenda.energy], ['Ailes d’arène', agenda.arena], ['Énergie dimensionnelle', agenda.dimension]] as const).flatMap(([name, v]) => (v ? [{ name, now: v[0], max: v[1] }] : []));
  if (!rows.length) return null;
  return (
    <>
      <h2>Tes réserves <small>à l’export du {new Date(exportedAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</small></h2>
      <ul className="stock">{rows.map((r) => <li key={r.name} className={r.now >= r.max ? 'full' : undefined}><span>{r.name}</span><b>{r.now} / {r.max}</b><small>{r.now >= r.max ? 'plein : à dépenser' : ''}</small></li>)}</ul>
    </>
  );
};

/** Ce qui se termine bientôt, et quoi faire avant. */
export const Events = ({ account, bestiary }: { account: Account | undefined; bestiary: Bestiary; open: (tab: Tab) => void }) => {
  const [file, setFile] = useState<EventFile | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/events.json`).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then(setFile).catch(() => setFailed(true));
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const notes = useLiveQuery(readNotes);
  if (!notes || (!file && !failed)) return <p className="empty">Chargement…</p>;

  const done = (e: Plan) => isDone(e, notes, now);
  const plans = planEvents(file, now, account?.agenda);
  const list = (events: Plan[]) => <ul className="events">{events.map((e) => <Card key={e.id} event={e} now={now} done={done(e)} account={account} bestiary={bestiary} />)}</ul>;
  const todo = plans.filter((e) => !e.upcoming && !done(e));
  const upcoming = plans.filter((e) => e.upcoming);
  const finished = plans.filter((e) => !e.upcoming && done(e));
  const stale = file && now - Date.parse(file.checkedAt) > STALE_DAYS * 86_400_000;
  const unread = file?.unread.filter((u) => now - Date.parse(u.published) < 30 * 86_400_000) ?? [];

  return (
    <>
      <h1>Événements</h1>
      <p className="lead">Le plus urgent en premier, à l’heure de Paris.</p>
      {(failed || stale) && <p className="notice bad" role="alert">{failed ? 'Relevé des événements illisible.' : 'Le relevé automatique ne marche plus depuis plusieurs jours.'} Regarde aussi la page des événements dans le jeu.</p>}
      {todo.length ? list(todo) : <p className="empty">Rien d’urgent.</p>}
      {upcoming.length > 0 && <><h2>Bientôt</h2>{list(upcoming)}</>}
      {finished.length > 0 && <details className="changes"><summary>{finished.length} fini{finished.length > 1 ? 's' : ''} pour toi</summary>{list(finished)}</details>}
      {account?.agenda && <Stock agenda={account.agenda} exportedAt={account.exportedAt} />}
      <details className="changes">
        <summary>Ce qui peut manquer ici</summary>
        <p>Relevé chaque jour : les annonces du site officiel et la liste de Spokland. Un événement visible seulement dans le jeu n’apparaît pas, et le conseil peut rester général pour un nouvel événement.</p>
        {file?.missing && <p>Spokland n’a pas répondu au dernier relevé.</p>}
        {unread.length > 0 && <><p>Annonces sans date lisible automatiquement :</p><ul>{unread.map((u) => <li key={u.url}><Out url={u.url}>{u.title}</Out></li>)}</ul></>}
      </details>
    </>
  );
};
