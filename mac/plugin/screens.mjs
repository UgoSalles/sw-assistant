// Écrans du jeu que l'export de connexion ne contient pas. Une réponse reçue quand ugo ouvre l'écran est gardée sur son Mac, sans nom ni clé.
// Noms de commandes : « connu » = vu dans un projet public (SWEX, RuneManager, JASWA) ; les autres sont des suppositions, à confirmer avec le premier vrai relevé.
export const SCREENS = [
  { id: 'dimension-arena', test: /dimensionarena/i },
  { id: 'dimension', test: /dimensionhole/i }, // connu : BattleDimensionHoleDungeonResult
  { id: 'temple', test: /chaostemple|templeofchaos/i }, // connu : BattleChaosTempleResult
  { id: 'rift', test: /bestclearrift|riftdungeon|riftofworlds/i }, // connu : GetBestClearRiftDungeon
  { id: 'tribunal', test: /trialtower|challengetower|toweroftrial/i }, // connu : BattleTrialTowerResult_v2
  { id: 'world-arena', test: /rtpvp/i }, // connu : BattleRTPvPStart
  { id: 'cairos', test: /dungeon.*(rank|record|clear|best|info|list)|(rank|record|clear|best).*dungeon/i },
];

const PRIVATE = /name|session|token|country|channel|guild|chat|message|email|device|(^|_)(uid|did|ip)$/i;
const IDS = /^(opp_)?wizard_id$/;

/** Copie sans pseudo, guilde, pays, clé ni identifiant de joueur. */
export const clean = (value) => {
  if (Array.isArray(value)) return value.map(clean);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([k]) => !PRIVATE.test(k) && !IDS.test(k)).map(([k, v]) => [k, clean(v)]));
};

/** Écran auquel appartient une réponse, ou null. Une erreur du jeu ou une réponse vide ne compte pas. */
export const screenOf = (command, resp) => {
  if (resp?.ret_code || Object.keys(resp ?? {}).filter((k) => !/^(command|ret_code|ts_val|tvalue.*|tzone|tzoffset|reqid|this_server_id)$/.test(k)).length === 0) return null;
  return SCREENS.find((s) => s.test.test(command))?.id ?? null;
};
