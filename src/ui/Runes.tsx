import { useMemo, useState } from 'react';
import { isAncient, runeEfficiency } from '../engine/stats';
import type { Bestiary } from '../gamedata/monsters';
import { setName } from '../gamedata/runes';
import type { Account, Rune } from '../import/account';
import { RuneCard } from './RuneCard';
import { SetIcon } from './RuneIcon';

const PREVIEW = 4;
const PAGE = 48;
const speed = (rune: Rune) => [rune.main, ...(rune.innate ? [rune.innate] : []), ...rune.subs].reduce((sum, e) => (e[0] === 8 ? sum + e[1] + (e[3] ?? 0) : sum), 0);
const SORTS: Record<string, { label: string; value: (r: Rune) => number }> = {
  efficiency: { label: 'Efficacité', value: runeEfficiency },
  speed: { label: 'Vitesse', value: speed },
  level: { label: 'Niveau', value: (r) => r.level },
};

export const Runes = ({ account, bestiary }: { account: Account; bestiary: Bestiary }) => {
  const [set, setSet] = useState(0);
  const [slot, setSlot] = useState(0);
  const [where, setWhere] = useState('all');
  const [sort, setSort] = useState('efficiency');
  const [shown, setShown] = useState(PAGE);

  const holders = useMemo(() => new Map(account.units.map((u) => [u.id, bestiary(u.master)])), [account, bestiary]);
  const groups = useMemo(() => {
    const value = SORTS[sort]!.value;
    const bySet = new Map<number, { rune: Rune; value: number }[]>();
    for (const rune of account.runes) {
      if ((slot && rune.slot !== slot) || (where === 'free' && rune.unit) || (where === 'ancient' && !isAncient(rune))) continue;
      bySet.set(rune.set, [...(bySet.get(rune.set) ?? []), { rune, value: value(rune) }]);
    }
    return [...bySet].map(([id, list]) => ({ id, runes: list.sort((a, b) => b.value - a.value).map((r) => r.rune) })).sort((a, b) => b.runes.length - a.runes.length);
  }, [account, slot, where, sort]);

  const change = <T,>(apply: (v: T) => void) => (v: T) => { apply(v); setShown(PAGE); };
  const pick = change(setSet);
  const visible = set ? groups.filter((g) => g.id === set) : groups;
  const card = (rune: Rune) => <RuneCard key={rune.id} rune={rune} holder={rune.unit ? holders.get(rune.unit) : undefined} note="Non équipée" />;

  return (
    <>
      <h1>Runes</h1>
      <div className="chips sets-row" role="group" aria-label="Set">
        <button type="button" aria-pressed={!set} onClick={() => pick(0)}>Tous</button>
        {groups.map((g) => <button key={g.id} type="button" aria-pressed={set === g.id} onClick={() => pick(g.id)}><SetIcon set={g.id} size={20} />{setName(g.id)} <small>{g.runes.length}</small></button>)}
      </div>
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Emplacement">
          {[1, 2, 3, 4, 5, 6].map((n) => <button key={n} type="button" aria-label={`Emplacement ${n}`} aria-pressed={slot === n} onClick={() => change(setSlot)(slot === n ? 0 : n)}>{n}</button>)}
        </div>
        <select aria-label="Disponibilité" value={where} onChange={(e) => change(setWhere)(e.target.value)}>
          <option value="all">Toutes les runes</option>
          <option value="free">Non équipées</option>
          <option value="ancient">Anciennes</option>
        </select>
        <select aria-label="Tri" value={sort} onChange={(e) => change(setSort)(e.target.value)}>
          {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>Tri : {s.label}</option>)}
        </select>
      </div>
      {visible.length === 0 && <p className="empty">Aucune rune avec ces choix.</p>}
      {visible.map((g) => (
        <section key={g.id}>
          <h2 className="element"><SetIcon set={g.id} />{setName(g.id)} <small>{g.runes.length}</small></h2>
          <div className="cards">{g.runes.slice(0, set ? shown : PREVIEW).map(card)}</div>
          {!set && g.runes.length > PREVIEW && <button type="button" className="secondary" onClick={() => pick(g.id)}>Voir les {g.runes.length} runes {setName(g.id)}</button>}
          {set !== 0 && g.runes.length > shown && <button type="button" className="secondary" onClick={() => setShown(shown + PAGE)}>Afficher plus</button>}
        </section>
      ))}
    </>
  );
};
