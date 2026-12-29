import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { loadBestiary, type Bestiary } from '../gamedata/monsters';
import { latestSnapshots } from '../storage/db';
import { Home } from './Home';
import { Inferath } from './Inferath';
import { Monsters } from './Monsters';
import { Runes } from './Runes';
import { SettingsView } from './SettingsView';

const TABS = { home: 'Accueil', inferath: 'Inferath', monsters: 'Monstres', runes: 'Runes', settings: 'Réglages' } as const;
type Tab = keyof typeof TABS;

export const App = () => {
  const [tab, setTab] = useState<Tab>('home');
  const [bestiary, setBestiary] = useState<{ lookup: Bestiary; fetchedAt: string } | null>(null);
  const [error, setError] = useState('');
  const snapshots = useLiveQuery(latestSnapshots);

  useEffect(() => {
    loadBestiary().then(setBestiary).catch((e: Error) => setError(e.message));
  }, []);

  const account = snapshots?.[0]?.account;
  const empty = <p className="empty">Aucun compte chargé. Va dans Accueil pour récupérer tes informations.</p>;

  return (
    <>
      <nav className="tabs" aria-label="Rubriques">
        {(Object.keys(TABS) as Tab[]).map((key) => (
          <button key={key} type="button" aria-current={tab === key ? 'page' : undefined} onClick={() => setTab(key)}>
            {TABS[key]}
          </button>
        ))}
      </nav>
      <main>
        {error && <p className="notice bad" role="alert">{error}</p>}
        {!error && (!snapshots || !bestiary) && <p className="empty">Chargement…</p>}
        {snapshots && bestiary && (
          <>
            {tab === 'home' && <Home snapshots={snapshots} bestiary={bestiary.lookup} openSettings={() => setTab('settings')} />}
            {tab === 'inferath' && (account ? <Inferath key={account.exportedAt} account={account} bestiary={bestiary.lookup} /> : empty)}
            {tab === 'monsters' && (account ? <Monsters account={account} bestiary={bestiary.lookup} /> : empty)}
            {tab === 'runes' && (account ? <Runes account={account} bestiary={bestiary.lookup} /> : empty)}
            {tab === 'settings' && <SettingsView bestiaryDate={bestiary.fetchedAt} />}
          </>
        )}
      </main>
    </>
  );
};
