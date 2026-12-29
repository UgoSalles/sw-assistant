import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Build, Target } from '../engine/optimizer';
import { buildStats } from '../engine/stats';
import { allowedInInferath, findMember, INFERATH, type Member, type Source } from '../gamedata/inferath';
import { loadKits, substitutes, type Kits } from '../gamedata/kits';
import { ELEMENT_LABELS, type Bestiary } from '../gamedata/monsters';
import { SETS, setName, STAT_LABELS, type StatKey } from '../gamedata/runes';
import type { Account, Unit } from '../import/account';
import { readLocks } from '../storage/db';
import type { Answer, Job } from '../worker/optimizer.worker';
import { RuneCard } from './RuneCard';

const FOUR_SETS = Object.entries(SETS).filter(([, s]) => s.size === 4).map(([id]) => Number(id));
const GOALS = { damage: 'dégâts', tank: 'survie', speed: 'vitesse' } as const;
const KEYS = Object.keys(STAT_LABELS) as StatKey[];
const PERCENT = new Set<StatKey>(['cr', 'cd', 'res', 'acc']);
const number = (value: number) => value.toLocaleString('fr-FR');

const SourceLine = ({ source }: { source: Source }) => (
  <span className="source">
    Source : <a href={source.url} target="_blank" rel="noreferrer">{source.label}</a>, {new Date(source.date).toLocaleDateString('fr-FR', { dateStyle: 'long' })} · confiance : {source.confidence}
  </span>
);

interface Slot { unit: number | null; set: number | null; spd: number }

