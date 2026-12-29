import type { Artifact, Relic } from '../import/account';

/** Effets des artéfacts : codes de SWEX 1.1.0, textes de l'appli. « # » est la valeur. */
const ARTIFACT_EFFECTS: Record<number, string> = {
  200: 'ATQ selon les PV perdus, jusqu’à +# %', 201: 'DEF selon les PV perdus, jusqu’à +# %', 202: 'VIT selon les PV perdus, jusqu’à +# %',
  203: 'VIT sous effet d’incapacité +# %', 204: 'Effet de hausse d’ATQ +# %', 205: 'Effet de hausse de DEF +# %', 206: 'Effet de hausse de VIT +# %',
  207: 'Effet de hausse du taux crit. +# %', 208: 'Dégâts de contre-attaque +# %', 209: 'Dégâts d’attaque groupée +# %', 210: 'Dégâts des bombes +# %',
  211: 'Dégâts renvoyés +# %', 212: 'Dégâts des coups écrasants +# %', 213: 'Dégâts reçus sous incapacité −# %', 214: 'Dégâts critiques reçus −# %',
  215: 'Vol de vie +# %', 216: 'PV à la résurrection +# %', 217: 'Barre d’attaque à la résurrection +# %',
  218: 'Dégâts en plus : # % des PV', 219: 'Dégâts en plus : # % de l’ATQ', 220: 'Dégâts en plus : # % de la DEF', 221: 'Dégâts en plus : # % de la VIT',
  222: 'Dgts crit. jusqu’à +# % si l’ennemi a beaucoup de PV', 223: 'Dgts crit. jusqu’à +# % si l’ennemi a peu de PV',
  224: 'Dgts crit. à cible unique, à ton tour +# %', 225: 'Dégâts de contre-attaque et d’attaque groupée +# %', 226: 'Effets de hausse d’ATQ et de DEF +# %',
  300: 'Dégâts contre Feu +# %', 301: 'Dégâts contre Eau +# %', 302: 'Dégâts contre Vent +# %', 303: 'Dégâts contre Lumière +# %', 304: 'Dégâts contre Ténèbres +# %',
  305: 'Dégâts reçus du Feu −# %', 306: 'Dégâts reçus de l’Eau −# %', 307: 'Dégâts reçus du Vent −# %', 308: 'Dégâts reçus de la Lumière −# %', 309: 'Dégâts reçus des Ténèbres −# %',
  400: 'Dgts crit. compétence 1 +# %', 401: 'Dgts crit. compétence 2 +# %', 402: 'Dgts crit. compétence 3 +# %', 403: 'Dgts crit. compétence 4 +# %',
  404: 'Soin compétence 1 +# %', 405: 'Soin compétence 2 +# %', 406: 'Soin compétence 3 +# %',
  407: 'Précision compétence 1 +# %', 408: 'Précision compétence 2 +# %', 409: 'Précision compétence 3 +# %',
  410: 'Dgts crit. compétences 3 et 4 +# %', 411: 'Dgts crit. de la première attaque +# %',
};
const MAINS: Record<number, string> = { 100: 'PV', 101: 'ATQ', 102: 'DEF' };
const STYLES: Record<number, string> = { 1: 'Attaque', 2: 'Défense', 3: 'PV', 4: 'Support' };
const ATTRIBUTES: Record<number, string> = { 1: 'Eau', 2: 'Feu', 3: 'Vent', 4: 'Lumière', 5: 'Ténèbres' };

export const artifactTitle = (a: Artifact) => (a.type === 1 ? `Artéfact ${ATTRIBUTES[a.attribute] ?? "d'attribut"}` : `Artéfact ${STYLES[a.style] ?? 'de type'}`);
export const artifactMain = (a: Artifact) => `${MAINS[a.main[0]] ?? 'Stat'} +${a.main[1]}`;
export const artifactEffect = (code: number, value: number) => (ARTIFACT_EFFECTS[code] ?? `Effet ${code} : #`).replace('#', value.toLocaleString('fr-FR'));

/** Propriété unique d'une relique : [ce qu'elle augmente, statistique comptée]. Codes déduits du compte d'ugo et de gacha.gg, à confirmer en jeu. */
const RELICS: Record<number, [string, string]> = {
  1: ['Dégâts infligés', 'ATQ'], 2: ['Dégâts infligés', 'DEF'], 3: ['Dégâts infligés', 'PV'],
  4: ['Dégâts reçus', 'ATQ'], 5: ['Dégâts reçus', 'DEF'], 6: ['Dégâts reçus', 'PV'],
  7: ['ATQ', 'VIT'], 8: ['ATQ', 'DEF'], 9: ['ATQ', 'PV'],
  10: ['DEF', 'ATQ'], 11: ['DEF', 'VIT'], 12: ['DEF', 'PV'],
  13: ['PV', 'ATQ'], 14: ['PV', 'VIT'], 15: ['PV', 'DEF'],
  16: ['Soins et boucliers', 'PV'],
};
export const relicMain = (r: Relic) => `${MAINS[r.main[0]] ?? 'Stat'} +${r.main[1]} %`;
export const relicEffect = ({ type, sub: [, per, value] }: Relic) => {
  const known = RELICS[type];
  return known ? `${known[0]} ${type >= 4 && type <= 6 ? '−' : '+'}${value} % par tranche de ${per.toLocaleString('fr-FR')} ${known[1]}` : `Propriété ${type}`;
};
