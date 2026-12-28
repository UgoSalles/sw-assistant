// Compte entièrement inventé, à la forme supposée d'un export SWEX.
const rune = (id: number, slot: number, set: number, over = {}) => ({ rune_id: id, slot_no: slot, set_id: set, class: 6, rank: 5, upgrade_curr: 15, pri_eff: [4, 63], prefix_eff: [0, 0], sec_eff: [[8, 20, 0, 5], [9, 10, 1, 0]], wizard_id: 42, ...over });

export const rawExport = () => ({
  command: 'HubUserLogin',
  session_key: 'SECRET',
  wizard_info: { wizard_id: 42, wizard_name: 'PSEUDO', wizard_last_country: 'FR' },
  friend_list: [{ wizard_name: 'AMI' }],
  building_list: [{ building_id: 7, building_master_id: 25 }],
  unit_list: [
    { unit_id: 1, unit_master_id: 11012, class: 6, unit_level: 40, building_id: 0, con: 600, atk: 700, def: 500, spd: 101, critical_rate: 15, critical_damage: 50, resist: 15, accuracy: 0, skills: [[1, 5]],
      runes: { a: rune(1, 1, 3, { pri_eff: [3, 160] }), b: rune(2, 2, 3), c: rune(3, 3, 3, { pri_eff: [5, 160] }), d: rune(4, 4, 3), e: rune(5, 5, 4, { pri_eff: [1, 2448] }), f: rune(6, 6, 4) },
      artifacts: [{ rid: 90, type: 1, attribute: 2, unit_style: 0, natural_rank: 5, level: 15, pri_effect: [100, 1500], sec_effects: [[300, 5]] }] },
    { unit_id: 2, unit_master_id: 11002, class: 5, unit_level: 35, building_id: 7, con: 400, atk: 500, def: 400, spd: 100, critical_rate: 15, critical_damage: 50, resist: 15, accuracy: 0, skills: [], runes: [], artifacts: [] },
  ],
  runes: [rune(7, 2, 13, { class: 16 })],
  artifacts: [],
  world_arena_rune_equip_list: [{ rune_id: 7, occupied_id: 1 }],
});