export const Inferath = ({ account, bestiary }: { account: Account; bestiary: Bestiary }) => {
  const [kits, setKits] = useState<Kits | null>(null);
  const [error, setError] = useState('');
  const [maxChanges, setMaxChanges] = useState<number | null>(null);
  const [builds, setBuilds] = useState<(Build | null)[] | null>(null);
  const [busy, setBusy] = useState(false);
  const worker = useRef<Worker | null>(null);
  const locks = useLiveQuery(readLocks) ?? [];
  const units = useMemo(() => new Map(account.units.map((u) => [u.id, u])), [account]);
  const { team, fourth, rules } = INFERATH;

  const worn = (unit: Unit) => ({
    runes: account.runes.filter((r) => r.unit === unit.id),
    artifacts: account.artifacts.filter((a) => a.unit === unit.id),
  });

  // Par défaut : le set de 4 et la vitesse que le monstre a déjà, faute de seuils publiés.
  const defaults = (unit: Unit | null): Slot => {
    if (!unit) return { unit: null, set: null, spd: 0 };
    const { runes, artifacts } = worn(unit);
    const set = FOUR_SETS.find((id) => runes.filter((r) => r.set === id).length >= 4) ?? null;
    return { unit: unit.id, set, spd: runes.length ? buildStats(unit.base, runes, artifacts).total.spd : 0 };
  };
  const [slots, setSlots] = useState<Slot[]>(() => team.members.map((m) => defaults(findMember(m, account.units, bestiary))));

  useEffect(() => {
    loadKits().then(setKits).catch((e: Error) => setError(e.message));
    return () => worker.current?.terminate();
  }, []);

  const change = (index: number, slot: Partial<Slot>) => {
    worker.current?.terminate();
    setBusy(false);
    setBuilds(null);
    setSlots((all) => all.map((s, i) => (i === index ? { ...s, ...slot } : s)));
  };

  const name = (unit: Unit) => {
    const m = bestiary(unit.master);
    return `${m.name}${m.element ? ` (${ELEMENT_LABELS[m.element]})` : ''}`;
  };
  const lockedUnits = new Set(locks.map((l) => l.unit));
  const complete = slots.every((s) => s.unit !== null);
  const alternatives = (member: Member, index: number) => {
    if (!kits) return [];
    const taken = new Set(slots.flatMap((s, i) => (i !== index && s.unit !== null ? [bestiary(units.get(s.unit)!.master).name] : [])));
    return substitutes(member.master, account.units, kits, bestiary, (u) => u.stars === 6 && allowedInInferath(u, bestiary) && !taken.has(bestiary(u.master).name)).slice(0, 8);
  };

  const run = () => {
    worker.current?.terminate();
    setBusy(true);
    setBuilds(null);
    setError('');
    const targets: Target[] = slots.map((slot, i) => {
      const unit = units.get(slot.unit!)!;
      return { unit, artifacts: worn(unit).artifacts, goal: team.members[i]!.goal, set: slot.set, min: slot.spd ? { spd: slot.spd } : {} };
    });
    // Un monstre verrouillé garde ses runes, même s'il fait partie de l'équipe.
    const locked = account.runes.filter((r) => r.unit !== null && lockedUnits.has(r.unit)).map((r) => r.id);
    const free = targets.filter((t) => !lockedUnits.has(t.unit.id));
    const w = new Worker(new URL('../worker/optimizer.worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = ({ data }: MessageEvent<Answer>) => {
      w.terminate();
      setBusy(false);
      if ('error' in data) return setError(`Le calcul a échoué : ${data.error}`);
      const found = new Map(free.map((t, i) => [t.unit.id, data.builds[i] ?? null]));
      setBuilds(targets.map((t) => {
        if (found.has(t.unit.id)) return found.get(t.unit.id)!;
        const { runes, artifacts } = worn(t.unit);
        return { unit: t.unit.id, runes, changes: 0, stats: buildStats(t.unit.base, runes, artifacts), missing: [] };
      }));
    };
    w.onerror = () => { w.terminate(); setBusy(false); setError('Le calcul a échoué.'); };
    w.postMessage({ targets: free, runes: account.runes, options: { locked: new Set(locked), maxChanges } } satisfies Job);
  };

  return (
    <>
      <h1>{INFERATH.title}</h1>
      <p className="lead">
        Équipe de référence : {team.members.map((m) => m.name).join(', ')}. L'auteur annonce {team.time}, sans dire sur combien de combats.
        <br /><SourceLine source={team.source} />
      </p>
      {error && <p className="notice bad" role="alert">{error}</p>}

      <h2>Mon équipe</h2>
      <ul className="team">
        {team.members.map((member, i) => {
          const slot = slots[i]!;
          const unit = slot.unit === null ? null : units.get(slot.unit)!;
          const owned = findMember(member, account.units, bestiary);
          const others = alternatives(member, i);
          const swap = unit && unit !== owned ? others.find((s) => s.unit.id === unit.id) : undefined;
          return (
            <li key={member.name}>
              <h3><i className={`dot ${member.element}`} aria-hidden="true" />{member.name} ({ELEMENT_LABELS[member.element]})</h3>
              {owned
                ? <p>Tu l'as : {owned.stars}★ niveau {owned.level}{owned.stored && ', à l’entrepôt'}{lockedUnits.has(owned.id) && ', runes verrouillées'}.</p>
                : <p className="warn">Il te manque. {member.origin}</p>}
              {swap && (
                <p>
                  Remplacé par {name(swap.unit)}. En commun : {swap.shared.join(', ')}.{swap.lost.length > 0 && <> Tu perds : {swap.lost.join(', ')}.</>}
                  {' '}<span className="source">Confiance : estimé, d'après les effets listés par SWARFARM. Équipe non testée.</span>
                </p>
              )}
              <div className="filters">
                <label>Monstre joué
                  <select value={slot.unit ?? ''} onChange={(e) => change(i, defaults(units.get(Number(e.target.value)) ?? null))}>
                    <option value="">À choisir</option>
                    {owned && <option value={owned.id}>{name(owned)}</option>}
                    {others.filter((s) => s.unit.id !== owned?.id).map((s) => <option key={s.unit.id} value={s.unit.id}>{name(s.unit)} · {s.shared.length} effets en commun</option>)}
                  </select>
                </label>
                <label>Set de 4 runes
                  <select value={slot.set ?? ''} onChange={(e) => change(i, { set: e.target.value ? Number(e.target.value) : null })}>
                    <option value="">Libre</option>
                    {FOUR_SETS.map((id) => <option key={id} value={id}>{setName(id)}</option>)}
                  </select>
                </label>
                <label>Vitesse minimale
                  <input type="number" inputMode="numeric" min={0} max={400} value={slot.spd || ''} onChange={(e) => change(i, { spd: Math.max(0, Number(e.target.value)) })} />
                </label>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="actions wide">
        <select aria-label="Changements de runes" value={maxChanges ?? ''} onChange={(e) => { worker.current?.terminate(); setBusy(false); setBuilds(null); setMaxChanges(e.target.value ? Number(e.target.value) : null); }}>
          <option value="">Changements de runes sans limite</option>
          <option value="2">Peu de changements : 2 par monstre</option>
          <option value="1">Très peu : 1 par monstre</option>
        </select>
        <button type="button" className="primary" disabled={!complete || busy} onClick={run}>{busy ? 'Calcul en cours…' : 'Répartir mes runes'}</button>
      </div>
      {!complete && <p className="hint">Choisis un monstre pour chaque place.</p>}
      <p className="hint">
        La vidéo ne donne ni sets ni statistiques précises, seulement une équipe réglée en vitesse et beaucoup de DEF % sur Fran.
        Au départ, l'appli garde donc le set et la vitesse que tes monstres ont déjà. L'objectif de chaque monstre est un choix de l'appli (estimé).
      </p>

      <div role="status">
        {builds && (
          <>
            <h2>Runes à poser</h2>
            {builds.map((build, i) => {
              const unit = units.get(slots[i]!.unit!)!;
              if (!build) return <p key={unit.id} className="notice bad">{name(unit)} : pas assez de runes disponibles pour ces choix.</p>;
              const { runes, artifacts } = worn(unit);
              const before = buildStats(unit.base, runes, artifacts).total;
              return (
                <section key={unit.id} className="result">
                  <h3>{name(unit)}</h3>
                  <p>
                    {build.changes === 0 ? 'Aucune rune à changer.' : `${build.changes} rune${build.changes > 1 ? 's' : ''} à changer.`}
                    {' '}Objectif : {GOALS[team.members[i]!.goal]}.{build.stats.sets.length > 0 && ` Sets : ${build.stats.sets.join(', ')}.`}
                  </p>
                  {build.missing.map((m) => <p key={m.stat} className="warn">{STAT_LABELS[m.stat]} : {number(m.got)} au lieu de {number(m.wanted)} demandés.</p>)}
                  <table className="stats">
                    <thead><tr><th scope="col">Statistique</th><th scope="col">Avant</th><th scope="col">Après</th></tr></thead>
                    <tbody>
                      {KEYS.map((key) => (
                        <tr key={key}>
                          <th scope="row">{STAT_LABELS[key]}</th>
                          <td className="bonus">{number(before[key])}{PERCENT.has(key) && ' %'}</td>
                          <td>{number(build.stats.total[key])}{PERCENT.has(key) && ' %'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <details>
                    <summary>Voir les six runes</summary>
                    <div className="cards">
                      {build.runes.map((r) => {
                        if (r.unit === unit.id) return <RuneCard key={r.id} rune={r} note="Déjà posée" />;
                        return <RuneCard key={r.id} rune={r} holder={r.unit !== null && units.has(r.unit) ? bestiary(units.get(r.unit)!.master) : undefined} note="Libre" />;
                      })}
                    </div>
                  </details>
                </section>
              );
            })}
            <p className="hint">
              Meilleur résultat trouvé parmi tes runes les plus prometteuses, à leur niveau actuel. Les statistiques ne sont pas encore vérifiées avec ton jeu.
              Le chrono avec ton compte est inconnu tant que tes combats ne sont pas mesurés.
            </p>
          </>
        )}
      </div>

      <h2>À savoir</h2>
      <ul className="lines">
        <li>Les monstres 4★ de naissance sont interdits.</li>
        <li>Le boss pose « Heat » : chaque cumul retire 2 % d'ATQ et de vitesse à tes monstres, et le soigne davantage. Un bonus de défense empêche ces cumuls.</li>
      </ul>
      <p><SourceLine source={rules} /></p>
      <p>
        Autre piste : pour la 4e place de son équipe, Seiishizo classe {fourth.names.join(', ')}, dans cet ordre. Il ne précise ni leur élément ni les trois autres monstres dans le texte de sa vidéo.
        <br /><SourceLine source={fourth.source} />
      </p>
      <details>
        <summary>Appliquer les runes dans le jeu</summary>
        <ol className="lines">
          <li>Ferme la répétition de combats en cours, s'il y en a une.</li>
          <li>Pour chaque monstre ci-dessus, pose les six runes dans l'ordre des emplacements.</li>
          <li>Vérifie que sa vitesse dans le jeu correspond à la colonne « Après ». Si elle diffère, ne va pas plus loin et signale l'écart.</li>
          <li>Lance d'abord un combat à la main, puis une série de 30 pour mesurer la réussite et le temps.</li>
        </ol>
        <p className="hint">Le chemin exact des menus et des présélections n'est pas encore décrit : il me faut des captures de ton jeu. Version des règles : {INFERATH.gameVersion}, vérifiée le {new Date(INFERATH.checkedAt).toLocaleDateString('fr-FR')}.</p>
      </details>
      <p className="hint">Inferath ou Repaire du dragon pour tes runes Violent : aucune source fiable trouvée sur les taux d'obtention, donc pas de réponse pour l'instant.</p>
    </>
  );
};
