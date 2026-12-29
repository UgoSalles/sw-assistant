import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { buildStats } from '../engine/stats';
import { artifactEffect, artifactMain, artifactTitle, relicEffect, relicMain } from '../gamedata/equipment';
import { ELEMENT_LABELS, type Bestiary } from '../gamedata/monsters';
import { plainQuality, setName, STAT_LABELS, type StatKey } from '../gamedata/runes';
import type { Account, Artifact, Relic, Unit } from '../import/account';
import { readLocks, setLock } from '../storage/db';
import { Portrait } from './Portrait';
import { origin, RuneCard } from './RuneCard';
import { RuneIcon } from './RuneIcon';

const PERCENT = new Set<StatKey>(['cr', 'cd', 'res', 'acc']);

const ArtifactCard = ({ artifact }: { artifact: Artifact }) => (
  <article className="rune">
    <header><span><b>{artifactTitle(artifact)}</b><small>+{artifact.level}</small></span></header>
    <p className="main">{artifactMain(artifact)}</p>
    <ul>{artifact.subs.map(([code, value]) => <li key={code}><span>{artifactEffect(code, value)}</span></li>)}</ul>
    <p className="facts"><span>{origin(artifact)}</span></p>
  </article>
);

const RelicCard = ({ relic }: { relic: Relic }) => (
  <article className="rune">
    <header><span><b>Relique</b><small>+{relic.level} · durabilité {relic.durability} sur 3</small></span></header>
    <p className="main">{relicMain(relic)}</p>
    <ul><li><span>{relicEffect(relic)}</span></li></ul>
  </article>
);

/** Fiche du monstre : équipement autour de lui comme dans le jeu, détail au survol, au clic ou au clavier. */
export const MonsterSheet = ({ unit, account, bestiary, close }: { unit: Unit; account: Account; bestiary: Bestiary; close: () => void }) => {
  const monster = bestiary(unit.master);
  const locked = useLiveQuery(readLocks)?.some((l) => l.unit === unit.id) ?? false;
  const inArena = new Set([...account.worldArena.runes, ...account.worldArena.artifacts].filter((x) => x.unit === unit.id).map((x) => x.id));
  const normal = account.runes.some((r) => r.unit === unit.id) || account.artifacts.some((a) => a.unit === unit.id);
  // Un équipement n'est affiché que s'il existe.
  const [arena, setArena] = useState(!normal && inArena.size > 0);
  const equipped = normal || inArena.size > 0;
  const wears = (item: { id: number; unit: number | null }) => (arena ? inArena.has(item.id) : item.unit === unit.id);
  const runes = account.runes.filter(wears).sort((a, b) => a.slot - b.slot);
  const artifacts = account.artifacts.filter(wears);
  const relic = unit.relic ? account.relics?.find((r) => r.id === unit.relic) : undefined;
  const { total, bonus, sets, uncertain } = buildStats(unit.base, runes, artifacts);

  const [shown, setShown] = useState('r1');
  const show = (key: string) => ({ onMouseEnter: () => setShown(key), onFocus: () => setShown(key), onClick: () => setShown(key), 'aria-pressed': shown === key });
  const rune = runes.find((r) => `r${r.slot}` === shown);
  const artifact = artifacts.find((a) => `a${a.type}` === shown);

  return (
    <>
      <button type="button" className="back" onClick={close}>← Tous les monstres</button>
      <header className="sheet-head">
        <h1>{monster.name}</h1>
        <p className="lead">
          {monster.element && <><i className={`dot ${monster.element}`} aria-hidden="true" /> {ELEMENT_LABELS[monster.element]} · </>}{unit.stars}★ niveau {unit.level}{unit.stored && ' · au stockage'}
        </p>
      </header>
      {inArena.size > 0 && !normal && <p className="notice">Équipé seulement pour la <b>World Arena</b>.</p>}
      {!equipped && <p className="notice">Aucune rune ni artéfact posé.</p>}
      {inArena.size > 0 && normal && (
        <div className="segments" role="group" aria-label="Équipement affiché">
          <button type="button" aria-pressed={!arena} onClick={() => setArena(false)}>Équipement normal</button>
          <button type="button" aria-pressed={arena} onClick={() => setArena(true)}>World Arena</button>
        </div>
      )}
      <div className="sheet">
        <div>
          <div className="wheel">
            <div className="center"><Portrait monster={monster} unit={unit} size={112} /></div>
            {[1, 2, 3, 4, 5, 6].map((slot) => {
              const item = runes.find((r) => r.slot === slot);
              return (
                <button key={slot} type="button" className={`node s${slot}`} aria-label={item ? `Rune ${slot} : ${setName(item.set)} +${item.level}` : `Emplacement ${slot} vide`} {...show(`r${slot}`)}>
                  {item ? <RuneIcon rune={item} /> : <span className="rune-icon none">{slot}</span>}
                </button>
              );
            })}
          </div>
          <div className="extras">
            {[1, 2].map((type) => {
              const item = artifacts.find((a) => a.type === type);
              return (
                <button key={type} type="button" className={item ? `extra q${plainQuality(item.quality)}` : 'extra none'} {...show(`a${type}`)}>
                  <b>{item ? `+${item.level}` : '–'}</b><small>{item ? artifactTitle(item) : type === 1 ? 'Artéfact d’attribut' : 'Artéfact de type'}</small>
                </button>
              );
            })}
            <button type="button" className={relic ? 'extra q5' : 'extra none'} {...show('relic')}>
              <b>{relic ? `+${relic.level}` : '–'}</b><small>Relique</small>
            </button>
          </div>
          <p className="sets">{sets.length > 0 ? sets.join(' · ') : 'Aucun set complet'}</p>
          <p className="hint legend">Pastille dorée : nombre de meules posées.</p>
        </div>
        <div className="panel" aria-live="polite">
          {rune ? <RuneCard rune={rune} /> : artifact ? <ArtifactCard artifact={artifact} /> : shown === 'relic' && relic ? <RelicCard relic={relic} />
            : <p className="empty">{shown === 'relic' && !account.relics ? 'Mets ton compte à jour pour voir les reliques.' : 'Emplacement vide.'}</p>}
        </div>
        <table className="stats">
          <tbody>
            {(Object.keys(STAT_LABELS) as StatKey[]).map((key) => (
              <tr key={key}>
                <th scope="row">{STAT_LABELS[key]}</th>
                <td>{total[key].toLocaleString('fr-FR')}{PERCENT.has(key) && ' %'}</td>
                <td className="bonus">{unit.base[key].toLocaleString('fr-FR')} <b>+{bonus[key].toLocaleString('fr-FR')}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <label className="check">
        <input type="checkbox" checked={locked} onChange={(e) => void setLock(unit.id, e.target.checked)} />
        Ne pas toucher à ses runes
      </label>
      {(runes.length > 0 || artifacts.length > 0) && <h2>Tout le détail</h2>}
      <div className="cards">
        {runes.map((r) => <RuneCard key={r.id} rune={r} />)}
        {artifacts.map((a) => <ArtifactCard key={a.id} artifact={a} />)}
        {relic && <RelicCard relic={relic} />}
      </div>
      <p className="hint">
        Statistiques calculées par l'appli, à comparer avec ton jeu. Les reliques et les bonus de combat n'y sont pas comptés.
        {uncertain && ' Une rune Intangible peut compléter plusieurs sets : je ne sais pas lequel.'}
      </p>
    </>
  );
};
