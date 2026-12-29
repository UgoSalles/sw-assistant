import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { loadBestiary, type Bestiary } from '../gamedata/monsters';
import { latestSnapshots, type Snapshot } from '../storage/db';
import { Glossary } from './Glossary';
import { Home } from './Home';
import { Monsters } from './Monsters';
import { Events } from './Events';
import { Pve } from './Pve';
import { Pvp } from './Pvp';
import { CaptureGuide } from './CaptureGuide';
import { Runes } from './Runes';
import { SettingsView } from './SettingsView';

export const TABS = { home: 'Accueil', events: 'Événements', pve: 'PvE', pvp: 'PvP', monsters: 'Monstres', runes: 'Runes', glossary: 'Lexique', settings: 'Réglages' } as const;
export type Tab = keyof typeof TABS;

export const App = () => {
  const [tab, setTab] = useState<Tab>('home');
  // Un onglet déjà ouvert reste en place, caché : un calcul ou des cases cochées ne se perdent pas.
  const [visited, setVisited] = useState<ReadonlySet<Tab>>(new Set(['home']));
  const go = (next: Tab) => { setTab(next); setVisited((all) => new Set(all).add(next)); window.scrollTo(0, 0); };
  const [bestiary, setBestiary] = useState<{ lookup: Bestiary; fetchedAt: string } | null>(null);
  const [error, setError] = useState('');
  const snapshots = useLiveQuery(latestSnapshots);

  useEffect(() => {
    loadBestiary().then(setBestiary).catch((e: Error) => setError(e.message));
  }, []);

  const account = snapshots?.[0]?.account;
  const empty = <p className="empty">Aucun compte chargé. Va dans Accueil pour récupérer tes informations.</p>;

  const screen = (key: Tab, { lookup, fetchedAt }: { lookup: Bestiary; fetchedAt: string }, all: Snapshot[]) => {
    if (key === 'home') return <Home snapshots={all} bestiary={lookup} open={go} />;
    if (key === 'settings') return <SettingsView bestiaryDate={fetchedAt} />;
    if (key === 'glossary') return <Glossary />;
    if (key === 'events') return <Events account={account} bestiary={lookup} open={go} />;
    if (!account) return empty;
    const Screen = { pve: Pve, pvp: Pvp, monsters: Monsters, runes: Runes }[key];
    return <Screen key={account.exportedAt} account={account} bestiary={lookup} />;
  };

  return (
    <>
      <nav className="tabs" aria-label="Rubriques">
        {(Object.keys(TABS) as Tab[]).map((key) => (
          <button key={key} type="button" aria-current={tab === key ? 'page' : undefined} onClick={() => go(key)}>
            {TABS[key]}
          </button>
        ))}
      </nav>
      <main>
        <CaptureGuide />
        {error && <p className="notice bad" role="alert">{error}</p>}
        {!error && (!snapshots || !bestiary) && <p className="empty">Chargement…</p>}
        {snapshots && bestiary && (
          <>
            {(Object.keys(TABS) as Tab[]).filter((key) => visited.has(key)).map((key) => <div key={key} hidden={key !== tab}>{screen(key, bestiary, snapshots)}</div>)}
          </>
        )}
      </main>
    </>
  );
};
