import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { imagined, type Craft } from '../engine/craft';
import { craftContexts } from '../engine/craftContexts';
import { EFFECTS, MAIN_MAX, setName, STAT_LABELS, type StatKey } from '../gamedata/runes';
import { loadKits } from '../gamedata/kits';
import type { Bestiary } from '../gamedata/monsters';
import type { Account } from '../import/account';
import { readNotes, setNote } from '../storage/db';
import type { CraftAnswer } from '../worker/craft.worker';
import { Portrait } from './Portrait';
import { RuneIcon } from './RuneIcon';

const KEYS = Object.keys(STAT_LABELS) as StatKey[];
const label = (code: number) => EFFECTS[code]?.label ?? '';
const percent = (n: number) => `+${(n * 100).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} %`;
const NOTE = 'craft';

const Pick = ({ craft, account, bestiary, first }: { craft: Craft; account: Account; bestiary: Bestiary; first: boolean }) => (
  <article className={first ? 'craft best' : 'craft'}>
    <header>
      <RuneIcon rune={imagined(craft.set, craft.slot, craft.main, craft.subs)} />
      <div>
        <b>{setName(craft.set)}, numéro {craft.slot}, {label(craft.main)}</b>
        <small>Sous-statistiques à viser : {craft.subs.map(label).join(', ')}</small>
      </div>
    </header>
    <ul>
      {[...new Set(craft.uses.map((u) => u.unit))].slice(0, first ? 4 : 2).map((id) => {
        const same = craft.uses.filter((x) => x.unit === id);
        const u = same[0]!;
        const unit = account.units.find((x) => x.id === u.unit);
        if (!unit) return null;
        const better = KEYS.map((k) => ({ k, d: Math.round(u.after[k] - u.before[k]) })).filter((x) => x.d !== 0).sort((a, b) => b.d / Math.max(1, u.before[b.k]) - a.d / Math.max(1, u.before[a.k]));
        return (
          <li key={id}>
            <Portrait monster={bestiary(unit.master)} size={52} />
            <span>
              <b>{bestiary(unit.master).name}</b> · {same.map((x) => x.context).join(', ')} <small className="ok">{percent(u.gain)}</small>
              <small>{better.slice(0, 4).map(({ k, d }) => `${STAT_LABELS[k]} ${d > 0 ? '+' : ''}${d.toLocaleString('fr-FR')}`).join(', ')}</small>
            </span>
          </li>
        );
      })}
    </ul>
  </article>
);

/** Quelle rune ancienne créer : comparée à ses meilleures runes, dans ses équipes conseillées et ses équipes World Arena. */
export const CraftAdvice = ({ account, bestiary }: { account: Account; bestiary: Bestiary }) => {
  const notes = useLiveQuery(readNotes);
  const saved = notes?.find((n) => n.id === NOTE)?.value as { export: string; crafts: Craft[] } | undefined;
  const ready = useMemo(() => (saved?.export === account.exportedAt ? saved.crafts : null), [saved, account]);
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const [error, setError] = useState('');
  const start = notes !== undefined && !ready;
  useEffect(() => {
    if (!start) return undefined;
    let worker: Worker | null = null;
    let stopped = false;
    void loadKits().then((kits) => {
      if (stopped) return;
      const contexts = craftContexts(account, bestiary, kits);
      if (contexts.length === 0) return setError('Aucune équipe prête à comparer.');
      setProgress([0, contexts.length]);
      worker = new Worker(new URL('../worker/craft.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<CraftAnswer>) => {
        if ('done' in data) return setProgress([data.done, contexts.length]);
        if ('error' in data) setError(data.error);
        else void setNote(NOTE, { export: account.exportedAt, crafts: data.crafts });
        worker?.terminate();
      };
      worker.postMessage(contexts);
    }).catch((e: Error) => setError(e.message));
    return () => { stopped = true; worker?.terminate(); };
  }, [start, account, bestiary]);

  if (error) return <p className="notice bad" role="alert">{error}</p>;
  if (!ready) return <p className="empty" role="status">Je compare les runes possibles avec les tiennes{progress && ` : ${progress[0]} équipes sur ${progress[1]}`}…</p>;
  const [best, ...others] = ready;
  if (!best) return <p className="notice">Aucune rune à créer ne bat nettement les tiennes.</p>;
  return (
    <div className="crafts">
      <h4>La rune à créer pour toi <b className="tag">estimé</b></h4>
      <Pick craft={best} account={account} bestiary={bestiary} first />
      <details className="changes">
        <summary>Pourquoi, et les autres choix</summary>
        <p>C’est elle qui améliore le plus tes équipes, même après avoir placé tes meilleures runes actuelles. Elle peut servir dans plusieurs contenus PvE grâce aux présélections.</p>
        {others.slice(0, 4).map((c) => <Pick key={`${c.set}/${c.slot}/${c.main}`} craft={c} account={account} bestiary={bestiary} first={false} />)}
        <p className="hint">Le pourcentage compare l’équipement avec la note de l’appli, pas tes dégâts en combat. J’ai compté {MAIN_MAX[best.main]![5]} en statistique principale et des sous-statistiques moyennes, sans meule ni gemme.</p>
      </details>
      <p className="notice warn">À vérifier dans le jeu avant de créer : que ce set est permis, et combien de fois tu peux changer les sous-statistiques. Tu n’as qu’une seule rune, tu as jusqu’à la fin de l’événement pour choisir.</p>
    </div>
  );
};
