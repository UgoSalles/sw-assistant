import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { options, proof, rankOptions, type Option } from '../engine/plan';
import { reservedRunes } from '../engine/state';
import { isStrict, speedBonus, teamTargets } from '../engine/targets';
import type { Check } from '../engine/verdict';
import { mayEnter, type Content } from '../gamedata/content';
import { loadKits, type Kits } from '../gamedata/kits';
import type { Bestiary } from '../gamedata/monsters';
import { PVE } from '../gamedata/pve';
import { findMember, grown } from '../gamedata/teams';
import type { Account } from '../import/account';
import { readLocks } from '../storage/db';
import type { Answer, Job } from '../worker/optimizer.worker';
import { Portrait } from './Portrait';
import { SourceLine, TeamBuilder } from './TeamBuilder';

const GROUPS = [...new Set(PVE.map((c) => c.group))];

const Icon = ({ content, size }: { content: Content; size: number }) => (content.icon
  ? <img src={`https://swarfarm.com/static/herders/images/dungeons/${content.icon}.png`} alt="" width={size} height={size} loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
  : null);

/** Sur quoi repose la fiabilité, sans rien promettre. */
const Trust = ({ option }: { option: Option }) => {
  const { team, from } = option;
  if (option.measured) return <p className="notice"><b className="ok">Tu as déjà gagné avec cette équipe : {team.time}.</b> Garde-la. Ici, tu peux voir si de meilleures runes existent.</p>;
  if (proof(option) === 0) return <p className="notice"><b className="ok">Réussite publiée : {team.wins![0]} sur {team.wins![1]}.</b> C’est le résultat de l’auteur, avec ses runes. Fais 30 combats pour connaître le tien.</p>;
  if (from === 'guide') return <p className="notice warn">Réussite non chiffrée par la source{team.success ? ` (« ${team.success} »)` : ''} : essaie-la avant de la lancer en boucle.</p>;
  return <p className="notice warn">{team.note}</p>;
};

const Faces = ({ option, account, bestiary }: { option: Option; account: Account; bestiary: Bestiary }) => (
  <span className="faces">{option.team.members.map((m, i) => {
    const unit = option.chosen ? account.units.find((u) => u.id === option.chosen![i]) : findMember(m, account.units, bestiary);
    return <span key={i} className={unit ? undefined : 'absent'}><Portrait monster={bestiary(unit ? grown(unit.master, bestiary) : m.master)} size={44} /></span>;
  })}</span>
);

