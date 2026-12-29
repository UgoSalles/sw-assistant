import { useEffect, useMemo, useState } from 'react';
import { contentProgress, monstersToFinish, runesToUpgrade, type News } from '../engine/advice';
import { PVE } from '../gamedata/pve';
import { loadKits, type Kits } from '../gamedata/kits';
import type { Bestiary } from '../gamedata/monsters';
import { grown } from '../gamedata/teams';
import type { Account } from '../import/account';
import type { Tab } from './App';
import { Portrait } from './Portrait';
import { RuneCard } from './RuneCard';

const day = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { dateStyle: 'medium' });

/** Conseils recalculés à chaque export, et dernières notes officielles du jeu. */
export const Advice = ({ account, bestiary, open }: { account: Account | undefined; bestiary: Bestiary; open: (tab: Tab) => void }) => {
  const [news, setNews] = useState<{ fetchedAt: string; items: News[] } | null>(null);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/news.json`).then((r) => (r.ok ? r.json() : null)).then(setNews).catch(() => setNews(null));
  }, []);
  const [kits, setKits] = useState<Kits | null>(null);
  useEffect(() => { loadKits().then(setKits).catch(() => setKits(null)); }, []);
  const dungeons = useMemo(() => (account ? contentProgress(account, bestiary) : []), [account, bestiary]);
  const finish = useMemo(() => (account ? monstersToFinish(account, bestiary).slice(0, 8) : []), [account, bestiary]);
  const runeCount = (id: number) => account?.runes.filter((r) => r.unit === id).length ?? 0;
  const runes = useMemo(() => (account ? runesToUpgrade(account) : []), [account]);
  const balance = news?.items.find((n) => n.balance);
  const outdated = balance ? PVE.filter((d) => d.teams.length > 0 && d.teams.every((t) => t.source.date < balance.date.slice(0, t.source.date.length))) : [];

  return (
    <>
      {account && (
        <>
          {[
            { title: 'Jouable tout de suite', list: dungeons.filter((d) => !d.missing.length && !d.growing.length) },
            { title: 'Jouable en montant un monstre que tu as', list: dungeons.filter((d) => !d.missing.length && d.growing.length) },
            { title: 'Il te manque un monstre', list: dungeons.filter((d) => d.missing.length) },
          ].filter((g) => g.list.length > 0).map(({ title, list }) => (
            <section key={title}>
              <h2>{title}</h2>
              <ul className="grid wide-tiles">
                {list.map(({ content, team, growing, missing }) => (
                  <li key={content.id}>
                    <button type="button" onClick={() => open('pve')}>
                      {content.icon
                        ? <img src={`https://swarfarm.com/static/herders/images/dungeons/${content.icon}.png`} alt="" width={64} height={64} loading="lazy" />
                        : <Portrait monster={bestiary(team.members[0]!.master)} size={64} />}
                      <span className="label">{content.name}</span>
                      {content.id !== 'inferath' && <small>{team.title}</small>}
                      {growing.length > 0 && <small className="warn">À monter : {growing.map((g) => g.member.name).join(', ')}</small>}
                      {missing.length > 0 && <small className="bad">Manque : {missing.map((m) => m.name).join(', ')}</small>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {finish.length > 0 && (
            <>
              <h2>À monter, dans cet ordre <b className="tag">estimé</b></h2>
              <ol className="raise">
                {finish.map(({ unit, todo, contents, completes, still }, i) => {
                  const monster = bestiary(grown(unit.master, bestiary));
                  const skills = kits?.skillUps(unit) ?? 0;
                  return (
                    <li key={unit.id}>
                      <span className="number">{i + 1}</span>
                      <Portrait monster={monster} unit={unit} size={72} />
                      <div>
                        <b>{monster.name}</b>{unit.stored && <small> au stockage</small>}
                        <p className="chips">{todo.map((t) => <span key={t} className="todo">{t}</span>)}{skills > 0 && <span className="todo soft">{skills} compétence{skills > 1 ? 's' : ''} à monter</span>}{runeCount(unit.id) < 6 && <span className="todo soft">{6 - runeCount(unit.id)} runes à poser</span>}</p>
                        <small className={completes.length ? 'ok' : undefined}>{completes.length ? `Complète une équipe : ${completes.join(', ')}` : `Sert pour : ${contents.join(', ')}`}</small>
                        {!completes.length && still.length > 0 && <small> · il faudra aussi {still.join(', ')}</small>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
          {runes.length > 0 && (
            <details className="changes">
              <summary>{runes.length} runes à monter<span>6★ sous +12, déjà meilleures que la moyenne de tes runes montées · estimé</span></summary>
              <div className="cards">
                {runes.slice(0, 12).map((r) => {
                  const unit = account.units.find((u) => u.id === r.unit);
                  return <RuneCard key={r.id} rune={r} {...(unit ? { holder: bestiary(unit.master) } : { note: 'Inventaire' })} />;
                })}
              </div>
            </details>
          )}
        </>
      )}
      {news && (
        <>
          <h2>Nouveautés du jeu</h2>
          {outdated.length > 0 && balance && <p className="notice warn">Équilibrage du {day(balance.date)} : équipes à revérifier pour {outdated.map((d) => d.name).join(', ')}, leurs guides sont plus anciens.</p>}
          <ul className="lines">
            {news.items.slice(0, 5).map((n) => <li key={n.url}><a href={n.url} target="_blank" rel="noreferrer">{n.title}</a> · {day(n.date)}{n.balance && <> · <b className="tag">équilibrage</b></>}</li>)}
          </ul>
        </>
      )}
    </>
  );
};
