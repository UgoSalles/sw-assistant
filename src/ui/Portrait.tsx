import { useState } from 'react';
import type { Monster } from '../gamedata/monsters';
import type { Unit } from '../import/account';

/** Miniature d'un monstre. Sans connexion, l'initiale sur la couleur de l'élément prend le relais. */
export const Portrait = ({ monster, unit, size = 72 }: { monster: Monster; unit?: Unit; size?: number }) => {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`portrait edge-${monster.element ?? 'none'}`} style={{ width: size, height: size }}>
      {monster.image && !failed
        ? <img src={monster.image} alt="" loading="lazy" decoding="async" width={size} height={size} onError={() => setFailed(true)} />
        : <span className="initial" aria-hidden="true">{monster.name.slice(0, 2)}</span>}
      {unit && <span className={monster.awakened ? 'stars awake' : 'stars'} aria-hidden="true">{'★'.repeat(unit.stars)}</span>}
      {unit && <span className="level">{unit.level}</span>}
    </span>
  );
};
