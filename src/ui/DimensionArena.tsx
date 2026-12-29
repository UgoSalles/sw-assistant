import { battlesLeft, dimensionSeason, ENERGY, KNOWN, KNOWN_SOURCE, NEXT, STEPS, TICKET, type Step } from '../gamedata/dimension-arena';
import type { Bestiary } from '../gamedata/monsters';
import type { Account } from '../import/account';
import { Portrait } from './Portrait';
import { SourceLine } from './TeamBuilder';

const date = (iso: string) => new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });

const Icon = ({ icon }: { icon: Step['icon'] }) => (
  <svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
    {icon === 'scroll' && <><path d="M16 12h30v34a6 6 0 0 1-6 6H14a6 6 0 0 0 6-6V16a4 4 0 0 0-8 0v6h8" /><path d="M28 24h10M28 32h10M28 40h6" /></>}
    {icon === 'shield' && <><path d="M32 8l20 7v15c0 13-8 21-20 26C20 51 12 43 12 30V15z" /><path d="M23 31l7 7 12-14" /></>}
    {icon === 'swap' && <><circle cx="17" cy="32" r="11" fill="#f7f3e3" stroke="none" /><circle cx="47" cy="32" r="11" fill="#9b6bd6" stroke="none" /><path d="M24 14h16l-5-5M40 50H24l5 5" /></>}
    {icon === 'ticket' && <><path d="M8 20h48v8a5 5 0 0 0 0 9v8H8v-8a5 5 0 0 0 0-9z" /><path d="M40 21v4M40 30v4M40 39v4" /><path d="M20 26l10 13M30 26L20 39" /></>}
    {icon === 'rune' && <><path d="M32 8l21 12v24L32 56 11 44V20z" /><path d="M32 20v24M32 26l8 6-8 6" /></>}
    {icon === 'chest' && <><path d="M10 28c0-9 6-14 14-14h16c8 0 14 5 14 14v22H10zM10 32h44" /><path d="M28 28h8v10h-8z" /></>}
  </svg>
);

/** Petit guide en images : le mode prête monstres et runes, il n'y a rien à optimiser avec son compte. */
export const DimensionArena = ({ account, bestiary, index, now = Date.now() }: { account: Account; bestiary: Bestiary; index: Map<string, number>; now?: number }) => {
  const season = dimensionSeason(now);
  const mine = account.agenda?.dimensionArena;
  // Les compteurs datent de l'export : ils ne valent que pour la saison en cours.
  const current = season && mine ? mine : null;
  return (
    <>
      <p className="lead">Le jeu te prête monstres et runes. Ton équipement ne compte pas ici.</p>
      {season ? (
        <div className="notice countdown">
          <span><small>{season.name}, fin le</small><b>{date(season.ends)}</b></span>
          {current && <span><small>Invitations à ta dernière mise à jour</small><b>{current.invitations} sur {ENERGY.max}</b></span>}
          {current && <span><small>Combats encore possibles, environ</small><b>{battlesLeft(current.invitations, now, season.ends)}</b></span>}
          {current && current.scrolls > 0 && <span className="warn"><small>À invoquer</small><b>{current.scrolls} parchemins</b></span>}
        </div>
      ) : (
        <p className="notice">Aucune saison ouverte que je connaisse. {now < Date.parse(NEXT.starts) && <>La suivante est attendue le {date(NEXT.starts)}, d’après le rythme annoncé. Ses règles ne sont pas publiées. <SourceLine source={NEXT.source} /></>}</p>
      )}
      {now < Date.parse(`${TICKET.until}T14:59:00Z`) && (
        <p className="notice warn"><b>Avant le 31 décembre :</b> si tu as un ticket d’échange de la saison 1, utilise-le dans « {TICKET.where} ». Il disparaît ensuite. <SourceLine source={TICKET.source} /></p>
      )}

      <h2>Comment jouer</h2>
      <ol className="visual">
        {STEPS.map((s, i) => <li key={s.title}><span className="number">{i + 1}</span><Icon icon={s.icon} /><b>{s.title}</b><small>{s.text}</small></li>)}
      </ol>

      {season && (
        <>
          <h2>La règle de cette saison</h2>
          <div className="versus">
            <figure><span className="orb Light" /><span className="arrow" aria-hidden="true" /><span className="orb Dark" /><figcaption className="ok">À faire</figcaption></figure>
            <figure><span className="orb Light" /><span className="arrow" aria-hidden="true" /><span className="orb Light" /><figcaption className="bad">−30 % de dégâts</figcaption></figure>
            <figure><span className="orb Dark" /><span className="arrow" aria-hidden="true" /><span className="orb Dark" /><figcaption className="bad">−30 % de dégâts</figcaption></figure>
          </div>
          <p>{season.rule} Une défense qui mélange Lumière et Ténèbres empêche l’attaquant de prendre un seul attribut <b className="tag">estimé</b>. {season.pool}. <SourceLine source={season.source} /></p>
          <h2>À essayer si tu les as invoqués</h2>
          <div className="faces">{KNOWN.map(([name, element]) => <span key={name} className="tile"><Portrait monster={bestiary(index.get(`${name}/${element}`) ?? 0)} size={64} /><small>{name}</small></span>)}</div>
          <p className="hint">Cités pour la défense d’arène normale, pas testés dans ce mode. <SourceLine source={KNOWN_SOURCE} /></p>
        </>
      )}
      <p className="hint">Mode en test : les règles changent à chaque saison. Monstres et runes prêtés s’effacent à la fin.</p>
    </>
  );
};
