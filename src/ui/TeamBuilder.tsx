import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Build, Goal, Target } from '../engine/optimizer';
import { planKey, type SavedPlan } from '../engine/since';
import { reservedRunes } from '../engine/state';
import { buildStats } from '../engine/stats';
import { FOUR_SETS, isStrict, speedBonus, wishes, worn as wornBy } from '../engine/targets';
import { loadKits, substitutes, type Kits } from '../gamedata/kits';
import type { Bestiary } from '../gamedata/monsters';
import { setName, STAT_LABELS, type StatKey } from '../gamedata/runes';
import { findMember, grown, growth, type Source, type Team } from '../gamedata/teams';
import type { Account, Stats, Unit } from '../import/account';
import { readLocks, setNote } from '../storage/db';
import type { Check } from '../engine/verdict';
import type { Answer, Job } from '../worker/optimizer.worker';
import { Improve } from './Improve';
import { Portrait } from './Portrait';
import { SetIcon } from './RuneIcon';
import { SwapPlan } from './SwapPlan';
import { VerdictLine } from './VerdictLine';

const GOALS: Record<Goal, string> = { damage: 'Dégâts', defense: 'DEF', tank: 'Survie', speed: 'Vitesse' };
const KEYS = Object.keys(STAT_LABELS) as StatKey[];
const PERCENT = new Set<StatKey>(['cr', 'cd', 'res', 'acc']);
const number = (value: number) => value.toLocaleString('fr-FR');

export const SourceLine = ({ source }: { source: Source }) => (
  <span className="source">
    {source.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.label}</a> : source.label} · {new Date(source.date).toLocaleDateString('fr-FR', source.date.length === 7 ? { month: 'long', year: 'numeric' } : { dateStyle: 'medium' })} · <b className="tag">{source.confidence}</b>
  </span>
);

interface Slot { unit: number | null; sets: number[]; min: Partial<Stats>; maxSpd?: number | undefined; goal?: Goal }
interface Props {
  account: Account;
  bestiary: Bestiary;
  team: Team;
  allowed?: (unit: Unit) => boolean;
  /** Monstres déjà choisis, dans l'ordre des membres. */
  chosen?: number[];
  /**
   * Règles de runes (choix d'ugo). « shared » : partagé entre contenus, sauf les runes de la défense d'arène.
   * « defense » : la défense elle-même, elle choisit parmi tout. « arena » : World Arena, équipement à part.
   */
  mode?: 'shared' | 'defense' | 'arena';
  /** Contenu à plusieurs équipes : nombre de monstres par équipe. */
  deck?: number | undefined;
}

