import { useState } from 'react';
import { teamState } from '../engine/advice';
import { CAIROS, type Dungeon } from '../gamedata/cairos';
import type { Bestiary } from '../gamedata/monsters';
import { findMember, grown, type Team } from '../gamedata/teams';
import type { Account } from '../import/account';
import { Portrait } from './Portrait';
import { SourceLine, TeamBuilder } from './TeamBuilder';

const distance = (team: Team, account: Account, bestiary: Bestiary) => { const s = teamState(team, account, bestiary); return s.missing.length * 10 + s.growing.length; };

const Icon = ({ dungeon, size }: { dungeon: Dungeon; size: number }) => (
  <img src={`https://swarfarm.com/static/herders/images/dungeons/${dungeon.icon}.png`} alt="" width={size} height={size} loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
);

/** Donjons de Cairos : choisir un donjon, puis une équipe publiée, puis ses runes. */
export const Cairos = ({ account, bestiary }: { account: Account; bestiary: Bestiary }) => {
  const [dungeon, setDungeon] = useState(CAIROS[0]!);
  const teams = [...dungeon.teams].sort((a, b) => distance(a, account, bestiary) - distance(b, account, bestiary));
  const [picked, setPicked] = useState<string | null>(null);
  const team = teams.find((t) => t.id === picked) ?? teams[0]!;
  return (
    <>
      <h1>Donjons de Cairos</h1>
      <p className="lead">Étages Abysses difficiles.</p>
      <div className="dungeons" role="group" aria-label="Donjon">
        {CAIROS.map((d) => (
          <button key={d.id} type="button" aria-pressed={d === dungeon} onClick={() => { setDungeon(d); setPicked(null); }}><Icon dungeon={d} size={64} /><b>{d.name}</b></button>
        ))}
      </div>
      <h2>Quelle équipe ?</h2>
      <div className="teams">
        {teams.map((t) => {
          const { missing, growing } = teamState(t, account, bestiary);
          return (
            <button key={t.id} type="button" aria-pressed={t === team} onClick={() => setPicked(t.id)}>
              <span className="faces">{t.members.map((m) => {
                const unit = findMember(m, account.units, bestiary);
                return <span key={m.name} className={unit ? undefined : 'absent'}><Portrait monster={bestiary(unit ? grown(unit.master, bestiary) : m.master)} size={44} /></span>;
              })}</span>
              <b>{t.title}</b>
              <small>{t.time ?? 'Temps non publié'}{t.success && ` · réussite ${t.success}`}</small>
              {!missing.length && !growing.length && <small className="ok">Tous tes monstres sont prêts</small>}
              {growing.length > 0 && <small className="warn">À monter : {growing.map((g) => g.member.name).join(', ')}</small>}
              {missing.length > 0 && <small className="bad">Manque : {missing.map((m) => m.name).join(', ')}</small>}
            </button>
          );
        })}
      </div>
      <h2>{team.title}</h2>
      <p>{team.note && <>{team.note} </>}<SourceLine source={team.source} /></p>
      <TeamBuilder key={team.id} account={account} bestiary={bestiary} team={team} />
      {dungeon.missing && <p className="hint">{dungeon.missing}</p>}
      <p className="hint">Temps et réussite : ceux de l’auteur, pas les tiens. Le guide suppose le totem de vitesse au maximum.</p>
    </>
  );
};
