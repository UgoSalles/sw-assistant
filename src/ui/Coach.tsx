import { useMemo, useState } from 'react';
import { answers, banAdvice, synergies, threats, type Piece, type Reason, type Threat } from '../engine/coach';
import { findLinks, type Found } from '../engine/pvp';
import { CITED, NOTES } from '../gamedata/arena';
import type { Bestiary } from '../gamedata/monsters';
import type { Skill, SkillBook } from '../gamedata/skills';
import { Portrait } from './Portrait';
import { Rich } from './Term';

const MAX = 5;

const Proof = ({ who, skill }: { who: Piece; skill: Skill }) => (
  <span className="term proof" tabIndex={0}>{who.monster.name}, compétence {skill.slot}
    <span className="tip" role="tooltip"><b>{skill.name}</b>{skill.passive && <i>Passif</i>}{skill.text}</span>
  </span>
);

const Pair = ({ reason }: { reason: Reason }) => (
  <li className="reason">
    <span className="duo"><Portrait monster={reason.from.monster} size={56} /><span className="arrow" aria-hidden="true" /><Portrait monster={reason.to.monster} size={56} /></span>
    <p><Rich text={reason.text} /></p>
    <small>{reason.proofs.map((p, i) => <Proof key={i} {...p} />)}</small>
  </li>
);

/** Lien précis entre deux monstres : compétence contre compétence. */
const LinkCard = ({ found: { link, a, b } }: { found: Found }) => {
  const proofs = [{ who: a, skill: a.skills.find((s) => s.slot === link.slotA) }, { who: b, skill: b.skills.find((s) => s.slot === link.slotB) }];
  return (
    <li className={`reason link-${link.kind}`}>
      <span className="duo"><Portrait monster={a.monster} size={56} /><span className="arrow" aria-hidden="true" /><Portrait monster={b.monster} size={56} /></span>
      <p><Rich text={link.text} /></p>
      {link.but && <p className="warn"><Rich text={link.but} /></p>}
      <small>{proofs.map(({ who, skill }) => skill && <Proof key={who.key} who={who} skill={skill} />)}</small>
    </li>
  );
};
const linkKey = ({ link, a, b }: Found) => `${link.kind}${a.key}${b.key}`;

