import type { Check } from '../engine/verdict';
import { STAT_LABELS } from '../gamedata/runes';

const TEXT = {
  ok: ['ok', 'Reproductible avec tes runes.'],
  near: ['warn', 'Presque reproductible : il reste un petit écart.'],
  no: ['bad', 'Pas reproductible telle quelle avec tes runes.'],
} as const;

/** Verdict d'une équipe publiée face aux vraies runes d'ugo. « strict » : la source donne au moins un seuil ou un set. */
export const VerdictLine = ({ check, nameOf, strict = true }: { check: Check; nameOf: (unit: number) => string; strict?: boolean }) => (
  <div className="notice">
    <b className={strict ? TEXT[check.level][0] : 'warn'}>{strict ? TEXT[check.level][1] : 'La source ne donne ni set ni seuil : je ne peux pas dire si tes runes suffisent.'}</b>
    {(check.gaps.length > 0 || check.otherSets.length > 0) && (
      <ul className="lines">
        {check.otherSets.map((id) => <li key={id}>{nameOf(id)} : tu n’as pas les runes pour les sets demandés. Je lui en ai mis d’autres.</li>)}
        {check.gaps.map((g) => <li key={`${g.unit}${g.stat}${g.kind}`}>{nameOf(g.unit)} : {STAT_LABELS[g.stat]} {g.got.toLocaleString('fr-FR')}, il en faut {g.kind === 'min' ? 'au moins' : 'au plus'} {g.wanted.toLocaleString('fr-FR')}.</li>)}
      </ul>
    )}
  </div>
);
