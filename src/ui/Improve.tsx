import { improvements, type Improvement } from '../engine/improve';
import type { Goal } from '../engine/optimizer';
import { EFFECTS, QUALITIES, setName } from '../gamedata/runes';
import type { Bestiary } from '../gamedata/monsters';
import type { Account, Artifact, Rune, Unit } from '../import/account';
import { Portrait } from './Portrait';
import { RuneIcon } from './RuneIcon';

const stat = (code: number) => EFFECTS[code]?.label ?? `Stat ${code}`;
const text = (i: Improvement) => {
  if (i.kind === 'level') return `Monte ta ${setName(i.rune.set)} n° ${i.rune.slot} de +${i.rune.level} à +15`;
  if (i.kind === 'grind') return `Meule ${QUALITIES[i.quality]!.toLowerCase()} ${stat(i.code)} (+${i.range[0]} à ${i.range[1]}) sur ta ${setName(i.rune.set)} n° ${i.rune.slot}`;
  if (i.kind === 'gem') return `Gemme ${QUALITIES[i.quality]!.toLowerCase()} ${stat(i.code)} (${i.range[0]} à ${i.range[1]}) à la place de ${stat(i.replaces)} sur ta ${setName(i.rune.set)} n° ${i.rune.slot}`;
  if (i.kind === 'relic') return 'Aucune relique gravée';
  const name = i.type === 1 ? 'artéfact d’attribut' : 'artéfact de type';
  return i.artifact ? `Monte son ${name} de +${i.artifact.level} à +15` : `Il n’a pas d’${name}`;
};

interface Row { unit: Unit; runes: Rune[]; artifacts: Artifact[]; goal: Goal }

/** Ce qui rendrait l'équipe meilleure une fois les bonnes runes posées : niveaux, meules, gemmes, artéfacts, relique. */
export const Improve = ({ rows, account, bestiary }: { rows: Row[]; account: Account; bestiary: Bestiary }) => {
  const list = rows.map((r) => {
    const all = improvements(r.unit, r.runes, r.artifacts, r.goal, account);
    return { ...r, now: all.filter((i) => i.owned).slice(0, 3), later: all.filter((i) => !i.owned).slice(0, 2) };
  }).filter((r) => r.now.length + r.later.length > 0);
  if (list.length === 0) return null;
  const Line = ({ i }: { i: Improvement }) => (
    <li>{'rune' in i && <RuneIcon rune={i.rune} />}<span>{text(i)}{i.gain > 0 && <small> environ +{(i.gain * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %</small>}</span></li>
  );
  return (
    <>
      <h2>Pour aller plus loin <b className="tag">estimé</b></h2>
      <div className="improve">
        {list.map(({ unit, now, later }) => (
          <section key={unit.id} className="rune">
            <header><Portrait monster={bestiary(unit.master)} size={52} /><b>{bestiary(unit.master).name}</b></header>
            {now.length > 0 && <><h4>Avec ce que tu as</h4><ul>{now.map((i, k) => <Line key={k} i={i} />)}</ul></>}
            {later.length > 0 && <><h4>À chercher</h4><ul>{later.map((i, k) => <Line key={k} i={i} />)}</ul></>}
          </section>
        ))}
      </div>
      <p className="hint">Le pourcentage compare son équipement avant et après avec la note de l’appli, pas ses dégâts en combat. Une pierre donne une valeur au hasard dans sa fourchette : j’ai compté le milieu.</p>
    </>
  );
};
