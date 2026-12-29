// Compte entièrement inventé, à la forme supposée d'un export SWEX.
const rune = (id: number, slot: number, set: number, over = {}) => ({ rune_id: id, slot_no: slot, set_id: set, class: 6, rank: 5, extra: 4, upgrade_curr: 15, pri_eff: [4, 63], prefix_eff: [0, 0], sec_eff: [[8, 20, 0, 5], [9, 10, 1, 0]], wizard_id: 42, ...over });

export const rawExport = () => ({
  command: 'HubUserLogin',
  session_key: 'SECRET',
  wizard_info: { wizard_id: 42, wizard_name: 'PSEUDO', wizard_last_country: 'FR' },
  friend_list: [{ wizard_name: 'AMI' }],
  building_list: [{ building_id: 7, building_master_id: 25 }],
  unit_list: [
    { unit_id: 1, unit_master_id: 11012, class: 6, unit_level: 40, building_id: 0, con: 600, atk: 700, def: 500, spd: 101, critical_rate: 15, critical_damage: 50, resist: 15, accuracy: 0, skills: [[1, 5]], relics: [{ rid: 50, wizard_id: 42 }],
      runes: { a: rune(1, 1, 3, { pri_eff: [3, 160] }), b: rune(2, 2, 3), c: rune(3, 3, 3, { pri_eff: [5, 160] }), d: rune(4, 4, 3), e: rune(5, 5, 4, { pri_eff: [1, 2448] }), f: rune(6, 6, 4) },
      artifacts: [{ rid: 90, type: 1, attribute: 2, unit_style: 0, natural_rank: 5, level: 15, pri_effect: [100, 1500], sec_effects: [[300, 5]] }] },
    { unit_id: 2, unit_master_id: 11002, class: 5, unit_level: 35, building_id: 7, con: 400, atk: 500, def: 400, spd: 100, critical_rate: 15, critical_damage: 50, resist: 15, accuracy: 0, skills: [], runes: [], artifacts: [] },
  ],
  unit_storage_normal_list: [{ unit_id: 3, wizard_id: 42, unit_master_id: 11003, class: 4, unit_level: 1, building_id: 0, con: 300, atk: 300, def: 300, spd: 90, critical_rate: 15, critical_damage: 50, resist: 15, accuracy: 0, skills: [], runes: [], artifacts: [] }],
  relics: [{ rid: 50, wizard_id: 42, type: 15, upgrade_curr: 5, durability: 0, pri_effect: [100, 8], sec_effect: [15, 2000, 2] }],
  deck_list: [{ wizard_id: 42, deck_name: 'NOM', deck_type: 6, deck_seq: 1, unit_id_list: [1, 2, 0], leader_unit_id: 1, equip: [{ unit_id: 1, rune_id_list: [1, 2], artifact_id_list: [90] }] }],
  deck_recent_list: [{ wizard_id: 42, type: 3, sub_type: 1901, unit_id_list: [1, 0], leader_unit_id: 1, equip: [] }],
  defense_deck_info: { wizard_id: 42, unit_id_list: [1, 0], equip: [] },
  rune_craft_item_list: [{ craft_item_id: 1, wizard_id: 42, craft_type: 2, craft_type_id: 130805, amount: 3 }],
  favorite_unit_list: [{ wizard_id: 42, type: 1, unit_id_list: [[], [1]] }],
  dimension_hole_info: { wizard_id: 42, energy: 12, energy_max: 1000 },
  dimension_arena_user_info: { wizard_id: 42, wizard_name: 'PSEUDO', guild_name: 'GUILDE', dimension_arena_energy: 30, battle_count: 0, dimension_arena_scroll: 0 },
  dimension_arena_status_info: { schedule_info: { battle_end_ts: 1798729199 } },
  runes: [rune(7, 2, 13, { class: 16 })],
  artifacts: [],
  world_arena_rune_equip_list: [{ rune_id: 7, occupied_id: 1 }],
});
