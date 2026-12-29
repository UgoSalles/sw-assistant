import { isAncient, runeEfficiency } from '../engine/stats';
import { EFFECTS, GRINDABLE, plainQuality, QUALITIES, setName } from '../gamedata/runes';
import type { Monster } from '../gamedata/monsters';
import type { Effect, Rune } from '../import/account';
import { Portrait } from './Portrait';
import { RuneIcon } from './RuneIcon';

const PERCENT = new Set([2, 4, 6, 9, 10, 11, 12]);
const unit = (code: number) => (PERCENT.has(code) ? ' %' : '');
const label = (code: number) => EFFECTS[code]?.label.replace(' %', '') ?? `Stat ${code}`;
export const effectText = ([code, value, , grind]: Effect) => `${label(code)} +${value + (grind ?? 0)}${unit(code)}`;

export const origin = (rune: { origin?: number | null; quality: number }) => {
  if (!rune.origin) return 'Qualité d’origine : mets ton compte à jour';
  const [before, now] = [plainQuality(rune.origin), plainQuality(rune.quality)];
  return before === now ? `${QUALITIES[now]} d’origine` : `${QUALITIES[before]} d’origine, ${QUALITIES[now]?.toLowerCase()} maintenant`;
};

/** Tout le détail d'une rune. « holder » : le monstre qui la porte, « note » : un texte à la place. */
export const RuneCard = ({ rune, holder, note }: { rune: Rune; holder?: Monster | undefined; note?: string }) => {
  const grindable = rune.subs.filter((s) => GRINDABLE.has(s[0]));
  const ground = grindable.filter((s) => s[3]).length;
  return (
    <article className="rune">
      <header>
        <RuneIcon rune={rune} />
        <span>
          <b>{setName(rune.set)}{isAncient(rune) && ' ancienne'}</b>
          <small>N° {rune.slot} · +{rune.level} · {rune.grade > 10 ? rune.grade - 10 : rune.grade}★</small>
        </span>
      </header>
      <p className="main">{effectText(rune.main)}{rune.innate && <small> · {effectText(rune.innate)}</small>}</p>
      <ul>
        {rune.subs.map((sub) => (
          <li key={sub[0]}>
            <span>{effectText(sub)}</span>
            {sub[2] ? <em className="gem">gemme</em> : null}
            {sub[3] ? <em className="grind">meule +{sub[3]}{unit(sub[0])}</em> : null}
          </li>
        ))}
      </ul>
      <p className="facts">
        <span className={`q${plainQuality(rune.origin ?? 0)}`}>{origin(rune)}</span>
        <span>{grindable.length === 0 ? 'Aucune stat à meuler' : `Meules : ${ground} sur ${grindable.length}`}</span>
        <span>Efficacité {runeEfficiency(rune).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %</span>
      </p>
      {(holder || note) && <footer>{holder && <Portrait monster={holder} size={28} />}{holder ? holder.name : note}</footer>}
    </article>
  );
};
