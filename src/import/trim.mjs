// Allège un export SWEX : liste blanche stricte. Partagé par l'appli et par le plugin SWEX.
// Rien de personnel n'est gardé (ni pseudo, ni identifiant de joueur, ni amis, ni guilde, ni session).

export const FORMAT = 1;

const list = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []);

const trimRune = (r, unitId) => ({
  id: r.rune_id,
  unit: unitId,
  slot: r.slot_no,
  set: r.set_id,
  grade: r.class,
  quality: r.rank,
  level: r.upgrade_curr,
  main: r.pri_eff,
  innate: r.prefix_eff && r.prefix_eff[0] ? r.prefix_eff : null,
  // [statistique, valeur, gemme posée (0/1), meule]
  subs: list(r.sec_eff),
});

const trimArtifact = (a, unitId) => ({
  id: a.rid,
  unit: unitId,
  type: a.type,
  attribute: a.attribute,
  style: a.unit_style,
  quality: a.natural_rank,
  level: a.level,
  main: a.pri_effect,
  subs: list(a.sec_effects),
});

const pairs = (v, idKey) => list(v).filter((x) => x && x[idKey] && x.occupied_id).map((x) => ({ id: x[idKey], unit: x.occupied_id }));

/** @param {any} raw @param {string} exportedAt */
export function trimExport(raw, exportedAt) {
  if (!raw || typeof raw !== 'object' || !raw.unit_list || !raw.runes) {
    throw new Error("Ce fichier n'est pas un export de compte SWEX : monstres ou runes absents.");
  }
  const units = list(raw.unit_list);
  const storage = list(raw.building_list).find((b) => b.building_master_id === 25);
  const runes = new Map();
  const artifacts = new Map();
  for (const r of list(raw.runes)) runes.set(r.rune_id, trimRune(r, null));
  for (const a of list(raw.artifacts)) artifacts.set(a.rid, trimArtifact(a, null));
  for (const u of units) {
    for (const r of list(u.runes)) runes.set(r.rune_id, trimRune(r, u.unit_id));
    for (const a of list(u.artifacts)) artifacts.set(a.rid, trimArtifact(a, u.unit_id));
  }
  return {
    format: FORMAT,
    exportedAt,
    units: units.map((u) => ({
      id: u.unit_id,
      master: u.unit_master_id,
      stars: u.class,
      level: u.unit_level,
      stored: Boolean(storage && u.building_id === storage.building_id),
      base: {
        hp: u.con * 15,
        atk: u.atk,
        def: u.def,
        spd: u.spd,
        cr: u.critical_rate,
        cd: u.critical_damage,
        res: u.resist,
        acc: u.accuracy,
      },
      skills: list(u.skills).map((s) => [s[0], s[1]]),
    })),
    runes: [...runes.values()],
    artifacts: [...artifacts.values()],
    worldArena: {
      runes: pairs(raw.world_arena_rune_equip_list, 'rune_id'),
      artifacts: pairs(raw.world_arena_artifact_equip_list, 'artifact_id'),
    },
    // Noms des rubriques seulement, jamais leur contenu : sert à repérer présélections et reliques.
    sections: Object.keys(raw).sort(),
  };
}