/** Coach : pourquoi mes monstres vont ensemble, ce que ceux d'en face me feront, qui bannir et quoi répondre. */
export const Coach = ({ team, pool, book, bestiary, add }: { team: Piece[]; pool: Piece[]; book: SkillBook; bestiary: Bestiary; add: ((key: string) => void) | null }) => {
  const [enemies, setEnemies] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const everyone = useMemo(() => {
    const found = new Map<string, Piece>();
    // Le deuxième éveil a un code plus grand : il remplace le premier.
    for (const master of [...book.masters].sort((a, b) => a - b)) {
      const monster = bestiary(master);
      if ((monster.natural ?? 0) < 2 || !monster.image) continue;
      const key = `${monster.name}/${monster.element}`;
      found.set(key, { key, monster, skills: book.of(master) });
    }
    return found;
  }, [book, bestiary]);
  const cited = CITED.monsters.flatMap((m) => everyone.get(m.join('/')) ?? []);
  const against = enemies.map((key) => everyone.get(key)!);
  const query = search.trim().toLowerCase();
  const choices = (query ? [...everyone.values()].filter((p) => p.monster.name.toLowerCase().includes(query)).slice(0, 16) : cited).filter((p) => !enemies.includes(p.key));

  const good = synergies(team);
  const dangers = threats(team, against.length ? against : cited);
  const everybody = [...everyone.values()];
  const duos = findLinks('duo', team, team);
  const clashes = findLinks('clash', team, team);
  // Sans adversaire choisi : tous les contres connus de l'équipe.
  const countered = findLinks('counter', against.length ? against : everybody, team);
  const beaten = findLinks('counter', team, against);
  const inPool = findLinks('counter', pool, against).filter((f) => !beaten.some((o) => o.b === f.b && o.a.monster.name === f.a.monster.name));
  const ban = against.length ? banAdvice(dangers, countered.map((f) => ({ by: f.a, text: `Contre ${f.b.monster.name}` }))) : null;
  const theirs = synergies(against, 3);

  const note = (p: Piece) => NOTES[`${p.monster.name}/${p.monster.element}`];
  const Note = ({ who, side }: { who: Piece; side: 'mine' | 'theirs' }) => {
    const found = note(who)!;
    const skill = who.skills.find((s) => s.slot === found.slot);
    return <li className="reason"><span className="duo"><Portrait monster={who.monster} size={56} /><b>{who.monster.name}</b></span><p><Rich text={found[side]} /></p>{skill && <small><Proof who={who} skill={skill} /></small>}</li>;
  };
  const special = team.filter(note);
  const theirSpecial = against.filter(note);

  const Danger = ({ threat }: { threat: Threat }) => {
    const help = answers(threat.help, pool).slice(0, 4);
    return (
      <li className="danger">
        <h3>{threat.title}</h3>
        <span className="faces">{threat.from.slice(0, 6).map((p) => <Portrait key={p.key} monster={p.monster} size={44} />)}</span>
        <p><Rich text={threat.why} /></p>
        <p className="ok"><b>Réponse :</b> <Rich text={threat.answer} /></p>
        {help.length > 0 && <div className="chips"><small>Tu as :</small>{help.map((p) => <button key={p.key} type="button" disabled={!add} title={p.monster.name} aria-label={`Ajouter ${p.monster.name}`} onClick={() => add?.(p.key)}><Portrait monster={p.monster} size={32} />{p.monster.name}</button>)}</div>}
        <small>{threat.proofs.slice(0, 3).map((p, i) => <Proof key={i} {...p} />)}</small>
      </li>
    );
  };

  return (
    <>
      {team.length > 1 && (
        <>
          <h2>Pourquoi ça marche ensemble</h2>
          {good.length + duos.length > 0 ? <ul className="coach">{duos.map((f) => <LinkCard key={linkKey(f)} found={f} />)}{good.map((r) => <Pair key={`${r.rule}${r.from.key}${r.to.key}`} reason={r} />)}</ul> : <p className="notice">Je ne vois pas de lien direct entre leurs compétences.</p>}
        </>
      )}

      {clashes.length > 0 && <><h2>Ils se gênent</h2><ul className="coach">{clashes.map((f) => <LinkCard key={linkKey(f)} found={f} />)}</ul></>}

      {special.length > 0 && <><h2>À savoir sur tes monstres</h2><ul className="coach">{special.map((p) => <Note key={p.key} who={p} side="mine" />)}</ul></>}

      <h2>En face</h2>
      <div className="opponents">
        {against.map((p) => <button key={p.key} type="button" aria-label={`Retirer ${p.monster.name}`} onClick={() => setEnemies((all) => all.filter((k) => k !== p.key))}><Portrait monster={p.monster} size={64} /><small>{p.monster.name}</small></button>)}
        {against.length < MAX && <p className="hint">{against.length ? 'Ajoute les autres monstres adverses.' : 'Choisis les monstres adverses. Sans choix, je regarde les monstres cités par le guide.'}</p>}
      </div>
      {against.length < MAX && (
        <>
          <div className="toolbar"><input type="search" placeholder="Chercher un monstre adverse" aria-label="Chercher un monstre adverse" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <div className="chips picks">
            {choices.map((p) => <button key={p.key} type="button" onClick={() => { setEnemies((all) => [...all, p.key]); setSearch(''); }}><Portrait monster={p.monster} size={36} />{p.monster.name}</button>)}
            {choices.length === 0 && <p className="hint">Aucun monstre à ce nom.</p>}
          </div>
        </>
      )}

      {ban && (
        <div className="ban"><Portrait monster={ban.piece.monster} size={72} /><p><b>À bannir : {ban.piece.monster.name}</b><br />{ban.reasons.join(' · ')}</p></div>
      )}
      {beaten.length > 0 && <><h2>Tu les contres</h2><ul className="coach">{beaten.map((f) => <LinkCard key={linkKey(f)} found={f} />)}</ul></>}
      {inPool.length > 0 && (
        <>
          <h2>Tu peux les contrer avec</h2>
          <ul className="coach">{inPool.slice(0, 4).map((f) => <LinkCard key={linkKey(f)} found={f} />)}</ul>
          {add && <div className="chips">{[...new Set(inPool.slice(0, 4).map((f) => f.a))].map((p) => <button key={p.key} type="button" onClick={() => add(p.key)}><Portrait monster={p.monster} size={32} />Prendre {p.monster.name}</button>)}</div>}
        </>
      )}
      {countered.length > 0 && <><h2>{against.length ? 'Ils te contrent' : 'Qui contre ton équipe'}</h2><ul className="coach">{countered.slice(0, 8).map((f) => <LinkCard key={linkKey(f)} found={f} />)}</ul></>}
      {theirs.length > 0 && <><h2>Pourquoi ils jouent ça</h2><ul className="coach">{theirs.map((r) => <Pair key={`${r.rule}${r.from.key}${r.to.key}`} reason={r} />)}</ul></>}
      <h2>{against.length ? 'Ce qui va te gêner' : 'À surveiller en face'}</h2>
      {dangers.length > 0 ? <ul className="coach">{theirSpecial.map((p) => <Note key={p.key} who={p} side="theirs" />)}{dangers.map((t) => <Danger key={t.rule} threat={t} />)}</ul> : <p className="notice">Aucun problème repéré dans leurs compétences. Ça ne garantit pas la victoire.</p>}
      <p className="hint"><b className="tag">estimé</b> Déduit des effets de compétences, sans les runes adverses ni les conditions précises. Survole une compétence pour lire son texte du jeu, en anglais (SWARFARM, {new Date(book.fetchedAt).toLocaleDateString('fr-FR')}).</p>
    </>
  );
};
