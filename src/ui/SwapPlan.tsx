import { useMemo, useState } from 'react';
import { planSwaps, type Move } from '../engine/swaps';
import type { Bestiary } from '../gamedata/monsters';
import { setName } from '../gamedata/runes';
import type { Rune, Unit } from '../import/account';
import { Portrait } from './Portrait';
import { effectText, RuneCard } from './RuneCard';
import { RuneIcon } from './RuneIcon';

interface Props { wanted: { unit: number; runes: Rune[] }[]; runes: Rune[]; units: Map<number, Unit>; bestiary: Bestiary; arena?: boolean }

/** Échanges en images : de quel monstre vient chaque rune, et à qui elle va. */
export const SwapPlan = ({ wanted, runes, units, bestiary, arena = false }: Props) => {
  const plan = useMemo(() => planSwaps(wanted, runes), [wanted, runes]);
  const [done, setDone] = useState<ReadonlySet<number>>(new Set());
  const ids = plan.steps.flatMap((s) => s.moves.map((m) => m.rune.id));
  const face = (id: number) => bestiary(units.get(id)?.master ?? 0);
  const tick = (list: number[], on: boolean) => setDone((all) => { const next = new Set(all); list.forEach((id) => (on ? next.add(id) : next.delete(id))); return next; });

  if (ids.length === 0) return <p className="notice"><b className="ok">Ton équipement est déjà le meilleur que je trouve.</b> Rien à changer.</p>;
  const left = ids.filter((id) => done.has(id)).length;

  const Giver = ({ move }: { move: Move }) => {
    if (move.from === null) return <span className="who"><span className="bag" aria-hidden="true" /><small>{arena ? 'Libre en World Arena' : 'Inventaire'}</small></span>;
    const monster = face(move.from);
    return <span className="who"><Portrait monster={monster} size={52} /><small>{monster.name}{move.freed && <b> déjà retirée</b>}</small></span>;
  };

  return (
    <section className="swap">
      <div className="progress">
        <b>{left} sur {ids.length}</b>
        <progress max={ids.length} value={left} aria-label="Runes posées" />
      </div>
      <ol>
        {plan.steps.map((step, i) => {
          const monster = face(step.unit);
          const own = step.moves.map((m) => m.rune.id);
          const finished = own.every((id) => done.has(id));
          return (
            <li key={step.unit} className={finished ? 'finished' : undefined}>
              <header>
                <span className="number">{i + 1}</span>
                <Portrait monster={monster} size={72} />
                <h3>{monster.name}<small>{own.length} rune{own.length > 1 ? 's' : ''} à recevoir</small></h3>
                <label className="check"><input type="checkbox" checked={finished} onChange={(e) => tick(own, e.target.checked)} /> Tout posé</label>
              </header>
              <ul className="moves">
                {step.moves.map((move) => {
                  const { rune } = move;
                  return (
                    <li key={rune.id} className={done.has(rune.id) ? 'done' : undefined}>
                      <Giver move={move} />
                      <span className="arrow" aria-label="donne à" />
                      <span className="peek" tabIndex={0}>
                        <RuneIcon rune={rune} />
                        <span className="pop"><RuneCard rune={rune} /></span>
                      </span>
                      <span className="what"><b>N° {rune.slot} · {setName(rune.set)}</b><small>{effectText(rune.main)}</small></span>
                      <span className="arrow" aria-hidden="true" />
                      <span className="who"><Portrait monster={monster} size={52} /><small>{monster.name}</small></span>
                      <input type="checkbox" aria-label={`Rune ${rune.slot} posée`} checked={done.has(rune.id)} onChange={(e) => tick([rune.id], e.target.checked)} />
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
      {plan.emptied.length > 0 && (
        <>
          <h3>Ils donnent des runes</h3>
          <ul className="grid">
            {plan.emptied.map(({ unit, slots }) => (
              <li key={unit} className="tile"><Portrait monster={face(unit)} size={64} /><span className="label">{face(unit).name}</span><small className="warn">Vide : {slots.join(', ')}</small></li>
            ))}
          </ul>
        </>
      )}
      {!arena && <p className="hint">
        Sans rien retirer aux autres : depuis la version 9.2.0, une même rune peut servir dans plusieurs présélections de deck, sans mana en plus (sauf entre deux défenses de siège).
        {' '}<a href="https://www.summonerswar.com/de/skyarena/news/list/6614" target="_blank" rel="noreferrer">Note officielle 9.2.0</a>
      </p>}
    </section>
  );
};