/** Tous les contenus contre le jeu : un contenu, une équipe conseillée, ses runes. */
export const Pve = ({ account, bestiary }: { account: Account; bestiary: Bestiary }) => {
  const [group, setGroup] = useState(GROUPS[0]!);
  const contents = PVE.filter((c) => c.group === group);
  const [id, setId] = useState(contents[0]!.id);
  const content = contents.find((c) => c.id === id) ?? contents[0]!;
  const [picked, setPicked] = useState<string | null>(null);
  const [kits, setKits] = useState<Kits | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { loadKits().then(setKits).catch((e: Error) => setError(e.message)); }, []);
  const base = useMemo(() => (kits ? options(content, account, bestiary, kits) : []), [content, account, bestiary, kits]);
  const locks = useLiveQuery(readLocks);
  const [levels, setLevels] = useState<Record<string, Check['level']>>({});
  // Verdict de chaque équipe jouable avec ses vraies runes, calculé en arrière-plan : il décide de l'équipe conseillée.
  const todo = useMemo(() => base.filter((o) => o.from === 'guide' && !o.missing.length && !o.growing.length && isStrict(o.team)), [base]);
  const waiting = todo.some((o) => !levels[o.team.id]);
  useEffect(() => {
    if (!kits || !locks || todo.length === 0) return undefined;
    const kept = new Set(locks.map((l) => l.unit));
    const locked = new Set([...reservedRunes(account), ...account.runes.filter((r) => r.unit !== null && kept.has(r.unit))].map((r) => r.id));
    const teams = todo.map(({ team }) => {
      const targets = teamTargets(team, account, bestiary, kits)!;
      const leader = team.leader === undefined ? null : targets[team.leader]!.unit;
      return { targets, options: { locked, kept: new Set([...kept, ...(account.defense ?? [])]), maxChanges: null, ...(team.ordered && { turnOrder: speedBonus(leader, kits) }) } };
    });
    const w = new Worker(new URL('../worker/optimizer.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }: MessageEvent<Answer>) => {
      if ('error' in data) return w.terminate();
      setLevels((all) => ({ ...all, [todo[data.index]!.team.id]: data.check.level }));
      if (data.last) w.terminate();
    };
    w.postMessage({ teams, runes: account.runes } satisfies Job);
    return () => w.terminate();
  }, [todo, kits, locks, account, bestiary]);
  const list = useMemo(() => rankOptions(base.map((o) => { const level = levels[o.team.id]; return level ? { ...o, level } : o; })), [base, levels]);
  const option = list.find((o) => o.team.id === picked) ?? list[0];

  return (
    <>
      <h1>PvE</h1>
      <div className="segments" role="group" aria-label="Type de contenu">
        {GROUPS.map((g) => <button key={g} type="button" aria-pressed={g === group} onClick={() => { setGroup(g); setPicked(null); }}>{g}</button>)}
      </div>
      {contents.length > 1 && (
        <div className="dungeons" role="group" aria-label="Contenu">
          {contents.map((c) => <button key={c.id} type="button" aria-pressed={c === content} onClick={() => { setId(c.id); setPicked(null); }}><Icon content={c} size={64} /><b>{c.name}</b></button>)}
        </div>
      )}
      {(content.entryText || content.rhythm) && (
        <ul className="lines">
          {content.entryText && <li>{content.entryText}</li>}
          {content.rhythm && <li>{content.rhythm.text} <SourceLine source={content.rhythm.source} /></li>}
        </ul>
      )}
      {error && <p className="notice bad" role="alert">{error}</p>}
      {!kits && !error && <p className="empty">Chargement…</p>}
      {kits && !option && <p className="notice">Aucune équipe possible avec tes monstres 6★ déjà runés. {content.missing}</p>}
      {waiting && kits && <p className="empty" role="status">Je compare les équipes avec tes runes…</p>}
      {option && !(waiting && !picked) && (
        <>
          <h2>{option === list[0] ? 'Ton équipe conseillée' : option.team.title}</h2>
          <p>
            <b>{option.team.title}</b> · {option.team.time ?? 'temps non publié'}<br />
            {option.from === 'guide' && option.team.note && <>{option.team.note} </>}<SourceLine source={option.team.source} />
          </p>
          <Trust option={option} />
          <TeamBuilder key={option.team.id} account={account} bestiary={bestiary} team={option.team} {...(option.chosen && { chosen: option.chosen })} deck={content.decks && content.size} allowed={(u) => mayEnter(content.entry, bestiary(u.master))} />
          {content.tips && <><h2>À savoir</h2><ul className="lines">{content.tips.map((t) => <li key={t.text}>{t.text} <SourceLine source={t.source} /></li>)}</ul></>}
          {list.length > 1 && (
            <details className="changes">
              <summary>Les autres équipes ({list.length - 1})</summary>
              <div className="teams">
                {list.filter((o) => o !== option).map((o) => (
                  <button key={o.team.id} type="button" onClick={() => { setPicked(o.team.id); window.scrollTo(0, 0); }}>
                    <Faces option={o} account={account} bestiary={bestiary} />
                    <b>{o.team.title}</b>
                    <small>{o.team.time ?? 'Temps non publié'}{o.team.success && ` · réussite ${o.team.success}`}</small>
                    {o.level && <small className={{ ok: 'ok', near: 'warn', no: 'bad' }[o.level]}>{{ ok: 'Reproductible avec tes runes', near: 'Presque reproductible', no: 'Pas avec tes runes actuelles' }[o.level]}</small>}
                    {o.growing.length > 0 && <small className="warn">À monter : {o.growing.join(', ')}</small>}
                    {o.missing.length > 0 && <small className="bad">Manque : {o.missing.join(', ')}</small>}
                  </button>
                ))}
              </div>
            </details>
          )}
          {content.missing && <p className="hint">{content.missing}</p>}
        </>
      )}
    </>
  );
};
