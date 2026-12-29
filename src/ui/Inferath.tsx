import { allowedInInferath, INFERATH } from '../gamedata/inferath';
import type { Bestiary } from '../gamedata/monsters';
import type { Account } from '../import/account';
import { SourceLine, TeamBuilder } from './TeamBuilder';

const { team, fourth, rules } = INFERATH;

export const Inferath = ({ account, bestiary }: { account: Account; bestiary: Bestiary }) => (
  <>
    <h1>{team.title}</h1>
    <p className="lead">{team.time}, sans dire sur combien de combats.<br /><SourceLine source={team.source} /></p>
    <TeamBuilder account={account} bestiary={bestiary} team={team} allowed={(u) => allowedInInferath(u, bestiary)} />
    <h2>À savoir</h2>
    <ul className="lines">
      <li>Monstres 4★ de naissance interdits. Garde un bonus de défense actif : sans lui, le boss te ralentit, t’affaiblit et se soigne. <SourceLine source={rules} /></li>
      <li>Autres idées pour la 4e place : {fourth.names.join(', ')}. <SourceLine source={fourth.source} /></li>
      <li>{team.note}</li>
    </ul>
  </>
);
