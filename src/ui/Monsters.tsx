import { useMemo, useState } from 'react';
import { ELEMENT_LABELS, type Bestiary, type Element } from '../gamedata/monsters';
import type { Account, Unit } from '../import/account';
import { MonsterSheet } from './MonsterSheet';
import { Portrait } from './Portrait';

const ELEMENTS = Object.keys(ELEMENT_LABELS) as Element[];
const PLACES = { active: 'Sur l’île', stored: 'Au stockage' } as const;
type Place = keyof typeof PLACES;

export const Monsters = ({ account, bestiary }: { account: Account; bestiary: Bestiary }) => {
  const [query, setQuery] = useState('');
  const [element, setElement] = useState<Element | null>(null);
  const [place, setPlace] = useState<Place>('active');
  const [open, setOpen] = useState<number | null>(null);

  const rows = useMemo(() => {
    const runes = new Map<number, number>();
    for (const r of account.runes) if (r.unit) runes.set(r.unit, (runes.get(r.unit) ?? 0) + 1);
    const arena = new Map<number, number>();
    for (const r of account.worldArena.runes) arena.set(r.unit, (arena.get(r.unit) ?? 0) + 1);
    return account.units
      .map((unit) => ({ unit, monster: bestiary(unit.master), runes: runes.get(unit.id) ?? 0, arena: arena.get(unit.id) ?? 0 }))
      .sort((a, b) => b.unit.stars - a.unit.stars || b.unit.level - a.unit.level || b.runes - a.runes || a.monster.name.localeCompare(b.monster.name));
  }, [account, bestiary]);

  const selected = open === null ? undefined : account.units.find((u) => u.id === open);
  if (selected) return <MonsterSheet key={selected.id} unit={selected} account={account} bestiary={bestiary} close={() => setOpen(null)} />;

  const text = query.trim().toLocaleLowerCase('fr');
  const isStored = (u: Unit): Place => (u.stored ? 'stored' : 'active');
  // Une recherche regarde partout : pas besoin de savoir où le monstre est rangé.
  const matching = rows.filter((r) => r.monster.name.toLocaleLowerCase('fr').includes(text) && (!element || r.monster.element === element));
  const found = text ? matching : matching.filter((r) => isStored(r.unit) === place);
  const count = (p: Place) => matching.filter((r) => isStored(r.unit) === p).length;

  return (
    <>
      <h1>Monstres</h1>
      <div className="segments" role="group" aria-label="Rangement">
        {(Object.keys(PLACES) as Place[]).map((p) => (
          <button key={p} type="button" aria-pressed={!text && place === p} onClick={() => { setPlace(p); setQuery(''); }}>{PLACES[p]} <small>{count(p)}</small></button>
        ))}
      </div>
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Élément">
          <button type="button" aria-pressed={!element} onClick={() => setElement(null)}>Tous</button>
          {ELEMENTS.map((e) => (
            <button key={e} type="button" aria-pressed={element === e} onClick={() => setElement(element === e ? null : e)}><i className={`dot ${e}`} aria-hidden="true" />{ELEMENT_LABELS[e]}</button>
          ))}
        </div>
        <input type="search" aria-label="Chercher un monstre" placeholder="Chercher un monstre" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {found.length === 0 && <p className="empty">Aucun monstre ici.</p>}
      {[...ELEMENTS, null].map((e) => {
        const group = found.filter((r) => r.monster.element === e);
        return group.length > 0 && (
          <section key={e ?? 'autre'}>
            <h2 className="element"><i className={`dot ${e ?? ''}`} aria-hidden="true" />{e ? ELEMENT_LABELS[e] : 'Inconnus'} <small>{group.length}</small></h2>
            <ul className="grid">
              {group.map(({ unit, monster, runes, arena }) => (
                <li key={unit.id}>
                  <button type="button" onClick={() => setOpen(unit.id)} aria-label={`${monster.name}, ${unit.stars} étoiles, niveau ${unit.level}, ${runes} runes${arena ? `, ${arena} en World Arena` : ''}${unit.stored ? ', au stockage' : ''}`}>
                    <Portrait monster={monster} unit={unit} />
                    <span className="label">{monster.name}</span>
                    <span className={runes === 6 ? 'pips full' : 'pips'} aria-hidden="true">{runes > 0 ? `${runes}/6 runes` : arena > 0 ? '' : 'sans rune'}</span>
                    {arena > 0 && <span className="pips arena" aria-hidden="true">World Arena {arena}/6</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
};
