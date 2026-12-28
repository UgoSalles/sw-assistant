import { isAncient, runeEfficiency } from '../engine/stats';
import { EFFECTS, setName } from '../gamedata/runes';
import type { Effect, Rune } from '../import/account';

const PERCENT = new Set([2, 4, 6, 9, 10, 11, 12]);
const effectText = ([code, value, , grind]: Effect) => `${EFFECTS[code]?.label.replace(' %', '') ?? `Stat ${code}`} +${value + (grind ?? 0)}${PERCENT.has(code) ? ' %' : ''}`;

export const RuneCard = ({ rune, holder }: { rune: Rune; holder?: string }) => (
  <article className="rune">
    <header>
      <b>{setName(rune.set)}{isAncient(rune) && ' ancienne'}</b>
      <span>n° {rune.slot} · +{rune.level}</span>
    </header>
    <p className="main">{effectText(rune.main)}{rune.innate && <small> · {effectText(rune.innate)}</small>}</p>
    <ul>
      {rune.subs.map((sub) => (
        <li key={sub[0]}>
          {effectText(sub)}
          {sub[2] ? <em> gemme</em> : null}
          {sub[3] ? <em> meule +{sub[3]}</em> : null}
        </li>
      ))}
    </ul>
    <footer>Efficacité {runeEfficiency(rune).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %{holder && <> · {holder}</>}</footer>
  </article>
);
