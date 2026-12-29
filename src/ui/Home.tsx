import { useState } from 'react';
import type { Bestiary } from '../gamedata/monsters';
import { setName } from '../gamedata/runes';
import { readAccount, type Account, type Rune } from '../import/account';
import { diffAccounts, type Changes } from '../import/diff';
import { readSettings, saveAccount, type Snapshot } from '../storage/db';
import { fetchAccount } from '../storage/remote';
import { Advice } from './Advice';
import type { Tab } from './App';
import { Since } from './Since';

const STALE_DAYS = 7;
const formatDate = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
const runeName = (rune: Rune) => `${setName(rune.set)} emplacement ${rune.slot} +${rune.level}`;

const ChangeGroup = <T extends { id: number }>({ title, changes, label }: { title: string; changes: Changes<T>; label: (item: T) => string }) => {
  const rows = [
    ...changes.added.map((x) => ({ key: `a${x.id}`, kind: 'Ajouté', text: label(x) })),
    ...changes.improved.map((x) => ({ key: `i${x.after.id}`, kind: 'Modifié', text: label(x.after) })),
    ...changes.removed.map((x) => ({ key: `r${x.id}`, kind: 'Retiré', text: label(x) })),
  ];
  return (
    <details className="changes">
      <summary>
        {title}
        <span>{changes.added.length} ajoutés, {changes.improved.length} modifiés, {changes.removed.length} retirés</span>
      </summary>
      {rows.length === 0 ? <p>Aucun changement.</p> : (
        <ul>{rows.map((r) => <li key={r.key}><b>{r.kind}</b> {r.text}</li>)}</ul>
      )}
    </details>
  );
};

interface Props {
  snapshots: Snapshot[];
  bestiary: Bestiary;
  open: (tab: Tab) => void;
}

export const Home = ({ snapshots, bestiary, open }: Props) => {
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, before] = snapshots;

  const store = async (load: () => Promise<Account>) => {
    setBusy(true);
    setMessage(null);
    try {
      const isNew = await saveAccount(await load());
      setMessage({ text: isNew ? 'Compte mis à jour.' : 'Tu as déjà le dernier export.', bad: false });
    } catch (error) {
      setMessage({ text: (error as Error).message, bad: true });
    } finally {
      setBusy(false);
    }
  };

  const refresh = async () => {
    const settings = await readSettings();
    if (!settings.token) return open('settings');
    await store(() => fetchAccount(settings));
  };

  const diff = now && before ? diffAccounts(before.account, now.account) : null;
  const unitName = (unit: Account['units'][number]) => `${bestiary(unit.master).name} ${unit.stars}★ niveau ${unit.level}`;
  const stale = now && Date.now() - Date.parse(now.exportedAt) > STALE_DAYS * 86_400_000;

  return (
    <>
      <h1>Mon compte</h1>
      {now ? (
        <p className="lead">
          Export du {formatDate(now.exportedAt)}{stale && <strong className="warn"> · à mettre à jour</strong>}
          <br />
          {now.account.units.length} monstres, {now.account.runes.length} runes, {now.account.artifacts.length} artéfacts
        </p>
      ) : (
        <p className="lead">Sur ton Mac, ouvre l'appli et clique sur « Mettre à jour mon compte ».</p>
      )}
      <div className="actions">
        <button type="button" className="primary" disabled={busy} onClick={refresh}>{busy ? 'Récupération…' : 'Récupérer mes informations'}</button>
        <label className="secondary">
          Importer un fichier
          <input
            type="file"
            accept=".json,application/json"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void store(async () => readAccount(await file.text(), new Date(file.lastModified).toISOString()));
            }}
          />
        </label>
      </div>
      <div role="status">{message && <p className={message.bad ? 'notice bad' : 'notice'}>{message.text}</p>}</div>
      {now && before && <Since now={now} before={before} bestiary={bestiary} />}
      <Advice account={now?.account} bestiary={bestiary} open={open} />
      {diff && before && (
        <section>
          <h2>Tout le détail des changements</h2>
          <ChangeGroup title="Monstres" changes={diff.units} label={unitName} />
          <ChangeGroup title="Runes" changes={diff.runes} label={runeName} />
          <ChangeGroup title="Artéfacts" changes={diff.artifacts} label={(a) => `Artéfact ${a.type === 1 ? "d'attribut" : 'de type'} +${a.level}`} />
          <p className="hint">{diff.moved} runes ont changé de monstre.</p>
        </section>
      )}
    </>
  );
};
