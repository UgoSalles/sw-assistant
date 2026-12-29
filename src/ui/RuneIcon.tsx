import { useState } from 'react';
import { isAncient } from '../engine/stats';
import { plainQuality, setName } from '../gamedata/runes';
import type { Rune } from '../import/account';

/** Symbole du set, affiché depuis SWARFARM. */
export const SetIcon = ({ set, size = 24 }: { set: number; size?: number }) => {
  const [failed, setFailed] = useState(false);
  return failed
    ? <span className="set-text" aria-hidden="true">{setName(set).slice(0, 2)}</span>
    : <img className="set-icon" src={`https://swarfarm.com/static/herders/images/runes/${setName(set).toLowerCase()}.png`} alt="" width={size} height={size} loading="lazy" onError={() => setFailed(true)} />;
};

/** Rune en image : couleur de la qualité actuelle, symbole du set, niveau, nombre de meules. */
export const RuneIcon = ({ rune }: { rune: Rune }) => {
  const grinds = rune.subs.filter((s) => s[3]).length;
  return (
    <span className={`rune-icon q${plainQuality(rune.quality)}${isAncient(rune) ? ' ancient' : ''}`}>
      <SetIcon set={rune.set} size={30} />
      <b>+{rune.level}</b>
      {grinds > 0 && <i title={`${grinds} meules`}>{grinds}</i>}
    </span>
  );
};
