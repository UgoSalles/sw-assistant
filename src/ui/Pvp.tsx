import { useEffect, useMemo, useState } from 'react';
import { fighters, masterIndex, NAMED } from '../engine/pvp';
import { loadKits, type Kits } from '../gamedata/kits';
import type { Bestiary } from '../gamedata/monsters';
import { loadSkills, type SkillBook } from '../gamedata/skills';
import type { Account } from '../import/account';
import { Arena } from './Arena';
import { ArenaTeams } from './ArenaTeams';
import { DimensionArena } from './DimensionArena';
import './pvp.css';

const VIEWS = { world: 'World Arena', defense: 'Défense d’arène', attack: 'Attaque d’arène', dimension: 'Arène dimensionnelle' } as const;
type View = keyof typeof VIEWS;

/** Contenus contre d'autres joueurs. Le siège et la guilde viendront plus tard. */
export const Pvp = ({ account, bestiary }: { account: Account; bestiary: Bestiary }) => {
  const [view, setView] = useState<View>('world');
  const [data, setData] = useState<{ kits: Kits; book: SkillBook } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { Promise.all([loadKits(), loadSkills()]).then(([kits, book]) => setData({ kits, book })).catch((e: Error) => setError(e.message)); }, []);
  const index = useMemo(() => (data ? masterIndex(data.book, bestiary) : new Map<string, number>()), [data, bestiary]);
  const all = useMemo(() => (data ? fighters(account, bestiary, data.kits, data.book, NAMED['arena-attack']) : []), [data, account, bestiary]);

  return (
    <>
      <h1>{VIEWS[view]}</h1>
      <div className="segments pvp-views" role="group" aria-label="Contenu PvP">
        {(Object.keys(VIEWS) as View[]).map((v) => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>{VIEWS[v]}</button>)}
      </div>
      {error && <p className="notice bad" role="alert">{error}</p>}
      {!data && !error && <p className="empty">Chargement…</p>}
      {data && (
        <>
          <div hidden={view !== 'world'}><Arena account={account} bestiary={bestiary} /></div>
          {(view === 'attack' || view === 'defense') && <ArenaTeams key={view} side={view} account={account} bestiary={bestiary} kits={data.kits} fighters={all} index={index} />}
          {view === 'dimension' && <DimensionArena account={account} bestiary={bestiary} index={index} />}
        </>
      )}
    </>
  );
};
