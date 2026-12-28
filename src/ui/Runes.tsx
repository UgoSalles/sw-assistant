import { useMemo, useState } from 'react';
import { isAncient, runeEfficiency } from '../engine/stats';
import type { Bestiary } from '../gamedata/monsters';
import { setName } from '../gamedata/runes';
import type { Account, Rune } from '../import/account';
import { RuneCard } from './RuneCard';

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

  const sets = useMemo(() => [...new Set(account.runes.map((r) => r.set))].sort((a, b) => setName(a).localeCompare(setName(b))), [account]);
  const holders = useMemo(() => new Map(account.units.map((u) => [u.id, bestiary(u.master).name])), [account, bestiary]);
  const found = useMemo(() => {
    const value = SORTS[sort]!.value;
    return account.runes
      .filter((r) => (!set || r.set === set) && (!slot || r.slot === slot) && (where === 'all' || (where === 'free' ? !r.unit : isAncient(r))))
      .map((rune) => ({ rune, value: value(rune) }))
      .sort((a, b) => b.value - a.value);
  }, [account, set, slot, where, sort]);

  const change = <T,>(apply: (v: T) => void) => (v: T) => { apply(v); setShown(PAGE); };

  return (
    <>
      <h1>Runes</h1>
      <div className="filters">
        <select aria-label="Set" value={set} onChange={(e) => change(setSet)(Number(e.target.value))}>
          <option value={0}>Tous les sets</option>
          {sets.map((id) => <option key={id} value={id}>{setName(id)}</option>)}
        </select>
        <select aria-label="Emplacement" value={slot} onChange={(e) => change(setSlot)(Number(e.target.value))}>
          <option value={0}>Tous les emplacements</option>
          {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>Emplacement {n}</option>)}
        </select>
        <select aria-label="Disponibilité" value={where} onChange={(e) => change(setWhere)(e.target.value)}>
          <option value="all">Toutes</option>
          <option value="free">Non équipées</option>
          <option value="ancient">Anciennes</option>
        </select>
        <select aria-label="Tri" value={sort} onChange={(e) => change(setSort)(e.target.value)}>
          {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>Tri : {s.label}</option>)}
        </select>
      </div>
      <p className="hint">{found.length} runes</p>
      <div className="cards">
        {found.slice(0, shown).map(({ rune }) => <RuneCard key={rune.id} rune={rune} holder={rune.unit ? holders.get(rune.unit) : 'Non équipée'} />)}
      </div>
      {found.length > shown && <button type="button" className="secondary" onClick={() => setShown(shown + PAGE)}>Afficher plus</button>}
    </>
  );
};