/** Une équipe à préparer : monstres, remplaçants, runes à échanger, statistiques avant et après. */
export const TeamBuilder = ({ account, bestiary, team, allowed = () => true, chosen, mode = 'shared', deck }: Props) => {
  const [kits, setKits] = useState<Kits | null>(null);
  const [error, setError] = useState('');
  const [effort, setEffort] = useState<'best' | 'few' | '2' | '1'>('few');
  const maxChanges = effort === '1' || effort === '2' ? Number(effort) : null;
  const [builds, setBuilds] = useState<(Build | null)[] | null>(null);
  const [check, setCheck] = useState<Check | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(0);
  const worker = useRef<Worker | null>(null);
  const locks = useLiveQuery(readLocks) ?? [];
  const units = useMemo(() => new Map(account.units.map((u) => [u.id, u])), [account]);
  const guards = new Set(mode === 'shared' ? account.defense ?? [] : []);
  // Les verrous protègent l'équipement normal : la World Arena a le sien.
  const lockedUnits = new Set([...(mode === 'arena' ? [] : locks.map((l) => l.unit)), ...guards]);

  const worn = (unit: Unit) => wornBy(unit, account);

  const defaults = (index: number, unit: Unit | null): Slot => {
    const member = team.members[index]!;
    if (!unit) return { unit: null, sets: member.sets ?? [], min: {} };
    return { unit: unit.id, ...wishes(member, unit, account, team.ordered) };
  };
  const [slots, setSlots] = useState<Slot[]>(() => team.members.map((m, i) => defaults(i, chosen ? units.get(chosen[i]!) ?? null : findMember(m, account.units, bestiary))));

  useEffect(() => {
    loadKits().then(setKits).catch((e: Error) => setError(e.message));
    return () => worker.current?.terminate();
  }, []);

  const reset = () => { worker.current?.terminate(); setBusy(false); setBuilds(null); setCheck(null); };
  const change = (index: number, slot: Partial<Slot>) => { reset(); setSlots((all) => all.map((s, i) => (i === index ? { ...s, ...slot } : s))); };
  const reserved = useMemo(() => (mode === 'shared' ? reservedRunes(account) : []), [account, mode]);
  const complete = slots.every((s) => s.unit !== null);

  const size = deck ?? team.members.length;
  const member = team.members[open]!;
  const slot = slots[open]!;
  const owned = chosen ? units.get(chosen[open]!) ?? null : findMember(member, account.units, bestiary);
  const others = useMemo(() => {
    if (!kits) return [];
    const taken = new Set(slots.flatMap((s, i) => (i !== open && s.unit !== null ? [bestiary(grown(units.get(s.unit)!.master, bestiary)).name] : [])));
    return substitutes(member.master, account.units, kits, bestiary, (u) => u.id !== owned?.id && allowed(u) && !taken.has(bestiary(grown(u.master, bestiary)).name));
  }, [kits, slots, open, account, team]);
  const ready = others.filter((s) => growth(s.unit, bestiary).length === 0).slice(0, 8);
  const later = others.filter((s) => growth(s.unit, bestiary).length > 0 && s.shared.length >= (ready[0]?.shared.length ?? 1)).slice(0, 4);
  const swapped = others.find((s) => s.unit.id === slot.unit);
  const current = slot.unit === null ? null : units.get(slot.unit)!;
  const todo = current ? growth(current, bestiary, member.second && current.id === owned?.id) : [];
  const skills = current && kits ? kits.skillUps(current) : 0;
  /** Choix d'ugo, sinon celui de l'appli d'après les compétences du monstre. */
  const goalOf = (i: number): Goal => {
    const s = slots[i]!;
    return s.goal ?? kits?.goal(grown(units.get(s.unit ?? 0)?.master ?? 0, bestiary), team.members[i]!.goal) ?? team.members[i]!.goal;
  };
  const setChoices = [...(member.sets ? [member.sets] : []), [], ...FOUR_SETS.filter((id) => member.sets?.join() !== String(id)).map((id) => [id])];

  // Vitesse en donjon : totem au maximum (15 %) et bonus de vitesse du leader.
  const leader = team.leader === undefined ? null : units.get(slots[team.leader]!.unit ?? 0);
  const turnBonus = speedBonus(leader, kits, mode === 'shared' ? undefined : ['Arena', 'General']);

  const run = () => {
    reset();
    setBusy(true);
    setError('');
    const targets: Target[] = slots.map((s, i) => {
      const unit = units.get(s.unit!)!;
      return { unit, artifacts: worn(unit).artifacts, goal: goalOf(i), sets: s.sets, min: s.min, ...(s.maxSpd && { maxSpd: s.maxSpd }) };
    });
    // Un monstre verrouillé garde ses runes, même s'il fait partie de l'équipe.
    const locked = account.runes.filter((r) => r.unit !== null && lockedUnits.has(r.unit)).map((r) => r.id);
    const w = new Worker(new URL('../worker/optimizer.worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = ({ data }: MessageEvent<Answer>) => {
      w.terminate();
      setBusy(false);
      if ('error' in data) return setError(`Le calcul a échoué : ${data.error}`);
      setCheck(data.check);
      const done = data.check.builds;
      setBuilds(done);
      // Gardé pour voir, à l'export suivant, ce qui a été posé.
      const wanted = done.flatMap((b) => (b ? [{ unit: b.unit, runes: b.runes.map((r) => r.id) }] : []));
      void setNote(planKey(mode, team.id), done.some((b) => b?.changes) ? { title: team.title, arena: mode === 'arena', wanted } satisfies SavedPlan : null);
    };
    w.onerror = () => { w.terminate(); setBusy(false); setError('Le calcul a échoué.'); };
    w.postMessage({ runes: account.runes, teams: [{ targets, options: { locked: new Set(locked), kept: lockedUnits, maxChanges, ...(effort === 'few' && { spare: 0.02 }), ...(team.ordered && { turnOrder: turnBonus }) } }] } satisfies Job);
  };

  const nameOf = (i: number) => bestiary(grown(units.get(slots[i]!.unit!)!.master, bestiary)).name;
  const wanted = useMemo(() => builds?.flatMap((b) => (b ? [{ unit: b.unit, runes: b.runes }] : [])) ?? [], [builds]);

  /** Ce que la source demande, à côté de ce que ses runes permettent. */
  const Needs = () => {
    const rows = slots.flatMap((s, i) => {
      const reached = builds?.[i]?.stats.total;
      const why = (stat: StatKey) => team.members[i]!.needs?.find((n) => n.stat === stat)?.why ?? (stat === 'spd' && team.ordered ? 'pour garder l’ordre de tour' : '');
      return (Object.keys(s.min) as StatKey[]).filter((k) => s.min[k]).map((stat) => ({ key: `${i}${stat}`, i, stat, min: s.min[stat]!, max: stat === 'spd' ? s.maxSpd : undefined, got: reached?.[stat], why: why(stat) }));
    });
    if (rows.length === 0 || !isStrict(team)) return null;
    return (
      <>
        <h2>Ce qu’il faut, ce que tu peux avoir</h2>
        <table className="stats needs">
          <thead><tr><th>Monstre</th><th>Demandé</th><th>Avec tes runes</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.key}>
              <th scope="row">{nameOf(r.i)}{r.why && <small>{r.why}</small>}</th>
              <td>{STAT_LABELS[r.stat]} {r.max ? `${number(r.min)} à ${number(r.max)}` : `${number(r.min)} au moins`}</td>
              <td className={r.got === undefined ? undefined : r.got < r.min || (r.max && r.got > r.max) ? 'bad' : 'ok'}>{r.got === undefined ? '?' : number(r.got)}</td>
            </tr>
          ))}</tbody>
        </table>
      </>
    );
  };

  return (
    <>
      {Array.from({ length: Math.ceil(team.members.length / size) }, (_, d) => d * size).map((from) => (
        <div key={from}>
          {deck && <h3>Équipe {from / size + 1}</h3>}
      <ol className="lineup" aria-label={team.ordered ? 'Équipe, dans l’ordre de tour' : 'Équipe'}>
        {team.members.slice(from, from + size).map((m, k) => {
          const i = from + k;
          const unit = slots[i]!.unit === null ? null : units.get(slots[i]!.unit!)!;
          const monster = bestiary(unit ? grown(unit.master, bestiary) : m.master);
          return (
            <li key={i}>
              <button type="button" aria-pressed={open === i} className={unit ? undefined : 'absent'} onClick={() => setOpen(i)}>
                {team.ordered && <span className="number">{i + 1}</span>}
                <Portrait monster={monster} {...(unit && { unit })} size={84} />
                <b className="label">{monster.name}</b>
                <small>{!unit ? <span className="bad">Te manque</span> : growth(unit, bestiary, m.second && !chosen).length ? <span className="warn">À monter</span> : team.leader === i ? 'Leader' : guards.has(unit.id) ? 'En défense' : lockedUnits.has(unit.id) ? 'Verrouillé' : ' '}</small>
              </button>
            </li>
          );
        })}
      </ol>
        </div>
      ))}

      <section className="member">
        <h3>{slot.unit === null ? `Qui à la place de ${member.name} ?` : nameOf(open)}</h3>
        {slot.unit === null && member.origin && <p className="hint">{member.origin}</p>}
        {todo.length > 0 && <p className="chips">{todo.map((t) => <span key={t} className="todo">{t}</span>)}<small>Le calcul utilise ses statistiques d’aujourd’hui.</small></p>}
        {skills > 0 && <p><small>{skills} amélioration{skills > 1 ? 's' : ''} de compétence encore possible{skills > 1 ? 's' : ''}.</small></p>}
        {swapped && <p>En commun : {swapped.shared.join(', ')}.{swapped.lost.length > 0 && ` Tu perds : ${swapped.lost.join(', ')}.`} <b className="tag">estimé</b></p>}
        <div className="options">
          <div>
            <span className="caption">Sets</span>
            <div className="chips">
              {setChoices.map((sets) => (
                <button key={sets.join()} type="button" aria-pressed={sets.join() === slot.sets.join()} title={sets.map(setName).join(' + ') || 'Libre'} onClick={() => change(open, { sets })}>
                  {sets.length === 0 ? 'Libre' : sets.map((id, k) => <SetIcon key={k} set={id} />)}{sets === member.sets && <small>guide</small>}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="caption">Priorité <b className="tag">estimé</b></span>
            <div className="chips">{(Object.keys(GOALS) as Goal[]).map((g) => <button key={g} type="button" aria-pressed={goalOf(open) === g} onClick={() => change(open, { goal: g })}>{GOALS[g]}</button>)}</div>
          </div>
          <label className="caption">Vitesse minimale
            <input type="number" inputMode="numeric" min={0} max={400} value={slot.min.spd ?? ''} onChange={(e) => change(open, { min: { ...slot.min, spd: Math.max(0, Number(e.target.value)) } })} />
          </label>
          <label className="caption">Vitesse maximale
            <input type="number" inputMode="numeric" min={0} max={400} value={slot.maxSpd ?? ''} onChange={(e) => change(open, { maxSpd: Number(e.target.value) || undefined })} />
          </label>
        </div>
        {member.needs?.map((n) => <p key={n.stat}><b>{STAT_LABELS[n.stat]} {n.min && n.max ? `${n.min} à ${n.max}` : n.max ? `${n.max} au plus` : `${n.min} au moins`}</b> : {n.why}</p>)}
        {others.length > 0 && (
          <details open={slot.unit === null || undefined}>
            <summary>Remplaçants possibles <b className="tag">estimé</b></summary>
            {[
              { title: '', list: [...(owned ? [{ unit: owned, shared: null }] : []), ...ready] },
              { title: 'Possibles une fois montés', list: later },
            ].filter((g) => g.list.length > 0).map(({ title, list }) => (
              <div key={title}>
                {title && <h4>{title}</h4>}
                <ul className="grid">
                  {list.map(({ unit, shared }) => (
                    <li key={unit.id}>
                      <button type="button" aria-pressed={slot.unit === unit.id} onClick={() => change(open, defaults(open, unit))}>
                        <Portrait monster={bestiary(grown(unit.master, bestiary))} unit={unit} size={64} />
                        <span className="label">{bestiary(grown(unit.master, bestiary)).name}</span>
                        <small>{shared ? `${shared.length} effet${shared.length > 1 ? 's' : ''} en commun` : 'Prévu'}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </details>
        )}
      </section>

      {mode === 'shared' && (reserved.length > 0
        ? <p className="hint">{reserved.length} runes gardées pour ta défense d’arène : jamais proposées ici.{slots.some((s) => s.unit !== null && guards.has(s.unit)) && ' Un monstre de ta défense garde donc ses runes.'}</p>
        : <p className="hint">Ta défense d’arène n’est pas encore connue : mets ton compte à jour. Ses runes seront alors réservées.</p>)}
      {error && <p className="notice bad" role="alert">{error}</p>}
      <div className="actions wide">
        <button type="button" className="primary" disabled={!complete || !kits || busy} onClick={run}>{busy ? 'Calcul en cours…' : complete ? 'Trouver mes meilleures runes' : 'Choisis d’abord un remplaçant'}</button>
        <select aria-label="Changements de runes" value={effort} onChange={(e) => { reset(); setEffort(e.target.value as typeof effort); }}>
          <option value="few">Peu d’échanges, presque aussi bien</option>
          <option value="best">Le meilleur, même avec plus d’échanges</option>
          <option value="2">2 runes au plus par monstre</option>
          <option value="1">1 rune au plus par monstre</option>
        </select>
      </div>

      <div role="status">
        {builds && (
          <>
            {builds.map((b, i) => !b && <p key={i} className="notice bad">{nameOf(i)} : pas assez de runes pour ces sets. Choisis « Libre » ou un autre set.</p>)}
            {check && <VerdictLine check={check} strict={isStrict(team)} nameOf={(id) => bestiary(grown(units.get(id)!.master, bestiary)).name} />}
            <Needs />
            <h2>De qui à qui</h2>
            <SwapPlan key={wanted.flatMap((w) => w.runes.map((r) => r.id)).join()} wanted={wanted} runes={account.runes} units={units} bestiary={bestiary} arena={mode === 'arena'} />
            <h2>Avant et après</h2>
            <div className="compare">
              {builds.map((build, i) => {
                if (!build) return null;
                const unit = units.get(build.unit)!;
                const { runes, artifacts } = worn(unit);
                const before = buildStats(unit.base, runes, artifacts).total;
                return (
                  <section key={unit.id} className="rune">
                    <header><Portrait monster={bestiary(unit.master)} size={52} /><span><b>{nameOf(i)}</b><small>{build.stats.sets.join(' · ') || 'Aucun set complet'}</small></span></header>
                    <table className="stats">
                      <tbody>
                        {KEYS.map((key) => {
                          const gap = build.stats.total[key] - before[key];
                          return (
                            <tr key={key}>
                              <th scope="row">{STAT_LABELS[key]}</th>
                              <td>{number(build.stats.total[key])}{PERCENT.has(key) && ' %'}</td>
                              <td className={gap > 0 ? 'up' : gap < 0 ? 'down' : 'bonus'}>{gap > 0 && '+'}{gap === 0 ? '=' : number(gap)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </section>
                );
              })}
            </div>
            <Improve account={account} bestiary={bestiary} rows={builds.flatMap((b, i) => (b ? [{ unit: units.get(b.unit)!, runes: b.runes, artifacts: worn(units.get(b.unit)!).artifacts, goal: goalOf(i) }] : []))} />
            <p className="hint">Meilleur résultat trouvé avec tes runes à leur niveau actuel (estimé). Teste 30 combats pour connaître ton vrai temps et ta réussite.</p>
          </>
        )}
      </div>
    </>
  );
};
