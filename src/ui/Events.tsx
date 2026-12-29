import { activeEvents } from '../gamedata/events';
import type { Bestiary } from '../gamedata/monsters';
import type { Account } from '../import/account';
import type { Tab } from './App';
import { CraftAdvice } from './CraftAdvice';
import { SourceLine } from './TeamBuilder';

/** Ce qui se termine bientôt, et quoi faire avant. */
export const Events = ({ account, bestiary }: { account: Account | undefined; bestiary: Bestiary; open: (tab: Tab) => void }) => (
  <>
    <h1>Événements</h1>
    {activeEvents().map((e) => (
      <section key={e.id}>
        <h2>{e.title} · avant le {new Date(e.ends).toLocaleDateString('fr-FR', { dateStyle: 'long' })}</h2>
        <ul className="lines">{e.facts.map((f) => <li key={f}>{f}</li>)}</ul>
        <p className="hint">Pas encore connu : {e.unknown.join(', ')}. <SourceLine source={e.source} /></p>
        {e.kind === 'rune' && account && <CraftAdvice account={account} bestiary={bestiary} />}
      </section>
    ))}
  </>
);
