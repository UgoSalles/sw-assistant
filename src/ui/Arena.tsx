import { useEffect, useMemo, useState } from 'react';
import { asTeam, fighters as list, fillAll, masterIndex, propose, type Fighter } from '../engine/pvp';
import { arenaAccount, bySpeed, CITED, SEASON } from '../gamedata/arena';
import { loadKits, ROLES, type Kits, type Role } from '../gamedata/kits';
import type { Bestiary } from '../gamedata/monsters';
import type { Account } from '../import/account';
import { loadSkills, type SkillBook } from '../gamedata/skills';
import { Coach } from './Coach';
import { Portrait } from './Portrait';
import { SourceLine, TeamBuilder } from './TeamBuilder';

const ALL_ROLES = Object.keys(ROLES) as Role[];
const SIZE = 5;
const LEADER_STATS: Record<string, string> = { 'Attack Speed': 'VIT', 'Attack Power': 'ATQ', HP: 'PV', Defense: 'DEF', 'Critical Rate': 'Taux crit.', 'Critical DMG': 'Dgts crit.', Resistance: 'Résistance', Accuracy: 'Précision' };

/** World Arena : choisir cinq monstres possédés, voir ce qui manque et ce qui casse si l'un est banni. */
export const Arena = ({ account, bestiary }: { account: Account; bestiary: Bestiary }) => {
  const [kits, setKits] = useState<Kits | null>(null);
  const [error, setError] = useState('');
  const [picks, setPicks] = useState<number[]>([]);
  const [banned, setBanned] = useState<number | null>(null);
  const [building, setBuilding] = useState(false);
  const [search, setSearch] = useState('');
  const [book, setBook] = useState<SkillBook | null>(null);
  useEffect(() => { loadSkills().then(setBook).catch((e: Error) => setError(e.message)); }, []);
  useEffect(() => { loadKits().then(setKits).catch((e: Error) => setError(e.message)); }, []);
  const arena = useMemo(() => arenaAccount(account), [account]);

  const fighters = useMemo(() => (kits && book ? list(arena, bestiary, kits, book, CITED.monsters) : []), [arena, bestiary, kits, book]);
  const ideas = useMemo(() => {
    if (!kits || !book) return [];
    const built = propose(fighters, kits, { size: SIZE, count: 3, side: 'draft', areas: ['Arena', 'General'] });
    const byName = new Map(fighters.map((f) => [f.unit.id, f]));
    const easy = fillAll('draft', arena, fighters, bestiary, kits, masterIndex(book, bestiary))
      .filter((f) => f.units.every((id) => id !== null && byName.has(id)))
      .map((f) => ({ units: f.units as number[], title: f.template.title, text: `${f.template.good} ${f.template.bad}`, source: f.template.source }));
    return [...built.map((p) => ({ units: p.units, title: p.title, text: p.missing.length ? `Il manque : ${p.missing.join(', ')}.` : 'Tous les rôles sont couverts.', source: null })), ...easy];
  }, [fighters, kits, book, arena, bestiary]);

  if (error) return <p className="notice bad" role="alert">{error}</p>;
  if (!kits || !book) return <p className="empty">Chargement…</p>;

  const byId = new Map(fighters.map((f) => [f.unit.id, f]));
  const team = picks.map((id) => byId.get(id)!);
  const name = (f: Fighter) => bestiary(f.unit.master).name;
  const playing = bySpeed(team.filter((f) => f.unit.id !== banned));
  const covered = new Set(playing.flatMap((f) => f.roles));
  const missing = ALL_ROLES.filter((r) => !covered.has(r));
  const take = (ids: number[]) => { setBuilding(false); setBanned(null); setPicks(ids); };
  const toggle = (id: number) => { setBuilding(false); setBanned(null); setPicks((all) => (all.includes(id) ? all.filter((x) => x !== id) : all.length < SIZE ? [...all, id] : all)); };

  const suggestions = team.length > 0 && team.length < SIZE
    ? fighters.filter((f) => f.runes === 6 && !picks.includes(f.unit.id))
      .map((f) => ({ f, adds: f.roles.filter((r) => missing.includes(r)) }))
      .filter((s) => s.adds.length > 0)
      .sort((a, b) => b.adds.length - a.adds.length || Number(b.f.cited) - Number(a.f.cited) || b.f.spd - a.f.spd).slice(0, 6)
    : [];
  const leaders = playing.flatMap((f) => {
    const skill = kits.leader(f.unit.master);
    return skill && ['Arena', 'General'].includes(skill[2]) ? [{ f, text: `${LEADER_STATS[skill[0]] ?? skill[0]} +${skill[1]} %` }] : [];
  });
  const query = search.trim().toLowerCase();
  const shown = fighters.filter((f) => (query ? name(f).toLowerCase().includes(query) : f.runes === 6));

  const piece = (f: Fighter) => f.piece;
  const soon = Date.now() < Date.parse(SEASON.starts);

  return (
    <>
      <div className="notice">
        <b>{soon ? `Saison 40 le ${new Date(SEASON.starts).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}` : 'Saison 40'}</b> : pseudo et grade adverses cachés jusqu’au combat, Violent moins fort dans la durée (minimum 12 % → 7 %).
        {' '}<SourceLine source={SEASON.source} />
      </div>

      {ideas.length > 0 && (
        <>
          <h2>Équipes pour toi</h2>
          <div className="teams">
            {ideas.map((idea) => (
              <button key={idea.title} type="button" aria-pressed={idea.units.join() === picks.join()} onClick={() => take(idea.units)}>
                <span className="faces">{idea.units.map((id) => <Portrait key={id} monster={bestiary(byId.get(id)!.unit.master)} size={44} />)}</span>
                <b>{idea.title}</b>
                <small>{idea.text}</small>
                <small>{idea.source ? `${idea.source.label}, ${idea.source.date.slice(0, 4)}` : <>Construite {fighters.some((f) => f.favorite) ? 'autour de tes favoris' : 'avec tes monstres prêts'} <b className="tag">estimé</b></>}</small>
              </button>
            ))}
          </div>
        </>
      )}

      <h2>Mes 5 choix</h2>
      <ol className="lineup">
        {Array.from({ length: SIZE }, (_, i) => {
          const f = team[i];
          return (
            <li key={i}>
              {f ? (
                <button type="button" onClick={() => toggle(f.unit.id)} aria-label={`Retirer ${name(f)}`} className={banned === f.unit.id ? 'absent' : undefined}>
                  <Portrait monster={bestiary(f.unit.master)} unit={f.unit} size={84} /><b className="label">{name(f)}</b><small>VIT {f.spd}</small>
                </button>
              ) : <span className="slot"><span className="portrait" /><small>{i + 1}</small></span>}
            </li>
          );
        })}
      </ol>

      {team.length > 0 && (
        <>
          <ul className="roles">
            {ALL_ROLES.map((role) => {
              const who = playing.filter((f) => f.roles.includes(role));
              return <li key={role} className={who.length ? 'has' : undefined}><b>{role}</b><span>{who.length ? who.map((f) => <Portrait key={f.unit.id} monster={bestiary(f.unit.master)} size={28} />) : 'Manque'}</span></li>;
            })}
          </ul>
          {suggestions.length > 0 && (
            <>
              <h2>Pour compléter <b className="tag">estimé</b></h2>
              <ul className="grid wide-tiles">
                {suggestions.map(({ f, adds }) => (
                  <li key={f.unit.id}><button type="button" onClick={() => toggle(f.unit.id)}><Portrait monster={bestiary(f.unit.master)} unit={f.unit} size={72} /><span className="label">{name(f)}</span><small className="ok">+ {adds.join(', ')}</small></button></li>
                ))}
              </ul>
            </>
          )}
          {team.length === SIZE && (
            <>
              <h2>Et si on m’en bannit un ?</h2>
              <div className="chips">
                {team.map((f) => {
                  const left = new Set(team.filter((o) => o !== f).flatMap((o) => o.roles));
                  const lost = f.roles.filter((r) => !left.has(r));
                  return (
                    <button key={f.unit.id} type="button" aria-pressed={banned === f.unit.id} onClick={() => setBanned(banned === f.unit.id ? null : f.unit.id)}>
                      <Portrait monster={bestiary(f.unit.master)} size={40} /><span>{lost.length ? <span className="warn">Tu perds : {lost.join(', ')}</span> : <span className="ok">Rien ne manque</span>}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <h2>Ordre de tour</h2>
          <ol className="order">
            {playing.map((f) => <li key={f.unit.id}><Portrait monster={bestiary(f.unit.master)} size={48} /><b>{f.spd}</b></li>)}
          </ol>
          {leaders.length > 0 && <p>Leader possible : {leaders.map(({ f, text }) => `${name(f)} (${text})`).join(', ')}.</p>}
          <Coach team={playing.map(piece)} pool={fighters.filter((f) => f.runes === 6 && !picks.includes(f.unit.id)).map(piece)} book={book} bestiary={bestiary} add={team.length < SIZE ? (key) => toggle(Number(key)) : null} />
          {team.length === SIZE && !building && <div className="actions"><button type="button" className="primary" onClick={() => setBuilding(true)}>Améliorer leurs runes de World Arena</button></div>}
          {building && team.length === SIZE && <TeamBuilder key={picks.join()} account={arena} bestiary={bestiary} team={asTeam(picks, arena, bestiary, 'Mon équipe', CITED.source)} chosen={picks} mode="arena" />}
        </>
      )}

      <h2>{query ? 'Résultats' : `Mes monstres prêts (${shown.length})`}</h2>
      <div className="toolbar"><input type="search" placeholder="Chercher parmi tous mes 6★" aria-label="Chercher un monstre" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      {shown.length === 0 && <p className="empty">{query ? 'Aucun monstre 6★ à ce nom.' : 'Aucun monstre n’a six runes de World Arena.'}</p>}
      <ul className="grid">
        {shown.map((f) => (
          <li key={f.unit.id}>
            <button type="button" aria-pressed={picks.includes(f.unit.id)} disabled={picks.length === SIZE && !picks.includes(f.unit.id)} onClick={() => toggle(f.unit.id)}>
              <Portrait monster={bestiary(f.unit.master)} unit={f.unit} size={72} /><span className="label">{name(f)}</span>
              <small>{f.favorite && <b className="tag">favori</b>} {f.cited && <b className="tag">guide</b>} VIT {f.spd}{f.runes < 6 && ` · ${f.runes} runes`}</small>
            </button>
          </li>
        ))}
      </ul>
      <p className="hint">
        « guide » : monstre cité pour la World Arena par <SourceLine source={CITED.source} />. C’est un avis, pas une statistique, et il date d’avant la saison 40.
        Les rôles viennent des effets listés par SWARFARM (estimé). Pour les taux de victoire, ouvre <a href="https://swlens.com" target="_blank" rel="noreferrer">SWLens</a> : le site interdit de reprendre ses chiffres ici.
      </p>
    </>
  );
};
