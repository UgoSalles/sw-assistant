import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { followPlan, gearChanges, type SavedPlan } from '../engine/since';
import type { Bestiary } from '../gamedata/monsters';
import { readNotes, type Snapshot } from '../storage/db';
import { Portrait } from './Portrait';

const date = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
const count = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** Ce qui a changé depuis l'export précédent : l'appli voit seule ce qu'ugo a posé, sans bouton à cliquer. */
export const Since = ({ now, before, bestiary }: { now: Snapshot; before: Snapshot; bestiary: Bestiary }) => {
  const notes = useLiveQuery(readNotes) ?? [];
  const changes = useMemo(() => gearChanges(before.account, now.account), [now, before]);
  // Propositions vues avant cet export : lesquelles a-t-il suivies ?
  const plans = notes.filter((n) => n.id.startsWith('plan/') && n.at < now.exportedAt && n.at > before.exportedAt)
    .map((n) => ({ id: n.id, plan: n.value as SavedPlan, ...followPlan(n.value as SavedPlan, now.account) }));
  const units = new Map(now.account.units.map((u) => [u.id, u]));
  return (
    <section>
      <h2>Depuis ta mise à jour du {date(before.exportedAt)}</h2>
      {plans.length > 0 && (
        <ul className="lines">
          {plans.map(({ id, plan, done, total }) => (
            <li key={id}><b>{plan.title}</b> : {done === total ? <span className="ok">tout est posé</span> : <>{done} runes sur {total} en place</>}</li>
          ))}
        </ul>
      )}
      {changes.length === 0 ? <p className="hint">Mêmes équipements qu’avant, en normal et en World Arena.</p> : (
        <ul className="grid wide-tiles">
          {changes.slice(0, 12).flatMap((c) => {
            const unit = units.get(c.unit);
            if (!unit) return [];
            const gain = c.before !== null && c.after !== null ? c.after - c.before : null;
            return [(
              <li key={`${c.place}${c.unit}`} className="tile">
                <Portrait monster={bestiary(unit.master)} unit={unit} size={64} />
                <span className="label">{bestiary(unit.master).name}</span>
                <small>{[c.runes && count(c.runes, 'rune'), c.artifacts && count(c.artifacts, 'artéfact')].filter(Boolean).join(', ')}{c.place === 'arena' && ' · World Arena'}</small>
                {gain !== null && Math.abs(gain) >= 0.5 && <small className={gain > 0 ? 'ok' : 'warn'}>Efficacité {gain > 0 ? '+' : ''}{gain.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</small>}
              </li>
            )];
          })}
        </ul>
      )}
      {changes.length > 12 && <p className="hint">Et {changes.length - 12} autres.</p>}
    </section>
  );
};
