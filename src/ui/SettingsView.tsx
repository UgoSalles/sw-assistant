import { useEffect, useState } from 'react';
import { db, readSettings } from '../storage/db';

export const SettingsView = ({ bestiaryDate }: { bestiaryDate: string }) => {
  const [repo, setRepo] = useState('');
  const [token, setToken] = useState('');
  const [hasToken, setHasToken] = useState(false);
  const [saved, setSaved] = useState('');

  useEffect(() => {
    void readSettings().then((s) => { setRepo(s.repo); setHasToken(Boolean(s.token)); });
  }, []);

  const save = async (nextToken: string) => {
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo.trim())) return setSaved('Écris le dépôt sous la forme compte/nom.');
    await db.settings.put({ key: 'settings', repo: repo.trim(), token: nextToken });
    setHasToken(Boolean(nextToken));
    setToken('');
    setSaved('Réglages enregistrés.');
  };

  return (
    <>
      <h1>Réglages</h1>
      <form onSubmit={async (e) => { e.preventDefault(); await save(token.trim() || (await readSettings()).token); }}>
        <label>Dépôt privé<input value={repo} onChange={(e) => setRepo(e.target.value)} autoCapitalize="none" spellCheck={false} /></label>
        <label>
          Clé de lecture GitHub
          <input type="password" autoComplete="off" value={token} placeholder={hasToken ? 'Clé enregistrée' : 'Colle ta clé ici'} onChange={(e) => setToken(e.target.value)} />
        </label>
        <p className="hint">
          Utilise une clé limitée à ce seul dépôt, en lecture seule. Elle reste sur cet appareil, dans le stockage que tes autres applis ugosalles.github.io partagent.
        </p>
        <div className="actions">
          <button type="submit" className="primary">Enregistrer</button>
          {hasToken && <button type="button" className="secondary" onClick={() => void save('')}>Oublier la clé</button>}
        </div>
      </form>
      <p role="status" className="hint">{saved}</p>
      <h2>Données du jeu</h2>
      <p className="hint">Monstres : SWARFARM, relevé du {new Date(bestiaryDate).toLocaleDateString('fr-FR', { dateStyle: 'long' })}. Appli non officielle, sans lien avec Com2uS.</p>
    </>
  );
};
