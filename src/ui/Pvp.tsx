import type { Bestiary } from '../gamedata/monsters';
import type { Account } from '../import/account';
import { Arena } from './Arena';

/** Contenus contre d'autres joueurs. */
export const Pvp = ({ account, bestiary }: { account: Account; bestiary: Bestiary }) => <Arena account={account} bestiary={bestiary} />;
