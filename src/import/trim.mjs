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
  // Qualité d'origine, avant les améliorations.
  origin: r.extra ?? null,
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
  quality: a.rank ?? a.natural_rank,
  origin: a.natural_rank,
  level: a.level,
  main: a.pri_effect,
  subs: list(a.sec_effects),
});

const trimRelic = (r) => ({ id: r.rid, type: r.type, level: r.upgrade_curr, durability: r.durability, main: r.pri_effect, sub: r.sec_effect });

// Seulement des numéros de monstres et de runes, jamais de nom de deck.
const trimEquip = (e) => list(e).map((x) => ({ unit: x.unit_id, runes: list(x.rune_id_list), artifacts: list(x.artifact_id_list) }));
const trimDeck = (d, type, sub) => ({ type, sub, units: list(d.unit_id_list).map((u) => u?.unit_id ?? u).filter(Boolean), leader: d.leader_unit_id || null, equip: trimEquip(d.equip) });

const pairs = (v, idKey) => list(v).filter((x) => x && x[idKey] && x.occupied_id).map((x) => ({ id: x[idKey], unit: x.occupied_id }));

/** Compteurs utiles pour savoir quoi faire aujourd'hui : [actuel, maximum]. */
const agenda = (raw) => {
  const w = raw.wizard_info ?? {};
  const hole = raw.dimension_hole_info;
  const arena = raw.dimension_arena_user_info;
  const ends = raw.dimension_arena_status_info?.schedule_info?.battle_end_ts;
  return {
    energy: w.energy_max ? [w.wizard_energy, w.energy_max] : null,
    arena: w.arena_energy_max ? [w.arena_energy, w.arena_energy_max] : null,
    dimension: hole?.energy_max ? [hole.energy, hole.energy_max] : null,
    dimensionArena: arena ? { invitations: arena.dimension_arena_energy ?? 0, battles: arena.battle_count ?? 0, scrolls: arena.dimension_arena_scroll ?? 0, ends: ends ? new Date(ends * 1000).toISOString() : null } : null,
  };
};

/** @param {any} raw @param {string} exportedAt */
export function trimExport(raw, exportedAt) {
  if (!raw || typeof raw !== 'object' || !raw.unit_list || !raw.runes) {
    throw new Error("Ce fichier n'est pas un export de compte SWEX : monstres ou runes absents.");
  }
  // Le jeu range une partie des monstres dans une seconde liste.
  const extra = list(raw.unit_storage_normal_list);
  const second = new Set(extra.map((u) => u.unit_id));
  const units = [...list(raw.unit_list).filter((u) => !second.has(u.unit_id)), ...extra];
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
      stored: second.has(u.unit_id) || Boolean(storage && u.building_id === storage.building_id),
      relic: list(u.relics)[0]?.rid ?? null,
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
    relics: list(raw.relics).map(trimRelic),
    // Meules et gemmes : [sorte, code, quantité].
    crafts: list(raw.rune_craft_item_list).map((c) => [c.craft_type, c.craft_type_id, c.amount]),
    decks: list(raw.deck_list).map((d) => trimDeck(d, d.deck_type, d.deck_seq)),
    // Dernière équipe jouée dans chaque contenu.
    recent: list(raw.deck_recent_list).map((d) => trimDeck(d, d.type, d.sub_type)),
    // Meilleur temps gardé par le jeu pour chaque raid, avec son équipe.
    raidBest: list(raw.raid_best_clear_info_list).map((r) => ({ raid: r.raid_id, stage: r.stage_id, ms: r.clear_time, units: list(r.my_unit_deck_list).filter((u) => u.owner === 1).map((u) => u.unit_id) })),
    siege: list(raw.guildsiege_defense_deck_unit_list).map((d) => trimDeck({ ...d, equip: raw.guildsiege_defense_deck_equip_list?.[d.deck_id]?.equip }, 0, d.deck_id)),
    // Monstres posés en défense d'arène : leurs runes sont réservées.
    defense: list(raw.defense_deck_info?.unit_id_list).filter(Boolean),
    // Favoris du mode World Arena.
    favorites: [...new Set(list(raw.favorite_unit_list).filter((f) => f.type === 1).flatMap((f) => list(f.unit_id_list).flat()))].filter(Boolean),
    agenda: agenda(raw),
    // Noms des rubriques seulement, jamais leur contenu : sert à repérer présélections et reliques.
    sections: Object.keys(raw).sort(),
  };
}
