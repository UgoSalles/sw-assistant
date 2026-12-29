import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { fillAll, fixedGaps, rankFilled, type Fighter, type Filled } from '../engine/pvp';
import { reservedRunes } from '../engine/state';
import { isStrict, speedBonus, teamTargets } from '../engine/targets';
import type { Check } from '../engine/verdict';
import type { Kits } from '../gamedata/kits';
import type { Bestiary } from '../gamedata/monsters';
import { STAT_LABELS } from '../gamedata/runes';
import type { Account } from '../import/account';
import { readLocks } from '../storage/db';
import type { Answer, Job } from '../worker/optimizer.worker';
import { Portrait } from './Portrait';
import { SourceLine, TeamBuilder } from './TeamBuilder';
import { Rich } from './Term';

const LEVEL = { ok: ['ok', 'Reproductible avec tes runes'], near: ['warn', 'Presque reproductible'], no: ['bad', 'Pas avec tes runes actuelles'] } as const;

/** Arène : une équipe conseillée pour attaquer ou défendre, avec le pourquoi, les runes et une version plus facile. */
export const ArenaTeams = ({ side, account, bestiary, kits, fighters, index }: { side: 'attack' | 'defense'; account: Account; bestiary: Bestiary; kits: Kits; fighters: Fighter[]; index: Map<string, number> }) => {
  const [picked, setPicked] = useState<string | null>(null);
  const [levels, setLevels] = useState<Record<string, Check['level']>>({});
  const locks = useLiveQuery(readLocks);
  // Ces monstres gardent leurs runes : verrous, et défense quand on attaque.
  const kept = useMemo(() => new Set([...(locks ?? []).map((l) => l.unit), ...(side === 'attack' ? account.defense ?? [] : [])]), [locks, side, account]);
  const base = useMemo(() => fillAll(side, account, fighters, bestiary, kits, index, kept), [side, account, fighters, bestiary, kits, index, kept]);
  const todo = useMemo(() => base.filter((f) => !f.missing.length && !f.growing.length && isStrict(f.team)), [base]);
  const waiting = todo.some((f) => !levels[f.team.id]);

  // Verdict de chaque équipe complète avec ses vraies runes, en arrière-plan.
  useEffect(() => {
    if (!locks || todo.length === 0) return undefined;
    const locked = new Set([...(side === 'attack' ? reservedRunes(account) : []), ...account.runes.filter((r) => r.unit !== null && kept.has(r.unit))].map((r) => r.id));
    const teams = todo.map(({ team }) => {
      const targets = teamTargets(team, account, bestiary, kits)!;
      const leader = team.leader === undefined ? null : targets[team.leader]!.unit;
      return { targets: targets.filter((t) => !kept.has(t.unit.id)), options: { locked, maxChanges: null, ...(team.ordered && { turnOrder: speedBonus(leader, kits, ['Arena', 'General']) }) } };
    });
    const w = new Worker(new URL('../worker/optimizer.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }: MessageEvent<Answer>) => {
      // Sans verdict, les équipes restent affichées dans l'ordre du guide.
      if ('error' in data) { setLevels((all) => ({ ...Object.fromEntries(todo.map((f) => [f.team.id, 'near' as const])), ...all })); return w.terminate(); }
      setLevels((all) => ({ ...all, [todo[data.index]!.team.id]: fixedGaps(todo[data.index]!, account, kept).length ? 'no' : data.check.level }));
      if (data.last) w.terminate();
    };
    w.postMessage({ teams, runes: account.runes } satisfies Job);
    return () => w.terminate();
  }, [todo, kits, locks, kept, account, bestiary, side]);

  const list = useMemo(() => rankFilled(base, levels), [base, levels]);
  const shown = list.find((f) => f.team.id === picked) ?? list[0]!;
  const { template, team } = shown;
  const now = (account.defense ?? []).flatMap((id) => account.units.find((u) => u.id === id) ?? []);
  const stuck = fixedGaps(shown, account, kept);
  const face = (f: Filled, i: number) => bestiary(f.team.members[i]!.master);
  const same = side === 'defense' && now.length > 0 && shown.units.every((id) => id !== null && account.defense?.includes(id));

  return (
    <>
      {side === 'defense' && now.length > 0 && (
        <>
          <h2>Ta défense actuelle</h2>
          <div className="faces">{now.map((u) => <Portrait key={u.id} monster={bestiary(u.master)} unit={u} size={64} />)}</div>
          <p className="hint">Ses runes sont réservées : aucun autre contenu ne les prend, sauf la World Arena, qui a son équipement à part.</p>
        </>
      )}
      {waiting && !picked && <p className="empty" role="status">Je compare les équipes avec tes runes…</p>}
      {!(waiting && !picked) && (
        <>
          <h2>{shown === list[0] ? (shown.missing.length ? 'La plus proche de ton compte' : 'Équipe conseillée') : 'Autre équipe'} : {team.title}</h2>
          {same && <p className="notice"><b className="ok">Ce sont déjà tes quatre monstres.</b> Regarde seulement si leurs runes peuvent monter.</p>}
          <p><SourceLine source={template.source} />{template.also && <> <SourceLine source={template.also} /></>}</p>
          {template.source.date < '2026' && <p className="notice warn">Guide de 2024 : le plan tient toujours d’après les compétences actuelles, mais aucune réussite récente n’est publiée. Essaie-la avant de miser dessus.</p>}

          <ol className="jobs">
            {template.slots.map((slot, i) => (
              <li key={i} className={shown.units[i] === null ? 'absent' : undefined}>
                <Portrait monster={face(shown, i)} size={64} /><b>{team.members[i]!.name}</b><small>{slot.role}</small>
                {shown.units[i] === null && <small className="bad">Il te manque</small>}
              </li>
            ))}
          </ol>
          <div className="plan">
            <section><h3>Le plan</h3><ol>{template.plan.map((p) => <li key={p}><Rich text={p} /></li>)}</ol></section>
            <section><h3>Quand la jouer</h3><p className="ok">{template.good}</p><p className="bad">{template.bad}</p></section>
            <section><h3>Ce qui l’améliore le plus</h3><ol>{template.upgrades.map((u) => <li key={u}>{u}</li>)}</ol></section>
            <section><h3>Version plus facile</h3><p>{template.easier}</p></section>
          </div>
          {shown.growing.length > 0 && <p className="notice warn">À monter d’abord : {shown.growing.join(', ')}.</p>}
          {shown.missing.length > 0 && <p className="notice warn">Il te manque : {shown.missing.join(' ; ')}. Choisis un remplaçant ci-dessous.</p>}
          {shown.opener && (
            <p className="notice">
              <b>{shown.opener.name} ouvre : VIT {shown.opener.best}</b>{shown.opener.best > shown.opener.now ? `, la meilleure possible avec tes runes (aujourd’hui ${shown.opener.now}).` : ', déjà sa meilleure VIT.'}
              {' '}Aucune source ne donne de VIT minimale pour ouvrir : il faut être plus rapide que toute la défense d’en face. Si elle te devance, change de cible.
            </p>
          )}
          {stuck.length > 0 && (
            <div className="notice"><b className="bad">Pas reproductible telle quelle.</b> Ces monstres gardent leurs runes (défense ou verrou) : choisis un remplaçant, ou une autre équipe.
              <ul className="lines">{stuck.map((g) => <li key={`${g.unit}${g.stat}`}>{g.name} : {STAT_LABELS[g.stat]} {g.got}, il faut {g.min && g.max ? `${g.min} à ${g.max}` : g.max ? `${g.max} au plus` : `${g.min} au moins`}.</li>)}</ul>
            </div>
          )}
          <TeamBuilder key={`${side}${team.id}${shown.opener?.best}`} account={account} bestiary={bestiary} team={team} mode={side === 'defense' ? 'defense' : 'shared'} />
        </>
      )}
      {list.length > 1 && (
        <details className="changes">
          <summary>Les autres équipes ({list.length - 1})</summary>
          <div className="teams">
            {list.filter((f) => f !== shown).map((f) => {
              const level = levels[f.team.id];
              return (
                <button key={f.team.id} type="button" onClick={() => { setPicked(f.team.id); window.scrollTo(0, 0); }}>
                  <span className="faces">{f.units.map((id, i) => <span key={i} className={id === null ? 'absent' : undefined}><Portrait monster={face(f, i)} size={44} /></span>)}</span>
                  <b>{f.team.title}</b>
                  <small>{f.template.good}</small>
                  {level && <small className={LEVEL[level][0]}>{LEVEL[level][1]}</small>}
                  {f.growing.length > 0 && <small className="warn">À monter : {f.growing.join(', ')}</small>}
                  {f.missing.length > 0 && <small className="bad">Manque : {f.missing.join(' ; ')}</small>}
                </button>
              );
            })}
          </div>
        </details>
      )}
    </>
  );
};
