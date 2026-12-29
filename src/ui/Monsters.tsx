import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { buildStats } from '../engine/stats';
import { ELEMENT_LABELS, type Bestiary, type Element } from '../gamedata/monsters';
import { STAT_LABELS, type StatKey } from '../gamedata/runes';
import type { Account, Unit } from '../import/account';
import { readLocks, setLock } from '../storage/db';
import { RuneCard } from './RuneCard';

const PAGE = 60;
const isPercent = (key: StatKey) => key === 'cr' || key === 'cd' || key === 'res' || key === 'acc';

const Detail = ({ unit, account, bestiary, close }: { unit: Unit; account: Account; bestiary: Bestiary; close: () => void }) => {
  const monster = bestiary(unit.master);
  const locked = useLiveQuery(readLocks)?.some((l) => l.unit === unit.id) ?? false;
  const runes = account.runes.filter((r) => r.unit === unit.id).sort((a, b) => a.slot - b.slot);
  const artifacts = account.artifacts.filter((a) => a.unit === unit.id);
  const { total, bonus, sets, uncertain } = buildStats(unit.base, runes, artifacts);
  return (
    <>
      <button type="button" className="back" onClick={close}>Retour aux monstres</button>
      <h1>{monster.name}</h1>
      <p className="lead">
        {monster.element && ELEMENT_LABELS[monster.element]} · {unit.stars}★ niveau {unit.level}
        {sets.length > 0 && <> · {sets.join(', ')}</>}
      </p>
      <table className="stats">
        <tbody>
          {(Object.keys(STAT_LABELS) as StatKey[]).map((key) => (
            <tr key={key}>
              <th scope="row">{STAT_LABELS[key]}</th>
              <td>{total[key].toLocaleString('fr-FR')}{isPercent(key) && ' %'}</td>
              <td className="bonus">{unit.base[key].toLocaleString('fr-FR')} +{bonus[key].toLocaleString('fr-FR')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">
        Calcul de l'appli, pas encore vérifié avec ton jeu. Les reliques et les bonus de combat ne sont pas comptés.
        {uncertain && ' Ce monstre porte un set spécial que je ne sais pas encore calculer.'}
      </p>
      <label className="check">
        <input type="checkbox" checked={locked} onChange={(e) => void setLock(unit.id, e.target.checked)} />
        Ne pas toucher à ses runes
      </label>
      <h2>Runes</h2>
      {runes.length === 0 ? <p className="empty">Aucune rune équipée.</p> : <div className="cards">{runes.map((r) => <RuneCard key={r.id} rune={r} />)}</div>}
    </>
  );
};

export const Monsters = ({ account, bestiary }: { account: Account; bestiary: Bestiary }) => {
  const [query, setQuery] = useState('');
  const [element, setElement] = useState<Element | ''>('');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<number | null>(null);

  const rows = useMemo(() => {
    const runeCount = new Map<number, number>();
    for (const r of account.runes) if (r.unit) runeCount.set(r.unit, (runeCount.get(r.unit) ?? 0) + 1);
    return account.units
      .map((unit) => ({ unit, monster: bestiary(unit.master), runes: runeCount.get(unit.id) ?? 0 }))
      .sort((a, b) => b.unit.stars - a.unit.stars || b.unit.level - a.unit.level || b.runes - a.runes || a.monster.name.localeCompare(b.monster.name));
  }, [account, bestiary]);

  const selected = open === null ? undefined : account.units.find((u) => u.id === open);
  if (selected) return <Detail unit={selected} account={account} bestiary={bestiary} close={() => setOpen(null)} />;

  const text = query.trim().toLocaleLowerCase('fr');
  const found = rows.filter((r) => (!element || r.monster.element === element) && r.monster.name.toLocaleLowerCase('fr').includes(text));

  return (
    <>
      <h1>Monstres</h1>
      <div className="filters">
        <input type="search" aria-label="Chercher un monstre" placeholder="Chercher un monstre" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} />
        <select aria-label="Élément" value={element} onChange={(e) => { setElement(e.target.value as Element | ''); setShown(PAGE); }}>
          <option value="">Tous les éléments</option>
          {(Object.keys(ELEMENT_LABELS) as Element[]).map((e) => <option key={e} value={e}>{ELEMENT_LABELS[e]}</option>)}
        </select>
      </div>
      <p className="hint">{found.length} monstres</p>
      <ul className="rows">
        {found.slice(0, shown).map(({ unit, monster, runes }) => (
          <li key={unit.id}>
            <button type="button" onClick={() => setOpen(unit.id)}>
              <i className={`dot ${monster.element ?? ''}`} aria-hidden="true" />
              <span className="name">{monster.name}<small>{monster.element && ELEMENT_LABELS[monster.element]}{unit.stored && ' · entrepôt'}</small></span>
              <span className="meta">{unit.stars}★ niv. {unit.level}<small>{runes}/6 runes</small></span>
            </button>
          </li>
        ))}
      </ul>
      {found.length > shown && <button type="button" className="secondary" onClick={() => setShown(shown + PAGE)}>Afficher plus</button>}
    </>
  );
};
